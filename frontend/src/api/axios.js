import axios from 'axios';

const AUTH_EXEMPT_PATHS = [
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
];

export function shouldRedirectToLoginOnUnauthorized(pathname = '') {
  if (!pathname || pathname === '/') return false;
  return !AUTH_EXEMPT_PATHS.some((path) => pathname.includes(path));
}

const api = axios.create({
  baseURL: import.meta.env?.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token to every request if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// On 401, clear auth and redirect to login for protected routes
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // Skip redirect on public auth, verification, and password recovery routes
      if (shouldRedirectToLoginOnUnauthorized(window.location.pathname)) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
