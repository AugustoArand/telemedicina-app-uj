<script setup lang="ts">
import { X } from 'lucide-vue-next';
import { onBeforeUnmount, onMounted } from 'vue';

defineProps<{ title: string; subtitle?: string; width?: string }>();
const emit = defineEmits<{ close: [] }>();

const onKey = (e: KeyboardEvent) => e.key === 'Escape' && emit('close');
onMounted(() => document.addEventListener('keydown', onKey));
onBeforeUnmount(() => document.removeEventListener('keydown', onKey));
</script>

<template>
  <Teleport to="body">
    <div class="backdrop" @mousedown.self="emit('close')">
      <div class="modal card" :style="{ maxWidth: width ?? '520px' }" role="dialog" aria-modal="true">
        <div class="card-header">
          <div>
            <h2>{{ title }}</h2>
            <p v-if="subtitle">{{ subtitle }}</p>
          </div>
          <button class="btn btn-ghost btn-icon btn-sm" aria-label="Fechar" @click="emit('close')"><X /></button>
        </div>
        <div class="card-body body"><slot /></div>
        <div v-if="$slots.footer" class="footer"><slot name="footer" /></div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.backdrop {
  position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: 20px;
  background: rgba(17, 24, 39, 0.4); backdrop-filter: blur(2px); animation: fade 0.15s;
}
.modal { width: 100%; max-height: calc(100vh - 40px); display: flex; flex-direction: column; box-shadow: var(--shadow-lg); animation: pop 0.18s; }
.body { overflow-y: auto; }
.footer { display: flex; justify-content: flex-end; gap: 8px; padding: 14px 20px; border-top: 1px solid var(--border); background: var(--gray-25); border-radius: 0 0 var(--radius) var(--radius); }
@keyframes fade { from { opacity: 0; } }
@keyframes pop { from { opacity: 0; transform: scale(0.97) translateY(6px); } }
</style>
