import { ACCENT, BORDER, FONT_DISPLAY, INK, MUTED } from '../theme';

// Riwayat kunjungan — RBAC: "terbatas" (tech design doc §5), pasien hanya lihat
// ringkasan miliknya sendiri, BUKAN detail rekam medis lengkap (itu domain dokter).
// TODO (belum wired ke API): GET /patients/me/visits

const MOCK_VISITS = [
  { id: 'v1', date: '2026-06-20', clinic: 'Klinik Sehat Jaya', poli: 'Poli Umum', status: 'completed' },
  { id: 'v2', date: '2026-05-02', clinic: 'Klinik Medika Utama', poli: 'Poli Gigi & Mulut', status: 'completed' },
];

const STATUS_LABEL: Record<string, string> = { completed: 'Selesai' };
const STATUS_COLOR: Record<string, string> = { completed: ACCENT };

function formatTanggal(iso: string) {
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

export default function RiwayatPage() {
  return (
    <div>
      <p style={{ fontSize: '0.75rem', letterSpacing: '0.15em', textTransform: 'uppercase', fontWeight: 600, color: MUTED, margin: '0 0 0.25rem' }}>
        Rekam Kunjungan
      </p>
      <h1 style={{ fontFamily: FONT_DISPLAY, fontSize: '1.5rem', fontWeight: 700, color: INK, margin: '0 0 1.5rem' }}>
        Riwayat Kunjungan
      </h1>

      <div style={{ background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 16, overflow: 'hidden', maxWidth: 640 }}>
        {MOCK_VISITS.map((v, i) => (
          <div
            key={v.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
              padding: '1.1rem 1.5rem',
              borderTop: i === 0 ? 'none' : `1px solid ${BORDER}`,
            }}
          >
            <div>
              <p style={{ fontWeight: 600, color: INK, fontSize: '0.9375rem', margin: '0 0 0.25rem' }}>{v.clinic}</p>
              <p style={{ color: MUTED, fontSize: '0.8125rem', margin: 0 }}>
                {v.poli} · {formatTanggal(v.date)}
              </p>
            </div>
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                padding: '0.35rem 0.75rem',
                borderRadius: 999,
                color: STATUS_COLOR[v.status] ?? MUTED,
                background: `${STATUS_COLOR[v.status] ?? MUTED}1A`,
                flexShrink: 0,
              }}
            >
              {STATUS_LABEL[v.status] ?? v.status}
            </span>
          </div>
        ))}
      </div>

      <p style={{ color: MUTED, fontSize: '0.8125rem', marginTop: '1rem', maxWidth: 640, lineHeight: 1.6 }}>
        Catatan: diagnosis &amp; detail rekam medis lengkap tidak ditampilkan di sini — masih menunggu
        klarifikasi stakeholder soal batas akses data klinis untuk pasien (lihat Open Questions §8).
      </p>
    </div>
  );
}
