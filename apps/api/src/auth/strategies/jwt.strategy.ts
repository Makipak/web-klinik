import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { StaffRole, UserType } from '@prisma/client';
import { ExtractJwt, Strategy } from 'passport-jwt';

export interface JwtPayload {
  sub: string;
  email: string | null;
  userType: UserType;
  tenantId?: string;
  role?: StaffRole;
  type: 'access' | 'refresh';
}

export interface AuthenticatedUser {
  userId: string;
  email: string | null;
  userType: UserType;
  tenantId?: string;
  role?: StaffRole;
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
      role: payload.role,
    };
  }
}
