import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import './Cardapio.css';
import { useApp } from '../../../../context/AppContext.jsx';
import { api } from '../../../../services/api';

function Cardapio() {
  const { products, categories, syncClienteData } = useApp();
  const [categoriaAtiva, setCategoriaAtiva] = useState('all');
  const [deletingId, setDeletingId] = useState(null);

  const categorias = useMemo(() => ([
    { label: 'Todas', slug: 'all' },
    ...categories.map((cat) => ({ label: cat.name, slug: cat.slug }))
  ]), [categories]);

  const formatBRL = (value) =>
    value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const categoriaNomeMap = useMemo(() => {
    const map = new Map();
    categories.forEach((cat) => map.set(cat.slug, cat.name));
    return map;
  }, [categories]);

  const itensCardapio = useMemo(() => {
    return products.map((p) => ({
      id: p.id,
      nome: p.name,
      categoriaSlug: p.category,
      categoriaNome: categoriaNomeMap.get(p.category) || p.categoryLabel || 'Categoria',
      descricao: p.description,
      preco: formatBRL(p.price),
      disponivel: p.raw?.ativo ?? true,
      imagemUrl: p.image,
    }));
  }, [categoriaNomeMap, products]);

  const itensFiltrados = categoriaAtiva === 'all'
    ? itensCardapio
    : itensCardapio.filter(item => item.categoriaSlug === categoriaAtiva);

  const handleDelete = async (itemId, itemName) => {
    const confirmed = window.confirm(`Deseja realmente excluir "${itemName}"?`);
    if (!confirmed) return;

    try {
      setDeletingId(itemId);
      await api.deleteProduct(itemId);
      await syncClienteData();
    } catch (error) {
      alert(error.message || 'Erro ao excluir item. Tente novamente.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="cardapio">
      <div className="page-header">
        <div>
          <h2>Cardápio</h2>
          <p className="page-subtitle">Gerencie os itens do seu cardápio</p>
        </div>
        <Link to="/dashboard/criar-item">
          <button className="btn-primary">+ Adicionar Item</button>
        </Link>
      </div>

      <div className="categorias-container">
        {categorias.map((categoria) => (
          <button
            key={categoria.slug}
            className={`categoria-btn ${categoriaAtiva === categoria.slug ? 'active' : ''}`}
            onClick={() => setCategoriaAtiva(categoria.slug)}
          >
            {categoria.label}
          </button>
        ))}
      </div>

      <div className="itens-grid">
        {itensFiltrados.map((item) => (
          <div key={item.id} className={`item-card card ${!item.disponivel ? 'indisponivel' : ''}`}>
            <div className="item-image-container">
              <img
                src={item.imagemUrl}
                alt={item.nome}
                className="item-image"
                onError={(e) => {
                  e.target.src = '/placeholder-food.jpg';
                  e.target.style.objectFit = 'cover';
                }}
              />
            </div>
            <div className="item-content">
              <div className="item-header">
                <h3 className="item-nome">{item.nome}</h3>
                <span className={`disponibilidade ${item.disponivel ? 'disponivel' : 'esgotado'}`}>
                  {item.disponivel ? '✓ Disponível' : '✗ Indisponível'}
                </span>
              </div>
              <p className="item-categoria">{item.categoriaNome}</p>
              <p className="item-descricao">{item.descricao}</p>
              <div className="item-footer">
                <span className="item-preco">{item.preco}</span>
                <div className="item-actions">
                  <Link to={`/dashboard/editar-item/${item.id}`}>
                    <button className="btn-edit">Editar</button>
                  </Link>
                  <button
                    className="btn-delete"
                    onClick={() => handleDelete(item.id, item.nome)}
                    disabled={deletingId === item.id}
                  >
                    {deletingId === item.id ? 'Excluindo...' : 'Excluir'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {itensFiltrados.length === 0 && (
        <div className="empty-state card">
          <p>Nenhum item encontrado nesta categoria.</p>
        </div>
      )}
    </div>
  );
}

export default Cardapio;
