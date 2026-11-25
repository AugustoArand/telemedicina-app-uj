import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { api } from '@/api';
import type { User } from '@/types';

export const useAuth = defineStore('auth', () => {
  const token = ref<string | null>(localStorage.getItem('ht_token'));
  const user = ref<User | null>(JSON.parse(localStorage.getItem('ht_user') || 'null'));

  const isAuthenticated = computed(() => !!token.value);
  const isDoctor = computed(() => user.value?.role === 'DOCTOR');
  const homePath = computed(() => (isDoctor.value ? '/medico' : '/paciente'));

  function setSession(t: string, u: User) {
    token.value = t;
    user.value = u;
    localStorage.setItem('ht_token', t);
    localStorage.setItem('ht_user', JSON.stringify(u));
  }

  function setUser(u: User) {
    user.value = u;
    localStorage.setItem('ht_user', JSON.stringify(u));
  }

  async function login(email: string, password: string) {
    const res = await api.login(email, password);
    setSession(res.accessToken, res.user);
  }

  async function register(payload: Record<string, unknown>) {
    const res = await api.register(payload);
    setSession(res.accessToken, res.user);
  }

  async function refresh() {
    if (token.value) setUser(await api.me());
  }

  function logout() {
    token.value = null;
    user.value = null;
    localStorage.removeItem('ht_token');
    localStorage.removeItem('ht_user');
  }

  return { token, user, isAuthenticated, isDoctor, homePath, login, register, refresh, logout, setUser };
});
