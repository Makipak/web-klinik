import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BillingService {
  constructor(private readonly prisma: PrismaService) {}

  /// Dipakai KasirPage — daftar tagihan (default semua, atau filter ?status=UNPAID buat antrean
  /// "Menunggu"). Invoice cuma pernah dibuat sistem lewat generateInvoiceForVisit (lihat
  /// billing/invoice-generator.ts), gak ada endpoint create manual di sini.
  async listInvoices(tenantId: string, status?: string) {
    const invoices = await this.prisma.invoice.findMany({
      where: { tenantId, ...(status ? { status: status as never } : {}) },
      include: { items: true, visit: { include: { patientProfile: { select: { fullName: true } } } } },
      orderBy: { createdAt: 'desc' },
    });

    return invoices.map((inv) => ({
      id: inv.id,
      invoiceCode: inv.invoiceCode,
      patient: { fullName: inv.visit.patientProfile.fullName },
      items: inv.items.map((it) => ({
        category: it.category,
        description: it.description,
        quantity: it.quantity,
        unitPrice: Number(it.unitPrice),
        subtotal: Number(it.subtotal),
        coveredBy: it.coveredBy,
      })),
      totalAmount: Number(inv.totalAmount),
      status: inv.status,
      createdAt: inv.createdAt,
    }));
  }

  /// Dipakai patient-portal InvoicePage — identitas pasien GLOBAL lintas klinik (beda dari
  /// listInvoices di atas yang tenant-scoped buat staff), jadi query lewat visit.patientProfileId
  /// TANPA filter tenantId, lalu clinic di-join manual (Invoice.tenantId plain String, bukan
  /// relasi Prisma — pola sama seperti listMyVisits() di visits.service.ts).
  async listInvoicesForPatient(patientProfileId: string) {
    const invoices = await this.prisma.invoice.findMany({
      where: { visit: { patientProfileId } },
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });
    if (invoices.length === 0) return [];

    const tenantIds = [...new Set(invoices.map((inv) => inv.tenantId))];
    const clinics = await this.prisma.clinic.findMany({ where: { id: { in: tenantIds } } });
    const clinicById = new Map(clinics.map((c) => [c.id, c]));

    return invoices.map((inv) => ({
      id: inv.id,
      invoiceCode: inv.invoiceCode,
      clinic: clinicById.get(inv.tenantId)?.name ?? null,
      items: inv.items.map((it) => ({
        category: it.category,
        description: it.description,
        quantity: it.quantity,
        unitPrice: Number(it.unitPrice),
        subtotal: Number(it.subtotal),
        coveredBy: it.coveredBy,
      })),
      totalAmount: Number(inv.totalAmount),
      status: inv.status,
      createdAt: inv.createdAt,
    }));
  }

  /// MVP: cuma bayar lunas sekaligus (bukan cicilan/partial) — sesuai KasirPage yang cuma
  /// punya 1 tombol "Bayar". Payment.payerType selalu GENERAL karena ini representasi uang yang
  /// BENERAN diterima kasir dari pasien di tempat — porsi BPJS/asuransi (coveredBy di InvoiceItem)
  /// sudah dikeluarkan dari totalAmount sejak digenerate (lihat invoice-generator.ts), jadi tidak
  /// pernah ikut ditagih di sini.
  async payInvoice(tenantId: string, invoiceId: string) {
    const invoice = await this.prisma.invoice.findUnique({ where: { id: invoiceId }, include: { payments: true } });
    if (!invoice || invoice.tenantId !== tenantId) {
      throw new NotFoundException('Invoice tidak ditemukan di klinik ini');
    }
    if (invoice.status === 'PAID') {
      throw new ConflictException('Invoice ini sudah lunas');
    }

    const alreadyPaid = invoice.payments
      .filter((p) => p.status === 'SUCCESS')
      .reduce((sum, p) => sum + Number(p.amount), 0);
    const remaining = Number(invoice.totalAmount) - alreadyPaid;

    await this.prisma.$transaction(async (tx) => {
      await tx.payment.create({
        data: { invoiceId, payerType: 'GENERAL', amount: remaining, status: 'SUCCESS', paidAt: new Date() },
      });
      await tx.invoice.update({ where: { id: invoiceId }, data: { status: 'PAID' } });
    });

    const all = await this.listInvoices(tenantId);
    return all.find((i) => i.id === invoiceId);
  }
}
