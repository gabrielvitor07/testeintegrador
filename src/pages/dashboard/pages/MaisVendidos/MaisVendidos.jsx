import React, { useMemo, useState } from 'react';
import './MaisVendidos.css';
import { useApp } from '../../../../context/AppContext.jsx';

function MaisVendidos() {
  const { products, orders } = useApp();
  const [filtroCategoria, setFiltroCategoria] = useState('Todas');

  const { produtosOrdenados, totais } = useMemo(() => {
    const vendasPorProduto = new Map();

    orders.forEach((order) => {
      (order.items || []).forEach((item) => {
        const current = vendasPorProduto.get(item.productId) || { qtd: 0, receita: 0 };
        current.qtd += item.quantity || 0;
        current.receita += (item.price || 0) * (item.quantity || 0);
        vendasPorProduto.set(item.productId, current);
      });
    });

    const lista = products.map((p) => {
      const vendas = vendasPorProduto.get(p.id) || { qtd: 0, receita: 0 };
      return {
        id: p.id,
        nome: p.name,
        categoria: p.categoryLabel,
        vendas: vendas.qtd,
        receitaNumero: vendas.receita,
      };
    });

    const totalVendido = lista.reduce((sum, p) => sum + p.vendas, 0);
    const receitaTotal = lista.reduce((sum, p) => sum + p.receitaNumero, 0);

    const ordenados = lista
      .filter((p) => filtroCategoria === 'Todas' || p.categoria === filtroCategoria)
      .sort((a, b) => b.vendas - a.vendas);

    return {
      produtosOrdenados: ordenados,
      totais: { totalVendido, receitaTotal },
    };
  }, [products, orders, filtroCategoria]);

  const formatBRL = (value) =>
    value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const categorias = ['Todas', ...Array.from(new Set(products.map((p) => p.categoryLabel)))];

  return (
    <div className="mais-vendidos">
      <div className="page-header">
        <h2>Produtos Mais Vendidos</h2>
        <p className="page-subtitle">Ranking de produtos por volume de vendas</p>
      </div>

      <div className="filters-container card">
        <div className="filter-group">
          <label>Categoria:</label>
          <select
            className="filter-select"
            value={filtroCategoria}
            onChange={(e) => setFiltroCategoria(e.target.value)}
          >
            {categorias.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="table-container card">
        <table className="produtos-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Produto</th>
              <th>Categoria</th>
              <th>Vendas</th>
              <th>Receita</th>
            </tr>
          </thead>
          <tbody>
            {produtosOrdenados.map((produto, index) => (
              <tr key={produto.id}>
                <td className="rank-cell">{index + 1}</td>
                <td className="produto-nome">{produto.nome}</td>
                <td>{produto.categoria}</td>
                <td className="vendas-cell">{produto.vendas}</td>
                <td className="receita-cell">{formatBRL(produto.receitaNumero)}</td>
              </tr>
            ))}
            {produtosOrdenados.length === 0 && (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: '16px' }}>
                  Nenhuma venda registrada para o filtro atual.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="summary-cards">
        <div className="summary-card card">
          <h4>Total de Vendas</h4>
          <p className="summary-value">{totais.totalVendido}</p>
          <span className="summary-label">unidades</span>
        </div>
        <div className="summary-card card">
          <h4>Receita Total</h4>
          <p className="summary-value">{formatBRL(totais.receitaTotal)}</p>
          <span className="summary-label">com base nos pedidos</span>
        </div>
      </div>
    </div>
  );
}

export default MaisVendidos;
