import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import { useAuth } from '@/stores/auth';
import AppLayout from '@/layouts/AppLayout.vue';

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: () => useAuth().homePath },

  // Públicas
  { path: '/login', name: 'login', component: () => import('@/views/auth/LoginView.vue'), meta: { guest: true } },
  { path: '/cadastro', name: 'register', component: () => import('@/views/auth/RegisterView.vue'), meta: { guest: true } },
  { path: '/verificar/:code?', name: 'verify', component: () => import('@/views/public/VerifyDocumentView.vue'), meta: { public: true } },

  // Paciente
  {
    path: '/paciente',
    component: AppLayout,
    meta: { role: 'PATIENT' },
    children: [
      { path: '', name: 'patient-home', component: () => import('@/views/patient/PatientHome.vue'), meta: { title: 'Início' } },
      { path: 'agendar', name: 'book', component: () => import('@/views/patient/BookAppointment.vue'), meta: { title: 'Agendar consulta' } },
      { path: 'consultas', name: 'patient-appointments', component: () => import('@/views/patient/PatientAppointments.vue'), meta: { title: 'Minhas consultas' } },
      { path: 'receitas', name: 'patient-prescriptions', component: () => import('@/views/patient/PatientPrescriptions.vue'), meta: { title: 'Receitas eletrônicas' } },
      { path: 'documentos', name: 'patient-documents', component: () => import('@/views/patient/PatientDocuments.vue'), meta: { title: 'Atestados e exames' } },
      { path: 'saude', name: 'patient-health', component: () => import('@/views/patient/PatientHealth.vue'), meta: { title: 'Meu prontuário' } },
    ],
  },

  // Médico
  {
    path: '/medico',
    component: AppLayout,
    meta: { role: 'DOCTOR' },
    children: [
      { path: '', name: 'doctor-home', component: () => import('@/views/doctor/DoctorHome.vue'), meta: { title: 'Painel' } },
      { path: 'agenda', name: 'doctor-agenda', component: () => import('@/views/doctor/DoctorAgenda.vue'), meta: { title: 'Agenda' } },
      { path: 'assinaturas', name: 'doctor-signatures', component: () => import('@/views/doctor/DoctorSignatures.vue'), meta: { title: 'Pendências de assinatura' } },
      { path: 'pacientes', name: 'doctor-patients', component: () => import('@/views/doctor/DoctorPatients.vue'), meta: { title: 'Pacientes' } },
      { path: 'pacientes/:id', name: 'patient-record', component: () => import('@/views/doctor/PatientRecord.vue'), meta: { title: 'Prontuário' } },
      { path: 'documentos', name: 'doctor-documents', component: () => import('@/views/doctor/DoctorDocuments.vue'), meta: { title: 'Documentos emitidos' } },
    ],
  },

  // Compartilhadas
  {
    path: '/',
    component: AppLayout,
    children: [
      { path: 'perfil', name: 'profile', component: () => import('@/views/shared/ProfileView.vue'), meta: { title: 'Meu perfil' } },
      { path: 'documento/:id', name: 'document', component: () => import('@/views/shared/DocumentView.vue'), meta: { title: 'Documento' } },
    ],
  },
  { path: '/teleconsulta/:id', name: 'room', component: () => import('@/views/shared/TeleconsultaRoom.vue') },
  { path: '/:pathMatch(.*)*', redirect: '/' },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
});

router.beforeEach((to) => {
  const auth = useAuth();
  if (to.meta.public) return true;
  if (to.meta.guest) return auth.isAuthenticated ? auth.homePath : true;
  if (!auth.isAuthenticated) return { name: 'login', query: { redirect: to.fullPath } };

  const role = to.matched.find((r) => r.meta.role)?.meta.role;
  if (role && role !== auth.user?.role) return auth.homePath;
  return true;
});

router.afterEach((to) => {
  const title = to.matched.slice().reverse().find((r) => r.meta.title)?.meta.title;
  document.title = title ? `${title} · HealthTech` : 'HealthTech';
});

export default router;
