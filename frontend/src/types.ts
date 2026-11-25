export type Role = 'PATIENT' | 'DOCTOR' | 'ADMIN';
export type CareType = 'CONVENIO' | 'PARTICULAR';
export type Modality = 'TELE' | 'PRESENCIAL';
export type AppointmentStatus = 'SCHEDULED' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELED' | 'NO_SHOW';
export type DocumentType = 'PRESCRIPTION' | 'EXAM_REQUEST' | 'CERTIFICATE' | 'REPORT' | 'REFERRAL';
export type DocumentStatus = 'REQUESTED' | 'PENDING_SIGNATURE' | 'SIGNED' | 'REJECTED';

export interface InsurancePlan { id: string; name: string }

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  cpf?: string;
  phone?: string;
  birthDate?: string;
  careType?: CareType;
  insurancePlan?: InsurancePlan | null;
  insuranceCardNumber?: string;
  bloodType?: string;
  allergies?: string[];
  chronicConditions?: string[];
  currentMedications?: string[];
  crm?: string;
  crmUf?: string;
  specialty?: string;
  bio?: string;
  consultationPrice?: number;
}

export interface Appointment {
  id: string;
  patient: User;
  doctor: User;
  startsAt: string;
  durationMinutes: number;
  modality: Modality;
  status: AppointmentStatus;
  billing: CareType;
  insurancePlan?: InsurancePlan | null;
  reason?: string;
  roomCode: string;
}

export interface PrescriptionItem {
  medication: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions?: string;
}

export interface MedicalDocument {
  id: string;
  type: DocumentType;
  status: DocumentStatus;
  title: string;
  patient: User;
  doctor: User;
  content: Record<string, any>;
  requestNote?: string;
  rejectionReason?: string;
  signatureHash?: string;
  validationCode?: string;
  signedAt?: string;
  validUntil?: string;
  createdAt: string;
}

export interface ClinicalNote {
  id: string;
  doctor: User;
  subjective?: string;
  objective?: string;
  assessment?: string;
  plan?: string;
  cid?: string;
  vitals?: Record<string, any>;
  createdAt: string;
}

export interface Slot { startsAt: string; available: boolean }
