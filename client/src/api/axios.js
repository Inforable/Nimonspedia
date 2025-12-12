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

// Handle feature disabled errors (403 from feature flags)
const handleFeatureDisabledError = (error) => {
  if (error.response?.status === 403) {
    const errorMessage = error.response?.data?.message || '';
    
    // Check if it's a feature disabled error
    if (errorMessage.includes('tidak tersedia') || 
        errorMessage.includes('checkout') || 
        errorMessage.includes('chat') || 
        errorMessage.includes('auction')) {
      
      // Extract feature name from error message
      let feature = 'unknown';
      if (errorMessage.includes('checkout')) feature = 'checkout_enabled';
      else if (errorMessage.includes('chat')) feature = 'chat_enabled';
      else if (errorMessage.includes('lelang') || errorMessage.includes('auction')) feature = 'auction_enabled';
      
      // Redirect to disabled page
      window.location.href = `/disabled?feature=${feature}`;
    }
  }
  return Promise.reject(error);
};

// Apply to both axios instances
apiPhp.interceptors.response.use(
  (response) => response,
  handleFeatureDisabledError
);

apiNode.interceptors.response.use(
  (response) => response,
  handleFeatureDisabledError
);

export default apiNode;