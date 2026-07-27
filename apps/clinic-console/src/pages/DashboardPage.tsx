import {
  Users,
  CalendarCheck,
  Wallet,
  PackageX,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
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

type StatCard = {
  label: string;
  value: string;
  delta: string;
  trend: 'up' | 'down';
  icon: typeof Users;
  iconBg: string;
  iconColor: string;
};

const statCards: StatCard[] = [
  { label: 'Total Pasien', value: '3.482', delta: '+4.2% dari bulan lalu', trend: 'up', icon: Users, iconBg: '#EAF1EE', iconColor: ACCENT },
  { label: 'Kunjungan Hari Ini', value: '57', delta: '+12 dari kemarin', trend: 'up', icon: CalendarCheck, iconBg: '#E9F2FB', iconColor: '#2E6DA6' },
  { label: 'Pendapatan Bulan Ini', value: 'Rp 184,2jt', delta: '+8.1% dari bulan lalu', trend: 'up', icon: Wallet, iconBg: '#FDF3E7', iconColor: '#B8791A' },
  { label: 'Stok Obat Menipis', value: '9 item', delta: '+3 sejak minggu lalu', trend: 'down', icon: PackageX, iconBg: '#FBEAE8', iconColor: '#C0392B' },
];

const recentActivity = [
  { time: '09:42', text: 'Pendaftaran pasien baru — Siti Aminah', tag: 'Pendaftaran', tagColor: '#2E6DA6' },
  { time: '09:15', text: 'Pembayaran kunjungan #INV-2381 lunas', tag: 'Kasir', tagColor: ACCENT },
  { time: '08:57', text: 'Resep obat Amoxicillin diinput dr. Rahman', tag: 'Farmasi', tagColor: '#B8791A' },
  { time: '08:30', text: 'Stok Paracetamol 500mg tersisa 12 strip', tag: 'Inventori', tagColor: '#C0392B' },
  { time: '08:02', text: 'Laporan kunjungan Juni 2026 diekspor', tag: 'Laporan', tagColor: '#6B4FA0' },
];

const queueSnapshot = [
  { label: 'Menunggu', value: 14, color: '#B8791A' },
  { label: 'Sedang Diperiksa', value: 5, color: ACCENT },
  { label: 'Selesai Hari Ini', value: 38, color: '#2E6DA6' },
];

export default function DashboardPage() {
  const { username, role } = useAuth();

  // Dokter, staf Farmasi/Kasir (role `perawat`), dan Admin front-desk (role `admin`) masing-
  // masing punya dashboard sendiri yang lebih relevan ke kerjaannya, bukan KPI klinik umum di
  // bawah ini yang murni CLINIC_ADMIN.
  if (role === 'dokter') {
    return <DokterDashboardPage />;
  }
  if (role === 'perawat') {
    return <FarmasiKasirDashboardPage />;
  }
  if (role === 'admin') {
    return <AdminDashboardPage />;
  }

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
          Diperbarui beberapa saat lalu
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">
        {statCards.map((card) => {
          const Icon = card.icon;
          const TrendIcon = card.trend === 'up' ? ArrowUpRight : ArrowDownRight;
          const trendColor = card.trend === 'up' ? ACCENT : '#C0392B';
          return (
            <div key={card.label} className="bg-white rounded-2xl border p-5 flex flex-col gap-4" style={{ borderColor: BORDER }}>
              <div className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: card.iconBg, color: card.iconColor }}>
                  <Icon size={20} />
                </div>
                <span className="flex items-center gap-1 text-xs font-semibold" style={{ color: trendColor }}>
                  <TrendIcon size={13} />
                </span>
              </div>
              <div>
                <p className="text-2xl font-bold" style={{ color: INK }}>{card.value}</p>
                <p className="text-sm mt-0.5" style={{ color: MUTED }}>{card.label}</p>
              </div>
              <p className="text-xs" style={{ color: trendColor }}>{card.delta}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 bg-white rounded-2xl border p-6" style={{ borderColor: BORDER }}>
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-semibold" style={{ color: INK }}>Aktivitas Terbaru</h2>
            <a href="/laporan" className="text-sm font-medium hover:underline" style={{ color: ACCENT }}>Lihat semua</a>
          </div>
          <div className="flex flex-col">
            {recentActivity.map((item, idx) => (
              <div key={idx} className="flex items-start gap-4 py-3.5" style={{ borderTop: idx === 0 ? 'none' : `1px solid ${BORDER}` }}>
                <span className="text-xs font-semibold shrink-0 pt-0.5 w-11" style={{ color: MUTED }}>{item.time}</span>
                <p className="flex-1 text-sm" style={{ color: INK }}>{item.text}</p>
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full shrink-0" style={{ color: item.tagColor, background: `${item.tagColor}14` }}>
                  {item.tag}
                </span>
              </div>
            ))}
          </div>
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
                  <div className="h-full rounded-full" style={{ width: `${Math.min(100, (q.value / 40) * 100)}%`, background: q.color }} />
                </div>
              </div>
            ))}
          </div>
          <a href="/jadwal-antrean" className="mt-6 flex items-center justify-center w-full py-2.5 rounded-xl text-sm font-semibold transition-colors hover:opacity-90" style={{ background: ACCENT_SOFT, color: ACCENT }}>
            Kelola Antrean
          </a>
        </div>
      </div>
    </div>
  );
}
