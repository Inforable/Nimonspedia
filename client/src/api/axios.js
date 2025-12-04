import axios from 'axios';

// Instance untuk Node.js
export const apiNode = axios.create({
  baseURL: 'http://localhost:8080/api/node',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Instance untuk PHP
export const apiPhp = axios.create({
  baseURL: 'http://localhost:8080/api/php',
  headers: {
    'Content-Type': 'application/json',
  },
});

apiNode.interceptors.request.use((config) => {
  const token = localStorage.getItem('admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default apiNode;