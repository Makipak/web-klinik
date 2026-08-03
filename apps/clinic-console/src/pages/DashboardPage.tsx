import { useEffect, useState } from 'react';
import {
  Users,
  CalendarCheck,
  Wallet,
  PackageX,
  Clock,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import DokterDashboardPage from './DokterDashboardPage';
import FarmasiKasirDashboardPage from './FarmasiKasirDashboardPage';
import AdminDashboardPage from './AdminDashboardPage';

const INK = '#16302B';
const ACCENT = '#2F6F62';
const ACCENT_SOFT = '#EAF1EE';
const MUTED = '#6B7873';
const BORDER = '#E5E9E7';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

interface TenantSummary {
  today: {
    total: number;
    scheduled: number;
    ongoing: number;
    completed: number;
    cancelled: number;
    byPaymentType: { BPJS: number; INSURANCE: number; GENERAL: number };
  };
  totalPatients: number;
}

interface RecentActivityItem {
  id: string;
  patientName: string;
  status: 'scheduled' | 'ongoing' | 'completed' | 'cancelled';
  paymentType: 'BPJS' | 'INSURANCE' | 'GENERAL';
  createdAt: string;
}

interface InvoiceItem {
  subtotal: number;
}

interface Invoice {
  id: string;
  items: InvoiceItem[];
  status: 'UNPAID' | 'PARTIALLY_PAID' | 'PAID';
  createdAt: string;
}

interface Medicine {
  id: string;
  stock: number;
  minStockThreshold: number;
}

const STATUS_LABEL: Record<RecentActivityItem['status'], string> = {
  scheduled: 'Booking Baru',
  ongoing: 'Sedang Berlangsung',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};
const STATUS_COLOR: Record<RecentActivityItem['status'], string> = {
  scheduled: '#2E6DA6',
  ongoing: '#B8791A',
  completed: ACCENT,
  cancelled: '#C0392B',
};
const PAYMENT_LABEL: Record<RecentActivityItem['paymentType'], string> = {
  BPJS: 'BPJS',
  INSURANCE: 'Asuransi',
  GENERAL: 'Umum',
};

function formatWaktu(iso: string) {
  return new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function formatRupiah(n: number) {
  return `Rp ${n.toLocaleString('id-ID')}`;
}

// Sama definisi "menipis" dengan FarmasiPage.tsx (stockStatus) — duplikasi sengaja (pola yang
// sudah dipakai di codebase ini, mis. formatTanggal/formatJam juga diduplikasi per halaman),
// biar tiap halaman gak saling bergantung ke modul shared yang belum ada.
function isStokMenipis(m: Medicine) {
  return m.stock <= m.minStockThreshold * 2;
}

export default function DashboardPage() {
  const { accessToken, username, role } = useAuth();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [summary, setSummary] = useState<TenantSummary | null>(null);
  const [recentActivity, setRecentActivity] = useState<RecentActivityItem[]>([]);
  const [pendapatanBulanIni, setPendapatanBulanIni] = useState(0);
  const [stokMenipis, setStokMenipis] = useState(0);

  // Dokter, staf Farmasi/Kasir (role `perawat`), dan Admin front-desk (role `admin`) masing-
  // masing punya dashboard sendiri yang lebih relevan ke kerjaannya (di-render di akhir fungsi
  // ini, SETELAH semua hook di atas biar Rules of Hooks tetap konsisten tiap render) — jadi
  // fetch KPI generic di bawah ini gak perlu jalan buat role-role itu.
  useEffect(() => {
    if (role === 'dokter' || role === 'perawat' || role === 'admin') return;
    let cancelled = false;
    const authHeaders = { Authorization: `Bearer ${accessToken}` };

    async function load() {
      setLoading(true);
      setLoadError('');
      try {
        const [summaryRes, activityRes, invoicesRes, medicinesRes] = await Promise.all([
          fetch(`${API_URL}/visits/tenant/summary`, { headers: authHeaders }),
          fetch(`${API_URL}/visits/tenant/recent-activity`, { headers: authHeaders }),
          fetch(`${API_URL}/invoices`, { headers: authHeaders }),
          fetch(`${API_URL}/pharmacy/medicines`, { headers: authHeaders }),
        ]);
        const [summaryData, activityData, invoicesData, medicinesData] = await Promise.all([
          summaryRes.json().catch(() => null),
          activityRes.json().catch(() => null),
          invoicesRes.json().catch(() => null),
          medicinesRes.json().catch(() => null),
        ]);
        if (!summaryRes.ok) throw new Error(summaryData?.message ?? 'Gagal memuat ringkasan kunjungan');
        if (!activityRes.ok) throw new Error(activityData?.message ?? 'Gagal memuat aktivitas terbaru');
        if (!invoicesRes.ok) throw new Error(invoicesData?.message ?? 'Gagal memuat data pendapatan');
        if (!medicinesRes.ok) throw new Error(medicinesData?.message ?? 'Gagal memuat data stok obat');
        if (cancelled) return;

        setSummary(summaryData);
        setRecentActivity(activityData);

        // Nilai layanan PENUH (termasuk yang coveredBy BPJS/Asuransi) — konsisten dengan "Total
        // Nilai Layanan" di KasirPage, bukan cuma porsi yang dibayar tunai pasien, karena klinik
        // tetap dapat pendapatan dari klaim BPJS/asuransi walau bukan dibayar di kasir.
        const now = new Date();
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const pendapatan = (invoicesData as Invoice[])
          .filter((inv) => inv.status === 'PAID' && new Date(inv.createdAt) >= monthStart)
          .reduce((sum, inv) => sum + inv.items.reduce((s, it) => s + it.subtotal, 0), 0);
        setPendapatanBulanIni(pendapatan);

        setStokMenipis((medicinesData as Medicine[]).filter(isStokMenipis).length);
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
  }, [accessToken, role]);

  if (role === 'dokter') {
    return <DokterDashboardPage />;
  }
  if (role === 'perawat') {
    return <FarmasiKasirDashboardPage />;
  }
  if (role === 'admin') {
    return <AdminDashboardPage />;
  }

  const queueSnapshot = summary
    ? [
        { label: 'Menunggu', value: summary.today.scheduled, color: '#B8791A' },
        { label: 'Sedang Diperiksa', value: summary.today.ongoing, color: ACCENT },
        { label: 'Selesai Hari Ini', value: summary.today.completed, color: '#2E6DA6' },
      ]
    : [];
  const maxQueueValue = Math.max(1, ...queueSnapshot.map((q) => q.value));

  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }}>
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
        <div>
          <p className="text-xs tracking-[0.15em] uppercase font-semibold mb-1" style={{ color: MUTED }}>
            Dashboard
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold" style={{ color: INK }}>
            Selamat datang, {username ?? 'Admin'}
          </h1>
          <p className="text-sm mt-1" style={{ color: MUTED }}>Ringkasan operasional klinik hari ini.</p>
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

      {!loading && summary && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">
            <div className="bg-white rounded-2xl border p-5 flex flex-col gap-4" style={{ borderColor: BORDER }}>
              <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: ACCENT_SOFT, color: ACCENT }}>
                <Users size={20} />
              </div>
              <div>
                <p className="text-2xl font-bold" style={{ color: INK }}>{summary.totalPatients.toLocaleString('id-ID')}</p>
                <p className="text-sm mt-0.5" style={{ color: MUTED }}>Total Pasien</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border p-5 flex flex-col gap-4" style={{ borderColor: BORDER }}>
              <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: '#E9F2FB', color: '#2E6DA6' }}>
                <CalendarCheck size={20} />
              </div>
              <div>
                <p className="text-2xl font-bold" style={{ color: INK }}>{summary.today.total}</p>
                <p className="text-sm mt-0.5" style={{ color: MUTED }}>Kunjungan Hari Ini</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border p-5 flex flex-col gap-4" style={{ borderColor: BORDER }}>
              <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: '#FDF3E7', color: '#B8791A' }}>
                <Wallet size={20} />
              </div>
              <div>
                <p className="text-2xl font-bold" style={{ color: INK }}>{formatRupiah(pendapatanBulanIni)}</p>
                <p className="text-sm mt-0.5" style={{ color: MUTED }}>Pendapatan Bulan Ini</p>
                <p className="text-xs mt-0.5" style={{ color: MUTED }}>termasuk klaim BPJS/asuransi (Lunas)</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border p-5 flex flex-col gap-4" style={{ borderColor: BORDER }}>
              <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: '#FBEAE8', color: '#C0392B' }}>
                <PackageX size={20} />
              </div>
              <div>
                <p className="text-2xl font-bold" style={{ color: INK }}>{stokMenipis} item</p>
                <p className="text-sm mt-0.5" style={{ color: MUTED }}>Stok Obat Menipis</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
            <div className="xl:col-span-2 bg-white rounded-2xl border p-6" style={{ borderColor: BORDER }}>
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-base font-semibold" style={{ color: INK }}>Aktivitas Terbaru</h2>
                <a href="/jadwal-antrean" className="text-sm font-medium hover:underline" style={{ color: ACCENT }}>Lihat semua</a>
              </div>
              {recentActivity.length === 0 ? (
                <p className="text-sm py-3" style={{ color: MUTED }}>Belum ada aktivitas kunjungan tercatat.</p>
              ) : (
                <div className="flex flex-col">
                  {recentActivity.map((item, idx) => (
                    <div key={item.id} className="flex items-start gap-4 py-3.5" style={{ borderTop: idx === 0 ? 'none' : `1px solid ${BORDER}` }}>
                      <span className="text-xs font-semibold shrink-0 pt-0.5 w-20" style={{ color: MUTED }}>{formatWaktu(item.createdAt)}</span>
                      <p className="flex-1 text-sm" style={{ color: INK }}>
                        Kunjungan {item.patientName} <span style={{ color: MUTED }}>· {PAYMENT_LABEL[item.paymentType]}</span>
                      </p>
                      <span
                        className="text-[11px] font-semibold px-2.5 py-1 rounded-full shrink-0"
                        style={{ color: STATUS_COLOR[item.status], background: `${STATUS_COLOR[item.status]}14` }}
                      >
                        {STATUS_LABEL[item.status]}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border p-6" style={{ borderColor: BORDER }}>
              <h2 className="text-base font-semibold mb-5" style={{ color: INK }}>Status Antrean Hari Ini</h2>
              <div className="flex flex-col gap-5">
                {queueSnapshot.map((q) => (
                  <div key={q.label}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-sm" style={{ color: MUTED }}>{q.label}</span>
                      <span className="text-sm font-semibold" style={{ color: INK }}>{q.value}</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#F1F4F3] overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${Math.min(100, (q.value / maxQueueValue) * 100)}%`, background: q.color }} />
                    </div>
                  </div>
                ))}
              </div>
              <a href="/jadwal-antrean" className="mt-6 flex items-center justify-center w-full py-2.5 rounded-xl text-sm font-semibold transition-colors hover:opacity-90" style={{ background: ACCENT_SOFT, color: ACCENT }}>
                Kelola Antrean
              </a>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
