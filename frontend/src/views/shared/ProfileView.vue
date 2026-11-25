<script setup lang="ts">
import { Save } from 'lucide-vue-next';
import { onMounted, reactive, ref } from 'vue';
import { api } from '@/api';
import { apiError } from '@/api/http';
import PageHeader from '@/components/PageHeader.vue';
import { useAuth } from '@/stores/auth';
import { useToast } from '@/stores/toast';
import type { InsurancePlan } from '@/types';
import { fmtCpf, initials } from '@/utils/format';

const auth = useAuth();
const toast = useToast();
const plans = ref<InsurancePlan[]>([]);
const saving = ref(false);
const u = auth.user!;

const form = reactive({
  name: u.name, phone: u.phone ?? '', birthDate: u.birthDate ?? '',
  careType: u.careType ?? 'PARTICULAR', insurancePlanId: u.insurancePlan?.id ?? '', insuranceCardNumber: u.insuranceCardNumber ?? '',
  bio: u.bio ?? '', consultationPrice: u.consultationPrice ?? undefined,
});

onMounted(async () => { if (!auth.isDoctor) plans.value = await api.insurancePlans(); });

async function save() {
  saving.value = true;
  try {
    const base = { name: form.name, phone: form.phone || undefined, birthDate: form.birthDate || undefined };
    const payload = auth.isDoctor
      ? { ...base, bio: form.bio, consultationPrice: form.consultationPrice }
      : { ...base, careType: form.careType, ...(form.careType === 'CONVENIO' ? { insurancePlanId: form.insurancePlanId, insuranceCardNumber: form.insuranceCardNumber } : {}) };
    auth.setUser(await api.updateProfile(payload));
    toast.success('Perfil atualizado');
  } catch (e) {
    toast.error(apiError(e));
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div class="page" style="max-width: 880px">
    <PageHeader title="Meu perfil" subtitle="Gerencie seus dados pessoais e preferências." />
    <form class="stack-lg" @submit.prevent="save">
      <div class="card card-body row" style="gap: 16px">
        <div class="avatar avatar-lg">{{ initials(u.name) }}</div>
        <div class="grow"><h2>{{ auth.user?.name }}</h2><p class="muted small">{{ u.email }} · CPF {{ fmtCpf(u.cpf) }}</p></div>
        <span class="badge badge-blue plain">{{ auth.isDoctor ? 'Médico' : 'Paciente' }}</span>
      </div>

      <section class="card">
        <div class="card-header"><h2>Dados pessoais</h2></div>
        <div class="card-body stack">
          <div class="field"><label>Nome completo</label><input v-model="form.name" class="input" /></div>
          <div class="grid-2">
            <div class="field"><label>Celular</label><input v-model="form.phone" class="input" /></div>
            <div class="field"><label>Data de nascimento</label><input v-model="form.birthDate" type="date" class="input" /></div>
          </div>
        </div>
      </section>

      <section v-if="!auth.isDoctor" class="card">
        <div class="card-header"><div><h2>Forma de atendimento</h2><p>Convênio ou consultas avulsas (particular)</p></div></div>
        <div class="card-body stack">
          <div class="segmented" style="align-self: flex-start">
            <button type="button" :class="{ active: form.careType === 'CONVENIO' }" @click="form.careType = 'CONVENIO'">Convênio</button>
            <button type="button" :class="{ active: form.careType === 'PARTICULAR' }" @click="form.careType = 'PARTICULAR'">Avulsa</button>
          </div>
          <div v-if="form.careType === 'CONVENIO'" class="grid-2">
            <div class="field"><label>Convênio</label><select v-model="form.insurancePlanId" class="select"><option value="" disabled>Selecione</option><option v-for="p in plans" :key="p.id" :value="p.id">{{ p.name }}</option></select></div>
            <div class="field"><label>Carteirinha</label><input v-model="form.insuranceCardNumber" class="input" /></div>
          </div>
        </div>
      </section>

      <section v-else class="card">
        <div class="card-header"><div><h2>Dados profissionais</h2><p>CRM {{ u.crm }}/{{ u.crmUf }} · {{ u.specialty }}</p></div></div>
        <div class="card-body stack">
          <div class="field"><label>Apresentação</label><textarea v-model="form.bio" class="textarea" rows="3" /><span class="hint">Exibida para pacientes no agendamento.</span></div>
          <div class="field" style="max-width: 240px"><label>Valor da consulta particular (R$)</label><input v-model.number="form.consultationPrice" type="number" step="10" class="input" /></div>
        </div>
      </section>

      <div class="row" style="justify-content: flex-end"><button class="btn btn-primary" :disabled="saving"><Save /> {{ saving ? 'Salvando…' : 'Salvar alterações' }}</button></div>
    </form>
  </div>
</template>
