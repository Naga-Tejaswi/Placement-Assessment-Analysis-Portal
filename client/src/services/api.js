import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL;
const API_ORIGIN = import.meta.env.VITE_API_ORIGIN;

const baseURL = API_URL
  ? `${API_URL.replace(/\/$/, '')}/api`
  : API_ORIGIN
  ? `${API_ORIGIN.replace(/\/$/, '')}/api`
  : import.meta.env.DEV
  ? 'http://localhost:5000/api'
  : '/api';

const api = axios.create({
  baseURL,
});

// Request interceptor to add token and content-type handling
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    } else {
      config.headers['Content-Type'] = 'application/json';
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
