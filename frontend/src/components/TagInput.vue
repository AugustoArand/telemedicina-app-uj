<script setup lang="ts">
import { X } from 'lucide-vue-next';
import { ref } from 'vue';

const model = defineModel<string[]>({ default: () => [] });
defineProps<{ placeholder?: string }>();
const draft = ref('');

function add() {
  const v = draft.value.trim();
  if (v && !model.value.includes(v)) model.value = [...model.value, v];
  draft.value = '';
}
const remove = (t: string) => (model.value = model.value.filter((x) => x !== t));
</script>

<template>
  <div class="stack" style="gap: 8px">
    <div class="row">
      <input v-model="draft" class="input" :placeholder="placeholder" @keydown.enter.prevent="add" />
      <button type="button" class="btn btn-secondary" @click="add">Adicionar</button>
    </div>
    <div v-if="model.length" class="chips">
      <span v-for="t in model" :key="t" class="chip">{{ t }}<button type="button" :aria-label="`Remover ${t}`" @click="remove(t)"><X :size="13" /></button></span>
    </div>
  </div>
</template>
