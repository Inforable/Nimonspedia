import axios from 'axios';

// Instance untuk Node.js
export const apiNode = axios.create({
  baseURL: 'http://localhost:8080/api/node',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Important for session cookies
});

// Alias untuk nodeApi (backward compatibility)
export const nodeApi = apiNode;

// Instance untuk PHP
export const apiPhp = axios.create({
  baseURL: 'http://localhost:8080/api/php',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Function to fetch JWT token from PHP session
export async function fetchJWTToken() {
  try {
    const response = await axios.get('http://localhost:8080/api/auth/jwt-token', {
      withCredentials: true // Send session cookies
    });

    if (response.data.success && response.data.data.token) {
      localStorage.setItem('jwt_token', response.data.data.token);
      localStorage.setItem('user_data', JSON.stringify(response.data.data.user));

      // Dispatch custom event for same-tab detection
      window.dispatchEvent(new CustomEvent('userDataChanged', {
        detail: { user: response.data.data.user }
      }));

      return response.data.data.token;
    }
  } catch (error) {
    console.error('Failed to fetch JWT token:', error);
    // Clear any stale tokens
    localStorage.removeItem('jwt_token');
    localStorage.removeItem('user_data');

    // Dispatch custom event for logout detection
    window.dispatchEvent(new CustomEvent('userDataChanged', {
      detail: { user: null }
    }));

    return null;
  }
}

// Add auth token to Node.js requests
apiNode.interceptors.request.use(async (config) => {
  // Try to get token from localStorage
  let token = localStorage.getItem('jwt_token') || localStorage.getItem('admin_token');

  // If no token, try to fetch from PHP session
  if (!token) {
    token = await fetchJWTToken();
  }

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
}, (error) => {
  return Promise.reject(error);
});

// Handle 401 responses - token might be expired
apiNode.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // If 401 and haven't retried yet
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      // Try to refresh token
      const newToken = await fetchJWTToken();

      if (newToken) {
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return apiNode(originalRequest);
      }
    }

    return Promise.reject(error);
  }
);

// Add auth token to PHP requests
apiPhp.interceptors.request.use((config) => {
  const token = localStorage.getItem('admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default apiNode;