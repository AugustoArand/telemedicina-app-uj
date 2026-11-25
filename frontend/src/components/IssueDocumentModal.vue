<script setup lang="ts">
import { ClipboardList, FileText, Pill, Send, Stamp } from 'lucide-vue-next';
import { ref, watch } from 'vue';
import BaseModal from './BaseModal.vue';
import DocumentEditor from './DocumentEditor.vue';
import { api } from '@/api';
import { apiError } from '@/api/http';
import { useToast } from '@/stores/toast';
import type { DocumentType } from '@/types';

const props = defineProps<{ patientId: string; patientName: string; appointmentId?: string; initialType?: DocumentType }>();
const emit = defineEmits<{ close: []; done: [] }>();
const toast = useToast();

const TYPES: { key: DocumentType; label: string; icon: any }[] = [
  { key: 'PRESCRIPTION', label: 'Receita', icon: Pill },
  { key: 'EXAM_REQUEST', label: 'Exames', icon: ClipboardList },
  { key: 'CERTIFICATE', label: 'Atestado', icon: Stamp },
  { key: 'REFERRAL', label: 'Encaminhamento', icon: Send },
  { key: 'REPORT', label: 'Laudo', icon: FileText },
];
const type = ref<DocumentType>(props.initialType ?? 'PRESCRIPTION');
const content = ref<Record<string, any>>({});
const editorKey = ref(0);
const saving = ref(false);

watch(type, () => { content.value = {}; editorKey.value++; });

async function save() {
  saving.value = true;
  try {
    await api.createDocument({ patientId: props.patientId, type: type.value, content: content.value, appointmentId: props.appointmentId });
    toast.success('Documento criado e enviado para pendências de assinatura');
    emit('done');
  } catch (e) {
    toast.error(apiError(e));
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <BaseModal title="Emitir documento" :subtitle="`Paciente: ${patientName}`" width="720px" @close="emit('close')">
    <div class="types">
      <button v-for="t in TYPES" :key="t.key" type="button" class="type" :class="{ on: type === t.key }" @click="type = t.key">
        <component :is="t.icon" :size="18" /><span>{{ t.label }}</span>
      </button>
    </div>
    <DocumentEditor :key="editorKey" v-model="content" :type="type" />
    <template #footer>
      <button class="btn btn-secondary" @click="emit('close')">Cancelar</button>
      <button class="btn btn-primary" :disabled="saving" @click="save">Criar e enviar para assinatura</button>
    </template>
  </BaseModal>
</template>

<style scoped>
.types { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px; margin-bottom: 20px; }
.type { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 12px 6px; border: 1px solid var(--gray-300); border-radius: 10px; background: var(--surface); font-size: 12.5px; font-weight: 500; color: var(--gray-600); }
.type.on { border-color: var(--blue-500); background: var(--blue-25); color: var(--blue-700); box-shadow: 0 0 0 3px var(--blue-50); }
@media (max-width: 600px) { .types { grid-template-columns: repeat(3, 1fr); } }
</style>
