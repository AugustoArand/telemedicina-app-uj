import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import { Repository } from 'typeorm';
import { Appointment } from '../appointments/appointment.entity';
import {
  AppointmentModality, AppointmentStatus, CareType, DocumentStatus, DocumentType, Role,
} from '../common/enums';
import { MedicalDocument } from '../documents/medical-document.entity';
import { InsurancePlan } from '../insurance/insurance-plan.entity';
import { ClinicalNote } from '../records/clinical-note.entity';
import { User } from '../users/user.entity';

const PLANS = [
  'Amil', 'Bradesco Saúde', 'Golden Cross', 'Hapvida', 'NotreDame Intermédica',
  'Porto Seguro Saúde', 'Prevent Senior', 'SulAmérica', 'Unimed',
];

/** Popula o banco com dados de demonstração na primeira execução. */
@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger('Seed');

  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(InsurancePlan) private readonly plans: Repository<InsurancePlan>,
    @InjectRepository(Appointment) private readonly appointments: Repository<Appointment>,
    @InjectRepository(MedicalDocument) private readonly documents: Repository<MedicalDocument>,
    @InjectRepository(ClinicalNote) private readonly notes: Repository<ClinicalNote>,
  ) {}

  async onApplicationBootstrap() {
    if (await this.users.count()) return;
    this.logger.log('Banco vazio — criando dados de demonstração…');

    const plans = await this.plans.save(PLANS.map((name) => this.plans.create({ name })));
    const plan = (n: string) => plans.find((p) => p.name === n)!;
    const passwordHash = await bcrypt.hash('senha123', 10);
    const signaturePinHash = await bcrypt.hash('123456', 10);

    const doctor = (name: string, email: string, crm: string, specialty: string, price: number, bio: string) =>
      this.users.create({
        name, email, passwordHash, signaturePinHash, role: Role.DOCTOR, crm, crmUf: 'SP',
        specialty, consultationPrice: price, bio, cpf: '00000000000',
      });
    const [ana, carlos, beatriz, rafael] = await this.users.save([
      doctor('Dra. Ana Ribeiro', 'medico@healthtech.dev', '123456', 'Clínica Geral', 180, 'Clínica geral com foco em atenção primária e medicina preventiva.'),
      doctor('Dr. Carlos Mendes', 'carlos@healthtech.dev', '234567', 'Cardiologia', 320, 'Cardiologista, hipertensão e prevenção cardiovascular.'),
      doctor('Dra. Beatriz Lima', 'beatriz@healthtech.dev', '345678', 'Dermatologia', 280, 'Dermatologia clínica e teledermatologia.'),
      doctor('Dr. Rafael Souza', 'rafael@healthtech.dev', '456789', 'Pediatria', 220, 'Pediatria geral e puericultura.'),
    ]);

    const patient = (name: string, email: string, extra: Partial<User>) =>
      this.users.create({
        name, email, passwordHash, role: Role.PATIENT, cpf: randomCpf(),
        allergies: [], chronicConditions: [], currentMedications: [], ...extra,
      });
    const patients = await this.users.save([
      patient('Maria Oliveira', 'paciente@healthtech.dev', {
        careType: CareType.CONVENIO, insurancePlan: plan('Unimed'), insuranceCardNumber: '0 123 456789 00-1',
        birthDate: '1988-04-12', phone: '(11) 98888-1234', bloodType: 'O+',
        allergies: ['Dipirona'], chronicConditions: ['Hipertensão arterial'], currentMedications: ['Losartana 50mg'],
      }),
      patient('João Santos', 'joao@healthtech.dev', { careType: CareType.PARTICULAR, birthDate: '1975-09-30', bloodType: 'A+' }),
      patient('Luana Costa', 'luana@healthtech.dev', { careType: CareType.CONVENIO, insurancePlan: plan('SulAmérica'), insuranceCardNumber: '88990011', birthDate: '1995-01-22' }),
      patient('Pedro Almeida', 'pedro@healthtech.dev', { careType: CareType.CONVENIO, insurancePlan: plan('Bradesco Saúde'), insuranceCardNumber: '77441122', birthDate: '1969-06-05' }),
      patient('Carla Nunes', 'carla@healthtech.dev', { careType: CareType.PARTICULAR, birthDate: '2001-11-18' }),
    ]);
    const [maria, joao] = patients;

    // Agenda do mês corrente para a Dra. Ana (+ algumas consultas com outros médicos)
    const now = new Date();
    const reasons = ['Retorno', 'Check-up anual', 'Dor de cabeça recorrente', 'Avaliação de exames', 'Renovação de receita', 'Gripe e febre'];
    const hours = [8, 9, 10, 11, 14, 15, 16, 17];
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const appts: Appointment[] = [];

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(now.getFullYear(), now.getMonth(), day);
      if (date.getDay() === 0 || date.getDay() === 6) continue;
      const perDay = (day % 3) + 1;
      for (let i = 0; i < perDay; i++) {
        const startsAt = new Date(now.getFullYear(), now.getMonth(), day, hours[(day + i * 3) % hours.length], i % 2 ? 30 : 0);
        const p = patients[(day + i) % patients.length];
        const past = startsAt < now;
        appts.push(this.appointments.create({
          doctor: ana, patient: p, startsAt,
          modality: i % 3 === 2 ? AppointmentModality.PRESENCIAL : AppointmentModality.TELE,
          status: past ? (day % 7 === 0 ? AppointmentStatus.NO_SHOW : AppointmentStatus.COMPLETED)
            : i % 2 ? AppointmentStatus.CONFIRMED : AppointmentStatus.SCHEDULED,
          billing: p.careType!, insurancePlan: p.insurancePlan ?? null,
          reason: reasons[(day + i) % reasons.length], roomCode: randomBytes(6).toString('hex'),
        }));
      }
    }
    // Próxima teleconsulta da paciente demo daqui a 1 hora (permite testar a sala)
    const soon = new Date(now.getTime() + 60 * 60_000);
    soon.setMinutes(soon.getMinutes() < 30 ? 30 : 0, 0, 0);
    if (soon.getMinutes() === 0) soon.setHours(soon.getHours() + 1);
    appts.push(this.appointments.create({
      doctor: ana, patient: maria, startsAt: soon, modality: AppointmentModality.TELE,
      status: AppointmentStatus.CONFIRMED, billing: CareType.CONVENIO, insurancePlan: maria.insurancePlan,
      reason: 'Acompanhamento da pressão arterial', roomCode: randomBytes(6).toString('hex'),
    }));
    for (const [doc, offset] of [[carlos, 3], [beatriz, 8], [rafael, -10]] as const) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 10, 0);
      appts.push(this.appointments.create({
        doctor: doc, patient: maria, startsAt: d, modality: AppointmentModality.TELE,
        status: offset < 0 ? AppointmentStatus.COMPLETED : AppointmentStatus.SCHEDULED,
        billing: CareType.CONVENIO, insurancePlan: maria.insurancePlan,
        reason: 'Consulta de rotina', roomCode: randomBytes(6).toString('hex'),
      }));
    }
    // Remove colisões (mesmo médico, mesmo horário)
    const seen = new Set<string>();
    await this.appointments.save(appts.filter((a) => {
      const k = `${a.doctor.id}-${a.startsAt.getTime()}`;
      return seen.has(k) ? false : (seen.add(k), true);
    }));

    // Documentos
    const signedAt = new Date(now.getTime() - 5 * 86_400_000);
    const signedContent = {
      items: [{ medication: 'Losartana potássica 50mg', dosage: '1 comprimido', frequency: '1x ao dia', duration: 'Uso contínuo', instructions: 'Tomar pela manhã' }],
      notes: 'Manter dieta hipossódica.', validDays: 30,
    };
    await this.documents.save([
      this.documents.create({
        type: DocumentType.PRESCRIPTION, status: DocumentStatus.SIGNED, title: 'Receita médica',
        doctor: ana, patient: maria, content: signedContent, signedAt,
        validUntil: new Date(signedAt.getTime() + 30 * 86_400_000), validationCode: 'HT2026DEMO',
        signatureHash: createHash('sha256').update(JSON.stringify(signedContent)).digest('hex'),
      }),
      this.documents.create({
        type: DocumentType.PRESCRIPTION, status: DocumentStatus.PENDING_SIGNATURE, title: 'Receita médica',
        doctor: ana, patient: maria, content: {
          items: [{ medication: 'Paracetamol 750mg', dosage: '1 comprimido', frequency: 'de 8/8h se dor', duration: '5 dias' }],
          validDays: 30,
        },
      }),
      this.documents.create({
        type: DocumentType.EXAM_REQUEST, status: DocumentStatus.PENDING_SIGNATURE, title: 'Solicitação de exames',
        doctor: ana, patient: patients[3], content: {
          exams: ['Hemograma completo', 'Glicemia de jejum', 'Perfil lipídico', 'TSH'], clinicalIndication: 'Check-up anual', validDays: 60,
        },
      }),
      this.documents.create({
        type: DocumentType.CERTIFICATE, status: DocumentStatus.PENDING_SIGNATURE, title: 'Atestado médico',
        doctor: ana, patient: joao, content: { days: 2, cid: 'J11', text: 'Necessita afastamento de suas atividades laborais.' },
      }),
      this.documents.create({
        type: DocumentType.PRESCRIPTION, status: DocumentStatus.REQUESTED, title: 'Receita médica (solicitação)',
        doctor: ana, patient: maria, content: {},
        requestNote: 'Minha receita de Losartana vence semana que vem, poderia renovar?',
      }),
    ]);

    await this.notes.save([
      this.notes.create({
        doctor: ana, patient: maria, cid: 'I10',
        subjective: 'Paciente relata cefaleia occipital ocasional. Adesão regular à medicação.',
        objective: 'BEG, corada, hidratada. PA 138x88 mmHg.',
        assessment: 'Hipertensão arterial sistêmica, controle parcial.',
        plan: 'Manter Losartana 50mg. MAPA de 24h. Retorno em 30 dias.',
        vitals: { bloodPressure: '138/88', heartRate: 76, weight: 68, height: 1.64, spo2: 98 },
      }),
    ]);

    this.logger.log('Pronto. Médico: medico@healthtech.dev | Paciente: paciente@healthtech.dev | senha: senha123 | PIN: 123456');
  }
}

function randomCpf() {
  return Array.from({ length: 11 }, () => Math.floor(Math.random() * 10)).join('');
}
