import { PackageX, Wallet, Receipt, Clock, Pill } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

// TODO: modul Farmasi & Kasir/Billing sendiri belum wired ke backend (lihat CLAUDE.md —
// "9 dari 11 halaman staff masih dummy"), jadi stat di bawah ini masih data mock. Sambungkan
// ke endpoint asli begitu modul Pharmacy/Billing ada, pola sama seperti DokterDashboardPage
// yang sudah pakai GET /visits/doctor/summary sungguhan.

const INK = '#16302B';
const ACCENT = '#2F6F62';
const ACCENT_SOFT = '#EAF1EE';
const MUTED = '#6B7873';
const BORDER = '#E5E9E7';

const shortcuts = [
  { label: 'Dispense & Stok Obat', href: '/farmasi', icon: Pill },
  { label: 'Kasir', href: '/kasir', icon: Wallet },
];

const mockStats = {
  stokMenipis: 9,
  transaksiHariIni: 23,
  pendapatanHariIni: 'Rp 4,8jt',
};

export default function FarmasiKasirDashboardPage() {
  const { username } = useAuth();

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

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
        <div className="bg-white rounded-2xl border p-5 flex flex-col gap-4" style={{ borderColor: BORDER }}>
          <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: '#FBEAE8', color: '#C0392B' }}>
            <PackageX size={20} />
          </div>
          <div>
            <p className="text-2xl font-bold" style={{ color: INK }}>{mockStats.stokMenipis} item</p>
            <p className="text-sm mt-0.5" style={{ color: MUTED }}>Stok Obat Menipis</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border p-5 flex flex-col gap-4" style={{ borderColor: BORDER }}>
          <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: ACCENT_SOFT, color: ACCENT }}>
            <Receipt size={20} />
          </div>
          <div>
            <p className="text-2xl font-bold" style={{ color: INK }}>{mockStats.transaksiHariIni}</p>
            <p className="text-sm mt-0.5" style={{ color: MUTED }}>Transaksi Kasir Hari Ini</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border p-5 flex flex-col gap-4" style={{ borderColor: BORDER }}>
          <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: '#FDF3E7', color: '#B8791A' }}>
            <Wallet size={20} />
          </div>
          <div>
            <p className="text-2xl font-bold" style={{ color: INK }}>{mockStats.pendapatanHariIni}</p>
            <p className="text-sm mt-0.5" style={{ color: MUTED }}>Pendapatan Kasir Hari Ini</p>
          </div>
        </div>
      </div>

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
