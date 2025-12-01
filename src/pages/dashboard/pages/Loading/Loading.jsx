import React from 'react';
import './Loading.css';
import logo from '../../../../assets/ChatGPT_Image_21_de_nov._de_2025__16_26_58-removebg-preview.png';

function Loading() {
  return (
    <div className="conteiner-carregamento">
      <div className="conteudo-carregamento">
        <div className="logo-carregamento">
          <img 
            src={logo}
            alt="Logo"
            className="imagem-logo"
          />
        </div>
        <div className="texto-carregamento">
          <p>Bem-vindo</p>
          <p className="subtitulo-carregamento">Foodtruck do Sr. Elpidio</p>
        </div>
      </div>
    </div>
  );
}

export default Loading;

