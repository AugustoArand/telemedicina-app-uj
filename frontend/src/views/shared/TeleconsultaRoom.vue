<script setup lang="ts">
import {
  ArrowLeft, FilePlus, Mic, MicOff, MessageSquare, MonitorUp, PhoneOff, Send, ShieldCheck, Stethoscope, TriangleAlert, Video, VideoOff,
} from 'lucide-vue-next';
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '@/api';
import { apiError } from '@/api/http';
import BaseModal from '@/components/BaseModal.vue';
import IssueDocumentModal from '@/components/IssueDocumentModal.vue';
import NoteForm from '@/components/NoteForm.vue';
import { useAuth } from '@/stores/auth';
import { useToast } from '@/stores/toast';
import type { Appointment } from '@/types';
import { fmtTime, initials } from '@/utils/format';

const route = useRoute();
const router = useRouter();
const auth = useAuth();
const toast = useToast();
const id = route.params.id as string;

const appt = ref<Appointment | null>(null);
const error = ref('');
const localVideo = ref<HTMLVideoElement>();
let stream: MediaStream | null = null;
let screen: MediaStream | null = null;
const micOn = ref(true);
const camOn = ref(true);
const sharing = ref(false);
const mediaError = ref('');
const elapsed = ref(0);
let timer: number | undefined;
const panel = ref<'record' | 'chat'>(auth.isDoctor ? 'record' : 'chat');
const confirmEnd = ref(false);
const issuing = ref(false);

const messages = ref<{ me: boolean; text: string; at: Date }[]>([]);
const draft = ref('');
const chatBox = ref<HTMLElement>();

const other = computed(() => (appt.value ? (auth.isDoctor ? appt.value.patient : appt.value.doctor) : null));
const clock = computed(() => `${String(Math.floor(elapsed.value / 60)).padStart(2, '0')}:${String(elapsed.value % 60).padStart(2, '0')}`);

onMounted(async () => {
  try {
    appt.value = await api.joinRoom(id);
  } catch (e) {
    error.value = apiError(e);
    return;
  }
  timer = window.setInterval(() => elapsed.value++, 1000);
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    await nextTick();
    if (localVideo.value) localVideo.value.srcObject = stream;
  } catch {
    mediaError.value = 'Não foi possível acessar câmera/microfone. Verifique as permissões do navegador.';
    camOn.value = false;
    micOn.value = false;
  }
  messages.value.push({ me: false, text: auth.isDoctor ? 'Paciente notificado de que a sala está aberta.' : 'Você entrou na sala. O médico será notificado.', at: new Date() });
});

function stopAll() {
  stream?.getTracks().forEach((t) => t.stop());
  screen?.getTracks().forEach((t) => t.stop());
  clearInterval(timer);
}
onBeforeUnmount(stopAll);

function toggleMic() {
  micOn.value = !micOn.value;
  stream?.getAudioTracks().forEach((t) => (t.enabled = micOn.value));
}
function toggleCam() {
  camOn.value = !camOn.value;
  stream?.getVideoTracks().forEach((t) => (t.enabled = camOn.value));
}
async function toggleShare() {
  if (sharing.value) {
    screen?.getTracks().forEach((t) => t.stop());
    sharing.value = false;
    if (localVideo.value) localVideo.value.srcObject = stream;
    return;
  }
  try {
    screen = await navigator.mediaDevices.getDisplayMedia({ video: true });
    sharing.value = true;
    if (localVideo.value) localVideo.value.srcObject = screen;
    screen.getVideoTracks()[0].onended = () => toggleShare();
  } catch { /* usuário cancelou */ }
}

async function send() {
  if (!draft.value.trim()) return;
  messages.value.push({ me: true, text: draft.value.trim(), at: new Date() });
  draft.value = '';
  await nextTick();
  chatBox.value?.scrollTo({ top: chatBox.value.scrollHeight, behavior: 'smooth' });
}

async function leave(finish = false) {
  if (finish) {
    try {
      await api.setAppointmentStatus(id, 'COMPLETED');
      toast.success('Atendimento finalizado');
    } catch (e) {
      toast.error(apiError(e));
    }
  }
  stopAll();
  router.push(auth.isDoctor ? '/medico/agenda' : '/paciente/consultas');
}
</script>

<template>
  <div class="room">
    <div v-if="error" class="center">
      <div class="card card-body stack" style="max-width: 420px; text-align: center; align-items: center">
        <TriangleAlert :size="28" style="color: var(--amber-600)" />
        <h2>Não foi possível entrar na sala</h2>
        <p class="muted">{{ error }}</p>
        <button class="btn btn-secondary" @click="router.back()"><ArrowLeft /> Voltar</button>
      </div>
    </div>

    <template v-else-if="appt">
      <header class="bar">
        <div class="row" style="gap: 10px">
          <div class="logo"><Stethoscope :size="16" /></div>
          <div>
            <strong>Teleconsulta</strong>
            <p class="sub">{{ other?.name }} · agendada para {{ fmtTime(appt.startsAt) }}</p>
          </div>
        </div>
        <div class="row">
          <span class="secure"><ShieldCheck :size="14" /> Criptografada</span>
          <span class="rec"><i /> {{ clock }}</span>
        </div>
      </header>

      <div class="body">
        <main class="stage">
          <div class="remote">
            <div class="avatar huge">{{ initials(other?.name) }}</div>
            <p>Aguardando {{ other?.name }} entrar…</p>
            <span class="hint-dark">A transmissão de vídeo entre participantes (WebRTC) será conectada aqui.</span>
          </div>
          <div class="local" :class="{ off: !camOn && !sharing }">
            <video ref="localVideo" autoplay playsinline muted />
            <div v-if="!camOn && !sharing" class="local-off"><div class="avatar">{{ initials(auth.user?.name) }}</div></div>
            <span class="tag">Você{{ sharing ? ' · compartilhando tela' : '' }}</span>
          </div>
          <p v-if="mediaError" class="media-err">{{ mediaError }}</p>

          <div class="controls">
            <button class="ctl" :class="{ off: !micOn }" :title="micOn ? 'Desativar microfone' : 'Ativar microfone'" @click="toggleMic"><component :is="micOn ? Mic : MicOff" :size="20" /></button>
            <button class="ctl" :class="{ off: !camOn }" :title="camOn ? 'Desativar câmera' : 'Ativar câmera'" @click="toggleCam"><component :is="camOn ? Video : VideoOff" :size="20" /></button>
            <button class="ctl" :class="{ active: sharing }" title="Compartilhar tela" @click="toggleShare"><MonitorUp :size="20" /></button>
            <button class="ctl end" title="Encerrar" @click="auth.isDoctor ? (confirmEnd = true) : leave()"><PhoneOff :size="20" /></button>
          </div>
        </main>

        <aside class="side">
          <div class="tabs" style="padding: 0 8px">
            <button v-if="auth.isDoctor" :class="{ active: panel === 'record' }" @click="panel = 'record'">Prontuário</button>
            <button :class="{ active: panel === 'chat' }" @click="panel = 'chat'"><MessageSquare :size="14" style="vertical-align: -2px" /> Chat</button>
          </div>

          <div v-if="panel === 'record' && auth.isDoctor" class="side-body">
            <div class="stack">
              <div>
                <h3>{{ appt.patient.name }}</h3>
                <p class="muted small">Motivo: {{ appt.reason || 'não informado' }}</p>
              </div>
              <div v-if="appt.patient.allergies?.length" class="alert small"><TriangleAlert :size="14" /> Alergias: {{ appt.patient.allergies.join(', ') }}</div>
              <div class="row">
                <button class="btn btn-soft btn-sm grow" @click="issuing = true"><FilePlus /> Emitir documento</button>
                <RouterLink :to="`/medico/pacientes/${appt.patient.id}`" target="_blank" class="btn btn-secondary btn-sm">Histórico</RouterLink>
              </div>
              <hr class="divider" />
              <NoteForm :patient-id="appt.patient.id" :appointment-id="appt.id" compact />
            </div>
          </div>

          <div v-else class="chat">
            <div ref="chatBox" class="msgs">
              <div v-for="(m, i) in messages" :key="i" class="msg" :class="{ me: m.me }">
                <p>{{ m.text }}</p><span>{{ fmtTime(m.at) }}</span>
              </div>
            </div>
            <form class="row composer" @submit.prevent="send">
              <input v-model="draft" class="input" placeholder="Escreva uma mensagem…" />
              <button class="btn btn-primary btn-icon" aria-label="Enviar"><Send /></button>
            </form>
          </div>
        </aside>
      </div>
    </template>

    <BaseModal v-if="confirmEnd" title="Encerrar teleconsulta" @close="confirmEnd = false">
      <p class="muted">Deseja finalizar o atendimento? A consulta será marcada como realizada.</p>
      <template #footer>
        <button class="btn btn-secondary" @click="leave(false)">Apenas sair</button>
        <button class="btn btn-primary" @click="leave(true)">Finalizar atendimento</button>
      </template>
    </BaseModal>

    <IssueDocumentModal v-if="issuing && appt" :patient-id="appt.patient.id" :patient-name="appt.patient.name" :appointment-id="appt.id" @close="issuing = false" @done="issuing = false" />
  </div>
</template>

<style scoped>
.room { height: 100vh; display: flex; flex-direction: column; background: var(--gray-900); color: #fff; }
.center { flex: 1; display: grid; place-items: center; color: var(--text); background: var(--gray-50); }
.bar { height: 60px; display: flex; align-items: center; justify-content: space-between; padding: 0 20px; border-bottom: 1px solid rgba(255,255,255,0.08); }
.logo { width: 30px; height: 30px; border-radius: 8px; display: grid; place-items: center; background: var(--blue-600); }
.sub { font-size: 12px; color: rgba(255,255,255,0.55); }
.secure { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: rgba(255,255,255,0.6); }
.rec { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 99px; background: rgba(255,255,255,0.08); font-variant-numeric: tabular-nums; font-size: 13px; }
.rec i { width: 8px; height: 8px; border-radius: 50%; background: #f04438; animation: pulse 1.6s infinite; }
@keyframes pulse { 50% { opacity: 0.3; } }
.body { flex: 1; display: grid; grid-template-columns: 1fr 380px; min-height: 0; }
.stage { position: relative; display: flex; align-items: center; justify-content: center; padding: 20px; }
.remote { width: 100%; height: 100%; border-radius: 16px; background: #1b2130; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; }
.remote p { color: rgba(255,255,255,0.75); }
.hint-dark { font-size: 12px; color: rgba(255,255,255,0.35); }
.avatar.huge { width: 96px; height: 96px; font-size: 32px; background: #2a3346; color: var(--blue-200); }
.local { position: absolute; right: 36px; bottom: 104px; width: 240px; aspect-ratio: 16/10; border-radius: 12px; overflow: hidden; background: #2a3346; box-shadow: 0 10px 30px rgba(0,0,0,0.4); border: 1px solid rgba(255,255,255,0.1); }
.local video { width: 100%; height: 100%; object-fit: cover; transform: scaleX(-1); }
.local.off video { visibility: hidden; }
.local-off { position: absolute; inset: 0; display: grid; place-items: center; }
.tag { position: absolute; left: 8px; bottom: 8px; font-size: 11px; padding: 2px 8px; border-radius: 6px; background: rgba(0,0,0,0.5); }
.media-err { position: absolute; top: 32px; left: 50%; transform: translateX(-50%); padding: 8px 14px; border-radius: 8px; background: rgba(217,45,32,0.9); font-size: 13px; }
.controls { position: absolute; bottom: 32px; left: 50%; transform: translateX(-50%); display: flex; gap: 12px; padding: 10px; border-radius: 99px; background: rgba(17,24,39,0.7); backdrop-filter: blur(8px); border: 1px solid rgba(255,255,255,0.08); }
.ctl { width: 48px; height: 48px; border-radius: 50%; border: 0; display: grid; place-items: center; background: rgba(255,255,255,0.12); color: #fff; transition: background 0.15s; }
.ctl:hover { background: rgba(255,255,255,0.2); }
.ctl.off { background: #fff; color: var(--gray-900); }
.ctl.active { background: var(--blue-600); }
.ctl.end { background: #d92d20; width: 60px; border-radius: 24px; }
.ctl.end:hover { background: #b42318; }
.side { background: var(--surface); color: var(--text); display: flex; flex-direction: column; min-height: 0; border-left: 1px solid var(--border); }
.side-body { padding: 16px; overflow-y: auto; flex: 1; }
.alert { display: flex; gap: 6px; align-items: center; padding: 8px 10px; border-radius: 8px; background: var(--red-50); color: var(--red-600); }
.chat { flex: 1; display: flex; flex-direction: column; min-height: 0; }
.msgs { flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 10px; }
.msg { max-width: 80%; align-self: flex-start; }
.msg p { padding: 8px 12px; border-radius: 12px 12px 12px 4px; background: var(--gray-100); font-size: 13.5px; }
.msg span { font-size: 11px; color: var(--text-muted); padding: 0 4px; }
.msg.me { align-self: flex-end; text-align: right; }
.msg.me p { background: var(--blue-600); color: #fff; border-radius: 12px 12px 4px 12px; text-align: left; }
.composer { padding: 12px; border-top: 1px solid var(--border); gap: 8px; }
@media (max-width: 960px) {
  .body { grid-template-columns: 1fr; grid-template-rows: 1fr 45vh; }
  .local { width: 140px; right: 28px; bottom: 100px; }
}
</style>
