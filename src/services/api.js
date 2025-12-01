const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3477/api';

const normalizePath = (path) => path?.startsWith('/') ? path : `/${path || ''}`;

const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

const buildUrl = (path) => `${API_BASE_URL}${normalizePath(path)}`;

const needsJsonHeader = (body) => body && !(body instanceof FormData);

const parseResponse = async (response) => {
  const contentType = response.headers.get('content-type');
  const payload = contentType && contentType.includes('application/json')
    ? await response.json()
    : null;

  if (!response.ok) {
    const message = payload?.message || payload?.error?.message || response.statusText;
    throw new Error(message || 'Erro ao comunicar com a API');
  }

  if (payload?.success === false) {
    const message = payload?.message || payload?.error?.message;
    throw new Error(message || 'A API retornou uma falha');
  }

  return payload?.dados ?? payload;
};

const request = async (path, options = {}) => {
  const config = {
    method: 'GET',
    credentials: 'include',
    ...options,
  };

  if (needsJsonHeader(config.body)) {
    config.headers = {
      'Content-Type': 'application/json',
      ...config.headers,
    };
    if (typeof config.body !== 'string') {
      config.body = JSON.stringify(config.body);
    }
  }

  const response = await fetch(buildUrl(path), config);
  return parseResponse(response);
};

export const getPublicUrl = (resourcePath = '') => {
  if (!resourcePath) return null;
  if (resourcePath.startsWith('http')) return resourcePath;
  return `${API_ORIGIN}/${resourcePath.replace(/^\//, '')}`;
};

export const api = {
  login: (credentials) => request('/cliente/login', { method: 'POST', body: credentials }),
  register: (payload) => request('/cliente', { method: 'POST', body: payload }),
  fetchProfile: (clienteId) => request(`/cliente/${clienteId}`),
  fetchAddresses: (clienteId) => request(`/cliente/address/${clienteId}`),
  createAddress: (payload) => request('/cliente/address', { method: 'POST', body: payload }),
  deleteAddress: (addressId) => request(`/cliente/address/${addressId}`, { method: 'DELETE' }),
  fetchProducts: () => request('/product'),
  fetchCategories: () => request('/product/category'),
  createProductCategory: (payload) => request('/product/category', { method: 'POST', body: payload }),
  fetchCart: (clienteId) => request(`/cart/${clienteId}`),
  addCartItem: (payload) => request('/cart/item', { method: 'POST', body: payload }),
  updateCartItem: (itemId, payload) => request(`/cart/item/${itemId}`, { method: 'PATCH', body: payload }),
  deleteCartItem: (itemId) => request(`/cart/item/${itemId}`, { method: 'DELETE' }),
  fetchOrders: (clienteId) => request(`/order/item/cliente/${clienteId}`),
  createOrder: (payload) => request('/order', { method: 'POST', body: payload }),
  createProduct: (formData) =>
    request('/product', {
      method: 'POST',
      body: formData,
      headers: {}, // fetch manterá multipart automaticamente
    }),
  updateProduct: (productId, payload) =>
    request(`/product/${productId}`, {
      method: 'PATCH',
      body: payload,
      headers: payload instanceof FormData ? {} : undefined,
    }),
  deleteProduct: (productId) =>
    request(`/product/${productId}`, {
      method: 'DELETE',
    }),
  adminLogin: (credentials) =>
    request('/admin/login', {
      method: 'POST',
      body: credentials,
    }),
  updateCliente: (clienteId, payload) =>
    request(`/cliente/${clienteId}`, {
      method: 'PATCH',
      body: payload,
    }),
};

export default api;

