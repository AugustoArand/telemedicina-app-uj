<script setup lang="ts">
import { Building2, Building, CalendarCheck, Check, Video, Wallet } from 'lucide-vue-next';
import { computed, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '@/api';
import { apiError } from '@/api/http';
import PageHeader from '@/components/PageHeader.vue';
import { useAuth } from '@/stores/auth';
import { useToast } from '@/stores/toast';
import type { CareType, Modality, Slot, User } from '@/types';
import { fmtLongDate, fmtMoney, fmtTime, initials, isoDay } from '@/utils/format';

const auth = useAuth();
const router = useRouter();
const toast = useToast();

const specialties = ref<string[]>([]);
const specialty = ref('');
const doctors = ref<User[]>([]);
const doctor = ref<User | null>(null);
const day = ref<Date | null>(null);
const slots = ref<Slot[]>([]);
const slot = ref<string>('');
const modalityValue = ref<Modality>('TELE');
const billing = ref<CareType>(auth.user?.careType ?? 'PARTICULAR');
const reason = ref('');
const loadingSlots = ref(false);
const saving = ref(false);

const days = computed(() => {
  const out: Date[] = [];
  const d = new Date();
  while (out.length < 14) {
    if (d.getDay() !== 0 && d.getDay() !== 6) out.push(new Date(d));
    d.setDate(d.getDate() + 1);
  }
  return out;
});

onMounted(async () => {
  [specialties.value, doctors.value] = await Promise.all([api.specialties(), api.doctors()]);
});
watch(specialty, async (s) => {
  doctors.value = await api.doctors(s || undefined);
  doctor.value = null;
});
watch([doctor, day], async () => {
  slot.value = '';
  if (!doctor.value || !day.value) return (slots.value = []);
  loadingSlots.value = true;
  slots.value = await api.slots(doctor.value.id, isoDay(day.value));
  loadingSlots.value = false;
});

const canSubmit = computed(() => doctor.value && slot.value);

async function submit() {
  if (!canSubmit.value) return;
  saving.value = true;
  try {
    await api.bookAppointment({
      doctorId: doctor.value!.id, startsAt: slot.value, modality: modalityValue.value,
      billing: billing.value, reason: reason.value || undefined,
    });
    toast.success('Consulta agendada com sucesso!');
    router.push('/paciente/consultas');
  } catch (e) {
    toast.error(apiError(e));
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div class="page">
    <PageHeader title="Agendar consulta" subtitle="Escolha o profissional, o dia e o horário que preferir." />

    <div class="layout">
      <div class="stack-lg">
        <!-- 1. Profissional -->
        <section class="card">
          <div class="card-header"><div><h2><span class="n">1</span> Profissional</h2></div></div>
          <div class="card-body stack">
            <div class="chips">
              <button class="chip-btn" :class="{ on: !specialty }" @click="specialty = ''">Todas</button>
              <button v-for="s in specialties" :key="s" class="chip-btn" :class="{ on: specialty === s }" @click="specialty = s">{{ s }}</button>
            </div>
            <div class="grid-2">
              <button v-for="d in doctors" :key="d.id" class="option-card" :class="{ active: doctor?.id === d.id }" @click="doctor = d">
                <div class="avatar">{{ initials(d.name) }}</div>
                <div class="grow">
                  <strong>{{ d.name }}</strong>
                  <span>{{ d.specialty }} · CRM {{ d.crm }}/{{ d.crmUf }}</span>
                  <p class="small muted mt-1 bio">{{ d.bio }}</p>
                </div>
                <span class="price">{{ fmtMoney(d.consultationPrice) }}</span>
              </button>
            </div>
          </div>
        </section>

        <!-- 2. Data e horário -->
        <section class="card" :class="{ disabled: !doctor }">
          <div class="card-header"><h2><span class="n">2</span> Data e horário</h2></div>
          <div class="card-body stack">
            <div class="days">
              <button v-for="d in days" :key="d.toISOString()" class="day" :class="{ on: day && isoDay(day) === isoDay(d) }" :disabled="!doctor" @click="day = d">
                <span>{{ d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '') }}</span>
                <strong>{{ d.getDate() }}</strong>
                <span>{{ d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '') }}</span>
              </button>
            </div>
            <div v-if="loadingSlots" class="slots"><div v-for="i in 12" :key="i" class="skeleton" style="height: 36px" /></div>
            <div v-else-if="slots.length" class="slots">
              <button v-for="s in slots" :key="s.startsAt" class="slot" :class="{ on: slot === s.startsAt }" :disabled="!s.available" @click="slot = s.startsAt">{{ fmtTime(s.startsAt) }}</button>
            </div>
            <p v-else-if="day" class="muted small">Sem horários neste dia.</p>
            <p v-else class="muted small">Selecione um dia para ver os horários disponíveis.</p>
          </div>
        </section>

        <!-- 3. Detalhes -->
        <section class="card">
          <div class="card-header"><h2><span class="n">3</span> Detalhes</h2></div>
          <div class="card-body stack">
            <div class="grid-2">
              <button class="option-card" :class="{ active: modalityValue === 'TELE' }" @click="modalityValue = 'TELE'"><div class="ico"><Video :size="18" /></div><div><strong>Teleconsulta</strong><span>Por vídeo, de onde estiver</span></div></button>
              <button class="option-card" :class="{ active: modalityValue === 'PRESENCIAL' }" @click="modalityValue = 'PRESENCIAL'"><div class="ico"><Building :size="18" /></div><div><strong>Presencial</strong><span>No consultório</span></div></button>
            </div>
            <div class="grid-2">
              <button class="option-card" :class="{ active: billing === 'CONVENIO' }" :disabled="!auth.user?.insurancePlan" @click="billing = 'CONVENIO'">
                <div class="ico"><Building2 :size="18" /></div>
                <div><strong>Convênio</strong><span>{{ auth.user?.insurancePlan?.name ?? 'Nenhum convênio cadastrado' }}</span></div>
              </button>
              <button class="option-card" :class="{ active: billing === 'PARTICULAR' }" @click="billing = 'PARTICULAR'"><div class="ico"><Wallet :size="18" /></div><div><strong>Avulsa (particular)</strong><span>{{ doctor ? fmtMoney(doctor.consultationPrice) : 'Pagamento por consulta' }}</span></div></button>
            </div>
            <div class="field"><label>Motivo da consulta (opcional)</label><textarea v-model="reason" class="textarea" rows="3" placeholder="Descreva brevemente seus sintomas ou o motivo." /></div>
          </div>
        </section>
      </div>

      <!-- Resumo -->
      <aside class="card summary">
        <div class="card-header"><h2>Resumo</h2></div>
        <div class="card-body stack">
          <div class="sum-row"><span class="muted">Profissional</span><strong>{{ doctor?.name ?? '—' }}</strong></div>
          <div class="sum-row"><span class="muted">Especialidade</span><strong>{{ doctor?.specialty ?? '—' }}</strong></div>
          <div class="sum-row"><span class="muted">Data</span><strong>{{ slot ? fmtLongDate(slot) : '—' }}</strong></div>
          <div class="sum-row"><span class="muted">Horário</span><strong>{{ slot ? fmtTime(slot) : '—' }}</strong></div>
          <div class="sum-row"><span class="muted">Modalidade</span><strong>{{ modalityValue === 'TELE' ? 'Teleconsulta' : 'Presencial' }}</strong></div>
          <div class="sum-row"><span class="muted">Pagamento</span><strong>{{ billing === 'CONVENIO' ? auth.user?.insurancePlan?.name : 'Particular' }}</strong></div>
          <hr class="divider" />
          <div class="sum-row"><span>Valor</span><strong class="total">{{ billing === 'CONVENIO' ? 'Coberto' : fmtMoney(doctor?.consultationPrice) }}</strong></div>
          <button class="btn btn-primary btn-lg btn-block" :disabled="!canSubmit || saving" @click="submit">
            <CalendarCheck /> {{ saving ? 'Agendando…' : 'Confirmar agendamento' }}
          </button>
          <p class="muted small" style="text-align: center"><Check :size="12" style="vertical-align: -1px" /> Cancelamento gratuito até o horário da consulta</p>
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.layout { display: grid; grid-template-columns: 1fr 320px; gap: 24px; align-items: start; }
.summary { position: sticky; top: 88px; }
.n { display: inline-grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; background: var(--blue-50); color: var(--blue-700); font-size: 12px; margin-right: 6px; }
.disabled { opacity: 0.6; }
.chip-btn { border: 1px solid var(--gray-300); background: var(--surface); padding: 5px 12px; border-radius: 99px; font-size: 13px; color: var(--gray-700); }
.chip-btn.on { background: var(--blue-600); border-color: var(--blue-600); color: #fff; }
.bio { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.price { font-weight: 600; font-size: 13px; white-space: nowrap; }
.days { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 4px; }
.day { display: flex; flex-direction: column; align-items: center; min-width: 58px; padding: 8px 0; border: 1px solid var(--gray-300); border-radius: 10px; background: var(--surface); }
.day span { font-size: 11px; color: var(--text-muted); text-transform: capitalize; }
.day strong { font-size: 18px; }
.day.on { border-color: var(--blue-600); background: var(--blue-600); color: #fff; }
.day.on span { color: rgba(255,255,255,0.8); }
.slots { display: grid; grid-template-columns: repeat(auto-fill, minmax(76px, 1fr)); gap: 8px; }
.slot { height: 36px; border: 1px solid var(--gray-300); border-radius: 8px; background: var(--surface); font-weight: 500; }
.slot:hover:not(:disabled) { border-color: var(--blue-500); color: var(--blue-700); }
.slot.on { background: var(--blue-600); border-color: var(--blue-600); color: #fff; }
.slot:disabled { background: var(--gray-50); color: var(--gray-300); text-decoration: line-through; cursor: not-allowed; }
.sum-row { display: flex; justify-content: space-between; gap: 12px; font-size: 13.5px; }
.sum-row strong { text-align: right; font-weight: 500; }
.total { font-size: 18px; font-weight: 600 !important; }
.option-card:disabled { opacity: 0.5; cursor: not-allowed; }
@media (max-width: 1000px) { .layout { grid-template-columns: 1fr; } .summary { position: static; } }
</style>
