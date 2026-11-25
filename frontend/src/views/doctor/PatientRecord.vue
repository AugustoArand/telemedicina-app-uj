<script setup lang="ts">
import { ArrowLeft, CalendarDays, ExternalLink, FileHeart, FilePlus, FileText, Phone, TriangleAlert } from 'lucide-vue-next';
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '@/api';
import EmptyState from '@/components/EmptyState.vue';
import IssueDocumentModal from '@/components/IssueDocumentModal.vue';
import NoteForm from '@/components/NoteForm.vue';
import NoteTimeline from '@/components/NoteTimeline.vue';
import StatusBadge from '@/components/StatusBadge.vue';
import type { Appointment, ClinicalNote, MedicalDocument, User } from '@/types';
import { age, documentType, fmtCpf, fmtDate, fmtDateTime, initials, modality } from '@/utils/format';

const route = useRoute();
const id = route.params.id as string;
const appointmentId = route.query.consulta as string | undefined;

const patient = ref<User | null>(null);
const notes = ref<ClinicalNote[]>([]);
const docs = ref<MedicalDocument[]>([]);
const appts = ref<Appointment[]>([]);
const tab = ref<'notes' | 'docs' | 'appts'>('notes');
const showNote = ref(!!appointmentId);
const issuing = ref(false);

const history = computed(() => appts.value.filter((a) => a.patient.id === id).reverse());

async function load() {
  [patient.value, notes.value, docs.value, appts.value] = await Promise.all([
    api.patient(id), api.patientNotes(id), api.documents({ patientId: id }), api.appointments(),
  ]);
}
onMounted(load);
</script>

<template>
  <div class="page">
    <RouterLink to="/medico/pacientes" class="btn btn-ghost btn-sm back"><ArrowLeft /> Pacientes</RouterLink>

    <div v-if="patient" class="layout">
      <!-- Ficha -->
      <aside class="stack-lg">
        <div class="card card-body stack" style="align-items: center; text-align: center">
          <div class="avatar avatar-lg">{{ initials(patient.name) }}</div>
          <div><h2>{{ patient.name }}</h2><p class="muted small">{{ age(patient.birthDate) ?? '–' }} anos · {{ fmtDate(patient.birthDate) }}</p></div>
          <span class="badge badge-blue plain">{{ patient.careType === 'CONVENIO' ? patient.insurancePlan?.name : 'Particular' }}</span>
        </div>

        <div v-if="patient.allergies?.length" class="alert">
          <TriangleAlert :size="18" />
          <div><strong>Alergias</strong><p>{{ patient.allergies.join(', ') }}</p></div>
        </div>

        <div class="card card-body">
          <dl class="kv" style="grid-template-columns: 110px 1fr">
            <dt>CPF</dt><dd class="mono">{{ fmtCpf(patient.cpf) }}</dd>
            <dt>Telefone</dt><dd><Phone :size="12" /> {{ patient.phone || '—' }}</dd>
            <dt>E-mail</dt><dd class="truncate">{{ patient.email }}</dd>
            <dt>Carteirinha</dt><dd>{{ patient.insuranceCardNumber || '—' }}</dd>
            <dt>Tipo sanguíneo</dt><dd>{{ patient.bloodType || '—' }}</dd>
          </dl>
          <hr class="divider mt-3" />
          <p class="label mt-3">Condições crônicas</p>
          <div class="chips mt-1"><span v-for="c in patient.chronicConditions" :key="c" class="chip">{{ c }}</span><span v-if="!patient.chronicConditions?.length" class="muted small">Nenhuma</span></div>
          <p class="label mt-3">Medicamentos em uso</p>
          <div class="chips mt-1"><span v-for="c in patient.currentMedications" :key="c" class="chip">{{ c }}</span><span v-if="!patient.currentMedications?.length" class="muted small">Nenhum</span></div>
        </div>
      </aside>

      <!-- Prontuário -->
      <section class="stack-lg">
        <div class="row-between wrap">
          <h1>Prontuário</h1>
          <div class="row">
            <button class="btn btn-secondary" @click="issuing = true"><FilePlus /> Emitir documento</button>
            <button class="btn btn-primary" @click="showNote = !showNote; tab = 'notes'"><FileHeart /> Nova evolução</button>
          </div>
        </div>

        <div v-if="showNote" class="card">
          <div class="card-header"><div><h2>Nova evolução (SOAP)</h2><p v-if="appointmentId">Vinculada à consulta selecionada</p></div></div>
          <div class="card-body"><NoteForm :patient-id="id" :appointment-id="appointmentId" @saved="showNote = false; load()" /></div>
        </div>

        <div class="tabs">
          <button :class="{ active: tab === 'notes' }" @click="tab = 'notes'">Evoluções <span class="count">{{ notes.length }}</span></button>
          <button :class="{ active: tab === 'docs' }" @click="tab = 'docs'">Documentos <span class="count">{{ docs.length }}</span></button>
          <button :class="{ active: tab === 'appts' }" @click="tab = 'appts'">Consultas <span class="count">{{ history.length }}</span></button>
        </div>

        <template v-if="tab === 'notes'">
          <NoteTimeline v-if="notes.length" :notes="notes" />
          <div v-else class="card"><EmptyState :icon="FileHeart" title="Nenhuma evolução registrada" /></div>
        </template>

        <div v-else-if="tab === 'docs'" class="card">
          <div v-if="docs.length" class="list">
            <div v-for="d in docs" :key="d.id" class="list-item">
              <div class="grow"><strong>{{ documentType[d.type] }}</strong><p class="muted small">{{ fmtDate(d.signedAt ?? d.createdAt) }}</p></div>
              <StatusBadge :status="d.status" kind="document" />
              <RouterLink v-if="d.status === 'SIGNED'" :to="`/documento/${d.id}`" class="btn btn-ghost btn-sm btn-icon"><ExternalLink /></RouterLink>
            </div>
          </div>
          <EmptyState v-else :icon="FileText" title="Nenhum documento" />
        </div>

        <div v-else class="card">
          <div v-if="history.length" class="list">
            <div v-for="a in history" :key="a.id" class="list-item">
              <div class="grow"><strong>{{ fmtDateTime(a.startsAt) }}</strong><p class="muted small">{{ modality[a.modality] }} · {{ a.reason || 'Sem motivo informado' }}</p></div>
              <StatusBadge :status="a.status" />
            </div>
          </div>
          <EmptyState v-else :icon="CalendarDays" title="Sem consultas" />
        </div>
      </section>
    </div>
    <div v-else class="stack"><div class="skeleton" style="height: 200px" /></div>

    <IssueDocumentModal v-if="issuing && patient" :patient-id="id" :patient-name="patient.name" :appointment-id="appointmentId" @close="issuing = false" @done="issuing = false; tab = 'docs'; load()" />
  </div>
</template>

<style scoped>
.back { margin-bottom: 16px; margin-left: -8px; }
.layout { display: grid; grid-template-columns: 300px minmax(0, 1fr); gap: 24px; align-items: start; }
.alert { display: flex; gap: 12px; padding: 14px 16px; border-radius: var(--radius); background: var(--red-50); color: var(--red-600); border: 1px solid #fee4e2; }
.alert p { font-size: 13px; }
@media (max-width: 1000px) { .layout { grid-template-columns: 1fr; } }
</style>
