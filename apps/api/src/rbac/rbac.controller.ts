import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RequirePermission } from '../auth/decorators/require-permission.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { AuthenticatedUser } from '../auth/strategies/jwt.strategy';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { RbacService } from './rbac.service';

/// RBAC dinamis (technical design doc §3.10) — "Master Role" di clinic-console.
/// GET dibuka buat staf manapun (perlu buat render halaman read-only / checkbox catalog),
/// mutasi (create/update/delete Role) digerbang permission `roles:manage`.
@Controller()
export class RbacController {
  constructor(private readonly rbacService: RbacService) {}

  @UseGuards(JwtAuthGuard)
  @Get('permissions')
  listPermissions() {
    return this.rbacService.listPermissions();
  }

  @UseGuards(JwtAuthGuard)
  @Get('roles')
  listRoles(@CurrentUser() user: AuthenticatedUser) {
    return this.rbacService.listRoles(user.tenantId!);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission('roles:manage')
  @Post('roles')
  createRole(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateRoleDto) {
    return this.rbacService.createRole(user.tenantId!, dto);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission('roles:manage')
  @Patch('roles/:id')
  updateRole(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: UpdateRoleDto) {
    return this.rbacService.updateRole(user.tenantId!, id, dto);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission('roles:manage')
  @Delete('roles/:id')
  deleteRole(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.rbacService.deleteRole(user.tenantId!, id);
  }
}
