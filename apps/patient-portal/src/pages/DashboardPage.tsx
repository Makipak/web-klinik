import { Link } from 'react-router-dom';
import { ACCENT, ACCENT_SOFT, BORDER, FONT_DISPLAY, INK, MUTED } from '../theme';

// TODO (belum wired ke API): ganti mock dengan GET /patients/me/summary

const MOCK_UPCOMING_VISIT = {
  clinicName: 'Klinik Sehat Jaya',
  poli: 'Poli Gigi & Mulut',
  doctor: 'drg. Sarah Putri',
  date: '2026-07-10T09:00:00',
};

const QUICK_ACTIONS = [
  { to: '/booking', label: 'Buat Booking Baru', desc: 'Pilih poli, klinik, dan jadwal dokter.' },
  { to: '/riwayat', label: 'Riwayat Kunjungan', desc: 'Lihat ringkasan kunjungan sebelumnya.' },
  { to: '/invoice', label: 'Invoice', desc: 'Cek tagihan & status pembayaran.' },
];

export default function DashboardPage() {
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
        <p style={{ margin: 0, fontSize: '0.9375rem', color: INK, lineHeight: 1.6 }}>
          {MOCK_UPCOMING_VISIT.poli} — {MOCK_UPCOMING_VISIT.doctor}
          <br />
          {MOCK_UPCOMING_VISIT.clinicName}
          <br />
          <span style={{ color: MUTED }}>{new Date(MOCK_UPCOMING_VISIT.date).toLocaleString('id-ID')}</span>
        </p>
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
