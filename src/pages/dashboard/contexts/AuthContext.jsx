import React, { createContext, useState, useContext, useEffect } from 'react';
import { api } from '../../../services/api';

const ContextoAutenticacao = createContext(null);

export const ProvedorAutenticacao = ({ children }) => {
  const [estaAutenticado, setEstaAutenticado] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [usuario, setUsuario] = useState(null);
  const [adminsSecundarios, setAdminsSecundarios] = useState([]);
  const [primaryAdminEmails, setPrimaryAdminEmails] = useState([]);

  // Verificar autenticação ao carregar
  useEffect(() => {
    const autenticacaoArmazenada = localStorage.getItem('dashboardAdminAutenticado');
    const usuarioArmazenado = localStorage.getItem('dashboardAdminUsuario');
    const adminsArmazenados = localStorage.getItem('adminsSecundarios');
    const primariesArmazenados = localStorage.getItem('primaryAdminEmails');
    
    if (adminsArmazenados) {
      try { setAdminsSecundarios(JSON.parse(adminsArmazenados)); } catch {}
    }
    if (primariesArmazenados) {
      try { setPrimaryAdminEmails(JSON.parse(primariesArmazenados)); } catch {}
    } else {
      const padrao = ['admin@admin.com'];
      setPrimaryAdminEmails(padrao);
      localStorage.setItem('primaryAdminEmails', JSON.stringify(padrao));
    }
    
    const timer = setTimeout(() => {
      if (autenticacaoArmazenada === 'true' && usuarioArmazenado) {
        try {
          const u = JSON.parse(usuarioArmazenado);
          setEstaAutenticado(true);
          setUsuario(u);
        } catch {
          setEstaAutenticado(false);
          setUsuario(null);
        }
      }
      setCarregando(false);
    }, 1200);

    return () => clearTimeout(timer);
  }, []);

  const entrar = async (email, senha) => {
    if (!email || !senha) {
      return { success: false, error: 'Email e senha são obrigatórios' };
    }

    try {
      const adminDados = await api.adminLogin({ email, senha });
      const isPrimary = (primaryAdminEmails || []).includes(email);

      const usuarioFormatado = {
        id: adminDados.id_cliente ?? adminDados.id_admin ?? adminDados.id,
        email: adminDados.email,
        nome: adminDados.name || adminDados.nome || email.split('@')[0],
        role: adminDados.tipo_usuario || 'Admin',
        isPrimaryAdmin: isPrimary
      };

      setEstaAutenticado(true);
      setUsuario(usuarioFormatado);
      localStorage.setItem('dashboardAdminAutenticado', 'true');
      localStorage.setItem('dashboardAdminUsuario', JSON.stringify(usuarioFormatado));

      return { success: true };
    } catch (error) {
      const msg = error?.message || 'Credenciais inválidas ou erro ao autenticar.';
      return { success: false, error: msg };
    }
  };

  const sair = () => {
    setEstaAutenticado(false);
    setUsuario(null);
    localStorage.removeItem('dashboardAdminAutenticado');
    localStorage.removeItem('dashboardAdminUsuario');
  };

  const ehAdminPrincipal = () => {
    return !!usuario?.isPrimaryAdmin;
  };

  const adicionarAdminSecundario = async (novo) => {
    // Validações simples
    const erros = [];
    if (!novo?.nome) erros.push('Nome é obrigatório');
    if (!novo?.email) erros.push('Email é obrigatório');
    if (!novo?.senha || String(novo.senha).length < 6) erros.push('Senha deve ter ao menos 6 caracteres');
    if (!novo?.telefone) erros.push('Telefone é obrigatório');
    if (!novo?.dataNascimento) erros.push('Data de nascimento é obrigatória');
    const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (novo?.email && !regexEmail.test(novo.email)) erros.push('Email inválido');

    if (erros.length) {
      return { success: false, error: erros.join(' | ') };
    }

    const lista = [...adminsSecundarios];
    if (lista.some(a => a.email.toLowerCase() === novo.email.toLowerCase())) {
      return { success: false, error: 'Já existe um admin com este email' };
    }

    const admin = {
      id: Date.now(),
      nome: novo.nome,
      email: novo.email,
      telefone: novo.telefone,
      dataNascimento: novo.dataNascimento,
      // Nunca armazenar senha em texto plano em produção; aqui é apenas simulação
      senha: novo.senha
    };
    lista.push(admin);
    setAdminsSecundarios(lista);
    localStorage.setItem('adminsSecundarios', JSON.stringify(lista));
    return { success: true };
  };

  return (
    <ContextoAutenticacao.Provider value={{ 
      estaAutenticado, 
      isAuthenticated: estaAutenticado, 
      carregando, 
      isLoading: carregando, 
      usuario, 
      user: usuario, 
      entrar,
      login: entrar, 
      sair,
      logout: sair,
      adminsSecundarios,
      adicionarAdminSecundario,
      ehAdminPrincipal
    }}>
      {children}
    </ContextoAutenticacao.Provider>
  );
};

export const useAutenticacao = () => {
  const contexto = useContext(ContextoAutenticacao);
  if (!contexto) {
    throw new Error('useAutenticacao deve ser usado dentro de um ProvedorAutenticacao');
  }
  return contexto;
};

// Mantendo compatibilidade com nomes em inglês
export const AuthProvider = ProvedorAutenticacao;
export const useAuth = useAutenticacao;

