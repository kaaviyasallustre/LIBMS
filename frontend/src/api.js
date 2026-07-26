import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
});

// Add a request interceptor to append user ID if needed for mock auth
api.interceptors.request.use((config) => {
  const user = JSON.parse(localStorage.getItem('user'));
  if (user) {
    config.headers['X-User-Id'] = user.id;
    config.headers['X-User-Role'] = user.role;
  }
  return config;
});

export default api;
