<script setup lang="ts">
import { CalendarCheck, CalendarDays, FileSignature, Inbox, Users, Video, ArrowRight } from 'lucide-vue-next';
import { computed, onMounted, ref, watch } from 'vue';
import { api } from '@/api';
import EmptyState from '@/components/EmptyState.vue';
import MonthCalendar from '@/components/MonthCalendar.vue';
import SignModal from '@/components/SignModal.vue';
import StatCard from '@/components/StatCard.vue';
import StatusBadge from '@/components/StatusBadge.vue';
import { useAuth } from '@/stores/auth';
import type { Appointment, MedicalDocument } from '@/types';
import { canJoin, documentType, fmtDate, fmtLongDate, fmtTime, initials, isoDay, modality } from '@/utils/format';

const auth = useAuth();
const month = ref(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
const selected = ref<Date>(new Date());
const appointments = ref<Appointment[]>([]);
const stats = ref<Record<string, number>>({});
const pending = ref<MedicalDocument[]>([]);
const signing = ref<string[] | null>(null);

const dayList = computed(() =>
  appointments.value.filter((a) => isoDay(new Date(a.startsAt)) === isoDay(selected.value) && a.status !== 'CANCELED'),
);
const greeting = computed(() => (new Date().getHours() < 12 ? 'Bom dia' : new Date().getHours() < 18 ? 'Boa tarde' : 'Boa noite'));

async function loadMonth() {
  const from = new Date(month.value.getFullYear(), month.value.getMonth(), 1);
  const to = new Date(month.value.getFullYear(), month.value.getMonth() + 1, 0, 23, 59, 59);
  appointments.value = await api.appointments({ from: from.toISOString(), to: to.toISOString() });
}
async function loadSide() {
  const [s, docs] = await Promise.all([api.doctorDashboard(), api.documents({ status: 'PENDING_SIGNATURE' })]);
  stats.value = s;
  pending.value = docs;
}
onMounted(() => Promise.all([loadMonth(), loadSide()]));
watch(month, loadMonth);

function onSigned() {
  signing.value = null;
  loadSide();
}
</script>

<template>
  <div class="page stack-lg">
    <div class="row-between wrap">
      <div>
        <h1>{{ greeting }}, {{ auth.user?.name }}</h1>
        <p class="muted mt-1">Você tem <b>{{ stats.today ?? 0 }}</b> consulta(s) hoje e <b>{{ stats.pendingSignatures ?? 0 }}</b> documento(s) aguardando assinatura.</p>
      </div>
      <RouterLink to="/medico/agenda" class="btn btn-secondary"><CalendarDays /> Ver agenda do dia</RouterLink>
    </div>

    <div class="grid-4">
      <StatCard label="Consultas hoje" :value="stats.today ?? '–'" :icon="CalendarCheck" />
      <StatCard label="Consultas no mês" :value="stats.month ?? '–'" :icon="CalendarDays" tone="gray" :hint="`${stats.completedMonth ?? 0} realizadas`" />
      <StatCard label="Pendências de assinatura" :value="stats.pendingSignatures ?? '–'" :icon="FileSignature" tone="amber" :hint="`${stats.requests ?? 0} solicitação(ões) de pacientes`" />
      <StatCard label="Pacientes atendidos" :value="stats.patients ?? '–'" :icon="Users" tone="green" />
    </div>

    <div class="main-grid">
      <div class="card"><MonthCalendar v-model:month="month" :appointments="appointments" :selected="selected" @select="selected = $event" /></div>

      <div class="stack-lg">
        <!-- Consultas do dia selecionado -->
        <div class="card">
          <div class="card-header">
            <div><h2>{{ fmtLongDate(selected).replace(/^\w/, (c) => c.toUpperCase()) }}</h2><p>{{ dayList.length }} consulta(s)</p></div>
          </div>
          <div v-if="dayList.length" class="list day-list">
            <div v-for="a in dayList" :key="a.id" class="list-item">
              <div class="time-chip"><strong>{{ fmtTime(a.startsAt) }}</strong><span>{{ a.modality === 'TELE' ? 'vídeo' : 'pres.' }}</span></div>
              <div class="grow">
                <RouterLink :to="`/medico/pacientes/${a.patient.id}`" class="name">{{ a.patient.name }}</RouterLink>
                <p class="muted small truncate">{{ a.reason || modality[a.modality] }}</p>
              </div>
              <RouterLink v-if="a.modality === 'TELE' && canJoin(a.startsAt, a.status)" :to="`/teleconsulta/${a.id}`" class="btn btn-primary btn-sm btn-icon" title="Iniciar teleconsulta"><Video /></RouterLink>
              <StatusBadge v-else :status="a.status" />
            </div>
          </div>
          <EmptyState v-else :icon="CalendarDays" title="Dia livre" text="Nenhuma consulta agendada para esta data." />
        </div>

        <!-- Pendências de assinatura -->
        <div class="card">
          <div class="card-header">
            <div><h2>Pendências de assinatura</h2><p>Receitas, atestados e pedidos de exame</p></div>
            <button v-if="pending.length" class="btn btn-primary btn-sm" @click="signing = pending.map((d) => d.id)"><FileSignature /> Assinar todas</button>
          </div>
          <div v-if="pending.length" class="list">
            <div v-for="d in pending.slice(0, 5)" :key="d.id" class="list-item">
              <div class="avatar avatar-sm">{{ initials(d.patient.name) }}</div>
              <div class="grow">
                <strong>{{ documentType[d.type] }}</strong>
                <p class="muted small truncate">{{ d.patient.name }} · {{ fmtDate(d.createdAt) }}</p>
              </div>
              <button class="btn btn-soft btn-sm" @click="signing = [d.id]">Assinar</button>
            </div>
            <RouterLink to="/medico/assinaturas" class="list-item clickable more">Ver todas as pendências <ArrowRight :size="14" /></RouterLink>
          </div>
          <EmptyState v-else :icon="Inbox" title="Tudo assinado" text="Nenhum documento aguardando sua assinatura." />
        </div>
      </div>
    </div>

    <SignModal v-if="signing" :ids="signing" @close="signing = null" @signed="onSigned" />
  </div>
</template>

<style scoped>
.main-grid { display: grid; grid-template-columns: minmax(0, 1fr) 360px; gap: 24px; align-items: start; }
.day-list { max-height: 360px; overflow-y: auto; }
.name { color: var(--text); font-weight: 600; }
.more { justify-content: center; gap: 6px; font-size: 13px; font-weight: 500; color: var(--blue-700); text-decoration: none !important; }
@media (max-width: 1200px) { .main-grid { grid-template-columns: 1fr; } }
</style>
