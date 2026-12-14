import axios from 'axios';

const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').trim();
const API_BASE_URL = rawBaseUrl
  ? rawBaseUrl.replace(/\/+$/, '')
  : import.meta.env.DEV
    ? 'http://localhost:5000/api'
    : '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('rawiswar_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem('rawiswar_token')) {
      const requestUrl = error.config?.url || '';
      if (!requestUrl.includes('/auth/login') && !requestUrl.includes('/admin/login')) {
        localStorage.removeItem('rawiswar_token');
      }
    }
    return Promise.reject(error);
  }
);

export function extractErrorMessage(err, fallback = 'An unexpected error occurred.') {
  if (err?.response?.data?.errors?.length) {
    return err.response.data.errors.map((e) => e.message).join(' ');
  }
  if (!err?.response) {
    return `Unable to reach the RAW IS WAR API server (${API_BASE_URL}). Verify the backend is deployed and VITE_API_BASE_URL is configured.`;
  }
  return err?.response?.data?.message || err?.message || fallback;
}

export default api;
