<script setup lang="ts">
import { Building, CalendarPlus, CalendarX, Video } from 'lucide-vue-next';
import { computed, onMounted, ref } from 'vue';
import { api } from '@/api';
import { apiError } from '@/api/http';
import EmptyState from '@/components/EmptyState.vue';
import PageHeader from '@/components/PageHeader.vue';
import StatusBadge from '@/components/StatusBadge.vue';
import { useToast } from '@/stores/toast';
import type { Appointment } from '@/types';
import { canJoin, fmtLongDate, fmtTime, initials, modality } from '@/utils/format';

const toast = useToast();
const items = ref<Appointment[]>([]);
const tab = ref<'next' | 'past'>('next');
const loading = ref(true);

const ACTIVE = ['SCHEDULED', 'CONFIRMED', 'IN_PROGRESS'];
const upcoming = computed(() => items.value.filter((a) => ACTIVE.includes(a.status) && new Date(a.startsAt).getTime() > Date.now() - 90 * 60_000));
const past = computed(() => items.value.filter((a) => !upcoming.value.includes(a)).reverse());
const list = computed(() => (tab.value === 'next' ? upcoming.value : past.value));

async function load() {
  loading.value = true;
  items.value = await api.appointments();
  loading.value = false;
}
onMounted(load);

async function cancel(a: Appointment) {
  try {
    await api.setAppointmentStatus(a.id, 'CANCELED');
    toast.success('Consulta cancelada');
    load();
  } catch (e) {
    toast.error(apiError(e));
  }
}
</script>

<template>
  <div class="page">
    <PageHeader title="Minhas consultas" subtitle="Consultas agendadas e histórico de atendimentos.">
      <RouterLink to="/paciente/agendar" class="btn btn-primary"><CalendarPlus /> Nova consulta</RouterLink>
    </PageHeader>

    <div class="card">
      <div class="tabs" style="padding: 0 12px">
        <button :class="{ active: tab === 'next' }" @click="tab = 'next'">Próximas <span class="count">{{ upcoming.length }}</span></button>
        <button :class="{ active: tab === 'past' }" @click="tab = 'past'">Histórico <span class="count">{{ past.length }}</span></button>
      </div>
      <div v-if="loading" class="card-body stack"><div v-for="i in 3" :key="i" class="skeleton" style="height: 56px" /></div>
      <div v-else-if="list.length" class="list">
        <div v-for="a in list" :key="a.id" class="list-item">
          <div class="time-chip"><strong>{{ fmtTime(a.startsAt) }}</strong><span>{{ new Date(a.startsAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '') }}</span></div>
          <div class="avatar">{{ initials(a.doctor.name) }}</div>
          <div class="grow">
            <strong>{{ a.doctor.name }}</strong>
            <p class="muted small truncate">
              {{ a.doctor.specialty }} · {{ fmtLongDate(a.startsAt) }} ·
              <component :is="a.modality === 'TELE' ? Video : Building" :size="12" style="vertical-align: -1px" /> {{ modality[a.modality] }} ·
              {{ a.billing === 'CONVENIO' ? a.insurancePlan?.name : 'Particular' }}
            </p>
          </div>
          <StatusBadge :status="a.status" />
          <template v-if="tab === 'next'">
            <RouterLink v-if="a.modality === 'TELE'" :to="`/teleconsulta/${a.id}`" class="btn btn-sm" :class="canJoin(a.startsAt, a.status) ? 'btn-primary' : 'btn-secondary'"><Video /> Sala</RouterLink>
            <button v-if="a.status !== 'IN_PROGRESS'" class="btn btn-danger btn-sm" @click="cancel(a)">Cancelar</button>
          </template>
        </div>
      </div>
      <EmptyState v-else :icon="CalendarX" :title="tab === 'next' ? 'Nenhuma consulta agendada' : 'Sem histórico ainda'" text="Quando você agendar uma consulta, ela aparecerá aqui.">
        <RouterLink v-if="tab === 'next'" to="/paciente/agendar" class="btn btn-soft btn-sm">Agendar agora</RouterLink>
      </EmptyState>
    </div>
  </div>
</template>
