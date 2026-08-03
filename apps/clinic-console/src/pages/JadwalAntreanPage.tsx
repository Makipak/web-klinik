// WebSocket gateway antrean realtime belum diimplementasi (lihat README §Belum dikerjakan) —
// sementara di-refresh via polling tiap 8 detik supaya submit Registrasi Walk-In/Check-In di
// halaman lain kelihatan di sini tanpa reload manual.
import { useEffect, useMemo, useState } from 'react';
import { Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

const INK = '#16302B';
const ACCENT = '#2F6F62';
const ACCENT_SOFT = '#EAF1EE';
const MUTED = '#6B7873';
const BORDER = '#E5E9E7';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

interface QueueItem {
  id: string;
  queueNumber: number | null;
  status: string;
  calledAt: string | null;
  visitDate: string;
  patientName: string;
  patientNumber: string;
  doctor: { id: string; fullName: string } | null;
}

// "called" bukan Visit.status sungguhan (itu tetap "ongoing") — cuma turunan tampilan dari
// calledAt (dokter sudah klik "Panggil" di KonsultasiPage), lihat catatan di Visit.calledAt.
function displayStatus(row: QueueItem): 'waiting' | 'called' | 'completed' {
  if (row.status === 'completed') return 'completed';
  if (row.calledAt) return 'called';
  return 'waiting';
}

const STATUS_LABEL: Record<ReturnType<typeof displayStatus>, string> = {
  waiting: 'Dalam Antrean',
  called: 'Sedang Dipanggil',
  completed: 'Selesai',
};

const STATUS_COLOR: Record<ReturnType<typeof displayStatus>, string> = {
  waiting: '#6B7873',
  called: '#B8791A',
  completed: '#2E6DA6',
};

function formatJam(iso: string) {
  const d = new Date(iso);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export default function JadwalAntreanPage() {
  const { accessToken } = useAuth();
  const authHeaders = useMemo(() => ({ Authorization: `Bearer ${accessToken}` }), [accessToken]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [queue, setQueue] = useState<QueueItem[]>([]);

  useEffect(() => {
    let cancelled = false;

    const load = async (isFirstLoad: boolean) => {
      if (isFirstLoad) setLoading(true);
      try {
        const res = await fetch(`${API_URL}/visits/queue-today`, { headers: authHeaders });
        const data = await res.json().catch(() => null);
        if (!res.ok) throw new Error(data?.message ?? 'Gagal memuat antrean hari ini');
        if (!cancelled) {
          setQueue(data);
          setLoadError('');
        }
      } catch (err) {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : 'Gagal memuat antrean hari ini');
      } finally {
        if (!cancelled && isFirstLoad) setLoading(false);
      }
    };

    load(true);
    const interval = setInterval(() => load(false), 8000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const aktif = queue.filter((q) => q.status !== 'completed').length;

  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }}>
      <p className="text-xs tracking-[0.15em] uppercase font-semibold mb-1" style={{ color: MUTED }}>Daftar Periksa</p>
      <h1 className="text-2xl font-bold mb-6" style={{ color: INK }}>Jadwal & Antrean</h1>

      {loadError && (
        <p className="flex items-center gap-2 text-sm font-medium text-[#C0392B] mb-4">
          <AlertCircle size={15} />
          {loadError}
        </p>
      )}

      <div className="bg-white rounded-2xl border overflow-hidden" style={{ borderColor: BORDER }}>
        <div className="px-6 py-4 border-b flex items-center justify-between" style={{ borderColor: BORDER }}>
          <span className="text-sm font-semibold" style={{ color: INK }}>Antrean Hari Ini</span>
          {!loading && (
            <span className="text-xs px-3 py-1 rounded-full font-semibold" style={{ background: ACCENT_SOFT, color: ACCENT }}>
              {aktif} aktif
            </span>
          )}
        </div>

        {loading ? (
          <div className="flex items-center gap-2 text-sm px-6 py-5" style={{ color: MUTED }}>
            <Loader2 size={16} className="animate-spin" />
            Memuat...
          </div>
        ) : queue.length === 0 ? (
          <p className="px-6 py-5 text-sm" style={{ color: MUTED }}>
            Belum ada pasien yang masuk antrean hari ini (dari Registrasi Walk-In maupun Check-In booking online).
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: '#F8FAF9' }}>
                {['No', 'No. Pasien', 'Nama Pasien', 'Dokter', 'Jam', 'Status'].map((h) => (
                  <th key={h} className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide" style={{ color: MUTED }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {queue.map((row) => (
                <tr key={row.id} style={{ borderTop: `1px solid ${BORDER}` }}>
                  <td className="px-6 py-4 font-semibold" style={{ color: INK }}>{row.queueNumber}</td>
                  <td className="px-6 py-4" style={{ color: MUTED }}>{row.patientNumber}</td>
                  <td className="px-6 py-4" style={{ color: INK }}>{row.patientName}</td>
                  <td className="px-6 py-4" style={{ color: MUTED }}>{row.doctor?.fullName ?? '-'}</td>
                  <td className="px-6 py-4" style={{ color: MUTED }}>{formatJam(row.visitDate)}</td>
                  <td className="px-6 py-4">
                    <span
                      className="text-xs font-semibold px-2.5 py-1 rounded-full"
                      style={{ color: STATUS_COLOR[displayStatus(row)], background: `${STATUS_COLOR[displayStatus(row)]}14` }}
                    >
                      {STATUS_LABEL[displayStatus(row)]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
