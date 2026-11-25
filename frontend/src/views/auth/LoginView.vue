<script setup lang="ts">
import { Lock, Mail } from 'lucide-vue-next';
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { apiError } from '@/api/http';
import AuthLayout from '@/layouts/AuthLayout.vue';
import { useAuth } from '@/stores/auth';

const auth = useAuth();
const router = useRouter();
const route = useRoute();

const email = ref('');
const password = ref('');
const loading = ref(false);
const error = ref('');

async function submit() {
  loading.value = true;
  error.value = '';
  try {
    await auth.login(email.value, password.value);
    router.push((route.query.redirect as string) || auth.homePath);
  } catch (e) {
    error.value = apiError(e, 'Não foi possível entrar');
  } finally {
    loading.value = false;
  }
}

function demo(kind: 'medico' | 'paciente') {
  email.value = `${kind}@healthtech.dev`;
  password.value = 'senha123';
  submit();
}
</script>

<template>
  <AuthLayout>
    <h1>Entrar</h1>
    <p class="muted mt-1">Acesse sua conta para continuar.</p>

    <form class="stack mt-4" @submit.prevent="submit">
      <div class="field">
        <label for="email">E-mail</label>
        <div class="input-icon"><Mail /><input id="email" v-model="email" type="email" class="input" placeholder="voce@email.com" required autocomplete="email" /></div>
      </div>
      <div class="field">
        <div class="row-between"><label for="pw" class="label">Senha</label><a href="#" class="small" @click.prevent>Esqueci minha senha</a></div>
        <div class="input-icon"><Lock /><input id="pw" v-model="password" type="password" class="input" placeholder="••••••••" required autocomplete="current-password" /></div>
      </div>
      <p v-if="error" class="form-error">{{ error }}</p>
      <button class="btn btn-primary btn-lg btn-block mt-2" :disabled="loading">{{ loading ? 'Entrando…' : 'Entrar' }}</button>
    </form>

    <p class="muted mt-4" style="text-align: center">Não tem conta? <RouterLink to="/cadastro">Cadastre-se</RouterLink></p>

    <div class="demo mt-4">
      <p class="small muted">Acesso rápido (dados de demonstração)</p>
      <div class="grid-2 mt-2">
        <button class="btn btn-secondary" type="button" @click="demo('paciente')">Entrar como paciente</button>
        <button class="btn btn-secondary" type="button" @click="demo('medico')">Entrar como médico</button>
      </div>
    </div>
  </AuthLayout>
</template>

<style scoped>
.demo { padding: 16px; border-radius: var(--radius); background: var(--gray-50); border: 1px dashed var(--gray-300); }
</style>
