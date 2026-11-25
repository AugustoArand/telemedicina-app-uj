import { http } from './http';
import type {
  Appointment, AppointmentStatus, ClinicalNote, DocumentStatus, DocumentType, InsurancePlan,
  MedicalDocument, Slot, User,
} from '@/types';

const data = <T>(p: Promise<{ data: T }>) => p.then((r) => r.data);

export const api = {
  // Auth
  login: (email: string, password: string) =>
    data<{ accessToken: string; user: User }>(http.post('/auth/login', { email, password })),
  register: (payload: Record<string, unknown>) =>
    data<{ accessToken: string; user: User }>(http.post('/auth/register', payload)),
  me: () => data<User>(http.get('/auth/me')),
  updateProfile: (payload: Record<string, unknown>) => data<User>(http.patch('/users/me', payload)),

  // Catálogos
  insurancePlans: () => data<InsurancePlan[]>(http.get('/insurance-plans')),
  doctors: (specialty?: string) => data<User[]>(http.get('/doctors', { params: { specialty } })),
  specialties: () => data<string[]>(http.get('/doctors/specialties')),
  slots: (doctorId: string, date: string) =>
    data<Slot[]>(http.get(`/doctors/${doctorId}/slots`, { params: { date } })),

  // Consultas
  appointments: (params: { from?: string; to?: string; status?: AppointmentStatus } = {}) =>
    data<Appointment[]>(http.get('/appointments', { params })),
  appointment: (id: string) => data<Appointment>(http.get(`/appointments/${id}`)),
  bookAppointment: (payload: Record<string, unknown>) => data<Appointment>(http.post('/appointments', payload)),
  setAppointmentStatus: (id: string, status: AppointmentStatus) =>
    data<Appointment>(http.patch(`/appointments/${id}/status`, { status })),
  joinRoom: (id: string) => data<Appointment>(http.post(`/appointments/${id}/join`)),

  // Documentos (receitas, atestados, exames…)
  documents: (params: { type?: DocumentType; status?: DocumentStatus; patientId?: string } = {}) =>
    data<MedicalDocument[]>(http.get('/documents', { params })),
  document: (id: string) => data<MedicalDocument>(http.get(`/documents/${id}`)),
  createDocument: (payload: Record<string, unknown>) => data<MedicalDocument>(http.post('/documents', payload)),
  updateDocument: (id: string, payload: Record<string, unknown>) =>
    data<MedicalDocument>(http.patch(`/documents/${id}`, payload)),
  requestDocument: (payload: Record<string, unknown>) =>
    data<MedicalDocument>(http.post('/documents/request', payload)),
  signDocuments: (ids: string[], pin: string) =>
    data<{ signed: number }>(http.post('/documents/sign', { ids, pin })),
  rejectDocument: (id: string, reason: string) => data(http.post(`/documents/${id}/reject`, { reason })),
  verifyDocument: (code: string) => data<any>(http.get(`/documents/verify/${code}`)),

  // Prontuário
  myRecord: () => data<ClinicalNote[]>(http.get('/records/me')),
  patients: (q?: string) => data<User[]>(http.get('/patients', { params: { q } })),
  patient: (id: string) => data<User>(http.get(`/patients/${id}`)),
  patientNotes: (id: string) => data<ClinicalNote[]>(http.get(`/records/${id}`)),
  createNote: (patientId: string, payload: Record<string, unknown>) =>
    data<ClinicalNote>(http.post(`/records/${patientId}`, payload)),

  // Dashboards
  doctorDashboard: () => data<Record<string, number>>(http.get('/dashboard/doctor')),
  patientDashboard: () =>
    data<{ nextAppointment: Appointment | null; upcoming: number; activePrescriptions: number; pendingRequests: number }>(
      http.get('/dashboard/patient'),
    ),
};
