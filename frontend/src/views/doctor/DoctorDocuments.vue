<script setup lang="ts">
import { ExternalLink, FileText } from 'lucide-vue-next';
import { computed, onMounted, ref } from 'vue';
import { api } from '@/api';
import EmptyState from '@/components/EmptyState.vue';
import PageHeader from '@/components/PageHeader.vue';
import StatusBadge from '@/components/StatusBadge.vue';
import type { DocumentType, MedicalDocument } from '@/types';
import { documentType, fmtDate } from '@/utils/format';

const docs = ref<MedicalDocument[]>([]);
const type = ref<DocumentType | ''>('');
const list = computed(() => docs.value.filter((d) => d.status === 'SIGNED' && (!type.value || d.type === type.value)));
onMounted(async () => (docs.value = await api.documents()));
</script>

<template>
  <div class="page">
    <PageHeader title="Documentos emitidos" subtitle="Histórico de documentos assinados digitalmente.">
      <select v-model="type" class="select" style="width: 220px">
        <option value="">Todos os tipos</option>
        <option v-for="(l, k) in documentType" :key="k" :value="k">{{ l }}</option>
      </select>
    </PageHeader>
    <div class="card">
      <div v-if="list.length" class="table-wrap">
        <table class="table">
          <thead><tr><th>Tipo</th><th>Paciente</th><th>Assinado em</th><th>Validade</th><th>Código</th><th>Status</th><th /></tr></thead>
          <tbody>
            <tr v-for="d in list" :key="d.id">
              <td><strong>{{ documentType[d.type] }}</strong></td>
              <td>{{ d.patient.name }}</td>
              <td class="muted">{{ fmtDate(d.signedAt) }}</td>
              <td class="muted">{{ fmtDate(d.validUntil) }}</td>
              <td class="mono">{{ d.validationCode }}</td>
              <td><StatusBadge :status="d.status" kind="document" /></td>
              <td class="text-right"><RouterLink :to="`/documento/${d.id}`" class="btn btn-ghost btn-sm">Abrir <ExternalLink /></RouterLink></td>
            </tr>
          </tbody>
        </table>
      </div>
      <EmptyState v-else :icon="FileText" title="Nenhum documento assinado" />
    </div>
  </div>
</template>
