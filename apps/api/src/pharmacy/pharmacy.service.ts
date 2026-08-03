import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { generateInvoiceForVisit } from '../billing/invoice-generator';
import { PrismaService } from '../prisma/prisma.service';
import { AddStockDto } from './dto/add-stock.dto';
import { CreateMedicineDto } from './dto/create-medicine.dto';

@Injectable()
export class PharmacyService {
  constructor(private readonly prisma: PrismaService) {}

  /// Medicine.unitPrice Prisma Decimal — serialize ke JSON default-nya string, bukan number.
  /// Semua method di service ini yang balikin Medicine WAJIB lewat sini biar FE dapat number.
  private toDto(medicine: { unitPrice: unknown }) {
    return { ...medicine, unitPrice: Number(medicine.unitPrice) };
  }

  async listMedicines(tenantId: string) {
    const medicines = await this.prisma.medicine.findMany({ where: { tenantId }, orderBy: { name: 'asc' } });
    return medicines.map((m) => this.toDto(m));
  }

  async createMedicine(tenantId: string, dto: CreateMedicineDto) {
    const medicine = await this.prisma.medicine.create({
      data: {
        tenantId,
        name: dto.name,
        stock: dto.stock,
        unitPrice: dto.unitPrice,
        minStockThreshold: dto.minStockThreshold ?? 10,
        isBpjsCovered: dto.isBpjsCovered ?? false,
        isInsuranceCovered: dto.isInsuranceCovered ?? false,
      },
    });
    return this.toDto(medicine);
  }

  async addStock(tenantId: string, medicineId: string, dto: AddStockDto) {
    const medicine = await this.prisma.medicine.findUnique({ where: { id: medicineId } });
    if (!medicine || medicine.tenantId !== tenantId) {
      throw new NotFoundException('Obat tidak ditemukan di klinik ini');
    }
    const updated = await this.prisma.medicine.update({
      where: { id: medicineId },
      data: { stock: { increment: dto.quantity } },
    });
    return this.toDto(updated);
  }

  /// Resep yang PENDING dispense se-tenant (lintas dokter) — dipakai FarmasiPage "Resep Masuk".
  /// Prescription tidak punya tenantId sendiri, filter lewat Visit-nya. Visit.doctorId plain
  /// String (bukan relasi Prisma, sama seperti pola tabel lain di visits.service.ts) — join manual.
  async listPendingItems(tenantId: string) {
    const items = await this.prisma.prescriptionItem.findMany({
      where: { status: 'PENDING', prescription: { visit: { tenantId } } },
      include: {
        medicine: true,
        prescription: { include: { visit: { include: { patientProfile: { select: { fullName: true } } } } } },
      },
      orderBy: { id: 'asc' },
    });
    if (items.length === 0) return [];

    const doctorIds = [...new Set(items.map((i) => i.prescription.doctorId))];
    const doctors = await this.prisma.doctorProfile.findMany({ where: { id: { in: doctorIds } } });
    const doctorById = new Map(doctors.map((d) => [d.id, d]));

    return items.map((i) => ({
      id: i.id,
      dosage: i.dosage,
      quantity: i.quantity,
      status: i.status,
      medicine: { id: i.medicine.id, name: i.medicine.name, unitPrice: Number(i.medicine.unitPrice) },
      patient: { fullName: i.prescription.visit.patientProfile.fullName },
      doctor: doctorById.get(i.prescription.doctorId)?.fullName ?? null,
    }));
  }

  /// Dispense 1 item: tandai DISPENSED + kurangi stok. MVP: TOLAK (409) kalau stok kurang,
  /// bukan biarkan negatif — biar angka stok tetap dipercaya buat alert minStockThreshold
  /// (BRD §4.4); apoteker harus Tambah Stok dulu kalau kurang. PARTIALLY_DISPENSED sudah ada di
  /// enum tapi sengaja belum dipakai di MVP ini (item cuma PENDING -> DISPENSED, satu langkah).
  async dispenseItem(tenantId: string, itemId: string) {
    const item = await this.prisma.prescriptionItem.findUnique({
      where: { id: itemId },
      include: { medicine: true, prescription: { include: { visit: true } } },
    });
    if (!item || item.prescription.visit.tenantId !== tenantId) {
      throw new NotFoundException('Item resep tidak ditemukan di klinik ini');
    }
    if (item.status !== 'PENDING') {
      throw new ConflictException('Item resep ini sudah diproses');
    }
    if (item.medicine.stock < item.quantity) {
      throw new ConflictException(`Stok ${item.medicine.name} tidak cukup (sisa ${item.medicine.stock})`);
    }

    const dispensed = await this.prisma.$transaction(async (tx) => {
      await tx.medicine.update({ where: { id: item.medicineId }, data: { stock: { decrement: item.quantity } } });
      return tx.prescriptionItem.update({ where: { id: itemId }, data: { status: 'DISPENSED' } });
    });

    // Begitu item ini beres, cek apakah SEMUA item resep kunjungan ini sudah tidak PENDING lagi
    // (generateInvoiceForVisit yang nge-cek & no-op kalau masih ada yang nunggu) — itu titik
    // "obat lari ke Kasir" yang diminta: invoice baru muncul di KasirPage setelah dispense terakhir.
    await generateInvoiceForVisit(this.prisma, tenantId, item.prescription.visit.id);

    return dispensed;
  }
}
