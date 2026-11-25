import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Appointment } from '../appointments/appointment.entity';
import { User } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { ClinicalNote } from './clinical-note.entity';
import { CreateNoteDto } from './dto/create-note.dto';

@Injectable()
export class RecordsService {
  constructor(
    @InjectRepository(ClinicalNote) private readonly notes: Repository<ClinicalNote>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Appointment) private readonly appointments: Repository<Appointment>,
    private readonly users: UsersService,
  ) {}

  private listFor(patientId: string) {
    return this.notes.find({
      where: { patient: { id: patientId } },
      relations: { doctor: true, appointment: true },
      order: { createdAt: 'DESC' },
    });
  }

  /** O paciente tem direito de acesso ao próprio prontuário. */
  listMine(patientId: string) {
    return this.listFor(patientId);
  }

  async listForDoctor(doctorId: string, patientId: string) {
    await this.users.assertDoctorCanAccess(doctorId, patientId);
    return this.listFor(patientId);
  }

  async create(doctorId: string, patientId: string, dto: CreateNoteDto) {
    await this.users.assertDoctorCanAccess(doctorId, patientId);
    const { appointmentId, ...fields } = dto;
    if (!Object.values(fields).some((v) => (typeof v === 'string' ? v.trim() : v))) {
      throw new BadRequestException('Preencha ao menos um campo da evolução');
    }
    const appointment = appointmentId
      ? await this.appointments.findOne({ where: { id: appointmentId, doctor: { id: doctorId } } })
      : null;
    const note = this.notes.create({
      ...fields,
      appointment,
      doctor: await this.userRepo.findOneByOrFail({ id: doctorId }),
      patient: await this.userRepo.findOneByOrFail({ id: patientId }),
    });
    return this.notes.save(note);
  }
}
