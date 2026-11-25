<script setup lang="ts">
import { Pill, RefreshCw } from 'lucide-vue-next';
import { computed, onMounted, ref } from 'vue';
import { api } from '@/api';
import DocumentCard from '@/components/DocumentCard.vue';
import EmptyState from '@/components/EmptyState.vue';
import PageHeader from '@/components/PageHeader.vue';
import RequestDocumentModal from '@/components/RequestDocumentModal.vue';
import type { MedicalDocument } from '@/types';

const docs = ref<MedicalDocument[]>([]);
const tab = ref<'valid' | 'requests' | 'all'>('valid');
const showRequest = ref(false);

const valid = computed(() => docs.value.filter((d) => d.status === 'SIGNED' && (!d.validUntil || new Date(d.validUntil) >= new Date())));
const requests = computed(() => docs.value.filter((d) => d.status !== 'SIGNED'));
const list = computed(() => ({ valid: valid.value, requests: requests.value, all: docs.value })[tab.value]);

const load = async () => (docs.value = await api.documents({ type: 'PRESCRIPTION' }));
onMounted(load);
</script>

<template>
  <div class="page">
    <PageHeader title="Receitas eletrônicas" subtitle="Receitas assinadas digitalmente, válidas em farmácias de todo o país.">
      <button class="btn btn-primary" @click="showRequest = true"><RefreshCw /> Solicitar renovação</button>
    </PageHeader>

    <div class="tabs mb">
      <button :class="{ active: tab === 'valid' }" @click="tab = 'valid'">Válidas <span class="count">{{ valid.length }}</span></button>
      <button :class="{ active: tab === 'requests' }" @click="tab = 'requests'">Solicitações <span class="count">{{ requests.length }}</span></button>
      <button :class="{ active: tab === 'all' }" @click="tab = 'all'">Todas <span class="count">{{ docs.length }}</span></button>
    </div>

    <div v-if="list.length" class="grid-2">
      <DocumentCard v-for="d in list" :key="d.id" :doc="d" />
    </div>
    <div v-else class="card"><EmptyState :icon="Pill" title="Nada por aqui" text="Suas receitas aparecerão aqui assim que o médico assinar." /></div>

    <RequestDocumentModal v-if="showRequest" type="PRESCRIPTION" @close="showRequest = false" @done="showRequest = false; tab = 'requests'; load()" />
  </div>
</template>

<style scoped>.mb { margin-bottom: 20px; }</style>
