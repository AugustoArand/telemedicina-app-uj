<script setup lang="ts">
import { Building, CalendarDays, ChevronLeft, ChevronRight, FileText, MoreHorizontal, Video } from 'lucide-vue-next';
import { computed, onMounted, ref, watch } from 'vue';
import { api } from '@/api';
import { apiError } from '@/api/http';
import EmptyState from '@/components/EmptyState.vue';
import PageHeader from '@/components/PageHeader.vue';
import StatusBadge from '@/components/StatusBadge.vue';
import { useToast } from '@/stores/toast';
import type { Appointment, AppointmentStatus } from '@/types';
import { age, fmtLongDate, fmtTime, initials, isoDay, sameDay } from '@/utils/format';

const toast = useToast();
const date = ref(new Date());
const items = ref<Appointment[]>([]);
const loading = ref(false);
const menu = ref<string | null>(null);

const week = computed(() => {
  const start = new Date(date.value);
  start.setDate(start.getDate() - start.getDay() + 1);
  return Array.from({ length: 5 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
});
const counts = ref<Record<string, number>>({});

async function load() {
  loading.value = true;
  const from = new Date(week.value[0]); from.setHours(0, 0, 0, 0);
  const to = new Date(week.value[4]); to.setHours(23, 59, 59);
  const all = await api.appointments({ from: from.toISOString(), to: to.toISOString() });
  counts.value = all.reduce<Record<string, number>>((m, a) => {
    if (a.status !== 'CANCELED') m[isoDay(new Date(a.startsAt))] = (m[isoDay(new Date(a.startsAt))] ?? 0) + 1;
    return m;
  }, {});
  items.value = all.filter((a) => sameDay(new Date(a.startsAt), date.value));
  loading.value = false;
}
onMounted(load);
watch(date, load);

const shift = (n: number) => (date.value = new Date(date.value.getFullYear(), date.value.getMonth(), date.value.getDate() + n));

async function setStatus(a: Appointment, s: AppointmentStatus) {
  menu.value = null;
  try {
    await api.setAppointmentStatus(a.id, s);
    toast.success('Status atualizado');
    load();
  } catch (e) {
    toast.error(apiError(e));
  }
}
</script>

<template>
  <div class="page" @click="menu = null">
    <PageHeader title="Agenda" :subtitle="fmtLongDate(date)">
      <button class="btn btn-secondary btn-sm" @click="date = new Date()">Hoje</button>
      <button class="btn btn-ghost btn-icon btn-sm" @click="shift(-7)"><ChevronLeft /></button>
      <button class="btn btn-ghost btn-icon btn-sm" @click="shift(7)"><ChevronRight /></button>
    </PageHeader>

    <div class="week">
      <button v-for="d in week" :key="d.toISOString()" class="wd card" :class="{ on: sameDay(d, date), today: sameDay(d, new Date()) }" @click="date = d">
        <span class="muted small" style="text-transform: capitalize">{{ d.toLocaleDateString('pt-BR', { weekday: 'long' }) }}</span>
        <strong>{{ d.getDate() }}</strong>
        <span class="small">{{ counts[isoDay(d)] ?? 0 }} consulta(s)</span>
      </button>
    </div>

    <div class="card mt-4">
      <div v-if="loading" class="card-body stack"><div v-for="i in 4" :key="i" class="skeleton" style="height: 56px" /></div>
      <div v-else-if="items.length" class="table-wrap">
        <table class="table">
          <thead><tr><th>Horário</th><th>Paciente</th><th>Motivo</th><th>Atendimento</th><th>Status</th><th /></tr></thead>
          <tbody>
            <tr v-for="a in items" :key="a.id">
              <td><strong>{{ fmtTime(a.startsAt) }}</strong></td>
              <td>
                <div class="row" style="gap: 10px">
                  <div class="avatar avatar-sm">{{ initials(a.patient.name) }}</div>
                  <div><strong>{{ a.patient.name }}</strong><p class="muted small">{{ age(a.patient.birthDate) ?? '–' }} anos</p></div>
                </div>
              </td>
              <td class="muted">{{ a.reason || '—' }}</td>
              <td>
                <div class="small"><component :is="a.modality === 'TELE' ? Video : Building" :size="13" style="vertical-align: -2px" /> {{ a.modality === 'TELE' ? 'Teleconsulta' : 'Presencial' }}</div>
                <div class="muted small">{{ a.billing === 'CONVENIO' ? a.insurancePlan?.name : 'Particular' }}</div>
              </td>
              <td><StatusBadge :status="a.status" /></td>
              <td>
                <div class="row" style="gap: 6px; justify-content: flex-end">
                  <RouterLink v-if="a.modality === 'TELE' && ['SCHEDULED','CONFIRMED','IN_PROGRESS'].includes(a.status)" :to="`/teleconsulta/${a.id}`" class="btn btn-primary btn-sm"><Video /> Iniciar</RouterLink>
                  <RouterLink :to="`/medico/pacientes/${a.patient.id}?consulta=${a.id}`" class="btn btn-secondary btn-sm"><FileText /> Prontuário</RouterLink>
                  <div class="menu-wrap" @click.stop>
                    <button class="btn btn-ghost btn-icon btn-sm" aria-label="Mais ações" @click="menu = menu === a.id ? null : a.id"><MoreHorizontal /></button>
                    <div v-if="menu === a.id" class="menu card">
                      <button v-if="a.status === 'SCHEDULED'" @click="setStatus(a, 'CONFIRMED')">Confirmar</button>
                      <button v-if="a.status === 'IN_PROGRESS'" @click="setStatus(a, 'COMPLETED')">Finalizar atendimento</button>
                      <button v-if="['SCHEDULED','CONFIRMED'].includes(a.status)" @click="setStatus(a, 'NO_SHOW')">Marcar falta</button>
                      <button v-if="['SCHEDULED','CONFIRMED'].includes(a.status)" class="danger" @click="setStatus(a, 'CANCELED')">Cancelar consulta</button>
                      <span v-if="['COMPLETED','CANCELED','NO_SHOW'].includes(a.status)" class="muted small" style="padding: 8px 12px">Sem ações</span>
                    </div>
                  </div>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <EmptyState v-else :icon="CalendarDays" title="Nenhuma consulta neste dia" />
    </div>
  </div>
</template>

<style scoped>
.week { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; }
.wd { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; padding: 14px 16px; text-align: left; transition: border-color 0.15s; }
.wd strong { font-size: 22px; }
.wd.today strong { color: var(--blue-600); }
.wd.on { border-color: var(--blue-500); box-shadow: 0 0 0 3px var(--blue-50); }
.menu-wrap { position: relative; }
.menu { position: absolute; right: 0; top: 36px; z-index: 10; min-width: 190px; padding: 4px; display: flex; flex-direction: column; box-shadow: var(--shadow-lg); }
.menu button { border: 0; background: none; text-align: left; padding: 8px 12px; border-radius: 6px; font-size: 13px; }
.menu button:hover { background: var(--gray-50); }
.menu .danger { color: var(--red-600); }
@media (max-width: 720px) { .week { grid-template-columns: repeat(5, 110px); overflow-x: auto; } }
</style>
