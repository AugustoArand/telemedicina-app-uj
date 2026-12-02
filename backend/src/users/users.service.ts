import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { AppointmentStatus, CareType, Role } from '../common/enums';
import { Appointment } from '../appointments/appointment.entity';
import { InsuranceService } from '../insurance/insurance.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { User } from './user.entity';

/** Horário de atendimento padrão usado para gerar a grade de horários. */
const WORK_START_HOUR = 8;
const WORK_END_HOUR = 18;
const SLOT_MINUTES = 30;

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Appointment) private readonly appointments: Repository<Appointment>,
    private readonly insurance: InsuranceService,
  ) {}

  async findById(id: string) {
    const user = await this.users.findOne({ where: { id } });
    if (!user) throw new NotFoundException('Usuário não encontrado');
    return user;
  }

  async updateProfile(id: string, dto: UpdateProfileDto) {
    const user = await this.findById(id);
    const { insurancePlanId, ...rest } = dto;
    Object.assign(user, rest);

    if (user.role === Role.PATIENT) {
      if (dto.careType === CareType.PARTICULAR) {
        user.insurancePlan = null;
        user.insuranceCardNumber = undefined;
      } else if (insurancePlanId) {
        const plan = await this.insurance.findById(insurancePlanId);
        if (!plan) throw new BadRequestException('Convênio inválido');
        user.insurancePlan = plan;
        user.careType = CareType.CONVENIO;
      }
    }
    return this.users.save(user);
  }

  // ---------------- Médicos ----------------

  listDoctors(specialty?: string) {
    return this.users.find({
      where: { role: Role.DOCTOR, ...(specialty ? { specialty } : {}) },
      order: { name: 'ASC' },
    });
  }

  async listSpecialties(): Promise<string[]> {
    const rows = await this.users
      .createQueryBuilder('u')
      .select('DISTINCT u.specialty', 'specialty')
      .where('u.role = :role', { role: Role.DOCTOR })
      .andWhere('u.specialty IS NOT NULL')
      .orderBy('u.specialty')
      .getRawMany();
    return rows.map((r) => r.specialty);
  }

  /** Horários livres de um médico em uma data (YYYY-MM-DD, horário local do servidor). */
  async availableSlots(doctorId: string, date: string) {
    const doctor = await this.findById(doctorId);
    if (doctor.role !== Role.DOCTOR) throw new NotFoundException('Médico não encontrado');

    const [y, m, d] = date.split('-').map(Number);
    if (!y || !m || !d) throw new BadRequestException('Data inválida');
    const dayStart = new Date(y, m - 1, d, 0, 0, 0);
    const weekday = dayStart.getDay();
    if (weekday === 0 || weekday === 6) return [];

    const dayEnd = new Date(y, m - 1, d, 23, 59, 59);
    const booked = await this.appointments
      .createQueryBuilder('a')
      .where('a.doctorId = :doctorId', { doctorId })
      .andWhere('a.startsAt BETWEEN :s AND :e', { s: dayStart, e: dayEnd })
      .andWhere('a.status != :canceled', { canceled: AppointmentStatus.CANCELED })
      .getMany();
    const taken = new Set(booked.map((a) => new Date(a.startsAt).getTime()));

    const now = Date.now();
    const slots: { startsAt: string; available: boolean }[] = [];
    for (let h = WORK_START_HOUR; h < WORK_END_HOUR; h++) {
      for (let min = 0; min < 60; min += SLOT_MINUTES) {
        if (h === 12) continue; // intervalo de almoço
        const slot = new Date(y, m - 1, d, h, min);
        slots.push({
          startsAt: slot.toISOString(),
          available: slot.getTime() > now && !taken.has(slot.getTime()),
        });
      }
    }
    return slots;
  }

  // ---------------- Pacientes (visão do médico) ----------------

  async listPatientsOfDoctor(doctorId: string, search?: string) {
    const qb = this.users
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.insurancePlan', 'plan')
      .where('p.role = :role', { role: Role.PATIENT })
      .andWhere(
        'p.id IN (SELECT a."patientId" FROM appointments a WHERE a."doctorId" = :doctorId)',
        { doctorId },
      )
      .orderBy('p.name', 'ASC');
    if (search) qb.andWhere('(p.name ILIKE :q OR p.cpf ILIKE :q)', { q: `%${search}%` });
    return qb.getMany();
  }

  /** Garante vínculo médico–paciente (ao menos uma consulta) antes de expor o prontuário. */
  async assertDoctorCanAccess(doctorId: string, patientId: string) {
    const link = await this.appointments.count({
      where: { doctor: { id: doctorId }, patient: { id: patientId }, status: Not(AppointmentStatus.CANCELED) },
    });
    if (!link) throw new ForbiddenException('Sem vínculo assistencial com este paciente');
  }

  async getPatientForDoctor(doctorId: string, patientId: string) {
    await this.assertDoctorCanAccess(doctorId, patientId);
    const patient = await this.findById(patientId);
    if (patient.role !== Role.PATIENT) throw new NotFoundException('Paciente não encontrado');
    return patient;
  }
}
