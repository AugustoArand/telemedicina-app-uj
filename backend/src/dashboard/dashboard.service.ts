import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, In, MoreThanOrEqual, Repository } from 'typeorm';
import { Appointment } from '../appointments/appointment.entity';
import { AppointmentStatus, DocumentStatus, DocumentType } from '../common/enums';
import { MedicalDocument } from '../documents/medical-document.entity';

const ACTIVE = [AppointmentStatus.SCHEDULED, AppointmentStatus.CONFIRMED, AppointmentStatus.IN_PROGRESS];

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Appointment) private readonly appointments: Repository<Appointment>,
    @InjectRepository(MedicalDocument) private readonly documents: Repository<MedicalDocument>,
  ) {}

  async doctor(doctorId: string) {
    const now = new Date();
    const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dayEnd = new Date(dayStart.getTime() + 86_400_000 - 1);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    const doctor = { id: doctorId };

    const [today, month, completedMonth, pendingSignatures, requests, patients] = await Promise.all([
      this.appointments.count({ where: { doctor, startsAt: Between(dayStart, dayEnd), status: In(ACTIVE) } }),
      this.appointments.count({ where: { doctor, startsAt: Between(monthStart, monthEnd), status: In([...ACTIVE, AppointmentStatus.COMPLETED]) } }),
      this.appointments.count({ where: { doctor, startsAt: Between(monthStart, monthEnd), status: AppointmentStatus.COMPLETED } }),
      this.documents.count({ where: { doctor, status: DocumentStatus.PENDING_SIGNATURE } }),
      this.documents.count({ where: { doctor, status: DocumentStatus.REQUESTED } }),
      this.appointments
        .createQueryBuilder('a')
        .select('COUNT(DISTINCT a.patientId)', 'n')
        .where('a.doctorId = :doctorId', { doctorId })
        .getRawOne()
        .then((r) => Number(r?.n ?? 0)),
    ]);
    return { today, month, completedMonth, pendingSignatures, requests, patients };
  }

  async patient(patientId: string) {
    const patient = { id: patientId };
    const [nextAppointment, upcoming, activePrescriptions, pendingRequests] = await Promise.all([
      this.appointments.findOne({
        where: { patient, startsAt: MoreThanOrEqual(new Date(Date.now() - 30 * 60_000)), status: In(ACTIVE) },
        relations: { doctor: true },
        order: { startsAt: 'ASC' },
      }),
      this.appointments.count({ where: { patient, startsAt: MoreThanOrEqual(new Date()), status: In(ACTIVE) } }),
      this.documents.count({
        where: { patient, type: DocumentType.PRESCRIPTION, status: DocumentStatus.SIGNED, validUntil: MoreThanOrEqual(new Date()) },
      }),
      this.documents.count({
        where: { patient, status: In([DocumentStatus.REQUESTED, DocumentStatus.PENDING_SIGNATURE]) },
      }),
    ]);
    return { nextAppointment, upcoming, activePrescriptions, pendingRequests };
  }
}
