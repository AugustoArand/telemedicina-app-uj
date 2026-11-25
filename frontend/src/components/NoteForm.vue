<script setup lang="ts">
import { Save } from 'lucide-vue-next';
import { reactive, ref } from 'vue';
import { api } from '@/api';
import { apiError } from '@/api/http';
import { useToast } from '@/stores/toast';

const props = defineProps<{ patientId: string; appointmentId?: string; compact?: boolean }>();
const emit = defineEmits<{ saved: [] }>();
const toast = useToast();
const saving = ref(false);

const blank = () => ({
  subjective: '', objective: '', assessment: '', plan: '', cid: '',
  vitals: { bloodPressure: '', heartRate: undefined as number | undefined, temperature: undefined as number | undefined, weight: undefined as number | undefined, spo2: undefined as number | undefined },
});
const form = reactive(blank());

async function save() {
  saving.value = true;
  try {
    const vitals = Object.fromEntries(Object.entries(form.vitals).filter(([, v]) => v !== '' && v != null));
    await api.createNote(props.patientId, { ...form, cid: form.cid || undefined, vitals, appointmentId: props.appointmentId });
    toast.success('Evolução registrada no prontuário');
    Object.assign(form, blank());
    emit('saved');
  } catch (e) {
    toast.error(apiError(e));
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <form class="stack" @submit.prevent="save">
    <div class="vitals" :class="{ compact }">
      <div class="field"><label>PA (mmHg)</label><input v-model="form.vitals.bloodPressure" class="input" placeholder="120/80" /></div>
      <div class="field"><label>FC (bpm)</label><input v-model.number="form.vitals.heartRate" type="number" class="input" /></div>
      <div class="field"><label>Temp. (°C)</label><input v-model.number="form.vitals.temperature" type="number" step="0.1" class="input" /></div>
      <div class="field"><label>Peso (kg)</label><input v-model.number="form.vitals.weight" type="number" step="0.1" class="input" /></div>
      <div class="field"><label>SpO₂ (%)</label><input v-model.number="form.vitals.spo2" type="number" class="input" /></div>
    </div>
    <div class="field"><label>S · Subjetivo</label><textarea v-model="form.subjective" class="textarea" rows="2" placeholder="Queixa principal, história da doença atual…" /></div>
    <div class="field"><label>O · Objetivo</label><textarea v-model="form.objective" class="textarea" rows="2" placeholder="Exame físico, achados…" /></div>
    <div :class="compact ? 'stack' : 'grid-2'" style="grid-template-columns: 1fr 140px">
      <div class="field"><label>A · Avaliação</label><textarea v-model="form.assessment" class="textarea" rows="2" placeholder="Hipóteses diagnósticas" /></div>
      <div class="field"><label>CID-10</label><input v-model="form.cid" class="input" placeholder="Ex.: I10" /></div>
    </div>
    <div class="field"><label>P · Plano</label><textarea v-model="form.plan" class="textarea" rows="2" placeholder="Conduta, prescrições, retorno…" /></div>
    <button class="btn btn-primary" style="align-self: flex-end" :disabled="saving"><Save /> {{ saving ? 'Salvando…' : 'Salvar evolução' }}</button>
  </form>
</template>

<style scoped>
.vitals { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; }
.vitals.compact { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.vitals .field label { font-size: 12px; }
@media (max-width: 720px) { .vitals { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
</style>
