import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { FiUpload, FiTrash2, FiImage } from 'react-icons/fi';
import './FormItem.css';
import { useApp } from '../../../../context/AppContext.jsx';
import { api } from '../../../../services/api';

function EditarItem() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { getProductById, categories, syncClienteData } = useApp();
  const product = getProductById(id);

  const [formData, setFormData] = useState({
    nome: '',
    categoriaId: '',
    descricao: '',
    preco: '',
    disponivel: true,
    imagem: null,
    imagemUrl: '',
    imagemRemovida: false
  });
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (product) {
      setFormData({
        nome: product.name || '',
        categoriaId: product.categoryId?.toString() || '',
        descricao: product.description || '',
        preco: product.price?.toString() || '',
        disponivel: product.raw?.ativo ?? true,
        imagem: null,
        imagemUrl: product.image || '',
        imagemRemovida: false
      });
    }
  }, [product]);

  useEffect(() => {
    return () => {
      if (formData.imagemUrl && formData.imagemUrl.startsWith('blob:')) {
        URL.revokeObjectURL(formData.imagemUrl);
      }
    };
  }, [formData.imagemUrl]);

  const categoriaOptions = useMemo(
    () => categories.map((cat) => ({ label: cat.name, value: cat.id.toString() })),
    [categories]
  );

  const handleChange = (e) => {
    const { name, value, type, checked, files } = e.target;

    if (type === 'file') {
      const file = files?.[0];
      if (file) {
        if (formData.imagemUrl && formData.imagemUrl.startsWith('blob:')) {
          URL.revokeObjectURL(formData.imagemUrl);
        }
        const imageUrl = URL.createObjectURL(file);
        setFormData((prev) => ({
          ...prev,
          imagem: file,
          imagemUrl: imageUrl,
          imagemRemovida: false
        }));
      }
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: type === 'checkbox' ? checked : value
      }));
    }
  };

  const handleRemoveImage = (e) => {
    e.preventDefault();
    if (formData.imagemUrl && formData.imagemUrl.startsWith('blob:')) {
      URL.revokeObjectURL(formData.imagemUrl);
    }
    setFormData((prev) => ({
      ...prev,
      imagem: null,
      imagemUrl: '',
      imagemRemovida: true
    }));
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!product) return;

    if (!formData.categoriaId) {
      alert('Escolha uma categoria.');
      return;
    }

    const payload = new FormData();
    payload.append('nome', formData.nome);
    payload.append('descricao', formData.descricao);
    payload.append('preco', formData.preco);
    payload.append('id_categoria', formData.categoriaId);
    payload.append('ativo', String(formData.disponivel));

    if (formData.imagem) {
      payload.append('imagem', formData.imagem);
    }
    if (formData.imagemRemovida) {
      payload.append('removerImagem', 'true');
    }

    try {
      setSubmitting(true);
      await api.updateProduct(product.id, payload);
      await syncClienteData();
      navigate('/dashboard/cardapio');
    } catch (error) {
      alert(error.message || 'Erro ao atualizar item. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = () => {
    navigate('/dashboard/cardapio');
  };

  if (!product) {
    return (
      <div className="form-item">
        <div className="form-header">
          <h2>Editar Item</h2>
        </div>
        <div className="card" style={{ marginTop: 20 }}>
          <p>Item não encontrado. Volte para o cardápio e selecione um item válido.</p>
          <button className="btn-primary" style={{ marginTop: 20 }} onClick={handleCancel}>
            Voltar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="form-item">
      <div className="form-header">
        <h2>Editar Item</h2>
        <p className="form-subtitle">Atualize as informações do item</p>
      </div>

      <div className="form-container card">
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="nome">Nome do Item *</label>
              <input
                type="text"
                id="nome"
                name="nome"
                value={formData.nome}
                onChange={handleChange}
                placeholder="Ex: Pizza Margherita"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="categoria">Categoria *</label>
              <select
                id="categoria"
                name="categoriaId"
                value={formData.categoriaId}
                onChange={handleChange}
                required
              >
                <option value="">Selecione</option>
                {categoriaOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group full-width">
              <label htmlFor="descricao">Descrição *</label>
              <textarea
                id="descricao"
                name="descricao"
                value={formData.descricao}
                onChange={handleChange}
                placeholder="Descreva os ingredientes e características do item"
                rows="4"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="preco">Preço (R$) *</label>
              <input
                type="number"
                id="preco"
                name="preco"
                value={formData.preco}
                onChange={handleChange}
                placeholder="0.00"
                step="0.01"
                min="0"
                required
              />
            </div>

            <div className="form-group full-width">
              <label>Imagem do Item</label>
              <div className="image-upload-container">
                {formData.imagemUrl ? (
                  <div className="image-preview-container">
                    <div className="image-preview">
                      <img
                        src={formData.imagemUrl}
                        alt="Pré-visualização do item"
                        className="preview-image"
                        onError={(e) => {
                          e.target.src = '/placeholder-food.jpg';
                          e.target.style.objectFit = 'cover';
                        }}
                      />
                    </div>
                    <div className="image-actions">
                      <label className="btn-change-image">
                        <FiUpload size={16} />
                        <span>Alterar</span>
                        <input
                          type="file"
                          name="imagem"
                          ref={fileInputRef}
                          onChange={handleChange}
                          accept="image/jpeg, image/png, image/webp"
                          className="file-input"
                        />
                      </label>
                      <button
                        type="button"
                        className="btn-remove-image"
                        onClick={handleRemoveImage}
                        aria-label="Remover imagem"
                      >
                        <FiTrash2 size={16} />
                        <span>Remover</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <label className="upload-area">
                    <FiImage className="upload-icon" size={32} />
                    <span>Arraste e solte uma imagem aqui</span>
                    <span className="file-types">ou clique para selecionar (JPG, PNG, WebP)</span>
                    <input
                      type="file"
                      name="imagem"
                      ref={fileInputRef}
                      onChange={handleChange}
                      accept="image/jpeg, image/png, image/webp"
                      className="file-input"
                    />
                  </label>
                )}
              </div>
            </div>

            <div className="form-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  name="disponivel"
                  checked={formData.disponivel}
                  onChange={handleChange}
                />
                <span>Item disponível para venda</span>
              </label>
            </div>
          </div>

          <div className="form-actions">
            <button type="button" className="btn-cancel" onClick={handleCancel}>
              Cancelar
            </button>
            <button type="submit" className="btn-confirm" disabled={submitting}>
              {submitting ? 'Salvando...' : 'Salvar Alterações'}
            </button>
          </div>
        </form>
      </div>

      <div className="form-info card">
        <h3>Informações do Item</h3>
        <ul>
          <li><strong>ID:</strong> #{product.id}</li>
          {product.raw?.data_cadastro_produto && (
            <li><strong>Criado em:</strong> {new Date(product.raw.data_cadastro_produto).toLocaleDateString('pt-BR')}</li>
          )}
          {product.raw?.data_atualizacao && (
            <li><strong>Última atualização:</strong> {new Date(product.raw.data_atualizacao).toLocaleDateString('pt-BR')}</li>
          )}
        </ul>
      </div>
    </div>
  );
}

export default EditarItem;
