import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { AuthenticatedUser } from './strategies/jwt.strategy';

const PASSWORD_SALT_ROUNDS = 10;

type UserWithProfiles = Prisma.UserGetPayload<{
  include: { patientProfile: true; staffProfile: true };
}>;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const passwordHash = await bcrypt.hash(dto.password, PASSWORD_SALT_ROUNDS);

    const existing = await this.prisma.user.findUnique({
      where: { phone: dto.phone },
      include: { patientProfile: true, staffProfile: true },
    });

    // Nomor ini sudah punya akun (passwordHash terisi) — tidak boleh didaftarkan ulang.
    if (existing && existing.passwordHash) {
      throw new ConflictException('Nomor HP tersebut sudah terdaftar, silakan login');
    }
    // Nomor ini terpakai oleh akun staff — endpoint publik ini khusus pasien.
    if (existing && existing.userType !== 'PATIENT') {
      throw new ConflictException('Nomor HP tersebut sudah terdaftar');
    }

    let user: UserWithProfiles;
    try {
      if (existing) {
        // Klaim akun: nomor ini sebelumnya guest/walk-in (tanpa password).
        // Data fullName/dateOfBirth yang sudah ada TIDAK ditimpa — cuma
        // menambahkan email+password, supaya orang lain yang kebetulan tahu
        // nomor HP ini tidak bisa mengubah identitas pasien yang sudah tercatat.
        user = await this.prisma.user.update({
          where: { id: existing.id },
          data: { email: dto.email, passwordHash },
          include: { patientProfile: true, staffProfile: true },
        });
      } else {
        user = await this.prisma.user.create({
          data: {
            email: dto.email,
            phone: dto.phone,
            passwordHash,
            userType: 'PATIENT',
            patientProfile: {
              create: {
                fullName: dto.fullName,
                dateOfBirth: new Date(dto.dateOfBirth),
              },
            },
          },
          include: { patientProfile: true, staffProfile: true },
        });
      }
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        const target = (err.meta?.target as string[] | undefined)?.join(', ') ?? 'email/phone';
        throw new ConflictException(`Akun dengan ${target} tersebut sudah terdaftar`);
      }
      throw err;
    }

    return this.buildAuthResponse(user);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: { patientProfile: true, staffProfile: true },
    });
    if (!user || !user.passwordHash) throw new UnauthorizedException('Email atau password salah');

    const passwordMatches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatches) throw new UnauthorizedException('Email atau password salah');

    return this.buildAuthResponse(user);
  }

  async refresh(authUser: AuthenticatedUser) {
    const { accessToken, refreshToken } = await this.issueTokens(authUser);
    return { accessToken, refreshToken };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { patientProfile: true, staffProfile: true },
    });
    if (!user) throw new UnauthorizedException();
    return this.sanitizeUser(user);
  }

  private async buildAuthResponse(user: UserWithProfiles) {
    const authUser: AuthenticatedUser = {
      userId: user.id,
      email: user.email,
      userType: user.userType,
      tenantId: user.staffProfile?.tenantId,
      role: user.staffProfile?.role,
    };
    const { accessToken, refreshToken } = await this.issueTokens(authUser);
    return { accessToken, refreshToken, user: this.sanitizeUser(user) };
  }

  private async issueTokens(authUser: AuthenticatedUser) {
    const basePayload = {
      sub: authUser.userId,
      email: authUser.email,
      userType: authUser.userType,
      tenantId: authUser.tenantId,
      role: authUser.role,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(
        { ...basePayload, type: 'access' },
        { expiresIn: this.config.get<string>('JWT_EXPIRES_IN', '15m') },
      ),
      this.jwtService.signAsync(
        { ...basePayload, type: 'refresh' },
        { expiresIn: this.config.get<string>('JWT_REFRESH_EXPIRES_IN', '7d') },
      ),
    ]);

    return { accessToken, refreshToken };
  }

  private sanitizeUser(user: UserWithProfiles) {
    const { passwordHash: _passwordHash, ...safeUser } = user;
    return safeUser;
  }
}
