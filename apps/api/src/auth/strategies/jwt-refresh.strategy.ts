import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthenticatedUser, JwtPayload } from './jwt.strategy';

/// Refresh token dikirim eksplisit di body ({ refreshToken }), bukan cookie —
/// lihat RefreshTokenDto. Dipakai lewat AuthGuard('jwt-refresh') langsung di controller.
@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromBodyField('refreshToken'),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_SECRET')!,
    });
  }

  validate(payload: JwtPayload): AuthenticatedUser {
    if (payload.type !== 'refresh') {
      throw new UnauthorizedException('Token tidak valid untuk endpoint ini');
    }
    return {
      userId: payload.sub,
      email: payload.email,
      userType: payload.userType,
      tenantId: payload.tenantId,
      patientProfileId: payload.patientProfileId,
      permissions: payload.permissions,
      isSuperAdminTenant: payload.isSuperAdminTenant,
    };
  }
}
