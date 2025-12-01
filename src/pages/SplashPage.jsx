import React from 'react';
import { useNavigate } from 'react-router-dom';
import logo from '../assets/ChatGPT_Image_21_de_nov._de_2025__16_26_58-removebg-preview.png';

function SplashPage() {
  const navigate = useNavigate();

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100vh',
      backgroundColor: '#121223',
      padding: '40px 24px',
      textAlign: 'center'
    }}>
      <img src={logo} alt="Logo" style={{ width: '110px', height: '110px' }} />
      <h1 style={{ color: 'white', marginTop: '20px', fontWeight: '800', fontSize: '32px' }}>
        Food Delivery
      </h1>
      <p style={{ color: 'rgba(255,255,255,0.7)', marginTop: '8px' }}>
        Peça comida incrível em poucos toques
      </p>

      <div style={{ width: '100%', marginTop: '40px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
        <button
          onClick={() => navigate('/login')}
          style={{
            padding: '16px',
            borderRadius: '14px',
            border: 'none',
            fontSize: '16px',
            fontWeight: 700,
            backgroundColor: '#FF7622',
            color: 'white',
            cursor: 'pointer'
          }}
        >
          Entrar
        </button>
        <button
          onClick={() => navigate('/register')}
          style={{
            padding: '16px',
            borderRadius: '14px',
            border: '1px solid rgba(255,255,255,0.4)',
            fontSize: '16px',
            fontWeight: 700,
            backgroundColor: 'transparent',
            color: 'white',
            cursor: 'pointer'
          }}
        >
          Criar conta
        </button>
      </div>
    </div>
  );
}

export default SplashPage;
