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
}

const STATUS_LABEL: Record<Invoice['status'], string> = { UNPAID: 'Menunggu', PARTIALLY_PAID: 'Sebagian', PAID: 'Lunas' };
const STATUS_COLOR: Record<Invoice['status'], string> = { UNPAID: '#B8791A', PARTIALLY_PAID: '#B8791A', PAID: ACCENT };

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

      <div className="mb-6 inline-flex items-center gap-3 px-5 py-3 rounded-2xl" style={{ background: ACCENT_SOFT }}>
        <span className="text-sm font-semibold" style={{ color: MUTED }}>Total Pendapatan (Lunas)</span>
        <span className="text-xl font-bold" style={{ color: ACCENT }}>Rp {totalHariIni.toLocaleString('id-ID')}</span>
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
                    {inv.items.map((it) => it.description).join(', ')}
                  </td>
                  <td className="px-6 py-4 font-semibold" style={{ color: INK }}>Rp {inv.totalAmount.toLocaleString('id-ID')}</td>
                  <td className="px-6 py-4">
                    <span
                      className="text-xs font-semibold px-2.5 py-1 rounded-full"
                      style={{ color: STATUS_COLOR[inv.status], background: `${STATUS_COLOR[inv.status]}14` }}
                    >
                      {STATUS_LABEL[inv.status]}
                    </span>
                  </td>
                  <td className="px-6 py-4">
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
    </div>
  );
}
