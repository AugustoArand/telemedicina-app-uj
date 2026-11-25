<script setup lang="ts">
import {
  CalendarDays, CalendarPlus, ClipboardList, FileSignature, FileText, HeartPulse, Home, LogOut, Menu,
  Pill, Stethoscope, User, Users, X,
} from 'lucide-vue-next';
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '@/api';
import { useAuth } from '@/stores/auth';
import { initials } from '@/utils/format';

const auth = useAuth();
const route = useRoute();
const router = useRouter();
const open = ref(false);
const pending = ref(0);

const nav = computed(() =>
  auth.isDoctor
    ? [
        { to: '/medico', label: 'Painel', icon: Home, exact: true },
        { to: '/medico/agenda', label: 'Agenda', icon: CalendarDays },
        { to: '/medico/assinaturas', label: 'Assinaturas', icon: FileSignature, badge: pending.value },
        { to: '/medico/pacientes', label: 'Pacientes', icon: Users },
        { to: '/medico/documentos', label: 'Documentos emitidos', icon: FileText },
      ]
    : [
        { to: '/paciente', label: 'Início', icon: Home, exact: true },
        { to: '/paciente/agendar', label: 'Agendar consulta', icon: CalendarPlus },
        { to: '/paciente/consultas', label: 'Minhas consultas', icon: CalendarDays },
        { to: '/paciente/receitas', label: 'Receitas', icon: Pill },
        { to: '/paciente/documentos', label: 'Atestados e exames', icon: ClipboardList },
        { to: '/paciente/saude', label: 'Meu prontuário', icon: HeartPulse },
      ],
);

const isActive = (to: string, exact?: boolean) => (exact ? route.path === to : route.path.startsWith(to));

async function loadPending() {
  if (!auth.isDoctor) return;
  const docs = await api.documents().catch(() => []);
  pending.value = docs.filter((d) => d.status === 'PENDING_SIGNATURE' || d.status === 'REQUESTED').length;
}
onMounted(loadPending);
watch(() => route.fullPath, () => { open.value = false; loadPending(); });

function logout() {
  auth.logout();
  router.push('/login');
}
</script>

<template>
  <div class="shell">
    <aside class="sidebar" :class="{ open }">
      <div class="brand">
        <div class="logo"><Stethoscope :size="18" /></div>
        <div>
          <strong>HealthTech</strong>
          <span>{{ auth.isDoctor ? 'Área médica' : 'Área do paciente' }}</span>
        </div>
        <button class="btn btn-ghost btn-icon btn-sm close" aria-label="Fechar menu" @click="open = false"><X /></button>
      </div>

      <nav class="nav">
        <RouterLink v-for="item in nav" :key="item.to" :to="item.to" class="nav-item" :class="{ active: isActive(item.to, item.exact) }">
          <component :is="item.icon" :size="18" />
          <span class="grow">{{ item.label }}</span>
          <span v-if="item.badge" class="nav-badge">{{ item.badge }}</span>
        </RouterLink>
      </nav>

      <div class="sidebar-foot">
        <RouterLink to="/perfil" class="nav-item" :class="{ active: route.path === '/perfil' }">
          <User :size="18" /><span>Meu perfil</span>
        </RouterLink>
        <button class="nav-item" @click="logout"><LogOut :size="18" /><span>Sair</span></button>
      </div>
    </aside>
    <div v-if="open" class="scrim" @click="open = false" />

    <div class="main">
      <header class="topbar no-print">
        <button class="btn btn-ghost btn-icon menu" aria-label="Abrir menu" @click="open = true"><Menu /></button>
        <div class="grow" />
        <RouterLink to="/perfil" class="me">
          <div class="text-right">
            <strong>{{ auth.user?.name }}</strong>
            <span>{{ auth.isDoctor ? `${auth.user?.specialty} · CRM ${auth.user?.crm}/${auth.user?.crmUf}` : auth.user?.insurancePlan?.name ?? 'Particular' }}</span>
          </div>
          <div class="avatar">{{ initials(auth.user?.name) }}</div>
        </RouterLink>
      </header>
      <RouterView v-slot="{ Component }">
        <Transition name="fade" mode="out-in"><component :is="Component" :key="route.path" /></Transition>
      </RouterView>
    </div>
  </div>
</template>

<style scoped>
.shell { min-height: 100vh; }
.sidebar {
  position: fixed; inset: 0 auto 0 0; width: var(--sidebar-w); z-index: 40;
  display: flex; flex-direction: column; background: var(--surface); border-right: 1px solid var(--border);
  padding: 16px 12px;
}
.brand { display: flex; align-items: center; gap: 10px; padding: 4px 8px 20px; }
.brand strong { display: block; font-size: 15px; letter-spacing: -0.01em; }
.brand span { font-size: 12px; color: var(--text-muted); }
.logo { width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; background: var(--blue-600); color: #fff; }
.close { display: none; margin-left: auto; }
.nav { display: flex; flex-direction: column; gap: 2px; flex: 1; }
.nav-item {
  display: flex; align-items: center; gap: 10px; padding: 9px 10px; border-radius: 8px; border: 0; background: none;
  color: var(--gray-600); font-weight: 500; font-size: 13.5px; text-decoration: none !important; width: 100%; text-align: left;
}
.nav-item:hover { background: var(--gray-50); color: var(--gray-900); }
.nav-item.active { background: var(--blue-50); color: var(--blue-700); }
.nav-badge { min-width: 20px; height: 20px; padding: 0 6px; border-radius: 99px; background: var(--blue-600); color: #fff; font-size: 11px; display: grid; place-items: center; }
.sidebar-foot { border-top: 1px solid var(--border); padding-top: 10px; display: flex; flex-direction: column; gap: 2px; }
.main { margin-left: var(--sidebar-w); min-height: 100vh; }
.topbar {
  position: sticky; top: 0; z-index: 30; height: 64px; display: flex; align-items: center; gap: 12px; padding: 0 32px;
  background: rgba(246, 247, 249, 0.85); backdrop-filter: blur(8px); border-bottom: 1px solid var(--border);
}
.menu { display: none; }
.me { display: flex; align-items: center; gap: 12px; text-decoration: none !important; color: inherit; }
.me strong { display: block; font-size: 13.5px; }
.me span { font-size: 12px; color: var(--text-muted); }
.scrim { position: fixed; inset: 0; background: rgba(17, 24, 39, 0.35); z-index: 35; }
@media (max-width: 960px) {
  .sidebar { transform: translateX(-100%); transition: transform 0.2s; box-shadow: var(--shadow-lg); }
  .sidebar.open { transform: none; }
  .close, .menu { display: inline-flex; }
  .main { margin-left: 0; }
  .topbar { padding: 0 16px; }
}
@media (max-width: 520px) { .me .text-right { display: none; } }
@media print { .sidebar { display: none; } .main { margin: 0; } }
</style>
