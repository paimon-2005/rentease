import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('rentease_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthAttempt = url.includes('/auth/login') || url.includes('/auth/register');

    if (status === 401 && !isAuthAttempt) {
      localStorage.removeItem('rentease_token');
      localStorage.removeItem('rentease_user');
      window.dispatchEvent(new Event('rentease:logout'));
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data;
  if (data?.errors?.length) return data.errors[0].message || data.message || fallback;
  if (data?.message) return data.message;
  if (error?.code === 'ECONNABORTED') return 'The request took too long. Please try again.';
  if (error?.message === 'Network Error') return 'Cannot reach the server. Check that the API is running.';
  return fallback;
}

export default api;
