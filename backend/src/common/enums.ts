export enum Role {
  PATIENT = 'PATIENT',
  DOCTOR = 'DOCTOR',
  ADMIN = 'ADMIN',
}

/** Forma de cobrança: plano de saúde ou consulta avulsa (particular). */
export enum CareType {
  CONVENIO = 'CONVENIO',
  PARTICULAR = 'PARTICULAR',
}

export enum AppointmentModality {
  TELE = 'TELE',
  PRESENCIAL = 'PRESENCIAL',
}

export enum AppointmentStatus {
  SCHEDULED = 'SCHEDULED',
  CONFIRMED = 'CONFIRMED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELED = 'CANCELED',
  NO_SHOW = 'NO_SHOW',
}

export enum DocumentType {
  PRESCRIPTION = 'PRESCRIPTION',
  EXAM_REQUEST = 'EXAM_REQUEST',
  CERTIFICATE = 'CERTIFICATE',
  REPORT = 'REPORT',
  REFERRAL = 'REFERRAL',
}

export enum DocumentStatus {
  /** Solicitado pelo paciente, aguardando o médico redigir. */
  REQUESTED = 'REQUESTED',
  /** Redigido, aguardando assinatura digital do médico. */
  PENDING_SIGNATURE = 'PENDING_SIGNATURE',
  SIGNED = 'SIGNED',
  REJECTED = 'REJECTED',
}
