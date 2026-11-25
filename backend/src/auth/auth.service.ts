import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { CareType, Role } from '../common/enums';
import { InsuranceService } from '../insurance/insurance.service';
import { User } from '../users/user.entity';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly insurance: InsuranceService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const email = dto.email.toLowerCase().trim();
    if (await this.users.exist({ where: { email } })) {
      throw new ConflictException('Este e-mail já está cadastrado');
    }

    const user = this.users.create({
      name: dto.name.trim(),
      email,
      passwordHash: await bcrypt.hash(dto.password, 10),
      cpf: dto.cpf.replace(/\D/g, ''),
      phone: dto.phone,
      birthDate: dto.birthDate,
      role: dto.role as Role,
    });

    if (dto.role === 'PATIENT') {
      user.careType = dto.careType;
      user.allergies = [];
      user.chronicConditions = [];
      user.currentMedications = [];
      if (dto.careType === CareType.CONVENIO) {
        const plan = await this.insurance.findById(dto.insurancePlanId!);
        if (!plan) throw new BadRequestException('Convênio inválido');
        user.insurancePlan = plan;
        user.insuranceCardNumber = dto.insuranceCardNumber;
      }
    } else {
      user.crm = dto.crm;
      user.crmUf = dto.crmUf!.toUpperCase();
      user.specialty = dto.specialty;
      user.signaturePinHash = await bcrypt.hash(dto.signaturePin!, 10);
    }

    const saved = await this.users.save(user);
    return this.issueToken(saved);
  }

  async login(dto: LoginDto) {
    const user = await this.users.findOne({
      where: { email: dto.email.toLowerCase().trim() },
      select: { id: true, email: true, name: true, role: true, passwordHash: true },
    });
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('E-mail ou senha incorretos');
    }
    const full = await this.users.findOneByOrFail({ id: user.id });
    return this.issueToken(full);
  }

  private async issueToken(user: User) {
    const accessToken = await this.jwt.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    });
    const { passwordHash, signaturePinHash, ...safe } = user;
    return { accessToken, user: safe };
  }
}
