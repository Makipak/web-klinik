import { PrismaService } from '../prisma/prisma.service';

type InvoiceItemInput = {
  category: 'CONSULTATION' | 'PROCEDURE' | 'MEDICINE';
  description: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  coveredBy: 'BPJS' | 'INSURANCE' | null;
};

/// Dipanggil dari 2 titik: (1) VisitsService.submitConsultation, buat kunjungan TANPA resep obat
/// (gak ada yang perlu ditunggu Farmasi); (2) PharmacyService.dispenseItem, begitu SEMUA item
/// resep kunjungan itu selesai diproses (bukan PENDING lagi) — supaya Kasir cuma nagih obat yang
/// beneran sudah diserahkan, bukan yang diresepkan doang (jaga-jaga kalau nanti PARTIALLY_DISPENSED
/// dipakai karena stok kurang). Idempotent — no-op kalau Invoice buat visit ini sudah ada, atau
/// kalau kunjungan belum "siap" ditagih (masih ada item resep PENDING).
export async function generateInvoiceForVisit(prisma: PrismaService, tenantId: string, visitId: string) {
  const visit = await prisma.visit.findUnique({ where: { id: visitId }, include: { invoice: true } });
  if (!visit || visit.tenantId !== tenantId || visit.invoice) return;

  const [transactions, prescription] = await Promise.all([
    prisma.visitTransaction.findMany({ where: { visitId } }),
    prisma.prescription.findUnique({ where: { visitId }, include: { items: { include: { medicine: true } } } }),
  ]);

  if (prescription?.items.some((i) => i.status === 'PENDING')) return; // masih ditunggu Farmasi

  const items: InvoiceItemInput[] = [];

  for (const t of transactions) {
    items.push({
      category: t.type === 'CONSULTATION' ? 'CONSULTATION' : 'PROCEDURE',
      description: t.description,
      quantity: 1,
      unitPrice: Number(t.price),
      subtotal: Number(t.price),
      coveredBy: visit.paymentType === 'GENERAL' ? null : visit.paymentType,
    });
  }

  for (const pi of prescription?.items ?? []) {
    const unitPrice = Number(pi.medicine.unitPrice);
    items.push({
      category: 'MEDICINE',
      description: pi.medicine.name,
      quantity: pi.quantity,
      unitPrice,
      subtotal: unitPrice * pi.quantity,
      // Sama kayak biaya konsultasi -- kunjungan BPJS/asuransi dianggap nanggung SEMUA (obat
      // & konsultasi), pasien cuma bayar kalau paymentType GENERAL. Medicine.isBpjsCovered/
      // isInsuranceCovered TIDAK dipakai di sini (itu flag formularium, bukan penentu tagihan) --
      // keputusan user 2026-07-30, sebelumnya sempat dicoba per-obat lalu diminta disamakan.
      coveredBy: visit.paymentType === 'GENERAL' ? null : visit.paymentType,
    });
  }

  if (items.length === 0) return; // gak ada tarif konsultasi dipilih & gak ada obat -- gak ada yang ditagih

  // totalAmount = porsi yang harus DIBAYAR PASIEN di Kasir (coveredBy null) saja -- item yang
  // di-cover BPJS/asuransi tetap tercatat di InvoiceItem buat rekap, tapi klaimnya diselesaikan
  // di luar sistem ini (belum ada integrasi VClaim, lihat CLAUDE.md), jadi tidak ikut ditagih pasien.
  const totalAmount = items.filter((i) => i.coveredBy === null).reduce((sum, i) => sum + i.subtotal, 0);

  const invoiceCode = await nextInvoiceCode(prisma, tenantId);

  await prisma.invoice.create({
    data: {
      tenantId,
      visitId,
      invoiceCode,
      totalAmount,
      status: totalAmount === 0 ? 'PAID' : 'UNPAID',
      items: { createMany: { data: items } },
    },
  });
}

async function nextInvoiceCode(prisma: PrismaService, tenantId: string): Promise<string> {
  const dateKey = new Date().toISOString().slice(0, 10).replace(/-/g, ''); // YYYYMMDD
  const counter = await prisma.invoiceCounter.upsert({
    where: { tenantId_dateKey: { tenantId, dateKey } },
    create: { tenantId, dateKey, lastNumber: 1 },
    update: { lastNumber: { increment: 1 } },
  });
  return `INV-${tenantId.slice(0, 8).toUpperCase()}-${dateKey}-${String(counter.lastNumber).padStart(4, '0')}`;
}
