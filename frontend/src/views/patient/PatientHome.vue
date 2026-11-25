<script setup lang="ts">
import { ArrowRight, CalendarDays, CalendarPlus, ClipboardList, FileClock, HeartPulse, Pill, RefreshCw, Video } from 'lucide-vue-next';
import { computed, onMounted, ref } from 'vue';
import { api } from '@/api';
import EmptyState from '@/components/EmptyState.vue';
import RequestDocumentModal from '@/components/RequestDocumentModal.vue';
import StatCard from '@/components/StatCard.vue';
import StatusBadge from '@/components/StatusBadge.vue';
import { useAuth } from '@/stores/auth';
import type { Appointment, MedicalDocument } from '@/types';
import { canJoin, documentType, fmtDate, fmtLongDate, fmtTime, initials, modality } from '@/utils/format';

const auth = useAuth();
const stats = ref<{ nextAppointment: Appointment | null; upcoming: number; activePrescriptions: number; pendingRequests: number } | null>(null);
const docs = ref<MedicalDocument[]>([]);
const showRequest = ref(false);

const greeting = computed(() => {
  const h = new Date().getHours();
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
});
const next = computed(() => stats.value?.nextAppointment);

async function load() {
  [stats.value, docs.value] = await Promise.all([api.patientDashboard(), api.documents()]);
}
onMounted(load);
</script>

<template>
  <div class="page stack-lg">
    <div>
      <h1>{{ greeting }}, {{ auth.user?.name.split(' ')[0] }}</h1>
      <p class="muted mt-1">Acompanhe suas consultas, receitas e documentos.</p>
    </div>

    <!-- Próxima consulta -->
    <div class="card hero">
      <template v-if="next">
        <div class="row grow" style="gap: 16px">
          <div class="date-box">
            <span>{{ new Date(next.startsAt).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '') }}</span>
            <strong>{{ new Date(next.startsAt).getDate() }}</strong>
          </div>
          <div class="grow">
            <p class="muted small">Próxima consulta</p>
            <h2>{{ next.doctor.name }}</h2>
            <p class="muted small">{{ next.doctor.specialty }} · {{ fmtLongDate(next.startsAt) }}, {{ fmtTime(next.startsAt) }} · {{ modality[next.modality] }}</p>
          </div>
        </div>
        <div class="row">
          <StatusBadge :status="next.status" />
          <RouterLink v-if="next.modality === 'TELE'" :to="`/teleconsulta/${next.id}`" class="btn" :class="canJoin(next.startsAt, next.status) ? 'btn-primary' : 'btn-secondary'">
            <Video /> {{ canJoin(next.startsAt, next.status) ? 'Entrar na sala' : 'Testar câmera' }}
          </RouterLink>
        </div>
      </template>
      <template v-else>
        <div class="grow"><h2>Nenhuma consulta agendada</h2><p class="muted small mt-1">Agende uma teleconsulta ou consulta presencial em poucos cliques.</p></div>
        <RouterLink to="/paciente/agendar" class="btn btn-primary"><CalendarPlus /> Agendar consulta</RouterLink>
      </template>
    </div>

    <div class="grid-3">
      <StatCard label="Consultas futuras" :value="stats?.upcoming ?? '–'" :icon="CalendarDays" />
      <StatCard label="Receitas válidas" :value="stats?.activePrescriptions ?? '–'" :icon="Pill" tone="green" />
      <StatCard label="Solicitações em andamento" :value="stats?.pendingRequests ?? '–'" :icon="FileClock" tone="amber" />
    </div>

    <div class="grid-2" style="grid-template-columns: 1fr 1.4fr; align-items: start">
      <div class="card">
        <div class="card-header"><h2>Ações rápidas</h2></div>
        <div class="list">
          <RouterLink to="/paciente/agendar" class="list-item clickable action"><div class="ico"><CalendarPlus :size="18" /></div><div class="grow"><strong>Agendar consulta</strong><p class="muted small">Convênio ou particular</p></div><ArrowRight :size="16" class="muted" /></RouterLink>
          <button class="list-item clickable action" @click="showRequest = true"><div class="ico"><RefreshCw :size="18" /></div><div class="grow"><strong>Renovar receita</strong><p class="muted small">Peça ao seu médico</p></div><ArrowRight :size="16" class="muted" /></button>
          <RouterLink to="/paciente/documentos" class="list-item clickable action"><div class="ico"><ClipboardList :size="18" /></div><div class="grow"><strong>Atestados e exames</strong><p class="muted small">Documentos emitidos</p></div><ArrowRight :size="16" class="muted" /></RouterLink>
          <RouterLink to="/paciente/saude" class="list-item clickable action"><div class="ico"><HeartPulse :size="18" /></div><div class="grow"><strong>Meu prontuário</strong><p class="muted small">Alergias, condições e histórico</p></div><ArrowRight :size="16" class="muted" /></RouterLink>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h2>Documentos recentes</h2><RouterLink to="/paciente/receitas" class="small">Ver todos</RouterLink></div>
        <div v-if="docs.length" class="list">
          <RouterLink v-for="d in docs.slice(0, 5)" :key="d.id" :to="`/documento/${d.id}`" class="list-item clickable plain">
            <div class="avatar avatar-sm">{{ initials(d.doctor.name) }}</div>
            <div class="grow">
              <strong>{{ documentType[d.type] }}</strong>
              <p class="muted small truncate">{{ d.doctor.name }} · {{ fmtDate(d.signedAt ?? d.createdAt) }}</p>
            </div>
            <StatusBadge :status="d.status" kind="document" />
          </RouterLink>
        </div>
        <EmptyState v-else :icon="Pill" title="Nenhum documento ainda" text="Receitas e atestados emitidos pelos seus médicos aparecerão aqui." />
      </div>
    </div>

    <RequestDocumentModal v-if="showRequest" @close="showRequest = false" @done="showRequest = false; load()" />
  </div>
</template>

<style scoped>
.hero { display: flex; align-items: center; gap: 20px; padding: 22px 24px; flex-wrap: wrap; background: linear-gradient(120deg, #fff 60%, var(--blue-25)); }
.date-box { width: 60px; height: 64px; border-radius: 12px; background: var(--blue-600); color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.date-box span { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; opacity: 0.85; }
.date-box strong { font-size: 24px; line-height: 1; }
.action { border: 0; background: none; width: 100%; text-align: left; color: inherit; text-decoration: none !important; border-bottom: 1px solid var(--gray-100); }
.action .ico { width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center; background: var(--gray-100); color: var(--gray-600); }
.action:hover .ico { background: var(--blue-50); color: var(--blue-600); }
.plain { color: inherit; text-decoration: none !important; }
</style>
