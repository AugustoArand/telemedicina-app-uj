<script setup lang="ts">
import { ArrowLeft, BadgeCheck, Copy, Printer, Stethoscope } from 'lucide-vue-next';
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '@/api';
import { apiError } from '@/api/http';
import { useToast } from '@/stores/toast';
import type { MedicalDocument } from '@/types';
import { age, fmtCpf, fmtDate, fmtDateTime } from '@/utils/format';

const route = useRoute();
const router = useRouter();
const toast = useToast();
const doc = ref<MedicalDocument | null>(null);
const error = ref('');

onMounted(async () => {
  try {
    doc.value = await api.document(route.params.id as string);
  } catch (e) {
    error.value = apiError(e);
  }
});

const verifyUrl = computed(() => `${location.origin}/verificar/${doc.value?.validationCode ?? ''}`);
const print = () => window.print();
const copy = async () => { await navigator.clipboard.writeText(verifyUrl.value); toast.success('Link de verificação copiado'); };
</script>

<template>
  <div class="page">
    <div class="row-between no-print" style="margin-bottom: 20px">
      <button class="btn btn-ghost btn-sm" style="margin-left: -8px" @click="router.back()"><ArrowLeft /> Voltar</button>
      <div v-if="doc?.status === 'SIGNED'" class="row">
        <button class="btn btn-secondary" @click="copy"><Copy /> Copiar link de verificação</button>
        <button class="btn btn-primary" @click="print"><Printer /> Imprimir / PDF</button>
      </div>
    </div>

    <p v-if="error" class="form-error">{{ error }}</p>

    <article v-if="doc" class="card sheet">
      <header class="sheet-head">
        <div class="row" style="gap: 10px">
          <div class="logo"><Stethoscope :size="18" /></div>
          <div><strong>{{ doc.doctor.name }}</strong><p class="muted small">{{ doc.doctor.specialty }} · CRM {{ doc.doctor.crm }}/{{ doc.doctor.crmUf }}</p></div>
        </div>
        <div class="text-right"><p class="muted small">HealthTech</p><p class="small">{{ fmtDate(doc.signedAt ?? doc.createdAt) }}</p></div>
      </header>

      <h1 class="doc-title">{{ doc.title }}</h1>

      <dl class="kv patient">
        <dt>Paciente</dt><dd>{{ doc.patient.name }}</dd>
        <dt>CPF</dt><dd>{{ fmtCpf(doc.patient.cpf) }}</dd>
        <dt v-if="doc.patient.birthDate">Idade</dt><dd v-if="doc.patient.birthDate">{{ age(doc.patient.birthDate) }} anos</dd>
      </dl>

      <section class="content">
        <template v-if="doc.type === 'PRESCRIPTION'">
          <p class="label">Uso oral</p>
          <ol class="meds">
            <li v-for="(i, k) in doc.content.items" :key="k">
              <div class="row-between"><strong>{{ i.medication }}</strong><span class="muted">{{ i.duration }}</span></div>
              <p>{{ i.dosage }}, {{ i.frequency }}</p>
              <p v-if="i.instructions" class="muted small">{{ i.instructions }}</p>
            </li>
          </ol>
          <p v-if="doc.content.notes" class="mt-3"><span class="label">Observações:</span> {{ doc.content.notes }}</p>
        </template>
        <template v-else-if="doc.type === 'EXAM_REQUEST'">
          <p class="label">Solicito os seguintes exames:</p>
          <ul class="exams"><li v-for="e in doc.content.exams" :key="e">{{ e }}</li></ul>
          <p v-if="doc.content.clinicalIndication" class="mt-3"><span class="label">Indicação clínica:</span> {{ doc.content.clinicalIndication }}</p>
        </template>
        <template v-else-if="doc.type === 'CERTIFICATE'">
          <p>Atesto, para os devidos fins, que o(a) paciente <b>{{ doc.patient.name }}</b> esteve sob meus cuidados profissionais e necessita de <b>{{ doc.content.days }} dia(s)</b> de afastamento de suas atividades a partir de {{ fmtDate(doc.signedAt ?? doc.createdAt) }}.</p>
          <p v-if="doc.content.text" class="mt-3">{{ doc.content.text }}</p>
          <p v-if="doc.content.cid" class="mt-3"><span class="label">CID-10:</span> {{ doc.content.cid }}</p>
        </template>
        <template v-else>
          <p v-if="doc.content.specialty"><span class="label">Encaminho para:</span> {{ doc.content.specialty }}</p>
          <p class="mt-2" style="white-space: pre-line">{{ doc.content.text }}</p>
        </template>
      </section>

      <footer v-if="doc.status === 'SIGNED'" class="signature">
        <div class="seal"><BadgeCheck :size="22" /></div>
        <div class="grow">
          <strong>Assinado digitalmente por {{ doc.doctor.name }}</strong>
          <p class="small muted">em {{ fmtDateTime(doc.signedAt!) }}<template v-if="doc.validUntil"> · válido até {{ fmtDate(doc.validUntil) }}</template></p>
          <p class="small mt-1">Código de validação: <b class="mono">{{ doc.validationCode }}</b> — verifique em <span class="mono">{{ verifyUrl }}</span></p>
          <p class="mono hash">SHA-256: {{ doc.signatureHash }}</p>
        </div>
      </footer>
      <footer v-else class="signature pending"><p class="muted">Este documento ainda não foi assinado.</p></footer>
    </article>
  </div>
</template>

<style scoped>
.sheet { max-width: 760px; margin: 0 auto; padding: 40px 48px; }
.sheet-head { display: flex; justify-content: space-between; align-items: center; padding-bottom: 20px; border-bottom: 2px solid var(--blue-600); }
.logo { width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center; background: var(--blue-600); color: #fff; }
.doc-title { text-align: center; margin: 28px 0 20px; font-size: 18px; text-transform: uppercase; letter-spacing: 0.08em; }
.patient { padding: 14px 16px; background: var(--gray-50); border-radius: var(--radius-sm); grid-template-columns: 90px 1fr; }
.content { padding: 28px 0; min-height: 220px; font-size: 14.5px; line-height: 1.7; }
.meds { padding-left: 20px; margin: 12px 0 0; display: flex; flex-direction: column; gap: 14px; }
.meds li::marker { font-weight: 600; color: var(--blue-700); }
.exams { margin: 8px 0 0; padding-left: 20px; }
.signature { display: flex; gap: 14px; padding: 18px; border: 1px dashed var(--gray-300); border-radius: var(--radius); background: var(--gray-25); }
.seal { width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; background: var(--green-50); color: var(--green-600); flex-shrink: 0; }
.hash { margin-top: 6px; color: var(--text-muted); word-break: break-all; font-size: 10.5px; }
@media (max-width: 720px) { .sheet { padding: 24px 20px; } }
@media print { .sheet { border: 0; box-shadow: none; padding: 0; max-width: none; } }
</style>
