<script setup lang="ts">
import { Search, Users } from 'lucide-vue-next';
import { onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '@/api';
import EmptyState from '@/components/EmptyState.vue';
import PageHeader from '@/components/PageHeader.vue';
import type { User } from '@/types';
import { age, fmtCpf, initials } from '@/utils/format';

const router = useRouter();
const q = ref('');
const patients = ref<User[]>([]);
let timer: number | undefined;

const load = async () => (patients.value = await api.patients(q.value || undefined));
onMounted(load);
watch(q, () => { clearTimeout(timer); timer = window.setTimeout(load, 250); });
</script>

<template>
  <div class="page">
    <PageHeader title="Pacientes" subtitle="Pacientes com quem você possui vínculo assistencial.">
      <div class="input-icon" style="width: 280px"><Search /><input v-model="q" class="input" placeholder="Buscar por nome ou CPF" /></div>
    </PageHeader>
    <div class="card">
      <div v-if="patients.length" class="table-wrap">
        <table class="table">
          <thead><tr><th>Paciente</th><th>CPF</th><th>Idade</th><th>Atendimento</th><th>Alertas</th></tr></thead>
          <tbody>
            <tr v-for="p in patients" :key="p.id" style="cursor: pointer" @click="router.push(`/medico/pacientes/${p.id}`)">
              <td><div class="row" style="gap: 10px"><div class="avatar avatar-sm">{{ initials(p.name) }}</div><div><strong>{{ p.name }}</strong><p class="muted small">{{ p.email }}</p></div></div></td>
              <td class="muted mono">{{ fmtCpf(p.cpf) }}</td>
              <td>{{ age(p.birthDate) ?? '—' }}</td>
              <td>{{ p.careType === 'CONVENIO' ? p.insurancePlan?.name : 'Particular' }}</td>
              <td><span v-if="p.allergies?.length" class="badge badge-red">Alergia: {{ p.allergies.join(', ') }}</span><span v-else class="muted">—</span></td>
            </tr>
          </tbody>
        </table>
      </div>
      <EmptyState v-else :icon="Users" title="Nenhum paciente encontrado" />
    </div>
  </div>
</template>
