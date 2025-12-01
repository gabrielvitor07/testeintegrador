import React, { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiTrash2, FiImage } from 'react-icons/fi';
import './FormItem.css';
import { useApp } from '../../../../context/AppContext.jsx';
import { api } from '../../../../services/api';

function CriarItem() {
  const navigate = useNavigate();
  const { categories, syncClienteData } = useApp();
  const [formData, setFormData] = useState({
    nome: '',
    categoriaModo: 'existente',
    categoriaId: '',
    novaCategoriaNome: '',
    novaCategoriaDescricao: '',
    descricao: '',
    preco: '',
    disponivel: true,
    imagem: null,
    imagemUrl: ''
  });

  const fileInputRef = useRef(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const categoriasOrdenadas = useMemo(
    () => [...categories].sort((a, b) => a.name.localeCompare(b.name)),
    [categories]
  );

  const handleChange = (e) => {
    const { name, value, type, checked, files } = e.target;

    if (type === 'file') {
      const file = files[0];
      if (file) {
        const imageUrl = URL.createObjectURL(file);
        setFormData((prev) => ({
          ...prev,
          imagem: file,
          imagemUrl: imageUrl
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
    if (formData.imagemUrl) {
      URL.revokeObjectURL(formData.imagemUrl);
    }
    setFormData((prev) => ({
      ...prev,
      imagem: null,
      imagemUrl: ''
    }));
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.nome.trim()) {
      setError('Informe o nome do produto.');
      return;
    }
    if (!formData.descricao.trim()) {
      setError('Descrição obrigatória.');
      return;
    }
    if (!formData.preco || Number(formData.preco) <= 0) {
      setError('Defina um preço maior que zero.');
      return;
    }

    let categoriaId = formData.categoriaId;

    try {
      setSubmitting(true);

      if (formData.categoriaModo === 'existente') {
        if (!categoriaId) {
          setError('Escolha uma categoria existente.');
          setSubmitting(false);
          return;
        }
      } else {
        if (!formData.novaCategoriaNome.trim() || !formData.novaCategoriaDescricao.trim()) {
          setError('Informe nome e descrição para a nova categoria.');
          setSubmitting(false);
          return;
        }
        const novaCategoria = await api.createProductCategory({
          nome: formData.novaCategoriaNome,
          descricao: formData.novaCategoriaDescricao
        });
        categoriaId = novaCategoria?.dados?.id_categoria || novaCategoria?.id_categoria;
      }

      if (!categoriaId) {
        throw new Error('Não foi possível determinar a categoria.');
      }

      const formDataToSend = new FormData();
      formDataToSend.append('nome', formData.nome);
      formDataToSend.append('descricao', formData.descricao);
      formDataToSend.append('preco', Number(formData.preco));
      formDataToSend.append('id_categoria', categoriaId);
      formDataToSend.append('ativo', formData.disponivel);
      if (formData.imagem) {
        formDataToSend.append('imagem', formData.imagem);
      }

      await api.createProduct(formDataToSend);
      await syncClienteData();

      if (formData.imagemUrl) {
        URL.revokeObjectURL(formData.imagemUrl);
      }

      navigate('/dashboard/cardapio');
    } catch (err) {
      setError(err?.message || 'Erro ao salvar produto.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = () => {
    navigate('/dashboard/cardapio');
  };

  return (
    <div className="form-item">
      <div className="form-header">
        <h2>Criar Novo Item</h2>
        <p className="form-subtitle">Adicione um novo item ao cardápio</p>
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
              <label>Categoria *</label>
              <div className="radio-group">
                <label>
                  <input
                    type="radio"
                    name="categoriaModo"
                    value="existente"
                    checked={formData.categoriaModo === 'existente'}
                    onChange={handleChange}
                  />
                  Usar existente
                </label>
                <label>
                  <input
                    type="radio"
                    name="categoriaModo"
                    value="nova"
                    checked={formData.categoriaModo === 'nova'}
                    onChange={handleChange}
                  />
                  Criar nova
                </label>
              </div>

              {formData.categoriaModo === 'existente' ? (
                <select
                  name="categoriaId"
                  value={formData.categoriaId}
                  onChange={handleChange}
                  required
                >
                  <option value="">Selecione</option>
                  {categoriasOrdenadas.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="nova-categoria-fields">
                  <input
                    type="text"
                    name="novaCategoriaNome"
                    value={formData.novaCategoriaNome}
                    onChange={handleChange}
                    placeholder="Nome da nova categoria"
                  />
                  <textarea
                    name="novaCategoriaDescricao"
                    value={formData.novaCategoriaDescricao}
                    onChange={handleChange}
                    placeholder="Descrição da categoria"
                    rows="2"
                  />
                </div>
              )}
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
                  <div className="image-preview">
                    <img src={formData.imagemUrl} alt="Preview" className="preview-image" />
                    <button
                      type="button"
                      className="remove-image-btn"
                      onClick={handleRemoveImage}
                      title="Remover imagem"
                    >
                      <FiTrash2 size={16} />
                    </button>
                  </div>
                ) : (
                  <label className="upload-area">
                    <FiImage className="upload-icon" size={24} />
                    <span>Clique para fazer upload de uma imagem</span>
                    <span className="file-types">Formatos aceitos: JPG, PNG, WebP</span>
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

          {error && <div className="form-error">{error}</div>}

          <div className="form-actions">
            <button type='button' className="btn-cancel" onClick={handleCancel}>
              Cancelar
            </button>
            <button type="submit" className="btn-confirm" disabled={submitting}>
              {submitting ? 'Salvando...' : 'Criar Item'}
            </button>
          </div>
        </form>
      </div>

      <div className="form-info card">
        <h3>Dicas para criar um item</h3>
        <ul>
          <li>Use um nome claro e descritivo</li>
          <li>Descreva todos os ingredientes principais</li>
          <li>Defina um preço competitivo</li>
          <li>Marque como disponível apenas se tiver estoque</li>
        </ul>
      </div>
    </div>
  );
}

export default CriarItem;