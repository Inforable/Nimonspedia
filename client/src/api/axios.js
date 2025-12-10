import axios from 'axios';

// Instance untuk Node.js
// BUYER & SELLER: Menggunakan PHP session cookies (withCredentials: true)
// Session cookies otomatis dikirim dengan setiap request
export const apiNode = axios.create({
  baseURL: 'http://localhost:8080/api/node',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // PENTING: Untuk mengirim session cookies
  withCredentials: true,
});

// Alias untuk nodeApi (backward compatibility)
export const nodeApi = apiNode;

// Instance untuk PHP
export const apiPhp = axios.create({
  baseURL: 'http://localhost:8080/api/php',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // PENTING: Untuk mengirim session cookies
});

// ADMIN ONLY: Add JWT token to requests (jika ada admin_token di localStorage)
apiNode.interceptors.request.use((config) => {
  // Hanya untuk admin, cek admin_token
  const adminToken = localStorage.getItem('admin_token');

  if (adminToken) {
    config.headers.Authorization = `Bearer ${adminToken}`;
  }
  // Untuk buyer/seller, session cookies sudah otomatis dikirim via withCredentials

  return config;
}, (error) => {
  return Promise.reject(error);
});

// ADMIN ONLY: Add JWT token to PHP requests
apiPhp.interceptors.request.use((config) => {
  const adminToken = localStorage.getItem('admin_token');

  if (adminToken) {
    config.headers.Authorization = `Bearer ${adminToken}`;
  }
  // Untuk buyer/seller, session cookies sudah otomatis dikirim via withCredentials

  return config;
});

export default apiNode;