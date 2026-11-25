<script setup lang="ts">
import { ChevronLeft, ChevronRight } from 'lucide-vue-next';
import { computed } from 'vue';
import type { Appointment } from '@/types';
import { fmtTime, isoDay, sameDay } from '@/utils/format';

const props = defineProps<{ month: Date; appointments: Appointment[]; selected?: Date | null }>();
const emit = defineEmits<{ 'update:month': [Date]; select: [Date] }>();

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const today = new Date();

const title = computed(() =>
  props.month.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }).replace(/^\w/, (c) => c.toUpperCase()),
);

const byDay = computed(() => {
  const map = new Map<string, Appointment[]>();
  for (const a of props.appointments) {
    if (a.status === 'CANCELED') continue;
    const k = isoDay(new Date(a.startsAt));
    map.set(k, [...(map.get(k) ?? []), a]);
  }
  return map;
});

const cells = computed(() => {
  const y = props.month.getFullYear();
  const m = props.month.getMonth();
  const first = new Date(y, m, 1);
  const start = new Date(y, m, 1 - first.getDay());
  const weeks = Math.ceil((first.getDay() + new Date(y, m + 1, 0).getDate()) / 7);
  return Array.from({ length: weeks * 7 }, (_, i) => {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    return { date, inMonth: date.getMonth() === m, items: byDay.value.get(isoDay(date)) ?? [] };
  });
});

const shift = (n: number) => emit('update:month', new Date(props.month.getFullYear(), props.month.getMonth() + n, 1));
const goToday = () => {
  emit('update:month', new Date(today.getFullYear(), today.getMonth(), 1));
  emit('select', today);
};
const firstName = (n: string) => n.split(' ')[0];
</script>

<template>
  <div class="calendar">
    <div class="cal-head">
      <h2>{{ title }}</h2>
      <div class="row" style="gap: 6px">
        <button class="btn btn-secondary btn-sm" @click="goToday">Hoje</button>
        <button class="btn btn-ghost btn-icon btn-sm" aria-label="Mês anterior" @click="shift(-1)"><ChevronLeft /></button>
        <button class="btn btn-ghost btn-icon btn-sm" aria-label="Próximo mês" @click="shift(1)"><ChevronRight /></button>
      </div>
    </div>
    <div class="grid7 weekdays">
      <div v-for="w in WEEKDAYS" :key="w">{{ w }}</div>
    </div>
    <div class="grid7 days">
      <button
        v-for="c in cells" :key="c.date.toISOString()" class="day"
        :class="{ out: !c.inMonth, today: sameDay(c.date, today), selected: selected && sameDay(c.date, selected), weekend: [0, 6].includes(c.date.getDay()) }"
        @click="emit('select', c.date)"
      >
        <span class="num">{{ c.date.getDate() }}</span>
        <span v-for="a in c.items.slice(0, 3)" :key="a.id" class="pill" :class="[a.status.toLowerCase(), a.modality.toLowerCase()]">
          <b>{{ fmtTime(a.startsAt) }}</b> {{ firstName(a.patient.name) }}
        </span>
        <span v-if="c.items.length > 3" class="more">+{{ c.items.length - 3 }} mais</span>
      </button>
    </div>
    <div class="legend muted small">
      <span><i class="dot tele" /> Teleconsulta</span>
      <span><i class="dot presencial" /> Presencial</span>
      <span><i class="dot done" /> Realizada</span>
    </div>
  </div>
</template>

<style scoped>
.cal-head { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px; }
.grid7 { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); }
.weekdays { border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); background: var(--gray-25); }
.weekdays div { padding: 8px 10px; font-size: 11.5px; font-weight: 500; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.04em; }
.day {
  display: flex; flex-direction: column; gap: 3px; align-items: stretch; text-align: left;
  min-height: 108px; padding: 6px 6px 8px; border: 0; background: var(--surface);
  border-right: 1px solid var(--gray-100); border-bottom: 1px solid var(--gray-100); transition: background 0.12s;
}
.day:nth-child(7n) { border-right: 0; }
.day:hover { background: var(--blue-25); }
.day.weekend { background: var(--gray-25); }
.day.out { opacity: 0.45; }
.day.selected { background: var(--blue-50); box-shadow: inset 0 0 0 1.5px var(--blue-500); }
.num { font-size: 12.5px; font-weight: 500; color: var(--gray-600); width: 24px; height: 24px; display: grid; place-items: center; border-radius: 50%; }
.day.today .num { background: var(--blue-600); color: #fff; }
.pill {
  font-size: 11px; line-height: 1.3; padding: 2px 6px; border-radius: 5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  background: var(--blue-50); color: var(--blue-900); border-left: 2px solid var(--blue-500);
}
.pill.presencial { background: var(--gray-100); color: var(--gray-700); border-left-color: var(--gray-500); }
.pill.completed, .pill.no_show { opacity: 0.55; }
.pill b { font-weight: 600; }
.more { font-size: 11px; color: var(--text-muted); padding-left: 4px; }
.legend { display: flex; gap: 16px; padding: 12px 20px; }
.legend span { display: inline-flex; align-items: center; gap: 6px; }
.dot { width: 10px; height: 10px; border-radius: 3px; display: inline-block; }
.dot.tele { background: var(--blue-500); }
.dot.presencial { background: var(--gray-500); }
.dot.done { background: var(--blue-200); }
@media (max-width: 720px) {
  .day { min-height: 64px; }
  .pill { display: none; }
  .day:has(.pill)::after { content: ''; width: 6px; height: 6px; border-radius: 50%; background: var(--blue-500); margin: 2px auto 0; }
}
</style>
