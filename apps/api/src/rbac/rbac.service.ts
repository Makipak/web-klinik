import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';

@Injectable()
export class RbacService {
  constructor(private readonly prisma: PrismaService) {}

  listPermissions() {
    return this.prisma.permission.findMany({ orderBy: [{ menuGroup: 'asc' }, { name: 'asc' }] });
  }

  listRoles(tenantId: string) {
    return this.prisma.role.findMany({
      where: { tenantId },
      include: {
        rolePermissions: { include: { permission: true } },
        _count: { select: { staffProfiles: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async createRole(tenantId: string, dto: CreateRoleDto) {
    try {
      return await this.prisma.role.create({
        data: {
          tenantId,
          name: dto.name,
          description: dto.description,
          kind: dto.kind,
          rolePermissions: { create: dto.permissionIds.map((permissionId) => ({ permissionId })) },
        },
        include: { rolePermissions: { include: { permission: true } }, _count: { select: { staffProfiles: true } } },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException('Nama role tersebut sudah ada di klinik ini');
      }
      throw err;
    }
  }

  async updateRole(tenantId: string, id: string, dto: UpdateRoleDto) {
    await this.assertRoleBelongsToTenant(tenantId, id);
    try {
      return await this.prisma.$transaction(async (tx) => {
        if (dto.permissionIds) {
          await tx.rolePermission.deleteMany({ where: { roleId: id } });
          if (dto.permissionIds.length > 0) {
            await tx.rolePermission.createMany({
              data: dto.permissionIds.map((permissionId) => ({ roleId: id, permissionId })),
            });
          }
        }
        return tx.role.update({
          where: { id },
          data: { name: dto.name, description: dto.description, kind: dto.kind },
          include: { rolePermissions: { include: { permission: true } }, _count: { select: { staffProfiles: true } } },
        });
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException('Nama role tersebut sudah ada di klinik ini');
      }
      throw err;
    }
  }

  async deleteRole(tenantId: string, id: string) {
    await this.assertRoleBelongsToTenant(tenantId, id);
    const staffCount = await this.prisma.staffProfile.count({ where: { roleId: id } });
    if (staffCount > 0) {
      throw new ConflictException('Role ini masih dipakai oleh staff — pindahkan staff ke role lain dulu sebelum menghapus');
    }
    await this.prisma.role.delete({ where: { id } });
  }

  private async assertRoleBelongsToTenant(tenantId: string, id: string) {
    const role = await this.prisma.role.findUnique({ where: { id } });
    if (!role || role.tenantId !== tenantId) throw new NotFoundException('Role tidak ditemukan');
  }
}
