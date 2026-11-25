<script setup lang="ts">
import { ArrowLeft, Building2, Check, Search, Stethoscope, User, Wallet } from 'lucide-vue-next';
import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '@/api';
import { apiError } from '@/api/http';
import AuthLayout from '@/layouts/AuthLayout.vue';
import { useAuth } from '@/stores/auth';
import { useToast } from '@/stores/toast';
import type { InsurancePlan } from '@/types';

const auth = useAuth();
const router = useRouter();
const toast = useToast();

const step = ref(1);
const loading = ref(false);
const error = ref('');
const plans = ref<InsurancePlan[]>([]);
const planSearch = ref('');

const form = reactive({
  role: 'PATIENT' as 'PATIENT' | 'DOCTOR',
  name: '', email: '', password: '', cpf: '', phone: '', birthDate: '',
  careType: 'CONVENIO' as 'CONVENIO' | 'PARTICULAR',
  insurancePlanId: '', insuranceCardNumber: '',
  crm: '', crmUf: 'SP', specialty: '', signaturePin: '',
});

const UFS = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');
const SPECIALTIES = ['Clínica Geral', 'Cardiologia', 'Dermatologia', 'Endocrinologia', 'Ginecologia', 'Neurologia', 'Ortopedia', 'Pediatria', 'Psiquiatria'];

onMounted(async () => (plans.value = await api.insurancePlans()));

const filteredPlans = computed(() =>
  plans.value.filter((p) => p.name.toLowerCase().includes(planSearch.value.toLowerCase())),
);

function maskCpf(e: Event) {
  const d = (e.target as HTMLInputElement).value.replace(/\D/g, '').slice(0, 11);
  form.cpf = d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}
function maskPhone(e: Event) {
  const d = (e.target as HTMLInputElement).value.replace(/\D/g, '').slice(0, 11);
  form.phone = d.replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d{1,4})$/, '$1-$2');
}

function next() {
  error.value = '';
  if (form.name.trim().length < 3) return (error.value = 'Informe seu nome completo');
  if (!/^\S+@\S+\.\S+$/.test(form.email)) return (error.value = 'E-mail inválido');
  if (form.cpf.replace(/\D/g, '').length !== 11) return (error.value = 'CPF inválido');
  if (form.password.length < 6) return (error.value = 'A senha deve ter ao menos 6 caracteres');
  step.value = 2;
}

async function submit() {
  error.value = '';
  if (form.role === 'PATIENT' && form.careType === 'CONVENIO' && !form.insurancePlanId) {
    return (error.value = 'Selecione seu convênio');
  }
  loading.value = true;
  try {
    const base = { name: form.name, email: form.email, password: form.password, cpf: form.cpf, phone: form.phone || undefined, birthDate: form.birthDate || undefined, role: form.role };
    const payload = form.role === 'PATIENT'
      ? { ...base, careType: form.careType, ...(form.careType === 'CONVENIO' ? { insurancePlanId: form.insurancePlanId, insuranceCardNumber: form.insuranceCardNumber } : {}) }
      : { ...base, crm: form.crm, crmUf: form.crmUf, specialty: form.specialty, signaturePin: form.signaturePin };
    await auth.register(payload);
    toast.success('Conta criada com sucesso. Bem-vindo(a)!');
    router.push(auth.homePath);
  } catch (e) {
    error.value = apiError(e);
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <AuthLayout>
    <div class="steps">
      <span :class="{ on: step >= 1 }"><Check v-if="step > 1" :size="12" /><template v-else>1</template></span>
      <i :class="{ on: step > 1 }" />
      <span :class="{ on: step >= 2 }">2</span>
    </div>
    <h1>{{ step === 1 ? 'Criar conta' : form.role === 'PATIENT' ? 'Forma de atendimento' : 'Dados profissionais' }}</h1>
    <p class="muted mt-1">{{ step === 1 ? 'Leva menos de um minuto.' : form.role === 'PATIENT' ? 'Você atende pelo convênio ou prefere consultas avulsas?' : 'Usados nos documentos que você assinar.' }}</p>

    <!-- Passo 1 -->
    <form v-if="step === 1" class="stack mt-4" @submit.prevent="next">
      <div class="segmented" style="align-self: flex-start">
        <button type="button" :class="{ active: form.role === 'PATIENT' }" @click="form.role = 'PATIENT'"><User :size="14" style="vertical-align: -2px" /> Sou paciente</button>
        <button type="button" :class="{ active: form.role === 'DOCTOR' }" @click="form.role = 'DOCTOR'"><Stethoscope :size="14" style="vertical-align: -2px" /> Sou médico</button>
      </div>
      <div class="field"><label>Nome completo</label><input v-model="form.name" class="input" required autocomplete="name" /></div>
      <div class="grid-2">
        <div class="field"><label>CPF</label><input :value="form.cpf" class="input" placeholder="000.000.000-00" inputmode="numeric" required @input="maskCpf" /></div>
        <div class="field"><label>Data de nascimento</label><input v-model="form.birthDate" type="date" class="input" /></div>
      </div>
      <div class="grid-2">
        <div class="field"><label>E-mail</label><input v-model="form.email" type="email" class="input" required autocomplete="email" /></div>
        <div class="field"><label>Celular</label><input :value="form.phone" class="input" placeholder="(11) 90000-0000" inputmode="tel" @input="maskPhone" /></div>
      </div>
      <div class="field"><label>Senha</label><input v-model="form.password" type="password" class="input" required minlength="6" autocomplete="new-password" /><span class="hint">Mínimo de 6 caracteres.</span></div>
      <p v-if="error" class="form-error">{{ error }}</p>
      <button class="btn btn-primary btn-lg btn-block mt-2">Continuar</button>
    </form>

    <!-- Passo 2: paciente -->
    <form v-else-if="form.role === 'PATIENT'" class="stack mt-4" @submit.prevent="submit">
      <div class="grid-2">
        <button type="button" class="option-card" :class="{ active: form.careType === 'CONVENIO' }" @click="form.careType = 'CONVENIO'">
          <div class="ico"><Building2 :size="18" /></div>
          <div><strong>Convênio</strong><span>Use seu plano de saúde</span></div>
        </button>
        <button type="button" class="option-card" :class="{ active: form.careType === 'PARTICULAR' }" @click="form.careType = 'PARTICULAR'">
          <div class="ico"><Wallet :size="18" /></div>
          <div><strong>Avulsa</strong><span>Consultas particulares</span></div>
        </button>
      </div>

      <template v-if="form.careType === 'CONVENIO'">
        <div class="field">
          <label>Selecione seu convênio</label>
          <div class="input-icon"><Search /><input v-model="planSearch" class="input" placeholder="Buscar convênio…" /></div>
          <div class="plans">
            <button v-for="p in filteredPlans" :key="p.id" type="button" class="plan" :class="{ active: form.insurancePlanId === p.id }" @click="form.insurancePlanId = p.id">
              <span class="avatar avatar-sm">{{ p.name[0] }}</span>
              <span class="grow">{{ p.name }}</span>
              <Check v-if="form.insurancePlanId === p.id" :size="16" />
            </button>
            <p v-if="!filteredPlans.length" class="muted small" style="padding: 12px">Nenhum convênio encontrado.</p>
          </div>
        </div>
        <div class="field"><label>Número da carteirinha</label><input v-model="form.insuranceCardNumber" class="input" required /></div>
      </template>
      <p v-else class="muted small info">Você pagará cada consulta individualmente, com o valor exibido no momento do agendamento. Pode adicionar um convênio depois no seu perfil.</p>

      <p v-if="error" class="form-error">{{ error }}</p>
      <div class="row mt-2">
        <button type="button" class="btn btn-secondary btn-lg" @click="step = 1"><ArrowLeft /> Voltar</button>
        <button class="btn btn-primary btn-lg grow" :disabled="loading">{{ loading ? 'Criando conta…' : 'Criar conta' }}</button>
      </div>
    </form>

    <!-- Passo 2: médico -->
    <form v-else class="stack mt-4" @submit.prevent="submit">
      <div class="grid-2">
        <div class="field"><label>CRM</label><input v-model="form.crm" class="input" inputmode="numeric" required /></div>
        <div class="field"><label>UF</label><select v-model="form.crmUf" class="select"><option v-for="u in UFS" :key="u">{{ u }}</option></select></div>
      </div>
      <div class="field"><label>Especialidade</label>
        <select v-model="form.specialty" class="select" required><option value="" disabled>Selecione</option><option v-for="s in SPECIALTIES" :key="s">{{ s }}</option></select>
      </div>
      <div class="field"><label>PIN de assinatura digital</label><input v-model="form.signaturePin" class="input" inputmode="numeric" maxlength="6" pattern="\d{6}" placeholder="6 dígitos" required /><span class="hint">Usado para assinar receitas, atestados e pedidos de exame.</span></div>
      <p v-if="error" class="form-error">{{ error }}</p>
      <div class="row mt-2">
        <button type="button" class="btn btn-secondary btn-lg" @click="step = 1"><ArrowLeft /> Voltar</button>
        <button class="btn btn-primary btn-lg grow" :disabled="loading">{{ loading ? 'Criando conta…' : 'Criar conta' }}</button>
      </div>
    </form>

    <p class="muted mt-4" style="text-align: center">Já tem conta? <RouterLink to="/login">Entrar</RouterLink></p>
  </AuthLayout>
</template>

<style scoped>
.steps { display: flex; align-items: center; gap: 8px; margin-bottom: 20px; }
.steps span { width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; font-size: 12px; font-weight: 600; background: var(--gray-100); color: var(--gray-500); }
.steps span.on { background: var(--blue-600); color: #fff; }
.steps i { width: 32px; height: 2px; background: var(--gray-200); border-radius: 2px; }
.steps i.on { background: var(--blue-600); }
.plans { max-height: 216px; overflow-y: auto; border: 1px solid var(--border); border-radius: var(--radius-sm); }
.plan { display: flex; align-items: center; gap: 10px; width: 100%; padding: 9px 12px; border: 0; background: none; border-bottom: 1px solid var(--gray-100); text-align: left; }
.plan:last-child { border-bottom: 0; }
.plan:hover { background: var(--gray-50); }
.plan.active { background: var(--blue-50); color: var(--blue-700); font-weight: 500; }
.info { padding: 12px 14px; background: var(--gray-50); border-radius: var(--radius-sm); }
</style>
