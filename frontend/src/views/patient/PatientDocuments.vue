<script setup lang="ts">
import { ClipboardList, Plus } from 'lucide-vue-next';
import { computed, onMounted, ref } from 'vue';
import { api } from '@/api';
import DocumentCard from '@/components/DocumentCard.vue';
import EmptyState from '@/components/EmptyState.vue';
import PageHeader from '@/components/PageHeader.vue';
import RequestDocumentModal from '@/components/RequestDocumentModal.vue';
import type { DocumentType, MedicalDocument } from '@/types';

const docs = ref<MedicalDocument[]>([]);
const filter = ref<DocumentType | ''>('');
const showRequest = ref(false);

const TABS: { key: DocumentType | ''; label: string }[] = [
  { key: '', label: 'Todos' },
  { key: 'EXAM_REQUEST', label: 'Pedidos de exame' },
  { key: 'CERTIFICATE', label: 'Atestados' },
  { key: 'REPORT', label: 'Laudos' },
  { key: 'REFERRAL', label: 'Encaminhamentos' },
];

const others = computed(() => docs.value.filter((d) => d.type !== 'PRESCRIPTION'));
const list = computed(() => (filter.value ? others.value.filter((d) => d.type === filter.value) : others.value));
const count = (k: DocumentType | '') => (k ? others.value.filter((d) => d.type === k).length : others.value.length);

const load = async () => (docs.value = await api.documents());
onMounted(load);
</script>

<template>
  <div class="page">
    <PageHeader title="Atestados e exames" subtitle="Pedidos de exame, atestados, laudos e encaminhamentos.">
      <button class="btn btn-primary" @click="showRequest = true"><Plus /> Nova solicitação</button>
    </PageHeader>
    <div class="tabs mb">
      <button v-for="t in TABS" :key="t.key" :class="{ active: filter === t.key }" @click="filter = t.key">{{ t.label }} <span class="count">{{ count(t.key) }}</span></button>
    </div>
    <div v-if="list.length" class="grid-2"><DocumentCard v-for="d in list" :key="d.id" :doc="d" /></div>
    <div v-else class="card"><EmptyState :icon="ClipboardList" title="Nenhum documento" text="Documentos emitidos pelos seus médicos aparecerão aqui." /></div>
    <RequestDocumentModal v-if="showRequest" type="CERTIFICATE" @close="showRequest = false" @done="showRequest = false; load()" />
  </div>
</template>

<style scoped>.mb { margin-bottom: 20px; }</style>
