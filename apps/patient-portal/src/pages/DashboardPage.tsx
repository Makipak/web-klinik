import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { ACCENT, ACCENT_SOFT, BORDER, FONT_DISPLAY, INK, MUTED } from '../theme';

// Sudah tersambung ke GET /visits/me sungguhan (modul Visits) — "Booking Mendatang"
// di bawah nunjukin booking berstatus "scheduled" dengan jadwal terdekat.

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

interface Visit {
  id: string;
  visitDate: string;
  status: string;
  clinic: { id: string; name: string } | null;
  doctor: { id: string; fullName: string; specialization: string } | null;
}

const QUICK_ACTIONS = [
  { to: '/booking', label: 'Buat Booking Baru', desc: 'Pilih poli, klinik, dan jadwal dokter.' },
  { to: '/riwayat', label: 'Riwayat Kunjungan', desc: 'Lihat ringkasan kunjungan sebelumnya.' },
  { to: '/invoice', label: 'Invoice', desc: 'Cek tagihan & status pembayaran.' },
];

export default function DashboardPage() {
  const { accessToken } = useAuth();
  const [visits, setVisits] = useState<Visit[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`${API_URL}/visits/me`, { headers: { Authorization: `Bearer ${accessToken}` } });
        if (res.ok && !cancelled) setVisits(await res.json());
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  const upcomingVisit = useMemo(() => {
    const now = Date.now();
    return visits
      .filter((v) => v.status === 'scheduled' && new Date(v.visitDate).getTime() >= now)
      .sort((a, b) => new Date(a.visitDate).getTime() - new Date(b.visitDate).getTime())[0];
  }, [visits]);

  return (
    <div>
      <p style={{ fontSize: '0.75rem', letterSpacing: '0.15em', textTransform: 'uppercase', fontWeight: 600, color: MUTED, margin: '0 0 0.25rem' }}>
        Dashboard
      </p>
      <h1 style={{ fontFamily: FONT_DISPLAY, fontSize: '1.5rem', fontWeight: 700, color: INK, margin: '0 0 1.5rem' }}>
        Ringkasan akun kamu
      </h1>

      <section
        style={{
          background: '#fff',
          border: `1px solid ${BORDER}`,
          borderRadius: 16,
          padding: '1.5rem',
          maxWidth: 480,
        }}
      >
        <h2 style={{ fontFamily: FONT_DISPLAY, fontSize: '1.0625rem', fontWeight: 700, color: INK, margin: '0 0 1rem' }}>
          Booking Mendatang
        </h2>
        {loading ? (
          <p style={{ margin: 0, fontSize: '0.875rem', color: MUTED }}>Memuat...</p>
        ) : upcomingVisit ? (
          <p style={{ margin: 0, fontSize: '0.9375rem', color: INK, lineHeight: 1.6 }}>
            {upcomingVisit.doctor ? `${upcomingVisit.doctor.specialization} — ${upcomingVisit.doctor.fullName}` : '-'}
            <br />
            {upcomingVisit.clinic?.name ?? '-'}
            <br />
            <span style={{ color: MUTED }}>
              {new Date(upcomingVisit.visitDate).toLocaleString('id-ID', {
                day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
              })}
            </span>
          </p>
        ) : (
          <p style={{ margin: 0, fontSize: '0.875rem', color: MUTED, lineHeight: 1.6 }}>
            Belum ada booking mendatang.{' '}
            <Link to="/booking" style={{ color: ACCENT, fontWeight: 600, textDecoration: 'none' }}>
              Buat booking baru
            </Link>
          </p>
        )}
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1rem', marginTop: '1.5rem', maxWidth: 760 }}>
        {QUICK_ACTIONS.map((action) => (
          <Link
            key={action.to}
            to={action.to}
            style={{
              display: 'block',
              background: '#fff',
              border: `1px solid ${BORDER}`,
              borderRadius: 16,
              padding: '1.25rem',
              textDecoration: 'none',
              color: 'inherit',
            }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 36,
                height: 36,
                borderRadius: 10,
                background: ACCENT_SOFT,
                color: ACCENT,
                fontWeight: 700,
                marginBottom: '0.75rem',
              }}
            >
              →
            </span>
            <p style={{ fontFamily: FONT_DISPLAY, fontWeight: 600, color: INK, margin: '0 0 0.35rem', fontSize: '0.9375rem' }}>
              {action.label}
            </p>
            <p style={{ color: MUTED, fontSize: '0.8125rem', margin: 0, lineHeight: 1.5 }}>{action.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
