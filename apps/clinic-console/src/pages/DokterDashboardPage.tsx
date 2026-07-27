import { useEffect, useState } from 'react';
import { CalendarCheck, CheckCircle2, Clock, Loader2, AlertCircle, FileText, Stethoscope } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const INK = '#16302B';
const ACCENT = '#2F6F62';
const ACCENT_SOFT = '#EAF1EE';
const MUTED = '#6B7873';
const BORDER = '#E5E9E7';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

interface DoctorSummary {
  doctor: { id: string; fullName: string } | null;
  today: { total: number; scheduled: number; completed: number; cancelled: number };
}

const shortcuts = [
  { label: 'Rekam Medis Pasien', href: '/rekam-medis', icon: FileText },
  { label: 'Input Konsultasi', href: '/konsultasi', icon: Stethoscope },
];

export default function DokterDashboardPage() {
  const { accessToken, username } = useAuth();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [summary, setSummary] = useState<DoctorSummary | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setLoadError('');
      try {
        const res = await fetch(`${API_URL}/visits/doctor/summary`, {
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

  const displayName = summary?.doctor?.fullName ?? username ?? 'Dokter';

  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }}>
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
        <div>
          <p className="text-xs tracking-[0.15em] uppercase font-semibold mb-1" style={{ color: MUTED }}>
            Dashboard Dokter
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold" style={{ color: INK }}>
            Selamat datang, {displayName}
          </h1>
          <p className="text-sm mt-1" style={{ color: MUTED }}>Ringkasan kunjungan Anda hari ini.</p>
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
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
          <div className="bg-white rounded-2xl border p-5 flex flex-col gap-4" style={{ borderColor: BORDER }}>
            <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: ACCENT_SOFT, color: ACCENT }}>
              <CalendarCheck size={20} />
            </div>
            <div>
              <p className="text-2xl font-bold" style={{ color: INK }}>{summary.today.total}</p>
              <p className="text-sm mt-0.5" style={{ color: MUTED }}>Total Kunjungan Hari Ini</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border p-5 flex flex-col gap-4" style={{ borderColor: BORDER }}>
            <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: '#FDF3E7', color: '#B8791A' }}>
              <Clock size={20} />
            </div>
            <div>
              <p className="text-2xl font-bold" style={{ color: INK }}>{summary.today.scheduled}</p>
              <p className="text-sm mt-0.5" style={{ color: MUTED }}>Menunggu Diperiksa</p>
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
