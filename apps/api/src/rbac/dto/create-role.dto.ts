import { ArrayUnique, IsArray, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { RoleKind } from '@prisma/client';

export class CreateRoleDto {
  @IsString()
  @MinLength(2)
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsArray()
  @IsString({ each: true })
  @ArrayUnique()
  permissionIds!: string[];

  /// Dashboard/sidebar bawaan mana yang paling cocok buat Role ini di clinic-console — LEPAS
  /// dari `name` (bebas) dan LEPAS dari permissionIds (itu tetap otorisasi sesungguhnya).
  /// Default CUSTOM kalau tidak diisi (lihat schema.prisma).
  @IsOptional()
  @IsEnum(RoleKind)
  kind?: RoleKind;
}
