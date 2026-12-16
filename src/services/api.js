import axios from 'axios';

const BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export function shouldUseMocks(env = import.meta.env) {
  if (env.VITE_USE_MOCKS === 'true') return true;
  if (env.VITE_USE_MOCKS === 'false') return false;
  if (env.MODE === 'test') return true;
  return !env.VITE_API_URL;
}

export function getErrorMessage(
  error,
  fallback = 'Something went wrong. Please try again.'
) {
  if (!error) return fallback;

  const detail = error.response?.data?.detail;

  // Standard FastAPI error: { "detail": "Invalid credentials" }
  if (typeof detail === 'string' && detail.trim()) {
    return detail;
  }

  // FastAPI / Pydantic 422 validation error: { "detail": [{ "msg": "..." }] }
  if (Array.isArray(detail) && detail.length > 0) {
    return detail.map((item) => item?.msg || 'Validation error').join(', ');
  }

  // Backend offline or CORS/network failure
  if (!error.response) {
    return 'Cannot reach the server. Check your connection or API URL.';
  }

  const status = error.response.status;
  if (status === 401) return 'Session expired. Please log in again.';
  if (status === 403) return 'You do not have permission to perform this action.';
  if (status === 404) return 'The requested resource was not found.';
  if (status >= 500) return 'Server error. Please try again shortly.';

  return error.message || fallback;
}

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT Bearer token to every outgoing request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('queueless_token');
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Normalize FastAPI errors and clear expired tokens on 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';

    if (status === 401 && !requestUrl.includes('/auth/login')) {
      localStorage.removeItem('queueless_token');
      localStorage.removeItem('queueless_user');
    }

    const message = getErrorMessage(error);
    error.userMessage = message;

    if (error.response) {
      error.response.data = {
        ...(typeof error.response.data === 'object' && error.response.data !== null
          ? error.response.data
          : {}),
        detail: message,
      };
    }

    return Promise.reject(error);
  }
);

export default api;
