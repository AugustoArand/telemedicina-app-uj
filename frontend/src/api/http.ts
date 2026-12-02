import axios from 'axios';

export const http = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });

http.interceptors.request.use((config) => {
  const token = localStorage.getItem('ht_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

http.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401 && !error.config.url?.startsWith('/auth/')) {
      localStorage.removeItem('ht_token');
      localStorage.removeItem('ht_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  },
);

/** Extrai uma mensagem legível de um erro da API. */
export function apiError(err: unknown, fallback = 'Algo deu errado. Tente novamente.'): string {
  const msg = (err as any)?.response?.data?.message;
  if (Array.isArray(msg)) return msg[0];
  return msg || fallback;
}
