import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { UserType } from '@prisma/client';
import { ExtractJwt, Strategy } from 'passport-jwt';

export interface JwtPayload {
  sub: string;
  email: string | null;
  userType: UserType;
  tenantId?: string;
  /// PatientProfile.id — cuma ada untuk userType PATIENT. Dipakai endpoint self-service
  /// pasien (mis. POST /visits, GET /visits/me) supaya tidak perlu query User->PatientProfile
  /// ulang tiap request.
  patientProfileId?: string;
  /// StaffProfile.id — cuma ada untuk userType STAFF. Pola sama seperti patientProfileId di
  /// atas: dipakai endpoint self-service staff (mis. GET /visits/doctor/summary) supaya bisa
  /// cari DoctorProfile lewat DoctorProfile.staffProfileId tanpa query User->StaffProfile ulang.
  staffProfileId?: string;
  /// Daftar nama Permission staff ini (di-resolve saat login dari Role → RolePermission →
  /// Permission, lihat auth.service.ts). Cuma ada untuk userType STAFF.
  permissions?: string[];
  /// Akses mutlak ke semua menu DI TENANT INI SAJA (lihat technical design doc §3.10) —
  /// bypass permissions di atas, bukan Platform Super-Admin lintas tenant.
  isSuperAdminTenant?: boolean;
  type: 'access' | 'refresh';
}

export interface AuthenticatedUser {
  userId: string;
  email: string | null;
  userType: UserType;
  tenantId?: string;
  patientProfileId?: string;
  staffProfileId?: string;
  permissions?: string[];
  isSuperAdminTenant?: boolean;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_SECRET')!,
    });
  }

  validate(payload: JwtPayload): AuthenticatedUser {
    if (payload.type !== 'access') {
      throw new UnauthorizedException('Token tidak valid untuk endpoint ini');
    }
    return {
      userId: payload.sub,
      email: payload.email,
      userType: payload.userType,
      tenantId: payload.tenantId,
      patientProfileId: payload.patientProfileId,
      staffProfileId: payload.staffProfileId,
      permissions: payload.permissions,
      isSuperAdminTenant: payload.isSuperAdminTenant,
    };
  }
}
