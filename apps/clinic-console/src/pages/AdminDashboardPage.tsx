import { useEffect, useState } from 'react';
import { CalendarCheck, Clock3, CheckCircle2, Clock, Loader2, AlertCircle, ClipboardList, CalendarDays, ShieldCheck, FileText } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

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
}

const shortcuts = [
  { label: 'Registrasi Walk-In', href: '/registrasi-walkin', icon: ClipboardList },
  { label: 'Jadwal & Antrean', href: '/jadwal-antrean', icon: CalendarCheck },
  { label: 'Check-In', href: '/checkin', icon: ShieldCheck },
  { label: 'Jadwal Praktik Dokter', href: '/jadwal-dokter', icon: CalendarDays },
  { label: 'Rekam Medis Pasien', href: '/rekam-medis', icon: FileText },
];

export default function AdminDashboardPage() {
  const { accessToken, username } = useAuth();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [summary, setSummary] = useState<TenantSummary | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setLoadError('');
      try {
        const res = await fetch(`${API_URL}/visits/tenant/summary`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        const json = await res.json().catch(() => null);
        if (!res.ok) throw new Error(json?.message ?? 'Gagal memuat ringkasan kunjungan');
        if (!cancelled) setSummary(json);
      } catch (err) {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : 'Gagal memuat ringkasan kunjungan');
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
            Dashboard Admin
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold" style={{ color: INK }}>
            Selamat datang, {username ?? 'Admin'}
          </h1>
          <p className="text-sm mt-1" style={{ color: MUTED }}>Ringkasan pendaftaran & kunjungan klinik hari ini.</p>
        </div>
        <div className="flex items-center gap-2 text-sm px-4 py-2.5 rounded-xl w-fit" style={{ background: '#F3F6F5', color: MUTED }}>
          <Clock size={16} />
          {new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </div>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-sm mb-8" style={{ color: MUTED }}>
          <Loader2 size={16} className="animate-spin" />
          Memuat ringkasan...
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
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-6">
            <div className="bg-white rounded-2xl border p-5 flex flex-col gap-4" style={{ borderColor: BORDER }}>
              <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: ACCENT_SOFT, color: ACCENT }}>
                <CalendarCheck size={20} />
              </div>
              <div>
                <p className="text-2xl font-bold" style={{ color: INK }}>{summary.today.total}</p>
                <p className="text-sm mt-0.5" style={{ color: MUTED }}>Total Pendaftaran Hari Ini</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border p-5 flex flex-col gap-4" style={{ borderColor: BORDER }}>
              <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: '#FDF3E7', color: '#B8791A' }}>
                <Clock3 size={20} />
              </div>
              <div>
                <p className="text-2xl font-bold" style={{ color: INK }}>{summary.today.scheduled}</p>
                <p className="text-sm mt-0.5" style={{ color: MUTED }}>Belum Check-In</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border p-5 flex flex-col gap-4" style={{ borderColor: BORDER }}>
              <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: '#F1EAFB', color: '#6B4FA0' }}>
                <ShieldCheck size={20} />
              </div>
              <div>
                <p className="text-2xl font-bold" style={{ color: INK }}>{summary.today.ongoing}</p>
                <p className="text-sm mt-0.5" style={{ color: MUTED }}>Sudah Check-In</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border p-5 flex flex-col gap-4" style={{ borderColor: BORDER }}>
              <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: '#E9F2FB', color: '#2E6DA6' }}>
                <CheckCircle2 size={20} />
              </div>
              <div>
                <p className="text-2xl font-bold" style={{ color: INK }}>{summary.today.completed}</p>
                <p className="text-sm mt-0.5" style={{ color: MUTED }}>Selesai Diperiksa</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border p-6 mb-8" style={{ borderColor: BORDER }}>
            <h2 className="text-base font-semibold mb-5" style={{ color: INK }}>Metode Pembayaran Hari Ini</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {(
                [
                  { key: 'BPJS', label: 'BPJS' },
                  { key: 'INSURANCE', label: 'Asuransi' },
                  { key: 'GENERAL', label: 'Umum' },
                ] as const
              ).map((p) => (
                <div key={p.key} className="rounded-xl p-4" style={{ background: '#F8FAF9' }}>
                  <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: MUTED }}>{p.label}</p>
                  <p className="text-2xl font-bold" style={{ color: INK }}>{summary.today.byPaymentType[p.key]}</p>
                </div>
              ))}
            </div>
          </div>
        </>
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
