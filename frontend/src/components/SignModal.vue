<script setup lang="ts">
import { ShieldCheck } from 'lucide-vue-next';
import { nextTick, onMounted, ref } from 'vue';
import BaseModal from './BaseModal.vue';
import { api } from '@/api';
import { apiError } from '@/api/http';
import { useToast } from '@/stores/toast';

const props = defineProps<{ ids: string[] }>();
const emit = defineEmits<{ close: []; signed: [count: number] }>();
const toast = useToast();

const digits = ref<string[]>(Array(6).fill(''));
const inputs = ref<HTMLInputElement[]>([]);
const loading = ref(false);
const error = ref('');

onMounted(() => nextTick(() => inputs.value[0]?.focus()));

function onInput(i: number, e: Event) {
  const v = (e.target as HTMLInputElement).value.replace(/\D/g, '');
  if (v.length > 1) {
    // colar o PIN inteiro
    v.slice(0, 6).split('').forEach((c, k) => (digits.value[k] = c));
    inputs.value[Math.min(v.length, 5)]?.focus();
    return;
  }
  digits.value[i] = v;
  if (v && i < 5) inputs.value[i + 1]?.focus();
}

function onKeydown(i: number, e: KeyboardEvent) {
  if (e.key === 'Backspace' && !digits.value[i] && i > 0) inputs.value[i - 1]?.focus();
  if (e.key === 'Enter') submit();
}

async function submit() {
  const pin = digits.value.join('');
  if (pin.length !== 6) return (error.value = 'Digite os 6 dígitos do PIN');
  loading.value = true;
  error.value = '';
  try {
    const res = await api.signDocuments(props.ids, pin);
    toast.success(`${res.signed} documento(s) assinado(s) digitalmente`);
    emit('signed', res.signed);
  } catch (e) {
    error.value = apiError(e);
    digits.value = Array(6).fill('');
    inputs.value[0]?.focus();
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <BaseModal title="Assinatura digital" :subtitle="`${ids.length} documento(s) selecionado(s)`" width="420px" @close="emit('close')">
    <div class="stack" style="align-items: center; text-align: center">
      <div class="seal"><ShieldCheck :size="26" /></div>
      <p class="muted small">Digite o PIN do seu certificado digital para assinar. A assinatura gera um código de validação e um hash SHA-256 para cada documento.</p>
      <div class="pin">
        <input
          v-for="(_, i) in digits" :key="i" ref="inputs" :value="digits[i]" inputmode="numeric"
          maxlength="6" type="password" autocomplete="off" class="input" :aria-label="`Dígito ${i + 1}`"
          @input="onInput(i, $event)" @keydown="onKeydown(i, $event)"
        />
      </div>
      <p v-if="error" class="form-error" style="width: 100%">{{ error }}</p>
    </div>
    <template #footer>
      <button class="btn btn-secondary" @click="emit('close')">Cancelar</button>
      <button class="btn btn-primary" :disabled="loading" @click="submit">
        <ShieldCheck /> {{ loading ? 'Assinando…' : 'Assinar' }}
      </button>
    </template>
  </BaseModal>
</template>

<style scoped>
.seal { width: 56px; height: 56px; border-radius: 50%; display: grid; place-items: center; background: var(--blue-50); color: var(--blue-600); }
.pin { display: flex; gap: 8px; margin-top: 8px; }
.pin .input { width: 44px; height: 50px; padding: 0; text-align: center; font-size: 20px; font-weight: 600; }
</style>
