<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import BaseModal from './BaseModal.vue';
import { api } from '@/api';
import { apiError } from '@/api/http';
import { useToast } from '@/stores/toast';
import type { DocumentType, User } from '@/types';
import { documentType } from '@/utils/format';

const props = defineProps<{ type?: DocumentType }>();
const emit = defineEmits<{ close: []; done: [] }>();
const toast = useToast();

const doctors = ref<User[]>([]);
const form = ref({ doctorId: '', type: props.type ?? ('PRESCRIPTION' as DocumentType), requestNote: '' });
const loading = ref(false);
const error = ref('');

/** Só é possível solicitar a médicos com quem o paciente já se consultou. */
onMounted(async () => {
  const appts = await api.appointments();
  const map = new Map<string, User>();
  appts.filter((a) => a.status !== 'CANCELED').forEach((a) => map.set(a.doctor.id, a.doctor));
  doctors.value = [...map.values()];
  if (doctors.value.length === 1) form.value.doctorId = doctors.value[0].id;
});

const placeholder = computed(() =>
  form.value.type === 'PRESCRIPTION'
    ? 'Ex.: Preciso renovar a receita de Losartana 50mg, que vence na próxima semana.'
    : 'Descreva brevemente o que você precisa.',
);

async function submit() {
  if (!form.value.doctorId) return (error.value = 'Selecione o médico');
  if (!form.value.requestNote.trim()) return (error.value = 'Descreva sua solicitação');
  loading.value = true;
  try {
    await api.requestDocument(form.value);
    toast.success('Solicitação enviada ao médico');
    emit('done');
  } catch (e) {
    error.value = apiError(e);
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <BaseModal title="Nova solicitação" subtitle="O médico avaliará e, se aprovado, assinará digitalmente o documento." @close="emit('close')">
    <div class="stack">
      <div class="field">
        <label>Tipo de documento</label>
        <select v-model="form.type" class="select">
          <option v-for="(label, k) in documentType" :key="k" :value="k">{{ label }}</option>
        </select>
      </div>
      <div class="field">
        <label>Médico</label>
        <select v-model="form.doctorId" class="select">
          <option value="" disabled>Selecione</option>
          <option v-for="d in doctors" :key="d.id" :value="d.id">{{ d.name }} — {{ d.specialty }}</option>
        </select>
        <span class="hint">Apenas médicos com quem você já se consultou.</span>
      </div>
      <div class="field"><label>Mensagem</label><textarea v-model="form.requestNote" class="textarea" rows="4" :placeholder="placeholder" /></div>
      <p v-if="error" class="form-error">{{ error }}</p>
    </div>
    <template #footer>
      <button class="btn btn-secondary" @click="emit('close')">Cancelar</button>
      <button class="btn btn-primary" :disabled="loading" @click="submit">Enviar solicitação</button>
    </template>
  </BaseModal>
</template>
