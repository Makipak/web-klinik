import { useEffect, useMemo, useState } from 'react';
import { Search, Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

const INK = '#16302B';
const MUTED = '#6B7873';
const BORDER = '#E5E9E7';
const ACCENT = '#2F6F62';
const ACCENT_SOFT = '#EAF1EE';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

interface RecordRow {
  id: string;
  visitId: string;
  visitDate: string;
  patient: { fullName: string; nik: string | null };
  doctor: string | null;
  chiefComplaint: string | null;
  diagnosis: string | null;
  icd10Code: string | null;
}

function formatTanggal(iso: string) {
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Cari pasien by NIK (persis) atau nama (mengandung) — NIK baru bisa dicari kalau sudah
// pernah diisi staf saat check-in/registrasi walk-in. Hasil pencarian ini masih akan sepi
// data buat sementara: modul Konsultasi (tempat dokter nulis diagnosis dsb ke MedicalRecord)
// belum dibangun, jadi baru ada data kalau diisi manual/lewat integrasi lain.
export default function RekamMedisPage() {
  const { accessToken } = useAuth();
  const authHeaders = useMemo(() => ({ Authorization: `Bearer ${accessToken}` }), [accessToken]);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<RecordRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearched(false);
      setError('');
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`${API_URL}/medical-records/search?query=${encodeURIComponent(trimmed)}`, { headers: authHeaders });
        const data = await res.json().catch(() => null);
        if (!res.ok) throw new Error(data?.message ?? 'Gagal mencari rekam medis');
        if (!cancelled) {
          setResults(data);
          setSearched(true);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Gagal mencari rekam medis');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 400); // debounce — jangan nembak API tiap ketikan

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }}>
      <p className="text-xs tracking-[0.15em] uppercase font-semibold mb-1" style={{ color: MUTED }}>Rekam Medis</p>
      <h1 className="text-2xl font-bold mb-6" style={{ color: INK }}>Rekam Medis Pasien</h1>

      <div className="relative mb-4 max-w-sm">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: MUTED }} />
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Cari nama atau NIK..."
          className="w-full pl-9 pr-4 py-2.5 rounded-xl border text-sm outline-none"
          style={{ borderColor: BORDER }}
        />
        {loading && <Loader2 size={15} className="animate-spin absolute right-3 top-1/2 -translate-y-1/2" style={{ color: MUTED }} />}
      </div>

      {error && (
        <p className="flex items-center gap-2 text-sm font-medium text-[#C0392B] mb-4">
          <AlertCircle size={14} />
          {error}
        </p>
      )}

      {!searched && !loading && query.trim().length < 2 && (
        <p className="text-sm" style={{ color: MUTED }}>Ketik minimal 2 karakter nama, atau NIK lengkap, untuk mulai mencari.</p>
      )}

      {searched && !loading && results.length === 0 && !error && (
        <p className="text-sm" style={{ color: MUTED }}>Tidak ada rekam medis yang cocok dengan "{query}" di klinik ini.</p>
      )}

      {results.length > 0 && (
        <div className="bg-white rounded-2xl border overflow-hidden" style={{ borderColor: BORDER }}>
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: '#F8FAF9' }}>
                {['Nama Pasien', 'NIK', 'Tanggal', 'Diagnosis', 'Dokter'].map(h => (
                  <th key={h} className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide" style={{ color: MUTED }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {results.map((row, i) => (
                <tr key={row.id} style={{ borderTop: i === 0 ? 'none' : `1px solid ${BORDER}` }}>
                  <td className="px-6 py-4 font-semibold" style={{ color: INK }}>{row.patient.fullName}</td>
                  <td className="px-6 py-4" style={{ color: MUTED }}>{row.patient.nik ?? '—'}</td>
                  <td className="px-6 py-4" style={{ color: MUTED }}>{formatTanggal(row.visitDate)}</td>
                  <td className="px-6 py-4" style={{ color: INK }}>
                    {row.diagnosis ? (row.icd10Code ? `${row.icd10Code} — ${row.diagnosis}` : row.diagnosis) : (
                      <span className="text-xs px-2 py-1 rounded-full" style={{ background: ACCENT_SOFT, color: ACCENT }}>Belum ada diagnosis</span>
                    )}
                  </td>
                  <td className="px-6 py-4" style={{ color: MUTED }}>{row.doctor ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
