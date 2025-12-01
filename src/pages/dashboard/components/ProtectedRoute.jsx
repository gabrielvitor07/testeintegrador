import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAutenticacao } from '../contexts/AuthContext.jsx';
import Loading from '../pages/Loading/Loading';

const AUTH_TEMPORARILY_DISABLED = false;

function RotaProtegida({ children }) {
  const { estaAutenticado, carregando } = useAutenticacao();

  if (AUTH_TEMPORARILY_DISABLED) {
    return children;
  }

  if (carregando) {
    return <Loading modoInicial />;
  }

  if (!estaAutenticado) {
    return <Navigate to="/dashboard/login" replace />;
  }

  return children;
}

export function RotaAdmin({ children }) {
  const { carregando, estaAutenticado, usuario } = useAutenticacao();
  if (carregando) return <Loading modoInicial />;
  if (!estaAutenticado) return <Navigate to="/dashboard/login" replace />;
  if (usuario?.role !== 'Admin') return <Navigate to="/dashboard/acesso-negado" replace />;
  return children;
}

export default RotaProtegida;
