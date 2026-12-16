import axios from 'axios';

const BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
export const UNAUTHORIZED_EVENT = 'queueless:unauthorized';

const AUTH_EXEMPT_PATHS = ['/auth/login', '/auth/register', '/auth/google'];

export function shouldUseMocks(env = import.meta.env) {
  if (env.VITE_USE_MOCKS === 'true') return true;
  if (env.VITE_USE_MOCKS === 'false') return false;
  if (env.MODE === 'test') return true;
  return !env.VITE_API_URL;
}

export function getGoogleClientId(env = import.meta.env) {
  const value = (env.VITE_GOOGLE_CLIENT_ID || '').trim();
  if (
    !value ||
    value === 'demo-client-id' ||
    value.startsWith('your-google-oauth-client-id')
  ) {
    return '';
  }
  return value;
}

export function getErrorMessage(
  error,
  fallback = 'Something went wrong. Please try again.'
) {
  if (!error) return fallback;

  const detail = error.response?.data?.detail;

  // Standard FastAPI string error: { "detail": "Invalid credentials" }
  if (typeof detail === 'string' && detail.trim()) {
    return detail;
  }

  // Structured FastAPI object error: { "detail": { "code": "...", "message": "..." } }
  if (detail && typeof detail === 'object' && !Array.isArray(detail)) {
    if (typeof detail.message === 'string' && detail.message.trim()) {
      return detail.message;
    }
    return 'Something went wrong.';
  }

  // FastAPI / Pydantic 422 validation error: { "detail": [{ "msg": "..." }] }
  if (Array.isArray(detail)) {
    if (detail.length === 0 || (detail.length === 1 && !detail[0]?.msg)) {
      return 'Please check the form and try again.';
    }
    return detail
      .map((item) =>
        item?.msg ? item.msg.replace(/^Value error, /, '') : 'Validation error'
      )
      .join(', ');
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
    const isAuthEndpoint = AUTH_EXEMPT_PATHS.some((path) =>
      requestUrl.includes(path)
    );

    if (status === 401 && !isAuthEndpoint) {
      localStorage.removeItem('queueless_token');
      localStorage.removeItem('queueless_user');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
      }
    }

    const rawDetail = error.response?.data?.detail;
    const message = getErrorMessage(error);
    error.userMessage = message;

    if (error.response) {
      const nextData =
        typeof error.response.data === 'object' && error.response.data !== null
          ? { ...error.response.data }
          : {};

      if (
        rawDetail &&
        typeof rawDetail === 'object' &&
        !Array.isArray(rawDetail) &&
        rawDetail.code
      ) {
        nextData.code = rawDetail.code;
      }

      nextData.detail = message;
      error.response.data = nextData;
    }

    return Promise.reject(error);
  }
);

export default api;
