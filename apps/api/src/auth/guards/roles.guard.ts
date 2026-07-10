import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { StaffRole } from '@prisma/client';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { AuthenticatedUser } from '../strategies/jwt.strategy';

/// Dipakai bareng JwtAuthGuard: @Roles(StaffRole.CLINIC_ADMIN) @UseGuards(JwtAuthGuard, RolesGuard)
/// Hanya berlaku untuk user STAFF — role & tenantId dibawa di JWT payload (lihat jwt.strategy.ts).
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<StaffRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles || requiredRoles.length === 0) return true;

    const user: AuthenticatedUser = context.switchToHttp().getRequest().user;
    return !!user.role && requiredRoles.includes(user.role);
  }
}
