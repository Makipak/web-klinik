import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { AuthenticatedUser } from '../strategies/jwt.strategy';

/// Dipakai bareng JwtAuthGuard: @UseGuards(JwtAuthGuard, PlatformAdminGuard)
/// Gerbang untuk endpoint /platform-admin/* — cuma boleh diakses actor PLATFORM_ADMIN
/// (model terpisah dari StaffProfile, lihat technical design doc §8 poin 7 opsi B).
/// Satu actor, tanpa granularitas permission seperti PermissionsGuard — scope-nya
/// sengaja kecil (lihat platform-admin.module.ts).
@Injectable()
export class PlatformAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const user: AuthenticatedUser = context.switchToHttp().getRequest().user;
    if (user?.userType !== 'PLATFORM_ADMIN') {
      throw new ForbiddenException('Khusus akun Platform Admin');
    }
    return true;
  }
}
