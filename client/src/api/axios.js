import axios from 'axios';

// Instance untuk Node.js
export const apiNode = axios.create({
  baseURL: 'http://localhost:8080/api/node',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Add auth token to Node.js requests
apiNode.interceptors.request.use((config) => {
  const token = localStorage.getItem('admin_token');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
}, (error) => {
  return Promise.reject(error);
});

// Handle 401 responses for admin token
apiNode.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const hasAdminToken = localStorage.getItem('admin_token');
      if (hasAdminToken) {
        localStorage.removeItem('admin_token');
        // Redirect to admin login if on admin page
        if (window.location.pathname.startsWith('/admin')) {
          window.location.href = '/admin/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

// Instance untuk PHP
export const apiPhp = axios.create({
  baseURL: 'http://localhost:8080',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Send cookies with requests
  withCredentials: true,
});

export default apiNode;