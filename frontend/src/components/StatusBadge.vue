<script setup lang="ts">
import { computed } from 'vue';
import { appointmentStatus, documentStatus } from '@/utils/format';

const props = defineProps<{ status: string; kind?: 'appointment' | 'document' }>();
const info = computed(() =>
  ((props.kind === 'document' ? documentStatus : appointmentStatus) as Record<string, { label: string; tone: string }>)[props.status]
  ?? { label: props.status, tone: 'gray' },
);
</script>

<template>
  <span class="badge" :class="`badge-${info.tone}`">{{ info.label }}</span>
</template>
