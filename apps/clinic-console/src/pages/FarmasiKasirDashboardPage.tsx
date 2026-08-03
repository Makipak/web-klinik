import { useEffect, useState } from 'react';
import { PackageX, Wallet, Receipt, Clock, Pill, Loader2, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const INK = '#16302B';
const ACCENT = '#2F6F62';
const ACCENT_SOFT = '#EAF1EE';
const MUTED = '#6B7873';
const BORDER = '#E5E9E7';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

interface Medicine {
  id: string;
  stock: number;
  minStockThreshold: number;
}

interface Invoice {
  id: string;
  totalAmount: number;
  status: 'UNPAID' | 'PARTIALLY_PAID' | 'PAID';
  createdAt: string;
}

// Sama definisi "menipis" dengan FarmasiPage.tsx (stockStatus) — duplikasi sengaja, pola yang
// sudah dipakai di codebase ini (lihat juga DashboardPage.tsx).
function isStokMenipis(m: Medicine) {
  return m.stock <= m.minStockThreshold * 2;
}

function isToday(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
}

function formatRupiah(n: number) {
  return `Rp ${n.toLocaleString('id-ID')}`;
}

const shortcuts = [
  { label: 'Dispense & Stok Obat', href: '/farmasi', icon: Pill },
  { label: 'Kasir', href: '/kasir', icon: Wallet },
];

export default function FarmasiKasirDashboardPage() {
  const { accessToken, username } = useAuth();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [stokMenipis, setStokMenipis] = useState(0);
  const [transaksiHariIni, setTransaksiHariIni] = useState(0);
  // Pendapatan Kasir Hari Ini = uang yang BENERAN dikumpulkan tunai di kasir hari ini
  // (totalAmount, porsi patient-payable) — BEDA dari "Pendapatan Bulan Ini" di Dashboard KPI
  // CLINIC_ADMIN yang pakai nilai layanan penuh termasuk klaim BPJS/asuransi. Uang BPJS/asuransi
  // tidak pernah lewat tangan kasir, jadi tidak dihitung di sini.
  const [pendapatanHariIni, setPendapatanHariIni] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const authHeaders = { Authorization: `Bearer ${accessToken}` };

    async function load() {
      setLoading(true);
      setLoadError('');
      try {
        const [medicinesRes, invoicesRes] = await Promise.all([
          fetch(`${API_URL}/pharmacy/medicines`, { headers: authHeaders }),
          fetch(`${API_URL}/invoices`, { headers: authHeaders }),
        ]);
        const [medicinesData, invoicesData] = await Promise.all([
          medicinesRes.json().catch(() => null),
          invoicesRes.json().catch(() => null),
        ]);
        if (!medicinesRes.ok) throw new Error(medicinesData?.message ?? 'Gagal memuat data stok obat');
        if (!invoicesRes.ok) throw new Error(invoicesData?.message ?? 'Gagal memuat data transaksi kasir');
        if (cancelled) return;

        setStokMenipis((medicinesData as Medicine[]).filter(isStokMenipis).length);

        const paidToday = (invoicesData as Invoice[]).filter((inv) => inv.status === 'PAID' && isToday(inv.createdAt));
        setTransaksiHariIni(paidToday.length);
        setPendapatanHariIni(paidToday.reduce((sum, inv) => sum + inv.totalAmount, 0));
      } catch (err) {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : 'Gagal memuat dashboard');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }}>
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
        <div>
          <p className="text-xs tracking-[0.15em] uppercase font-semibold mb-1" style={{ color: MUTED }}>
            Dashboard Farmasi & Kasir
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold" style={{ color: INK }}>
            Selamat datang, {username ?? 'Staff'}
          </h1>
          <p className="text-sm mt-1" style={{ color: MUTED }}>Ringkasan stok obat & transaksi kasir hari ini.</p>
        </div>
        <div className="flex items-center gap-2 text-sm px-4 py-2.5 rounded-xl w-fit" style={{ background: '#F3F6F5', color: MUTED }}>
          <Clock size={16} />
          {new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </div>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-sm mb-8" style={{ color: MUTED }}>
          <Loader2 size={16} className="animate-spin" />
          Memuat dashboard...
        </div>
      )}

      {!loading && loadError && (
        <p className="flex items-center gap-2 text-sm font-medium text-[#C0392B] mb-8">
          <AlertCircle size={15} />
          {loadError}
        </p>
      )}

      {!loading && !loadError && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
          <div className="bg-white rounded-2xl border p-5 flex flex-col gap-4" style={{ borderColor: BORDER }}>
            <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: '#FBEAE8', color: '#C0392B' }}>
              <PackageX size={20} />
            </div>
            <div>
              <p className="text-2xl font-bold" style={{ color: INK }}>{stokMenipis} item</p>
              <p className="text-sm mt-0.5" style={{ color: MUTED }}>Stok Obat Menipis</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border p-5 flex flex-col gap-4" style={{ borderColor: BORDER }}>
            <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: ACCENT_SOFT, color: ACCENT }}>
              <Receipt size={20} />
            </div>
            <div>
              <p className="text-2xl font-bold" style={{ color: INK }}>{transaksiHariIni}</p>
              <p className="text-sm mt-0.5" style={{ color: MUTED }}>Transaksi Kasir Hari Ini</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border p-5 flex flex-col gap-4" style={{ borderColor: BORDER }}>
            <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: '#FDF3E7', color: '#B8791A' }}>
              <Wallet size={20} />
            </div>
            <div>
              <p className="text-2xl font-bold" style={{ color: INK }}>{formatRupiah(pendapatanHariIni)}</p>
              <p className="text-sm mt-0.5" style={{ color: MUTED }}>Pendapatan Kasir Hari Ini</p>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border p-6" style={{ borderColor: BORDER }}>
        <h2 className="text-base font-semibold mb-5" style={{ color: INK }}>Menu Cepat</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {shortcuts.map((s) => {
            const Icon = s.icon;
            return (
              <Link
                key={s.href}
                to={s.href}
                className="flex items-center gap-3 px-4 py-3.5 rounded-xl border transition-colors hover:bg-[#F8FAF9]"
                style={{ borderColor: BORDER }}
              >
                <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0" style={{ background: ACCENT_SOFT, color: ACCENT }}>
                  <Icon size={18} />
                </div>
                <span className="text-sm font-semibold" style={{ color: INK }}>{s.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
