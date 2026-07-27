import { useEffect, useMemo, useState } from 'react';
import { Loader2, AlertCircle, UserRound } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

const INK = '#16302B';
const MUTED = '#6B7873';
const BORDER = '#E5E9E7';
const ACCENT = '#2F6F62';
const ACCENT_SOFT = '#EAF1EE';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

const DAY_LABEL: Record<number, string> = {
  1: 'Senin', 2: 'Selasa', 3: 'Rabu', 4: 'Kamis', 5: 'Jumat', 6: 'Sabtu', 7: 'Minggu',
};

interface Doctor {
  id: string;
  fullName: string;
  isActive: boolean;
  specialization: { name: string };
}

interface Schedule {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  patientQuota: number;
  poli: { name: string };
}

// Read-only — buat staf Admin front-desk (bukan CLINIC_ADMIN) lihat jadwal praktik dokter
// pas registrasi/panggil antrean, tanpa akses CRUD Poli/Spesialisasi/Dokter (itu tetap di
// "Dokter & Jadwal" milik CLINIC_ADMIN, digerbang permission doctors:manage). Endpoint yang
// dipanggil (GET /doctors, GET /doctors/:id/schedules) sudah terbuka buat staf manapun.
export default function JadwalDokterPage() {
  const { accessToken } = useAuth();
  const authHeaders = useMemo(() => ({ Authorization: `Bearer ${accessToken}` }), [accessToken]);

  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [loadingSchedules, setLoadingSchedules] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoadingDoctors(true);
      setError('');
      try {
        const res = await fetch(`${API_URL}/doctors`, { headers: authHeaders });
        const data = await res.json().catch(() => null);
        if (!res.ok) throw new Error(data?.message ?? 'Gagal memuat daftar dokter');
        if (!cancelled) {
          setDoctors(data);
          setSelectedDoctorId((prev) => prev || data[0]?.id || '');
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Gagal memuat daftar dokter');
      } finally {
        if (!cancelled) setLoadingDoctors(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedDoctorId) return;
    let cancelled = false;
    async function loadSchedules() {
      setLoadingSchedules(true);
      try {
        const res = await fetch(`${API_URL}/doctors/${selectedDoctorId}/schedules`, { headers: authHeaders });
        if (res.ok && !cancelled) setSchedules(await res.json());
      } finally {
        if (!cancelled) setLoadingSchedules(false);
      }
    }
    loadSchedules();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDoctorId]);

  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }}>
      <p className="text-xs tracking-[0.15em] uppercase font-semibold mb-1" style={{ color: MUTED }}>Daftar Periksa</p>
      <h1 className="text-2xl font-bold mb-6" style={{ color: INK }}>Jadwal Praktik Dokter</h1>

      {error && (
        <p className="flex items-center gap-2 text-sm font-medium text-[#C0392B] mb-4">
          <AlertCircle size={15} />
          {error}
        </p>
      )}

      {loadingDoctors ? (
        <div className="flex items-center gap-2 text-sm" style={{ color: MUTED }}>
          <Loader2 size={16} className="animate-spin" />
          Memuat...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6 max-w-4xl">
          <div className="bg-white rounded-2xl border overflow-hidden h-fit" style={{ borderColor: BORDER }}>
            <div className="px-5 py-4 border-b" style={{ borderColor: BORDER }}>
              <span className="text-sm font-semibold" style={{ color: INK }}>Daftar Dokter</span>
            </div>
            <div className="flex flex-col">
              {doctors.map((doctor) => (
                <button
                  key={doctor.id}
                  onClick={() => setSelectedDoctorId(doctor.id)}
                  className="text-left px-5 py-3 border-b last:border-b-0 flex items-start gap-2.5"
                  style={{ borderColor: BORDER, background: selectedDoctorId === doctor.id ? ACCENT_SOFT : 'transparent' }}
                >
                  <UserRound size={16} className="mt-0.5 shrink-0" style={{ color: selectedDoctorId === doctor.id ? ACCENT : MUTED }} />
                  <span>
                    <span className="block text-sm font-semibold" style={{ color: selectedDoctorId === doctor.id ? ACCENT : INK }}>
                      {doctor.fullName}
                    </span>
                    <span className="block text-xs mt-0.5" style={{ color: MUTED }}>{doctor.specialization.name}</span>
                    {!doctor.isActive && (
                      <span className="inline-block mt-1 text-[11px] font-semibold px-2 py-0.5 rounded-full" style={{ background: '#FBEAEA', color: '#C0392B' }}>
                        Nonaktif
                      </span>
                    )}
                  </span>
                </button>
              ))}
              {doctors.length === 0 && (
                <p className="px-5 py-4 text-sm" style={{ color: MUTED }}>Belum ada dokter terdaftar.</p>
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl border overflow-hidden h-fit" style={{ borderColor: BORDER }}>
            <div className="px-6 py-4 border-b" style={{ borderColor: BORDER }}>
              <span className="text-sm font-semibold" style={{ color: INK }}>Jadwal Praktik</span>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr style={{ background: '#F8FAF9' }}>
                  {['Poli', 'Hari', 'Jam', 'Kuota'].map((h) => (
                    <th key={h} className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide" style={{ color: MUTED }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loadingSchedules && (
                  <tr>
                    <td colSpan={4} className="px-6 py-4 text-sm" style={{ color: MUTED }}>Memuat jadwal...</td>
                  </tr>
                )}
                {!loadingSchedules &&
                  schedules.map((sch, i) => (
                    <tr key={sch.id} style={{ borderTop: i === 0 ? 'none' : `1px solid ${BORDER}` }}>
                      <td className="px-6 py-3" style={{ color: INK }}>{sch.poli.name}</td>
                      <td className="px-6 py-3" style={{ color: INK }}>{DAY_LABEL[sch.dayOfWeek]}</td>
                      <td className="px-6 py-3" style={{ color: INK }}>{sch.startTime}–{sch.endTime}</td>
                      <td className="px-6 py-3" style={{ color: INK }}>{sch.patientQuota} pasien</td>
                    </tr>
                  ))}
                {!loadingSchedules && schedules.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-6 py-4 text-sm" style={{ color: MUTED }}>
                      Dokter ini belum punya jadwal praktik.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
