import { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { ACCENT, BORDER, FONT_DISPLAY, INK, MUTED } from '../theme';

// Riwayat kunjungan — RBAC: "terbatas" (tech design doc §5), pasien hanya lihat
// ringkasan miliknya sendiri, BUKAN detail rekam medis lengkap (itu domain dokter).
// Sudah tersambung ke GET /visits/me sungguhan (modul Visits).

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

interface Visit {
  id: string;
  visitDate: string;
  status: string;
  paymentType: string;
  clinic: { id: string; name: string } | null;
  doctor: { id: string; fullName: string; specialization: string } | null;
}

const STATUS_LABEL: Record<string, string> = { scheduled: 'Terjadwal', completed: 'Selesai', cancelled: 'Dibatalkan' };
const STATUS_COLOR: Record<string, string> = { scheduled: ACCENT, completed: ACCENT, cancelled: '#C0392B' };

function formatTanggal(iso: string) {
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function RiwayatPage() {
  const { accessToken } = useAuth();
  const [visits, setVisits] = useState<Visit[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  async function loadVisits() {
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetch(`${API_URL}/visits/me`, { headers: { Authorization: `Bearer ${accessToken}` } });
      if (!res.ok) throw new Error('Gagal memuat riwayat kunjungan');
      setVisits(await res.json());
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Gagal memuat riwayat kunjungan');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadVisits();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCancel(id: string) {
    setCancellingId(id);
    try {
      await fetch(`${API_URL}/visits/${id}/cancel`, { method: 'PATCH', headers: { Authorization: `Bearer ${accessToken}` } });
      await loadVisits();
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <div>
      <p style={{ fontSize: '0.75rem', letterSpacing: '0.15em', textTransform: 'uppercase', fontWeight: 600, color: MUTED, margin: '0 0 0.25rem' }}>
        Rekam Kunjungan
      </p>
      <h1 style={{ fontFamily: FONT_DISPLAY, fontSize: '1.5rem', fontWeight: 700, color: INK, margin: '0 0 1.5rem' }}>
        Riwayat Kunjungan
      </h1>

      <div style={{ background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 16, overflow: 'hidden', maxWidth: 640 }}>
        {loading && (
          <p style={{ margin: 0, padding: '1.5rem', textAlign: 'center', color: MUTED, fontSize: '0.875rem' }}>Memuat...</p>
        )}
        {!loading && loadError && (
          <p style={{ margin: 0, padding: '1.5rem', textAlign: 'center', color: '#B91C1C', fontSize: '0.875rem' }}>{loadError}</p>
        )}
        {!loading && !loadError && visits.length === 0 && (
          <p style={{ margin: 0, padding: '1.5rem', textAlign: 'center', color: MUTED, fontSize: '0.875rem' }}>
            Belum ada riwayat kunjungan.
          </p>
        )}
        {!loading && !loadError &&
          visits.map((v, i) => (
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
                <p style={{ fontWeight: 600, color: INK, fontSize: '0.9375rem', margin: '0 0 0.25rem' }}>
                  {v.clinic?.name ?? '-'}
                </p>
                <p style={{ color: MUTED, fontSize: '0.8125rem', margin: 0 }}>
                  {v.doctor ? `${v.doctor.fullName} · ${v.doctor.specialization}` : '-'} · {formatTanggal(v.visitDate)}
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    padding: '0.35rem 0.75rem',
                    borderRadius: 999,
                    color: STATUS_COLOR[v.status] ?? MUTED,
                    background: `${STATUS_COLOR[v.status] ?? MUTED}1A`,
                  }}
                >
                  {STATUS_LABEL[v.status] ?? v.status}
                </span>
                {v.status === 'scheduled' && (
                  <button
                    onClick={() => handleCancel(v.id)}
                    disabled={cancellingId === v.id}
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      padding: '0.35rem 0.75rem',
                      borderRadius: 8,
                      border: '1px solid #F3D2D2',
                      background: '#fff',
                      color: '#C0392B',
                      cursor: cancellingId === v.id ? 'not-allowed' : 'pointer',
                      opacity: cancellingId === v.id ? 0.6 : 1,
                    }}
                  >
                    {cancellingId === v.id ? '...' : 'Batalkan'}
                  </button>
                )}
              </div>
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
