<script setup lang="ts">
import type { Component } from 'vue';
defineProps<{ icon: Component; title: string; text?: string }>();
</script>

<template>
  <div class="empty">
    <div class="ico"><component :is="icon" :size="22" /></div>
    <h3>{{ title }}</h3>
    <p v-if="text" class="muted small">{{ text }}</p>
    <div class="mt-2"><slot /></div>
  </div>
</template>

<style scoped>
.empty { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 6px; padding: 40px 20px; }
.ico { width: 48px; height: 48px; border-radius: 12px; display: grid; place-items: center; background: var(--gray-100); color: var(--gray-500); margin-bottom: 6px; }
p { max-width: 340px; }
</style>
