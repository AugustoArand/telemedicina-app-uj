import {
  BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'crypto';
import { Not, Repository } from 'typeorm';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { AppointmentModality, AppointmentStatus, CareType, Role } from '../common/enums';
import { User } from '../users/user.entity';
import { Appointment } from './appointment.entity';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { ListAppointmentsDto } from './dto/list-appointments.dto';

const DOCTOR_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  SCHEDULED: [AppointmentStatus.CONFIRMED, AppointmentStatus.IN_PROGRESS, AppointmentStatus.CANCELED, AppointmentStatus.NO_SHOW],
  CONFIRMED: [AppointmentStatus.IN_PROGRESS, AppointmentStatus.CANCELED, AppointmentStatus.NO_SHOW],
  IN_PROGRESS: [AppointmentStatus.COMPLETED],
  COMPLETED: [],
  CANCELED: [],
  NO_SHOW: [],
};

@Injectable()
export class AppointmentsService {
  constructor(
    @InjectRepository(Appointment) private readonly repo: Repository<Appointment>,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  async create(patientId: string, dto: CreateAppointmentDto) {
    const [patient, doctor] = await Promise.all([
      this.users.findOneBy({ id: patientId }),
      this.users.findOneBy({ id: dto.doctorId, role: Role.DOCTOR }),
    ]);
    if (!patient) throw new NotFoundException('Paciente não encontrado');
    if (!doctor) throw new NotFoundException('Médico não encontrado');

    const startsAt = new Date(dto.startsAt);
    if (startsAt.getTime() <= Date.now()) throw new BadRequestException('Escolha um horário futuro');

    const clash = await this.repo.exist({
      where: { doctor: { id: doctor.id }, startsAt, status: Not(AppointmentStatus.CANCELED) },
    });
    if (clash) throw new ConflictException('Horário indisponível. Escolha outro.');

    const billing = dto.billing ?? patient.careType ?? CareType.PARTICULAR;
    if (billing === CareType.CONVENIO && !patient.insurancePlan) {
      throw new BadRequestException('Cadastre um convênio no seu perfil ou escolha consulta avulsa');
    }

    const appointment = this.repo.create({
      patient,
      doctor,
      startsAt,
      modality: dto.modality,
      billing,
      insurancePlan: billing === CareType.CONVENIO ? patient.insurancePlan : null,
      reason: dto.reason,
      roomCode: randomBytes(6).toString('hex'),
    });
    return this.repo.save(appointment);
  }

  list(user: AuthUser, q: ListAppointmentsDto) {
    const qb = this.repo
      .createQueryBuilder('a')
      .leftJoinAndSelect('a.patient', 'patient')
      .leftJoinAndSelect('a.doctor', 'doctor')
      .leftJoinAndSelect('a.insurancePlan', 'plan')
      .orderBy('a.startsAt', 'ASC');

    if (user.role === Role.DOCTOR) qb.where('doctor.id = :id', { id: user.sub });
    else qb.where('patient.id = :id', { id: user.sub });

    if (q.from) qb.andWhere('a.startsAt >= :from', { from: new Date(q.from) });
    if (q.to) qb.andWhere('a.startsAt <= :to', { to: new Date(q.to) });
    if (q.status) qb.andWhere('a.status = :status', { status: q.status });
    return qb.getMany();
  }

  async findOne(user: AuthUser, id: string) {
    const a = await this.repo.findOne({ where: { id }, relations: { patient: true, doctor: true } });
    if (!a) throw new NotFoundException('Consulta não encontrada');
    if (a.patient.id !== user.sub && a.doctor.id !== user.sub) {
      throw new ForbiddenException('Acesso negado a esta consulta');
    }
    return a;
  }

  async updateStatus(user: AuthUser, id: string, status: AppointmentStatus) {
    const a = await this.findOne(user, id);
    const isDoctor = user.role === Role.DOCTOR;

    const allowed = isDoctor
      ? DOCTOR_TRANSITIONS[a.status]
      : [AppointmentStatus.SCHEDULED, AppointmentStatus.CONFIRMED].includes(a.status)
        ? [AppointmentStatus.CANCELED]
        : [];

    if (!allowed.includes(status)) {
      throw new BadRequestException('Mudança de status não permitida');
    }
    a.status = status;
    return this.repo.save(a);
  }

  /** Entrada na sala de teleconsulta. Ao entrar, o médico inicia o atendimento. */
  async joinRoom(user: AuthUser, id: string) {
    const a = await this.findOne(user, id);
    if (a.modality !== AppointmentModality.TELE) throw new BadRequestException('Consulta presencial');
    if ([AppointmentStatus.CANCELED, AppointmentStatus.COMPLETED, AppointmentStatus.NO_SHOW].includes(a.status)) {
      throw new BadRequestException('Esta consulta não está mais ativa');
    }
    if (user.role === Role.DOCTOR && a.status !== AppointmentStatus.IN_PROGRESS) {
      a.status = AppointmentStatus.IN_PROGRESS;
      await this.repo.save(a);
    }
    return a;
  }
}
