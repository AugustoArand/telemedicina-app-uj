<script setup lang="ts">
import { Droplet, FileHeart, HeartPulse, Pencil, Pill, TriangleAlert } from 'lucide-vue-next';
import { onMounted, reactive, ref } from 'vue';
import { api } from '@/api';
import { apiError } from '@/api/http';
import BaseModal from '@/components/BaseModal.vue';
import EmptyState from '@/components/EmptyState.vue';
import NoteTimeline from '@/components/NoteTimeline.vue';
import PageHeader from '@/components/PageHeader.vue';
import TagInput from '@/components/TagInput.vue';
import { useAuth } from '@/stores/auth';
import { useToast } from '@/stores/toast';
import type { ClinicalNote } from '@/types';

const auth = useAuth();
const toast = useToast();
const notes = ref<ClinicalNote[]>([]);
const editing = ref(false);
const form = reactive({ bloodType: '', allergies: [] as string[], chronicConditions: [] as string[], currentMedications: [] as string[] });

onMounted(async () => {
  notes.value = await api.myRecord();
  await auth.refresh();
});

function edit() {
  const u = auth.user!;
  Object.assign(form, { bloodType: u.bloodType ?? '', allergies: [...(u.allergies ?? [])], chronicConditions: [...(u.chronicConditions ?? [])], currentMedications: [...(u.currentMedications ?? [])] });
  editing.value = true;
}
async function save() {
  try {
    auth.setUser(await api.updateProfile({ ...form, bloodType: form.bloodType || undefined }));
    editing.value = false;
    toast.success('Informações de saúde atualizadas');
  } catch (e) {
    toast.error(apiError(e));
  }
}
</script>

<template>
  <div class="page">
    <PageHeader title="Meu prontuário" subtitle="Suas informações de saúde e o histórico de atendimentos.">
      <button class="btn btn-secondary" @click="edit"><Pencil /> Editar informações</button>
    </PageHeader>

    <div class="grid-4">
      <div class="card info"><div class="ico"><Droplet :size="16" /></div><p class="muted small">Tipo sanguíneo</p><strong>{{ auth.user?.bloodType || 'Não informado' }}</strong></div>
      <div class="card info"><div class="ico red"><TriangleAlert :size="16" /></div><p class="muted small">Alergias</p>
        <div class="chips"><span v-for="a in auth.user?.allergies" :key="a" class="badge badge-red plain">{{ a }}</span><span v-if="!auth.user?.allergies?.length" class="muted">Nenhuma</span></div>
      </div>
      <div class="card info"><div class="ico"><HeartPulse :size="16" /></div><p class="muted small">Condições crônicas</p>
        <div class="chips"><span v-for="a in auth.user?.chronicConditions" :key="a" class="chip">{{ a }}</span><span v-if="!auth.user?.chronicConditions?.length" class="muted">Nenhuma</span></div>
      </div>
      <div class="card info"><div class="ico"><Pill :size="16" /></div><p class="muted small">Medicamentos em uso</p>
        <div class="chips"><span v-for="a in auth.user?.currentMedications" :key="a" class="chip">{{ a }}</span><span v-if="!auth.user?.currentMedications?.length" class="muted">Nenhum</span></div>
      </div>
    </div>

    <h2 class="mt-4" style="margin-bottom: 16px">Histórico de atendimentos</h2>
    <NoteTimeline v-if="notes.length" :notes="notes" />
    <div v-else class="card"><EmptyState :icon="FileHeart" title="Sem registros ainda" text="As evoluções registradas pelos seus médicos aparecerão aqui." /></div>

    <BaseModal v-if="editing" title="Informações de saúde" subtitle="Ajudam seus médicos a cuidar melhor de você." @close="editing = false">
      <div class="stack">
        <div class="field"><label>Tipo sanguíneo</label>
          <select v-model="form.bloodType" class="select"><option value="">Não sei</option><option v-for="t in ['A+','A-','B+','B-','AB+','AB-','O+','O-']" :key="t">{{ t }}</option></select>
        </div>
        <div class="field"><label>Alergias</label><TagInput v-model="form.allergies" placeholder="Ex.: Penicilina" /></div>
        <div class="field"><label>Condições crônicas</label><TagInput v-model="form.chronicConditions" placeholder="Ex.: Diabetes tipo 2" /></div>
        <div class="field"><label>Medicamentos em uso</label><TagInput v-model="form.currentMedications" placeholder="Ex.: Metformina 850mg" /></div>
      </div>
      <template #footer>
        <button class="btn btn-secondary" @click="editing = false">Cancelar</button>
        <button class="btn btn-primary" @click="save">Salvar</button>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.info { padding: 16px 18px; display: flex; flex-direction: column; gap: 6px; }
.info strong { font-size: 18px; }
.ico { width: 30px; height: 30px; border-radius: 8px; display: grid; place-items: center; background: var(--blue-50); color: var(--blue-600); margin-bottom: 4px; }
.ico.red { background: var(--red-50); color: var(--red-600); }
</style>
