import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000',
  headers: { 'Content-Type': 'application/json' },
});

// Before each request, attach the JWT token if the user is logged in
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('queueless_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// After each response: turn backend errors into a plain message the pages can show.
// Backend format: { detail: { code, message } }  |  422 validation: { detail: [{ msg }] }
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const data = error.response?.data;
    const detail = data?.detail;
    if (detail && typeof detail === 'object') {
      if (Array.isArray(detail)) {
        data.detail = (detail[0]?.msg || 'Please check the form and try again.').replace(/^Value error, /, '');
      } else {
        data.code = detail.code;
        data.detail = detail.message || 'Something went wrong.';
      }
    }
    return Promise.reject(error);
  },
);

export default api;
