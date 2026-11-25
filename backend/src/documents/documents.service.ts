import {
  BadRequestException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import { In, Repository } from 'typeorm';
import { Appointment } from '../appointments/appointment.entity';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { DocumentStatus, DocumentType, Role } from '../common/enums';
import { User } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import {
  CreateDocumentDto, ListDocumentsDto, RequestDocumentDto, SignDocumentsDto, UpdateDocumentDto,
} from './dto/documents.dto';
import { DocumentContent, MedicalDocument } from './medical-document.entity';

export const DOCUMENT_TITLES: Record<DocumentType, string> = {
  PRESCRIPTION: 'Receita médica',
  EXAM_REQUEST: 'Solicitação de exames',
  CERTIFICATE: 'Atestado médico',
  REPORT: 'Laudo / relatório médico',
  REFERRAL: 'Encaminhamento',
};

const DEFAULT_VALIDITY_DAYS: Partial<Record<DocumentType, number>> = {
  PRESCRIPTION: 30,
  EXAM_REQUEST: 60,
};

@Injectable()
export class DocumentsService {
  constructor(
    @InjectRepository(MedicalDocument) private readonly repo: Repository<MedicalDocument>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Appointment) private readonly appointments: Repository<Appointment>,
    private readonly users: UsersService,
  ) {}

  list(user: AuthUser, q: ListDocumentsDto) {
    const qb = this.repo
      .createQueryBuilder('d')
      .leftJoinAndSelect('d.patient', 'patient')
      .leftJoinAndSelect('d.doctor', 'doctor')
      .orderBy('d.createdAt', 'DESC');
    if (user.role === Role.DOCTOR) {
      qb.where('doctor.id = :id', { id: user.sub });
      if (q.patientId) qb.andWhere('patient.id = :pid', { pid: q.patientId });
    } else {
      qb.where('patient.id = :id', { id: user.sub });
    }
    if (q.type) qb.andWhere('d.type = :type', { type: q.type });
    if (q.status) qb.andWhere('d.status = :status', { status: q.status });
    return qb.getMany();
  }

  async findOne(user: AuthUser, id: string) {
    const doc = await this.repo.findOne({
      where: { id },
      relations: { patient: true, doctor: true, appointment: true },
    });
    if (!doc) throw new NotFoundException('Documento não encontrado');
    if (doc.patient.id !== user.sub && doc.doctor.id !== user.sub) {
      throw new ForbiddenException('Acesso negado a este documento');
    }
    return doc;
  }

  async createByDoctor(doctorId: string, dto: CreateDocumentDto) {
    await this.users.assertDoctorCanAccess(doctorId, dto.patientId);
    this.validateContent(dto.type, dto.content);

    const [doctor, patient] = await Promise.all([
      this.userRepo.findOneByOrFail({ id: doctorId }),
      this.userRepo.findOneByOrFail({ id: dto.patientId }),
    ]);
    const appointment = dto.appointmentId
      ? await this.appointments.findOne({ where: { id: dto.appointmentId, doctor: { id: doctorId } } })
      : null;

    const doc = this.repo.create({
      type: dto.type,
      status: DocumentStatus.PENDING_SIGNATURE,
      title: dto.title || DOCUMENT_TITLES[dto.type],
      doctor,
      patient,
      appointment,
      content: { ...dto.content, validDays: dto.validDays ?? DEFAULT_VALIDITY_DAYS[dto.type] },
    });
    return this.repo.save(doc);
  }

  async requestByPatient(patientId: string, dto: RequestDocumentDto) {
    await this.users.assertDoctorCanAccess(dto.doctorId, patientId);
    const [doctor, patient] = await Promise.all([
      this.userRepo.findOneByOrFail({ id: dto.doctorId }),
      this.userRepo.findOneByOrFail({ id: patientId }),
    ]);
    const doc = this.repo.create({
      type: dto.type,
      status: DocumentStatus.REQUESTED,
      title: `${DOCUMENT_TITLES[dto.type]} (solicitação)`,
      doctor,
      patient,
      content: {},
      requestNote: dto.requestNote,
    });
    return this.repo.save(doc);
  }

  async update(doctorId: string, id: string, dto: UpdateDocumentDto) {
    const doc = await this.ownedByDoctor(doctorId, id);
    if (![DocumentStatus.REQUESTED, DocumentStatus.PENDING_SIGNATURE].includes(doc.status)) {
      throw new BadRequestException('Documentos assinados não podem ser alterados');
    }
    this.validateContent(doc.type, dto.content);
    doc.content = { ...dto.content, validDays: dto.content.validDays ?? DEFAULT_VALIDITY_DAYS[doc.type] };
    doc.title = dto.title || DOCUMENT_TITLES[doc.type];
    doc.status = DocumentStatus.PENDING_SIGNATURE;
    return this.repo.save(doc);
  }

  /** Assinatura em lote. Simula um certificado ICP-Brasil: PIN + hash SHA-256 + código de validação. */
  async sign(doctorId: string, dto: SignDocumentsDto) {
    const doctor = await this.userRepo.findOne({
      where: { id: doctorId },
      select: { id: true, name: true, crm: true, crmUf: true, signaturePinHash: true },
    });
    if (!doctor?.signaturePinHash || !(await bcrypt.compare(dto.pin, doctor.signaturePinHash))) {
      throw new UnauthorizedException('PIN de assinatura incorreto');
    }

    const docs = await this.repo.find({
      where: { id: In(dto.ids), doctor: { id: doctorId }, status: DocumentStatus.PENDING_SIGNATURE },
      relations: { patient: true },
    });
    if (!docs.length) throw new BadRequestException('Nenhum documento pendente encontrado');

    const now = new Date();
    for (const doc of docs) {
      doc.status = DocumentStatus.SIGNED;
      doc.signedAt = now;
      doc.validationCode = randomBytes(5).toString('hex').toUpperCase();
      doc.signatureHash = createHash('sha256')
        .update(JSON.stringify({
          id: doc.id, type: doc.type, content: doc.content, patient: doc.patient.id,
          doctor: `${doctor.crm}/${doctor.crmUf}`, signedAt: now.toISOString(),
        }))
        .digest('hex');
      const days = doc.content?.validDays;
      doc.validUntil = days ? new Date(now.getTime() + days * 86_400_000) : undefined;
    }
    await this.repo.save(docs);
    return { signed: docs.length, ids: docs.map((d) => d.id) };
  }

  async reject(doctorId: string, id: string, reason: string) {
    const doc = await this.ownedByDoctor(doctorId, id);
    if (doc.status === DocumentStatus.SIGNED) throw new BadRequestException('Documento já assinado');
    doc.status = DocumentStatus.REJECTED;
    doc.rejectionReason = reason;
    return this.repo.save(doc);
  }

  /** Verificação pública de autenticidade (ex.: farmácia conferindo uma receita). */
  async verify(code: string) {
    const doc = await this.repo.findOne({
      where: { validationCode: code.toUpperCase(), status: DocumentStatus.SIGNED },
      relations: { patient: true, doctor: true },
    });
    if (!doc) throw new NotFoundException('Documento não encontrado ou não assinado');
    const initials = doc.patient.name.split(' ').map((p) => p[0]).join('.').toUpperCase();
    return {
      valid: !doc.validUntil || new Date(doc.validUntil) > new Date(),
      type: doc.type,
      title: doc.title,
      patientInitials: `${initials}.`,
      doctor: { name: doc.doctor.name, crm: doc.doctor.crm, crmUf: doc.doctor.crmUf, specialty: doc.doctor.specialty },
      signedAt: doc.signedAt,
      validUntil: doc.validUntil,
      signatureHash: doc.signatureHash,
    };
  }

  private async ownedByDoctor(doctorId: string, id: string) {
    const doc = await this.repo.findOne({ where: { id }, relations: { doctor: true, patient: true } });
    if (!doc) throw new NotFoundException('Documento não encontrado');
    if (doc.doctor.id !== doctorId) throw new ForbiddenException('Documento de outro profissional');
    return doc;
  }

  private validateContent(type: DocumentType, content: DocumentContent) {
    const fail = (msg: string) => { throw new BadRequestException(msg); };
    switch (type) {
      case DocumentType.PRESCRIPTION:
        if (!Array.isArray(content.items) || !content.items.length) fail('Adicione ao menos um medicamento');
        for (const i of content.items) if (!i.medication || !i.dosage) fail('Medicamento e posologia são obrigatórios');
        break;
      case DocumentType.EXAM_REQUEST:
        if (!Array.isArray(content.exams) || !content.exams.length) fail('Informe ao menos um exame');
        break;
      case DocumentType.CERTIFICATE:
        if (!content.days || content.days < 1) fail('Informe os dias de afastamento');
        break;
      default:
        if (!content.text?.trim()) fail('O texto do documento é obrigatório');
    }
  }
}
