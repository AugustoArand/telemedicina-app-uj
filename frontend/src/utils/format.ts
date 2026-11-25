import type { AppointmentStatus, DocumentStatus, DocumentType, Modality } from '@/types';

type Tone = 'blue' | 'green' | 'amber' | 'red' | 'gray';

export const appointmentStatus: Record<AppointmentStatus, { label: string; tone: Tone }> = {
  SCHEDULED: { label: 'Agendada', tone: 'blue' },
  CONFIRMED: { label: 'Confirmada', tone: 'green' },
  IN_PROGRESS: { label: 'Em andamento', tone: 'amber' },
  COMPLETED: { label: 'Realizada', tone: 'gray' },
  CANCELED: { label: 'Cancelada', tone: 'red' },
  NO_SHOW: { label: 'Não compareceu', tone: 'red' },
};

export const documentStatus: Record<DocumentStatus, { label: string; tone: Tone }> = {
  REQUESTED: { label: 'Solicitado', tone: 'blue' },
  PENDING_SIGNATURE: { label: 'Aguardando assinatura', tone: 'amber' },
  SIGNED: { label: 'Assinado', tone: 'green' },
  REJECTED: { label: 'Recusado', tone: 'red' },
};

export const documentType: Record<DocumentType, string> = {
  PRESCRIPTION: 'Receita',
  EXAM_REQUEST: 'Pedido de exames',
  CERTIFICATE: 'Atestado',
  REPORT: 'Laudo',
  REFERRAL: 'Encaminhamento',
};

export const modality: Record<Modality, string> = { TELE: 'Teleconsulta', PRESENCIAL: 'Presencial' };

const tz = { timeZone: undefined as string | undefined };

export const fmtDate = (d?: string | Date) =>
  d ? new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', ...tz }) : '—';

export const fmtTime = (d: string | Date) =>
  new Date(d).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

export const fmtDateTime = (d: string | Date) => `${fmtDate(d)} às ${fmtTime(d)}`;

export const fmtLongDate = (d: string | Date) =>
  new Date(d).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

export const fmtMoney = (v?: number) =>
  v == null ? '—' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export const initials = (name = '') =>
  name.replace(/^(Dra?\.)\s+/, '').split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();

export const age = (birth?: string) => {
  if (!birth) return null;
  const b = new Date(birth);
  const n = new Date();
  let a = n.getFullYear() - b.getFullYear();
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--;
  return a;
};

export const fmtCpf = (cpf?: string) =>
  cpf && cpf.length === 11 ? cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') : cpf ?? '—';

/** YYYY-MM-DD no fuso local. */
export const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const sameDay = (a: Date, b: Date) => isoDay(a) === isoDay(b);

/** Pode entrar na sala a partir de 15 min antes do início. */
export const canJoin = (startsAt: string, status: AppointmentStatus) =>
  ['SCHEDULED', 'CONFIRMED', 'IN_PROGRESS'].includes(status) &&
  new Date(startsAt).getTime() - Date.now() < 15 * 60_000 &&
  Date.now() - new Date(startsAt).getTime() < 90 * 60_000;
