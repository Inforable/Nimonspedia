import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

// Instance untuk Node.js
export const apiNode = axios.create({
  baseURL: API_BASE_URL + '/api/node',
  withCredentials: true,
});

// Alias untuk nodeApi (backward compatibility)
export const nodeApi = apiNode;

// Instance untuk PHP
export const apiPhp = axios.create({
  baseURL: API_BASE_URL + '/api/php',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Add JWT token to Node.js requests (Khusus untuk admin)
apiNode.interceptors.request.use((config) => {
  // Hanya untuk admin, cek admin_token
  const adminToken = localStorage.getItem('admin_token');
  if (adminToken) {
    config.headers.Authorization = `Bearer ${adminToken}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Add JWT token to PHP requests (khusus untuk admin)
apiPhp.interceptors.request.use((config) => {
  const adminToken = localStorage.getItem('admin_token');
  if (adminToken) {
    config.headers.Authorization = `Bearer ${adminToken}`;
  }
  return config;
});

export default apiNode;