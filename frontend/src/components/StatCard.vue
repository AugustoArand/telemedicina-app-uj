<script setup lang="ts">
import type { Component } from 'vue';
defineProps<{ label: string; value: string | number; icon: Component; hint?: string; tone?: 'blue' | 'amber' | 'green' | 'gray' }>();
</script>

<template>
  <div class="card stat">
    <div class="ico" :class="tone ?? 'blue'"><component :is="icon" :size="18" /></div>
    <div class="grow">
      <p class="muted small">{{ label }}</p>
      <p class="value">{{ value }}</p>
      <p v-if="hint" class="muted small">{{ hint }}</p>
    </div>
  </div>
</template>

<style scoped>
.stat { display: flex; gap: 14px; padding: 18px 20px; align-items: flex-start; }
.value { font-size: 24px; font-weight: 600; letter-spacing: -0.02em; line-height: 1.3; }
.ico { width: 38px; height: 38px; border-radius: 10px; display: grid; place-items: center; }
.ico.blue { background: var(--blue-50); color: var(--blue-600); }
.ico.amber { background: var(--amber-50); color: var(--amber-600); }
.ico.green { background: var(--green-50); color: var(--green-600); }
.ico.gray { background: var(--gray-100); color: var(--gray-600); }
</style>
