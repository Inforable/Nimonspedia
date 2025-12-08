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
  baseURL: 'http://localhost:8080',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Send cookies with requests
});

apiNode.interceptors.request.use((config) => {
  const token = localStorage.getItem('admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default apiNode;