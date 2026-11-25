<script setup lang="ts">
import { ExternalLink, Pill } from 'lucide-vue-next';
import { computed } from 'vue';
import StatusBadge from './StatusBadge.vue';
import type { MedicalDocument } from '@/types';
import { documentType, fmtDate } from '@/utils/format';

const props = defineProps<{ doc: MedicalDocument }>();
const expired = computed(() => !!props.doc.validUntil && new Date(props.doc.validUntil) < new Date());
const summary = computed(() => {
  const c = props.doc.content ?? {};
  switch (props.doc.type) {
    case 'PRESCRIPTION': return (c.items ?? []).map((i: any) => i.medication).join(', ');
    case 'EXAM_REQUEST': return (c.exams ?? []).join(', ');
    case 'CERTIFICATE': return c.days ? `${c.days} dia(s) de afastamento` : '';
    default: return c.text ?? '';
  }
});
</script>

<template>
  <div class="card doc">
    <div class="row-between">
      <div class="row" style="gap: 10px">
        <div class="ico"><Pill :size="16" /></div>
        <div><strong>{{ documentType[doc.type] }}</strong><p class="muted small">{{ doc.doctor.name }}</p></div>
      </div>
      <span v-if="doc.status === 'SIGNED' && expired" class="badge badge-gray">Vencida</span>
      <StatusBadge v-else :status="doc.status" kind="document" />
    </div>
    <p v-if="summary" class="summary">{{ summary }}</p>
    <p v-else-if="doc.requestNote" class="summary muted">“{{ doc.requestNote }}”</p>
    <p v-if="doc.rejectionReason" class="small" style="color: var(--red-600)">Motivo: {{ doc.rejectionReason }}</p>
    <div class="row-between mt-1">
      <span class="muted small">
        <template v-if="doc.signedAt">Emitida em {{ fmtDate(doc.signedAt) }}<template v-if="doc.validUntil"> · válida até {{ fmtDate(doc.validUntil) }}</template></template>
        <template v-else>Solicitada em {{ fmtDate(doc.createdAt) }}</template>
      </span>
      <RouterLink v-if="doc.status === 'SIGNED'" :to="`/documento/${doc.id}`" class="btn btn-ghost btn-sm">Abrir <ExternalLink /></RouterLink>
    </div>
  </div>
</template>

<style scoped>
.doc { padding: 16px 18px; display: flex; flex-direction: column; gap: 10px; transition: box-shadow 0.15s; }
.doc:hover { box-shadow: var(--shadow-sm); }
.ico { width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; background: var(--blue-50); color: var(--blue-600); }
.summary { font-size: 13.5px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
</style>
