import React, { useMemo, useState } from 'react';
import './Pedidos.css';
import OrderCard, { STATUS } from '../../components/OrderCard';
import { useApp } from '../../../../context/AppContext.jsx';

function Pedidos() {
  const { orders } = useApp();
  const [filter, setFilter] = useState('todos');

  const pedidos = useMemo(
    () =>
      orders.map((o) => ({
        id: o.id,
        status: o.status === 'ongoing' ? STATUS.EM_PREPARO : STATUS.ENTREGUE,
        items: (o.items || []).map((it) => ({
          name: it.name,
          price: it.price,
        })),
        total: o.total?.toLocaleString
          ? o.total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
          : `R$ ${Number(o.total || 0).toFixed(2).replace('.', ',')}`,
      })),
    [orders]
  );

  const [pedidosLocal, setPedidosLocal] = useState([]);

  const lista = pedidosLocal.length ? pedidosLocal : pedidos;

  const counts = useMemo(
    () => ({
      todos: lista.length,
      pendente: lista.filter((p) => p.status === STATUS.PENDENTE).length,
      em_preparo: lista.filter((p) => p.status === STATUS.EM_PREPARO).length,
      pronto: lista.filter((p) => p.status === STATUS.PRONTO).length,
      enviado: lista.filter((p) => p.status === STATUS.ENVIADO).length,
      entregue: lista.filter((p) => p.status === STATUS.ENTREGUE).length,
      cancelado: lista.filter((p) => p.status === STATUS.CANCELADO).length,
    }),
    [lista]
  );

  const filtered = useMemo(
    () => (filter === 'todos' ? lista : lista.filter((p) => p.status === filter)),
    [filter, lista]
  );

  const updateStatus = (id, nextStatus) => {
    setPedidosLocal((prevBase) => {
      const base = prevBase.length ? prevBase : pedidos;
      return base.map((p) => {
        if (p.id === id) {
          const updated = { ...p, status: nextStatus };
          if (nextStatus === STATUS.ENVIADO) {
            updated.enviadoEm = new Date().toISOString();
          } else if (nextStatus === STATUS.ENTREGUE) {
            updated.entregueEm = new Date().toISOString();
          }
          return updated;
        }
        return p;
      });
    });
  };

  const handleCancelOrder = (id, status) => {
    setPedidosLocal((prevBase) => {
      const base = prevBase.length ? prevBase : pedidos;
      return base.map((p) =>
        p.id === id ? { ...p, status, canceledAt: new Date().toISOString() } : p
      );
    });
  };

  return (
    <div className="pedidos">
      <div className="page-header">
        <h2>Gestão de Pedidos</h2>
        <p className="page-subtitle">Acompanhe e gerencie todos os pedidos</p>
      </div>

      <div className="status-filters">
        <button className={`filter-btn ${filter === 'todos' ? 'active' : ''}`} onClick={() => setFilter('todos')}>
          Todos ({counts.todos})
        </button>
        <button className={`filter-btn ${filter === STATUS.PENDENTE ? 'active' : ''}`} onClick={() => setFilter(STATUS.PENDENTE)}>
          Pendente ({counts.pendente})
        </button>
        <button className={`filter-btn ${filter === STATUS.EM_PREPARO ? 'active' : ''}`} onClick={() => setFilter(STATUS.EM_PREPARO)}>
          Em Preparo ({counts.em_preparo})
        </button>
        <button className={`filter-btn ${filter === STATUS.PRONTO ? 'active' : ''}`} onClick={() => setFilter(STATUS.PRONTO)}>
          Pronto ({counts.pronto})
        </button>
        <button className={`filter-btn ${filter === STATUS.ENVIADO ? 'active' : ''}`} onClick={() => setFilter(STATUS.ENVIADO)}>
          Enviado ({counts.enviado})
        </button>
        <button className={`filter-btn ${filter === STATUS.ENTREGUE ? 'active' : ''}`} onClick={() => setFilter(STATUS.ENTREGUE)}>
          Entregue ({counts.entregue})
        </button>
        <button className={`filter-btn ${filter === STATUS.CANCELADO ? 'active' : ''}`} onClick={() => setFilter(STATUS.CANCELADO)}>
          Cancelados ({counts.cancelado})
        </button>
      </div>

      <div className="orders-grid">
        {filtered.map(p => (
          <OrderCard
            key={p.id}
            id={p.id}
            status={p.status}
            items={p.items}
            total={p.total}
            onMarcarPreparo={() => updateStatus(p.id, STATUS.PRONTO)}
            onIniciarPreparo={() => updateStatus(p.id, STATUS.EM_PREPARO)}
            onFinalizar={(status) => updateStatus(p.id, status || STATUS.ENTREGUE)}
            onCancelar={handleCancelOrder}
          />
        ))}
      </div>

    </div>
  );
}

export default Pedidos;
