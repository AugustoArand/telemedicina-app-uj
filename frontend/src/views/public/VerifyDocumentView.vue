<script setup lang="ts">
import { BadgeCheck, Search, ShieldAlert, Stethoscope } from 'lucide-vue-next';
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '@/api';
import { apiError } from '@/api/http';
import { documentType, fmtDateTime, fmtDate } from '@/utils/format';

const route = useRoute();
const router = useRouter();
const code = ref((route.params.code as string) || '');
const result = ref<any>(null);
const error = ref('');
const loading = ref(false);

async function verify() {
  if (!code.value.trim()) return;
  loading.value = true;
  error.value = '';
  result.value = null;
  router.replace(`/verificar/${code.value.trim().toUpperCase()}`);
  try {
    result.value = await api.verifyDocument(code.value.trim());
  } catch (e) {
    error.value = apiError(e);
  } finally {
    loading.value = false;
  }
}
onMounted(() => code.value && verify());
</script>

<template>
  <div class="verify">
    <div class="box">
      <div class="brand"><div class="logo"><Stethoscope :size="16" /></div><strong>HealthTech</strong></div>
      <h1>Verificar documento</h1>
      <p class="muted mt-1">Confira a autenticidade de receitas, atestados e pedidos de exame emitidos na plataforma.</p>
      <form class="row mt-4" @submit.prevent="verify">
        <div class="input-icon grow"><Search /><input v-model="code" class="input mono" placeholder="Código de validação" style="text-transform: uppercase" /></div>
        <button class="btn btn-primary" :disabled="loading">Verificar</button>
      </form>

      <div v-if="result" class="card result mt-4">
        <div class="row" :class="result.valid ? 'ok' : 'warn'">
          <component :is="result.valid ? BadgeCheck : ShieldAlert" :size="22" />
          <strong>{{ result.valid ? 'Documento autêntico e válido' : 'Documento autêntico, porém vencido' }}</strong>
        </div>
        <dl class="kv mt-3">
          <dt>Tipo</dt><dd>{{ documentType[result.type as keyof typeof documentType] }}</dd>
          <dt>Paciente</dt><dd>{{ result.patientInitials }}</dd>
          <dt>Médico</dt><dd>{{ result.doctor.name }} · CRM {{ result.doctor.crm }}/{{ result.doctor.crmUf }}</dd>
          <dt>Assinado em</dt><dd>{{ fmtDateTime(result.signedAt) }}</dd>
          <dt v-if="result.validUntil">Válido até</dt><dd v-if="result.validUntil">{{ fmtDate(result.validUntil) }}</dd>
          <dt>Hash</dt><dd class="mono" style="word-break: break-all">{{ result.signatureHash }}</dd>
        </dl>
      </div>
      <p v-if="error" class="form-error mt-4">{{ error }}</p>
      <p class="muted small mt-4"><RouterLink to="/login">Voltar ao login</RouterLink></p>
    </div>
  </div>
</template>

<style scoped>
.verify { min-height: 100vh; display: grid; place-items: start center; padding: 72px 20px; }
.box { width: 100%; max-width: 560px; }
.brand { display: flex; align-items: center; gap: 8px; margin-bottom: 28px; }
.logo { width: 28px; height: 28px; border-radius: 8px; display: grid; place-items: center; background: var(--blue-600); color: #fff; }
.result { padding: 20px; }
.ok { color: var(--green-600); }
.warn { color: var(--amber-600); }
</style>
