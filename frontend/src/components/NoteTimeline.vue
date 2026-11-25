<script setup lang="ts">
import type { ClinicalNote } from '@/types';
import { fmtDateTime } from '@/utils/format';

defineProps<{ notes: ClinicalNote[] }>();
const VITALS: Record<string, string> = { bloodPressure: 'PA', heartRate: 'FC', temperature: 'Temp.', weight: 'Peso', height: 'Altura', spo2: 'SpO₂' };
const UNITS: Record<string, string> = { heartRate: ' bpm', temperature: ' °C', weight: ' kg', height: ' m', spo2: '%' };
</script>

<template>
  <ol class="timeline">
    <li v-for="n in notes" :key="n.id">
      <div class="dot" />
      <div class="card entry">
        <div class="row-between">
          <div><strong>{{ n.doctor.name }}</strong><span class="muted small"> · {{ n.doctor.specialty }}</span></div>
          <span class="muted small">{{ fmtDateTime(n.createdAt) }}</span>
        </div>
        <div v-if="n.vitals && Object.keys(n.vitals).length" class="chips mt-2">
          <template v-for="(v, k) in n.vitals" :key="k"><span v-if="v" class="chip">{{ VITALS[k] ?? k }}: <b>{{ v }}{{ UNITS[k] ?? '' }}</b></span></template>
          <span v-if="n.cid" class="chip">CID: <b>{{ n.cid }}</b></span>
        </div>
        <dl class="soap mt-2">
          <template v-if="n.subjective"><dt>S</dt><dd>{{ n.subjective }}</dd></template>
          <template v-if="n.objective"><dt>O</dt><dd>{{ n.objective }}</dd></template>
          <template v-if="n.assessment"><dt>A</dt><dd>{{ n.assessment }}</dd></template>
          <template v-if="n.plan"><dt>P</dt><dd>{{ n.plan }}</dd></template>
        </dl>
      </div>
    </li>
  </ol>
</template>

<style scoped>
.timeline { list-style: none; padding: 0; margin: 0; position: relative; }
.timeline::before { content: ''; position: absolute; left: 7px; top: 8px; bottom: 8px; width: 2px; background: var(--gray-200); }
.timeline li { position: relative; padding-left: 28px; margin-bottom: 16px; }
.dot { position: absolute; left: 2px; top: 18px; width: 12px; height: 12px; border-radius: 50%; background: var(--surface); border: 2px solid var(--blue-500); }
.entry { padding: 16px 18px; }
.soap { display: grid; grid-template-columns: 24px 1fr; gap: 6px 10px; margin: 0; font-size: 13.5px; }
.soap dt { font-weight: 600; color: var(--blue-700); background: var(--blue-50); border-radius: 6px; text-align: center; height: 22px; line-height: 22px; font-size: 12px; }
.soap dd { margin: 0; white-space: pre-line; }
</style>
