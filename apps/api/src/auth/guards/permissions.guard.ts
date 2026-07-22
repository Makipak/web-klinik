import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { REQUIRE_PERMISSION_KEY } from '../decorators/require-permission.decorator';
import { AuthenticatedUser } from '../strategies/jwt.strategy';

/// Dipakai bareng JwtAuthGuard: @RequirePermission('clinics:update') @UseGuards(JwtAuthGuard, PermissionsGuard)
/// Menggantikan RolesGuard (enum StaffRole) — sekarang cek keanggotaan permission (string),
/// bukan role tetap. Lihat technical design doc §3.10.
/// `permissions` datang dari JWT payload staff, di-resolve saat login dari Role → RolePermission
/// → Permission (lihat auth.service.ts). `isSuperAdminTenant` bypass semua permission check DI
/// TENANT staff itu saja — bukan Platform Super-Admin lintas tenant.
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(REQUIRE_PERMISSION_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredPermissions || requiredPermissions.length === 0) return true;

    const user: AuthenticatedUser = context.switchToHttp().getRequest().user;
    if (user.isSuperAdminTenant) return true;

    const grantedPermissions = user.permissions ?? [];
    return requiredPermissions.every((permission) => grantedPermissions.includes(permission));
  }
}
