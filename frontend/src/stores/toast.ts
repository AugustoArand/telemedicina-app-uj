import { defineStore } from 'pinia';
import { ref } from 'vue';

export interface Toast { id: number; message: string; tone: 'success' | 'error' | 'info' }

export const useToast = defineStore('toast', () => {
  const items = ref<Toast[]>([]);
  let seq = 0;

  function push(message: string, tone: Toast['tone'] = 'info') {
    const id = ++seq;
    items.value.push({ id, message, tone });
    setTimeout(() => (items.value = items.value.filter((t) => t.id !== id)), 4000);
  }

  return {
    items,
    success: (m: string) => push(m, 'success'),
    error: (m: string) => push(m, 'error'),
    info: (m: string) => push(m, 'info'),
  };
});
