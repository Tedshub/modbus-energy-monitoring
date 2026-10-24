import axios from 'axios';
window.axios = axios;

// Konfigurasi terpusat Base URL
window.axios.defaults.baseURL = import.meta.env.VITE_API_BASE_URL || window.location.origin;
window.axios.defaults.headers.common['X-Requested-With'] = 'XMLHttpRequest';
