# Projeto Integrado (Frontend + Backend)

Aplicação completa de pedidos integrada ao backend Node/Express. O frontend (Vite + React) consome as APIs REST do backend para login, cadastro, carrinho, pedidos e gestão de endereços.

## Estrutura

```
projetointegradorgeral/
├── backend/              # API Express + Sequelize
├── src/                  # Frontend React
├── .env.example          # Variáveis do frontend
└── backend/.env.example  # Variáveis do backend
```

## Pré‑requisitos

- Node.js LTS
- npm ou yarn
- Banco MySQL configurado conforme `backend/.env.example`

## Configuração

1. **Instale dependências**
   ```bash
   cd projetointegradorgeral
   npm install
   cd backend
   npm install
   ```

2. **Configure variáveis**  
   - Frontend: copie `.env.example` para `.env` e ajuste `VITE_API_BASE_URL` se necessário.  
   - Backend: copie `backend/.env.example` para `backend/.env` e informe dados de banco, `FRONTEND_URLS` e `JWT_SECRET`.

3. **Executar backend**
   ```bash
   cd projetointegradorgeral/backend
   npm run dev
   ```
   A API ficará disponível em `http://localhost:3477` (ou porta definida em `PORT`).

4. **Executar frontend**
   ```bash
   cd projetointegradorgeral
   npm run dev
   ```
   A aplicação consome automaticamente `VITE_API_BASE_URL` para todas as chamadas.

## Fluxo integrado

- Login/Cadastro consomem `/api/cliente/login` e `/api/cliente`.
- O contexto global sincroniza usuário, produtos, carrinho, pedidos e endereços via API, mantendo fallback local para visitantes.
- Checkout cria pedidos reais via `/api/order`, respeitando cookies de sessão JWT.

## Desenvolvimento

- Ajuste a origem permitida pelo backend via `FRONTEND_URLS` (múltiplas URLs separadas por vírgula).  
- Para alterar o endpoint base no frontend atualize `VITE_API_BASE_URL`.  
- Após editar o frontend execute `npm run build` para gerar versão otimizada, se necessário.
