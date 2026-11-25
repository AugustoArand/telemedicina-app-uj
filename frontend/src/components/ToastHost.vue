<script setup lang="ts">
import { CheckCircle2, Info, XCircle } from 'lucide-vue-next';
import { useToast } from '@/stores/toast';

const toast = useToast();
const icons = { success: CheckCircle2, error: XCircle, info: Info };
</script>

<template>
  <div class="toasts no-print">
    <TransitionGroup name="fade">
      <div v-for="t in toast.items" :key="t.id" class="toast" :class="t.tone">
        <component :is="icons[t.tone]" :size="18" />
        <span>{{ t.message }}</span>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toasts { position: fixed; right: 20px; bottom: 20px; z-index: 100; display: flex; flex-direction: column; gap: 8px; }
.toast {
  display: flex; align-items: center; gap: 10px; min-width: 260px; max-width: 380px;
  padding: 12px 14px; border-radius: 10px; background: var(--gray-900); color: #fff;
  box-shadow: var(--shadow-lg); font-size: 13.5px;
}
.toast.success svg { color: #4ade80; }
.toast.error svg { color: #f87171; }
.toast.info svg { color: #93c5fd; }
</style>
