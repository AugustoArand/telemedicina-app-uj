<script setup lang="ts">
import { Plus, Trash2 } from 'lucide-vue-next';
import { computed } from 'vue';
import type { DocumentType, PrescriptionItem } from '@/types';

const props = defineProps<{ type: DocumentType }>();
const content = defineModel<Record<string, any>>({ required: true });

const COMMON_EXAMS = ['Hemograma completo', 'Glicemia de jejum', 'Hemoglobina glicada', 'Perfil lipídico', 'TSH', 'Creatinina', 'Urina tipo 1', 'Vitamina D'];

function ensure() {
  if (props.type === 'PRESCRIPTION' && !Array.isArray(content.value.items)) content.value.items = [emptyItem()];
  if (props.type === 'EXAM_REQUEST' && !Array.isArray(content.value.exams)) content.value.exams = [];
}
const emptyItem = () => ({ medication: '', dosage: '', frequency: '', duration: '', instructions: '' });
ensure();
const items = computed(() => (content.value.items ?? []) as PrescriptionItem[]);

const addItem = () => content.value.items.push(emptyItem());
const removeItem = (i: number) => content.value.items.splice(i, 1);
const toggleExam = (e: string) => {
  const list: string[] = content.value.exams;
  const i = list.indexOf(e);
  i >= 0 ? list.splice(i, 1) : list.push(e);
};
const examsText = {
  get: () => (content.value.exams as string[]).join('\n'),
  set: (v: string) => (content.value.exams = v.split('\n').map((s) => s.trim()).filter(Boolean)),
};
</script>

<template>
  <div class="stack">
    <!-- Receita -->
    <template v-if="type === 'PRESCRIPTION'">
      <div v-for="(item, i) in items" :key="i" class="med card">
        <div class="row-between">
          <span class="label">Medicamento {{ i + 1 }}</span>
          <button v-if="items.length > 1" type="button" class="btn btn-ghost btn-icon btn-sm" aria-label="Remover" @click="removeItem(i)"><Trash2 /></button>
        </div>
        <input v-model="item.medication" class="input" placeholder="Nome e concentração (ex.: Amoxicilina 500mg)" />
        <div class="grid-3">
          <input v-model="item.dosage" class="input" placeholder="Dose (ex.: 1 cápsula)" />
          <input v-model="item.frequency" class="input" placeholder="Frequência (ex.: 8/8h)" />
          <input v-model="item.duration" class="input" placeholder="Duração (ex.: 7 dias)" />
        </div>
        <input v-model="item.instructions" class="input" placeholder="Orientações (opcional)" />
      </div>
      <button type="button" class="btn btn-soft btn-sm" style="align-self: flex-start" @click="addItem"><Plus /> Adicionar medicamento</button>
      <div class="field"><label>Observações</label><textarea v-model="content.notes" class="textarea" rows="2" /></div>
    </template>

    <!-- Exames -->
    <template v-else-if="type === 'EXAM_REQUEST'">
      <div class="field">
        <label>Atalhos</label>
        <div class="chips">
          <button v-for="e in COMMON_EXAMS" :key="e" type="button" class="chip-btn" :class="{ on: content.exams.includes(e) }" @click="toggleExam(e)">{{ e }}</button>
        </div>
      </div>
      <div class="field">
        <label>Exames (um por linha)</label>
        <textarea class="textarea" rows="5" :value="examsText.get()" @change="examsText.set(($event.target as HTMLTextAreaElement).value)" />
      </div>
      <div class="field"><label>Indicação clínica</label><input v-model="content.clinicalIndication" class="input" /></div>
    </template>

    <!-- Atestado -->
    <template v-else-if="type === 'CERTIFICATE'">
      <div class="grid-2">
        <div class="field"><label>Dias de afastamento</label><input v-model.number="content.days" type="number" min="1" class="input" /></div>
        <div class="field"><label>CID (opcional)</label><input v-model="content.cid" class="input" placeholder="Somente com autorização do paciente" /></div>
      </div>
      <div class="field"><label>Texto</label><textarea v-model="content.text" class="textarea" rows="3" placeholder="Atesto, para os devidos fins, que…" /></div>
    </template>

    <!-- Laudo / Encaminhamento -->
    <template v-else>
      <div v-if="type === 'REFERRAL'" class="field"><label>Especialidade de destino</label><input v-model="content.specialty" class="input" /></div>
      <div class="field"><label>{{ type === 'REFERRAL' ? 'Motivo do encaminhamento' : 'Texto do laudo' }}</label><textarea v-model="content.text" class="textarea" rows="6" /></div>
    </template>
  </div>
</template>

<style scoped>
.med { padding: 14px; display: flex; flex-direction: column; gap: 10px; background: var(--gray-25); box-shadow: none; }
.chip-btn { border: 1px solid var(--gray-300); background: var(--surface); padding: 4px 10px; border-radius: 99px; font-size: 12.5px; color: var(--gray-700); }
.chip-btn.on { background: var(--blue-50); border-color: var(--blue-200); color: var(--blue-700); }
</style>
