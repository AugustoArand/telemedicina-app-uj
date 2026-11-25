<script setup lang="ts">
import { FileSignature, Inbox, PenLine, X } from 'lucide-vue-next';
import { computed, onMounted, ref } from 'vue';
import { api } from '@/api';
import { apiError } from '@/api/http';
import BaseModal from '@/components/BaseModal.vue';
import DocumentEditor from '@/components/DocumentEditor.vue';
import EmptyState from '@/components/EmptyState.vue';
import PageHeader from '@/components/PageHeader.vue';
import SignModal from '@/components/SignModal.vue';
import { useToast } from '@/stores/toast';
import type { MedicalDocument } from '@/types';
import { documentType, fmtDate, initials } from '@/utils/format';

const toast = useToast();
const docs = ref<MedicalDocument[]>([]);
const tab = ref<'pending' | 'requests'>('pending');
const selected = ref<Set<string>>(new Set());
const signing = ref<string[] | null>(null);
const editing = ref<MedicalDocument | null>(null);
const draft = ref<Record<string, any>>({});
const rejecting = ref<MedicalDocument | null>(null);
const reason = ref('');

const pending = computed(() => docs.value.filter((d) => d.status === 'PENDING_SIGNATURE'));
const requests = computed(() => docs.value.filter((d) => d.status === 'REQUESTED'));
const allSelected = computed(() => pending.value.length > 0 && pending.value.every((d) => selected.value.has(d.id)));

async function load() {
  const [a, b] = await Promise.all([api.documents({ status: 'PENDING_SIGNATURE' }), api.documents({ status: 'REQUESTED' })]);
  docs.value = [...a, ...b];
  selected.value = new Set([...selected.value].filter((id) => a.some((d) => d.id === id)));
}
onMounted(load);

function toggle(id: string) {
  const s = new Set(selected.value);
  s.has(id) ? s.delete(id) : s.add(id);
  selected.value = s;
}
const toggleAll = () => (selected.value = allSelected.value ? new Set() : new Set(pending.value.map((d) => d.id)));

function openEditor(d: MedicalDocument) {
  editing.value = d;
  draft.value = JSON.parse(JSON.stringify(d.content ?? {}));
}
async function saveDraft() {
  try {
    await api.updateDocument(editing.value!.id, { content: draft.value });
    toast.success(editing.value!.status === 'REQUESTED' ? 'Documento redigido — pronto para assinar' : 'Documento atualizado');
    editing.value = null;
    tab.value = 'pending';
    load();
  } catch (e) {
    toast.error(apiError(e));
  }
}
async function reject() {
  if (!reason.value.trim()) return toast.error('Informe o motivo');
  try {
    await api.rejectDocument(rejecting.value!.id, reason.value);
    toast.info('Solicitação recusada');
    rejecting.value = null;
    reason.value = '';
    load();
  } catch (e) {
    toast.error(apiError(e));
  }
}
const summary = (d: MedicalDocument) => {
  const c = d.content ?? {};
  if (d.type === 'PRESCRIPTION') return (c.items ?? []).map((i: any) => i.medication).join(', ');
  if (d.type === 'EXAM_REQUEST') return (c.exams ?? []).join(', ');
  if (d.type === 'CERTIFICATE') return `${c.days} dia(s) de afastamento`;
  return c.text;
};
</script>

<template>
  <div class="page">
    <PageHeader title="Pendências de assinatura" subtitle="Revise e assine digitalmente receitas, atestados e pedidos de exame.">
      <button class="btn btn-primary" :disabled="!selected.size" @click="signing = [...selected]"><FileSignature /> Assinar selecionados ({{ selected.size }})</button>
    </PageHeader>

    <div class="card">
      <div class="tabs" style="padding: 0 12px">
        <button :class="{ active: tab === 'pending' }" @click="tab = 'pending'">Aguardando assinatura <span class="count">{{ pending.length }}</span></button>
        <button :class="{ active: tab === 'requests' }" @click="tab = 'requests'">Solicitações de pacientes <span class="count">{{ requests.length }}</span></button>
      </div>

      <template v-if="tab === 'pending'">
        <div v-if="pending.length" class="table-wrap">
          <table class="table">
            <thead><tr><th style="width: 40px"><input type="checkbox" class="checkbox" :checked="allSelected" aria-label="Selecionar todos" @change="toggleAll" /></th><th>Documento</th><th>Paciente</th><th>Conteúdo</th><th>Criado em</th><th /></tr></thead>
            <tbody>
              <tr v-for="d in pending" :key="d.id">
                <td><input type="checkbox" class="checkbox" :checked="selected.has(d.id)" :aria-label="`Selecionar ${d.title}`" @change="toggle(d.id)" /></td>
                <td><span class="badge badge-blue plain">{{ documentType[d.type] }}</span></td>
                <td><div class="row" style="gap: 8px"><div class="avatar avatar-sm">{{ initials(d.patient.name) }}</div>{{ d.patient.name }}</div></td>
                <td class="muted" style="max-width: 320px"><div class="truncate">{{ summary(d) }}</div></td>
                <td class="muted">{{ fmtDate(d.createdAt) }}</td>
                <td>
                  <div class="row" style="gap: 6px; justify-content: flex-end">
                    <button class="btn btn-ghost btn-sm" @click="openEditor(d)"><PenLine /> Revisar</button>
                    <button class="btn btn-soft btn-sm" @click="signing = [d.id]">Assinar</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <EmptyState v-else :icon="Inbox" title="Nenhuma pendência" text="Todos os seus documentos estão assinados." />
      </template>

      <template v-else>
        <div v-if="requests.length" class="list">
          <div v-for="d in requests" :key="d.id" class="list-item" style="align-items: flex-start">
            <div class="avatar">{{ initials(d.patient.name) }}</div>
            <div class="grow">
              <div class="row" style="gap: 8px"><strong>{{ d.patient.name }}</strong><span class="badge badge-blue plain">{{ documentType[d.type] }}</span></div>
              <p class="request-note">“{{ d.requestNote }}”</p>
              <p class="muted small">Solicitado em {{ fmtDate(d.createdAt) }}</p>
            </div>
            <div class="row" style="gap: 6px">
              <button class="btn btn-danger btn-sm" @click="rejecting = d"><X /> Recusar</button>
              <button class="btn btn-primary btn-sm" @click="openEditor(d)"><PenLine /> Redigir</button>
            </div>
          </div>
        </div>
        <EmptyState v-else :icon="Inbox" title="Sem solicitações" text="Pedidos de renovação de receita e atestados aparecerão aqui." />
      </template>
    </div>

    <BaseModal v-if="editing" :title="documentType[editing.type]" :subtitle="`Paciente: ${editing.patient.name}`" width="680px" @close="editing = null">
      <p v-if="editing.requestNote" class="request-note" style="margin-top: 0; margin-bottom: 16px">Solicitação: “{{ editing.requestNote }}”</p>
      <DocumentEditor v-model="draft" :type="editing.type" />
      <template #footer>
        <button class="btn btn-secondary" @click="editing = null">Cancelar</button>
        <button class="btn btn-primary" @click="saveDraft">Salvar e enviar para assinatura</button>
      </template>
    </BaseModal>

    <BaseModal v-if="rejecting" title="Recusar solicitação" :subtitle="rejecting.patient.name" @close="rejecting = null">
      <div class="field"><label>Motivo (será exibido ao paciente)</label><textarea v-model="reason" class="textarea" rows="3" placeholder="Ex.: É necessária uma consulta de reavaliação antes da renovação." /></div>
      <template #footer>
        <button class="btn btn-secondary" @click="rejecting = null">Voltar</button>
        <button class="btn btn-primary" @click="reject">Recusar</button>
      </template>
    </BaseModal>

    <SignModal v-if="signing" :ids="signing" @close="signing = null" @signed="signing = null; selected = new Set(); load()" />
  </div>
</template>

<style scoped>
.request-note { margin: 6px 0; padding: 10px 12px; background: var(--gray-50); border-left: 3px solid var(--blue-200); border-radius: 6px; font-size: 13.5px; }
</style>
