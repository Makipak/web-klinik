import { useEffect, useState } from 'react';
import { Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

const INK = '#16302B';
const MUTED = '#6B7873';
const BORDER = '#E5E9E7';
const ACCENT = '#2F6F62';
const ACCENT_SOFT = '#EAF1EE';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

interface InvoiceItem {
  category: 'CONSULTATION' | 'PROCEDURE' | 'MEDICINE';
  description: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  coveredBy: 'BPJS' | 'INSURANCE' | null;
}

interface Invoice {
  id: string;
  invoiceCode: string;
  patient: { fullName: string };
  items: InvoiceItem[];
  totalAmount: number;
  status: 'UNPAID' | 'PARTIALLY_PAID' | 'PAID';
  createdAt: string;
}

const STATUS_LABEL: Record<Invoice['status'], string> = { UNPAID: 'Menunggu', PARTIALLY_PAID: 'Sebagian', PAID: 'Lunas' };
const STATUS_COLOR: Record<Invoice['status'], string> = { UNPAID: '#B8791A', PARTIALLY_PAID: '#B8791A', PAID: ACCENT };
const CATEGORY_LABEL: Record<InvoiceItem['category'], string> = { CONSULTATION: 'Konsultasi', PROCEDURE: 'Tindakan', MEDICINE: 'Obat' };

function formatRupiah(n: number) {
  return `Rp ${n.toLocaleString('id-ID')}`;
}

function coveredByLabel(coveredBy: InvoiceItem['coveredBy']) {
  if (coveredBy === 'BPJS') return 'BPJS';
  if (coveredBy === 'INSURANCE') return 'Asuransi';
  return 'Pasien';
}

function formatTanggal(iso: string) {
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Total nilai SEMUA item invoice (termasuk yang coveredBy BPJS/Asuransi) — BEDA dari
// invoice.totalAmount (itu porsi yang dibayar PASIEN saja, lihat catatan di
// invoice-generator.ts). Dipakai buat rekap "Total Nilai Layanan" — klinik tetap dapat
// pendapatan dari klaim BPJS/asuransi walau bukan dibayar tunai di Kasir.
function serviceValueTotal(inv: Invoice) {
  return inv.items.reduce((sum, it) => sum + it.subtotal, 0);
}

// Kasir & Billing — Invoice muncul di sini OTOMATIS lewat generateInvoiceForVisit (backend), gak
// pernah dibuat manual dari FE: (a) langsung setelah dokter submit konsultasi kalau kunjungan itu
// tidak ada resep obat, atau (b) begitu Farmasi selesai dispense SEMUA item resepnya (lihat
// KonsultasiPage/FarmasiPage) — itu titik "obat lari ke Kasir buat dibayar".
export default function KasirPage() {
  const { accessToken } = useAuth();
  const authHeaders = { Authorization: `Bearer ${accessToken}` };

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payingId, setPayingId] = useState('');
  const [payError, setPayError] = useState('');
  const [detailInvoice, setDetailInvoice] = useState<Invoice | null>(null);

  const load = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetch(`${API_URL}/invoices`, { headers: authHeaders });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message ?? 'Gagal memuat tagihan');
      setInvoices(data);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Gagal memuat tagihan');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const bayar = async (id: string) => {
    setPayingId(id);
    setPayError('');
    try {
      const res = await fetch(`${API_URL}/invoices/${id}/pay`, { method: 'PATCH', headers: authHeaders });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message ?? 'Gagal memproses pembayaran');
      load();
    } catch (err) {
      setPayError(err instanceof Error ? err.message : 'Gagal memproses pembayaran');
    } finally {
      setPayingId('');
    }
  };

  const totalHariIni = invoices
    .filter((i) => i.status === 'PAID')
    .reduce((sum, i) => sum + i.totalAmount, 0);
  // Termasuk porsi BPJS/asuransi yang di-cover (bukan cuma yang dibayar tunai pasien) —
  // ini angka "total penghasilan" klinik yang sesungguhnya, lihat catatan serviceValueTotal().
  const totalNilaiLayananHariIni = invoices
    .filter((i) => i.status === 'PAID')
    .reduce((sum, i) => sum + serviceValueTotal(i), 0);

  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }}>
      <p className="text-xs tracking-[0.15em] uppercase font-semibold mb-1" style={{ color: MUTED }}>Administrasi</p>
      <h1 className="text-2xl font-bold mb-6" style={{ color: INK }}>Kasir & Billing</h1>

      {loadError && (
        <p className="flex items-center gap-2 text-sm font-medium text-[#C0392B] mb-4">
          <AlertCircle size={15} />
          {loadError}
        </p>
      )}

      <div className="mb-6 flex flex-wrap gap-4">
        <div className="inline-flex items-center gap-3 px-5 py-3 rounded-2xl" style={{ background: ACCENT_SOFT }}>
          <span className="text-sm font-semibold" style={{ color: MUTED }}>Total Dibayar Pasien (Lunas)</span>
          <span className="text-xl font-bold" style={{ color: ACCENT }}>{formatRupiah(totalHariIni)}</span>
        </div>
        <div className="inline-flex items-center gap-3 px-5 py-3 rounded-2xl" style={{ background: '#F8FAF9', border: `1px solid ${BORDER}` }}>
          <span className="text-sm font-semibold" style={{ color: MUTED }}>Total Nilai Layanan (Lunas)</span>
          <span className="text-xl font-bold" style={{ color: INK }}>{formatRupiah(totalNilaiLayananHariIni)}</span>
          <span className="text-xs" style={{ color: MUTED }}>termasuk klaim BPJS/asuransi</span>
        </div>
      </div>

      <div className="bg-white rounded-2xl border overflow-hidden" style={{ borderColor: BORDER }}>
        {loading ? (
          <div className="flex items-center gap-2 text-sm px-6 py-5" style={{ color: MUTED }}>
            <Loader2 size={16} className="animate-spin" />
            Memuat...
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: '#F8FAF9' }}>
                {['No Invoice', 'Pasien', 'Layanan', 'Total', 'Status', ''].map((h) => (
                  <th key={h} className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide" style={{ color: MUTED }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv, i) => (
                <tr key={inv.id} style={{ borderTop: i === 0 ? 'none' : `1px solid ${BORDER}` }}>
                  <td className="px-6 py-4 font-semibold" style={{ color: INK }}>{inv.invoiceCode}</td>
                  <td className="px-6 py-4" style={{ color: INK }}>{inv.patient.fullName}</td>
                  <td className="px-6 py-4" style={{ color: MUTED }}>
                    <div className="flex flex-col gap-0.5">
                      {inv.items.map((it, idx) => (
                        <span key={idx}>
                          {it.description} <span style={{ fontWeight: 600, color: INK }}>· {formatRupiah(it.subtotal)}</span>
                          {it.coveredBy && (
                            <span
                              className="ml-1.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
                              style={{ background: ACCENT_SOFT, color: ACCENT }}
                            >
                              {coveredByLabel(it.coveredBy)}
                            </span>
                          )}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-semibold" style={{ color: INK }}>{formatRupiah(serviceValueTotal(inv))}</div>
                    {serviceValueTotal(inv) !== inv.totalAmount && (
                      <div className="text-xs mt-0.5" style={{ color: MUTED }}>
                        Dibayar pasien: {formatRupiah(inv.totalAmount)}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className="text-xs font-semibold px-2.5 py-1 rounded-full"
                      style={{ color: STATUS_COLOR[inv.status], background: `${STATUS_COLOR[inv.status]}14` }}
                    >
                      {STATUS_LABEL[inv.status]}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setDetailInvoice(inv)}
                        className="text-xs font-semibold px-3 py-1.5 rounded-lg"
                        style={{ color: ACCENT, background: ACCENT_SOFT }}
                      >
                        Detail
                      </button>
                      {inv.status !== 'PAID' && (
                        <button
                          onClick={() => bayar(inv.id)}
                          disabled={payingId === inv.id}
                          className="text-xs font-semibold px-3 py-1.5 rounded-lg text-white disabled:opacity-50"
                          style={{ background: ACCENT }}
                        >
                          {payingId === inv.id ? 'Memproses...' : 'Bayar'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {invoices.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-4 text-sm" style={{ color: MUTED }}>
                    Belum ada tagihan. Tagihan muncul otomatis setelah konsultasi/dispense obat selesai.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
      {payError && <p className="mt-3 text-sm font-medium text-[#C0392B]">{payError}</p>}

      {detailInvoice && <InvoiceDetailModal invoice={detailInvoice} onClose={() => setDetailInvoice(null)} />}
    </div>
  );
}

// Preview invoice detail buat staf yang mau kasih/cetak invoice ke pasien — itemized lengkap
// TERMASUK item yang coveredBy BPJS/Asuransi (harganya tetap ditampilkan, bukan disembunyikan,
// biar kelihatan nilai layanan sesungguhnya) dengan breakdown siapa yang nanggung apa. Tombol
// Cetak cuma window.print() — mockup sederhana, bukan generator PDF sungguhan.
function InvoiceDetailModal({ invoice, onClose }: { invoice: Invoice; onClose: () => void }) {
  const totalLayanan = serviceValueTotal(invoice);
  const totalBpjs = invoice.items.filter((it) => it.coveredBy === 'BPJS').reduce((sum, it) => sum + it.subtotal, 0);
  const totalAsuransi = invoice.items.filter((it) => it.coveredBy === 'INSURANCE').reduce((sum, it) => sum + it.subtotal, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 print:hidden print:static print:p-0"
      style={{ background: 'rgba(15, 23, 22, 0.45)' }}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-xl print:max-h-none print:overflow-visible print:shadow-none print:rounded-none"
        style={{ fontFamily: "'Poppins', sans-serif" }}
      >
        <div className="px-6 py-5 border-b flex items-start justify-between" style={{ borderColor: BORDER }}>
          <div>
            <p className="text-xs uppercase tracking-wide font-semibold" style={{ color: MUTED }}>Invoice</p>
            <h2 className="text-lg font-bold" style={{ color: INK }}>{invoice.invoiceCode}</h2>
          </div>
          <button onClick={onClose} className="print:hidden text-sm font-semibold" style={{ color: MUTED }}>
            Tutup
          </button>
        </div>

        <div className="px-6 py-4 grid grid-cols-2 gap-3 text-sm border-b" style={{ borderColor: BORDER }}>
          <div>
            <p className="text-xs" style={{ color: MUTED }}>Pasien</p>
            <p className="font-semibold" style={{ color: INK }}>{invoice.patient.fullName}</p>
          </div>
          <div>
            <p className="text-xs" style={{ color: MUTED }}>Tanggal</p>
            <p className="font-semibold" style={{ color: INK }}>{formatTanggal(invoice.createdAt)}</p>
          </div>
          <div>
            <p className="text-xs" style={{ color: MUTED }}>Status</p>
            <span
              className="inline-block mt-0.5 text-xs font-semibold px-2.5 py-1 rounded-full"
              style={{ color: STATUS_COLOR[invoice.status], background: `${STATUS_COLOR[invoice.status]}14` }}
            >
              {STATUS_LABEL[invoice.status]}
            </span>
          </div>
        </div>

        <div className="px-6 py-4">
          <table className="w-full text-sm">
            <thead>
              <tr>
                {['Deskripsi', 'Kategori', 'Qty', 'Harga Satuan', 'Subtotal', 'Ditanggung'].map((h) => (
                  <th key={h} className="pb-2 text-left text-[11px] font-semibold uppercase tracking-wide" style={{ color: MUTED }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((it, idx) => (
                <tr key={idx} style={{ borderTop: `1px solid ${BORDER}` }}>
                  <td className="py-2 pr-2" style={{ color: INK }}>{it.description}</td>
                  <td className="py-2 pr-2" style={{ color: MUTED }}>{CATEGORY_LABEL[it.category]}</td>
                  <td className="py-2 pr-2" style={{ color: MUTED }}>{it.quantity}</td>
                  <td className="py-2 pr-2" style={{ color: MUTED }}>{formatRupiah(it.unitPrice)}</td>
                  <td className="py-2 pr-2 font-semibold" style={{ color: INK }}>{formatRupiah(it.subtotal)}</td>
                  <td className="py-2" style={{ color: MUTED }}>{coveredByLabel(it.coveredBy)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-4 pt-3 space-y-1.5 text-sm" style={{ borderTop: `1px solid ${BORDER}` }}>
            <div className="flex items-center justify-between">
              <span style={{ color: MUTED }}>Total Nilai Layanan</span>
              <span className="font-semibold" style={{ color: INK }}>{formatRupiah(totalLayanan)}</span>
            </div>
            {totalBpjs > 0 && (
              <div className="flex items-center justify-between">
                <span style={{ color: MUTED }}>Ditanggung BPJS</span>
                <span style={{ color: MUTED }}>- {formatRupiah(totalBpjs)}</span>
              </div>
            )}
            {totalAsuransi > 0 && (
              <div className="flex items-center justify-between">
                <span style={{ color: MUTED }}>Ditanggung Asuransi</span>
                <span style={{ color: MUTED }}>- {formatRupiah(totalAsuransi)}</span>
              </div>
            )}
            <div className="flex items-center justify-between pt-1.5" style={{ borderTop: `1px solid ${BORDER}` }}>
              <span className="font-bold" style={{ color: INK }}>Total Dibayar Pasien</span>
              <span className="text-lg font-bold" style={{ color: ACCENT }}>{formatRupiah(invoice.totalAmount)}</span>
            </div>
          </div>
        </div>

        <div className="px-6 pb-6 flex justify-end gap-2 print:hidden">
          <button onClick={onClose} className="text-sm font-semibold px-4 py-2 rounded-lg" style={{ color: MUTED, border: `1px solid ${BORDER}` }}>
            Tutup
          </button>
          <button
            onClick={() => window.print()}
            className="text-sm font-semibold px-4 py-2 rounded-lg text-white"
            style={{ background: ACCENT }}
          >
            Cetak
          </button>
        </div>
      </div>
    </div>
  );
}
