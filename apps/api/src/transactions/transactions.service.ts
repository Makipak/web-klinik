import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTariffDto } from './dto/create-tariff.dto';
import { UpdateTariffDto } from './dto/update-tariff.dto';

/// Master Tarif (MasterTarifPage) — CRUD ConsultationType. Baru nangani tarif KONSULTASI
/// (dipilih dokter saat submit konsultasi, lihat SubmitConsultationDto.consultationTypeId di
/// visits.service.ts) — ProcedureType (tarif tindakan) belum ada UI/endpoint-nya, lihat gap di
/// CLAUDE.md "Belum dikerjakan".
@Injectable()
export class TransactionsService {
  constructor(private readonly prisma: PrismaService) {}

  private toDto(consultationType: { basePrice: unknown }) {
    return { ...consultationType, basePrice: Number(consultationType.basePrice) };
  }

  async listConsultationTypes(tenantId: string) {
    const types = await this.prisma.consultationType.findMany({ where: { tenantId }, orderBy: { name: 'asc' } });
    return types.map((t) => this.toDto(t));
  }

  async createConsultationType(tenantId: string, dto: CreateTariffDto) {
    const created = await this.prisma.consultationType.create({
      data: { tenantId, name: dto.name, basePrice: dto.basePrice },
    });
    return this.toDto(created);
  }

  async updateConsultationType(tenantId: string, id: string, dto: UpdateTariffDto) {
    const existing = await this.prisma.consultationType.findUnique({ where: { id } });
    if (!existing || existing.tenantId !== tenantId) {
      throw new NotFoundException('Tarif konsultasi tidak ditemukan di klinik ini');
    }
    const updated = await this.prisma.consultationType.update({ where: { id }, data: dto });
    return this.toDto(updated);
  }
}
