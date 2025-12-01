import React, { useMemo } from 'react';
import './Dashboard.css';
import { useApp } from '../../../../context/AppContext.jsx';

function PainelControle() {
  const { orders, products, user } = useApp();

  const stats = useMemo(() => {
    const totalPedidos = orders.length;
    const totalReceita = orders.reduce((sum, o) => sum + (o.total || 0), 0);
    const clientesAtivos = user ? 1 : 0;

    const emPreparo = orders.filter(o => o.status === 'ongoing').length;
    const historico = orders.filter(o => o.status === 'history').length;

    const ultimosPedidos = [...orders]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 5);

    return {
      totalPedidos,
      totalReceita,
      clientesAtivos,
      emPreparo,
      historico,
      ultimosPedidos
    };
  }, [orders, products, user]);

  const dadosEstatisticas = [
    { titulo: 'Total de Vendas', valor: stats.totalReceita.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }), icone: 'R$' },
    { titulo: 'Pedidos', valor: stats.totalPedidos, icone: '🧾' },
    { titulo: 'Produtos Ativos', valor: products.length, icone: '▣' }
  ];

  const estatisticasRapidas = [
    { titulo: 'Em andamento', valor: stats.emPreparo },
    { titulo: 'Finalizados', valor: stats.historico },
  ];

  return (
    <div className="painel">
      <div className="cabecalho-painel">
        <h2>Painel Principal</h2>
        <p className="subtitulo-painel">
          Visão geral em tempo real do seu negócio
        </p>
      </div>

      <div className="grade-estatisticas">
        {dadosEstatisticas.map((estatistica, indice) => (
          <div key={indice} className="cartao-estatistica cartao">
            <div className="icone-estatistica">{estatistica.icone}</div>
            <div className="conteudo-estatistica">
              <h3 className="titulo-estatistica">{estatistica.titulo}</h3>
              <p className="valor-estatistica">{estatistica.valor}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grade-painel">
        <div className="container-estatisticas-rapidas cartao" style={{ width: '100%' }}>
          <h3 className="titulo-secao">Estatísticas Rápidas</h3>
          <div className="lista-estatisticas-rapidas">
            {estatisticasRapidas.map((estatistica, indice) => (
              <div key={indice} className="item-estatistica-rapida">
                <h4 className="rotulo-estatistica-rapida">{estatistica.titulo}</h4>
                <p className="valor-estatistica-rapida">{estatistica.valor}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="atividades-recentes cartao">
        <h3 className="titulo-secao">Atividades Recentes</h3>
        <div className="lista-atividades">
          {stats.ultimosPedidos.length === 0 && (
            <div className="item-atividade">
              <span className="texto-atividade">Nenhum pedido registrado ainda.</span>
            </div>
          )}
          {stats.ultimosPedidos.map((pedido) => (
            <div key={pedido.id} className="item-atividade">
              <span className="hora-atividade">
                {new Date(pedido.date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
              </span>
              <span className="texto-atividade">
                Pedido #{pedido.id} — {pedido.items?.length || 0} itens —{' '}
                {pedido.total?.toLocaleString
                  ? pedido.total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
                  : `R$ ${pedido.total?.toFixed?.(2).replace('.', ',')}`}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default PainelControle;
