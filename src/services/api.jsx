import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:8080',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token to every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle responses globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;

    // ONLY logout on 401 (token expired / not authenticated)
    // Do NOT logout on 403 (forbidden - wrong role) or 404 (not found)
    if (status === 401) {
      const url = error.config?.url || '';
      const isTrackingCall = url.includes('/api/delivery/track/');
      const isOrderCall = url.includes('/api/orders/number/');

      if (!isTrackingCall && !isOrderCall) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    }

    // Attach a readable message to the error for easy access in catch blocks
    // ErrorResponse DTO has: { timestamp, status, error, message }
    if (error.response?.data?.message) {
      error.userMessage = error.response.data.message;
    } else if (typeof error.response?.data === 'string') {
      error.userMessage = error.response.data;
    } else {
      error.userMessage = null;
    }

    return Promise.reject(error);
  }
);

export default api;

