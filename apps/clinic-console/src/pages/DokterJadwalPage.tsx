import { useEffect, useState } from 'react';
import { Loader2, AlertCircle, Plus } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

const INK = '#16302B';
const MUTED = '#6B7873';
const BORDER = '#E5E9E7';
const ACCENT = '#2F6F62';
const ACCENT_SOFT = '#EAF1EE';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

const DAY_LABEL: Record<number, string> = {
  1: 'Senin',
  2: 'Selasa',
  3: 'Rabu',
  4: 'Kamis',
  5: 'Jumat',
  6: 'Sabtu',
  7: 'Minggu',
};

interface Poli {
  id: string;
  name: string;
}

interface Specialization {
  id: string;
  code: string;
  name: string;
}

interface Doctor {
  id: string;
  nik: string;
  fullName: string;
  licenseNumber: string;
  isActive: boolean;
  specializationId: string;
  specialization: Specialization;
  staffProfileId: string | null;
  staffProfile: { id: string; fullName: string | null; user: { email: string | null } } | null;
}

interface StaffOption {
  id: string;
  fullName: string;
  email: string | null;
  role: { id: string; name: string; kind?: string };
}

interface DoctorSchedule {
  id: string;
  poliId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  patientQuota: number;
  poli: Poli;
}

export default function DokterJadwalPage() {
  const { accessToken, hasPermission } = useAuth();
  const canManage = hasPermission('doctors:manage');
  const canManageStaff = hasPermission('staff:manage');
  const authHeaders = { Authorization: `Bearer ${accessToken}` };

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [poliList, setPoliList] = useState<Poli[]>([]);
  const [specializations, setSpecializations] = useState<Specialization[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [staffList, setStaffList] = useState<StaffOption[]>([]);

  const loadAll = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [poliRes, specRes, doctorRes, staffRes] = await Promise.all([
        fetch(`${API_URL}/poli`, { headers: authHeaders }),
        fetch(`${API_URL}/specializations`, { headers: authHeaders }),
        fetch(`${API_URL}/doctors`, { headers: authHeaders }),
        canManageStaff ? fetch(`${API_URL}/staff`, { headers: authHeaders }) : Promise.resolve(null),
      ]);
      if (!poliRes.ok || !specRes.ok || !doctorRes.ok) throw new Error('Gagal memuat data');
      setPoliList(await poliRes.json());
      setSpecializations(await specRes.json());
      setDoctors(await doctorRes.json());
      if (staffRes) setStaffList(staffRes.ok ? await staffRes.json() : []);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Gagal memuat data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm" style={{ color: MUTED }}>
        <Loader2 size={16} className="animate-spin" />
        Memuat...
      </div>
    );
  }

  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }}>
      <p className="text-xs tracking-[0.15em] uppercase font-semibold mb-1" style={{ color: MUTED }}>ClinicAdmin</p>
      <h1 className="text-2xl font-bold mb-6" style={{ color: INK }}>Dokter, Spesialisasi & Jadwal Praktik</h1>

      {loadError && (
        <p className="flex items-center gap-2 text-sm font-medium text-[#C0392B] mb-4">
          <AlertCircle size={15} />
          {loadError}
        </p>
      )}

      <div className="space-y-6 max-w-5xl">
        <PoliSection poliList={poliList} authHeaders={authHeaders} canManage={canManage} onChanged={loadAll} />
        <SpecializationSection
          specializations={specializations}
          authHeaders={authHeaders}
          canManage={canManage}
          onChanged={loadAll}
        />
        <DoctorSection
          doctors={doctors}
          specializations={specializations}
          staffList={staffList}
          canManageStaff={canManageStaff}
          authHeaders={authHeaders}
          canManage={canManage}
          onChanged={loadAll}
        />
        <ScheduleSection doctors={doctors} poliList={poliList} authHeaders={authHeaders} canManage={canManage} />
      </div>
    </div>
  );
}

// --- Poli ---

function PoliSection({
  poliList,
  authHeaders,
  canManage,
  onChanged,
}: {
  poliList: Poli[];
  authHeaders: Record<string, string>;
  canManage: boolean;
  onChanged: () => void;
}) {
  const [name, setName] = useState('');
  const [status, setStatus] = useState<'idle' | 'saving' | 'error'>('idle');
  const [error, setError] = useState('');

  const handleAdd = async () => {
    if (!name.trim()) return;
    setStatus('saving');
    setError('');
    try {
      const res = await fetch(`${API_URL}/poli`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ name }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message ?? 'Gagal menambah poli');
      setName('');
      setStatus('idle');
      onChanged();
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : 'Gagal menambah poli');
    }
  };

  return (
    <div className="bg-white rounded-2xl border overflow-hidden" style={{ borderColor: BORDER }}>
      <div className="px-6 py-4 border-b" style={{ borderColor: BORDER }}>
        <span className="text-sm font-semibold" style={{ color: INK }}>Poli</span>
      </div>
      <div className="px-6 py-4 flex flex-wrap gap-2">
        {poliList.map((poli) => (
          <span
            key={poli.id}
            className="text-xs font-semibold px-3 py-1.5 rounded-full"
            style={{ background: ACCENT_SOFT, color: ACCENT }}
          >
            {poli.name}
          </span>
        ))}
        {poliList.length === 0 && <span className="text-sm" style={{ color: MUTED }}>Belum ada poli.</span>}
      </div>
      {canManage && (
        <div className="px-6 pb-4 flex gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama poli baru, mis. Poli Mata"
            className="flex-1 rounded-lg border px-3 py-2 text-sm outline-none"
            style={{ borderColor: BORDER }}
          />
          <button
            onClick={handleAdd}
            disabled={status === 'saving' || !name.trim()}
            className="flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-lg text-white disabled:opacity-50"
            style={{ background: ACCENT }}
          >
            <Plus size={14} />
            Tambah
          </button>
        </div>
      )}
      {error && <p className="px-6 pb-4 text-xs font-medium text-[#C0392B]">{error}</p>}
    </div>
  );
}

// --- Specialization ---

function SpecializationSection({
  specializations,
  authHeaders,
  canManage,
  onChanged,
}: {
  specializations: Specialization[];
  authHeaders: Record<string, string>;
  canManage: boolean;
  onChanged: () => void;
}) {
  const [name, setName] = useState('');
  const [status, setStatus] = useState<'idle' | 'saving' | 'error'>('idle');
  const [error, setError] = useState('');

  const handleAdd = async () => {
    if (!name.trim()) return;
    setStatus('saving');
    setError('');
    try {
      const res = await fetch(`${API_URL}/specializations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ name }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message ?? 'Gagal menambah spesialisasi');
      setName('');
      setStatus('idle');
      onChanged();
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : 'Gagal menambah spesialisasi');
    }
  };

  return (
    <div className="bg-white rounded-2xl border overflow-hidden" style={{ borderColor: BORDER }}>
      <div className="px-6 py-4 border-b" style={{ borderColor: BORDER }}>
        <span className="text-sm font-semibold" style={{ color: INK }}>Spesialisasi</span>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr style={{ background: '#F8FAF9' }}>
            {['Kode', 'Nama Spesialisasi'].map((h) => (
              <th key={h} className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide" style={{ color: MUTED }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {specializations.map((spec, i) => (
            <tr key={spec.id} style={{ borderTop: i === 0 ? 'none' : `1px solid ${BORDER}` }}>
              <td className="px-6 py-3 font-semibold" style={{ color: INK }}>{spec.code}</td>
              <td className="px-6 py-3" style={{ color: INK }}>{spec.name}</td>
            </tr>
          ))}
          {specializations.length === 0 && (
            <tr>
              <td colSpan={2} className="px-6 py-4 text-sm" style={{ color: MUTED }}>
                Belum ada spesialisasi.
              </td>
            </tr>
          )}
        </tbody>
      </table>
      {canManage && (
        <div className="px-6 py-4 border-t flex gap-2" style={{ borderColor: BORDER }}>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama spesialisasi, mis. Dokter Gigi"
            className="flex-1 rounded-lg border px-3 py-2 text-sm outline-none"
            style={{ borderColor: BORDER }}
          />
          <button
            onClick={handleAdd}
            disabled={status === 'saving' || !name.trim()}
            className="flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-lg text-white disabled:opacity-50 whitespace-nowrap"
            style={{ background: ACCENT }}
          >
            <Plus size={14} />
            Tambah
          </button>
        </div>
      )}
      {canManage && !error && (
        <p className="px-6 pb-4 text-xs" style={{ color: MUTED }}>Kode spesialisasi (SP-001, SP-002, dst.) dibuat otomatis.</p>
      )}
      {error && <p className="px-6 pb-4 text-xs font-medium text-[#C0392B]">{error}</p>}
    </div>
  );
}

// --- Doctor ---

function DoctorSection({
  doctors,
  specializations,
  staffList,
  canManageStaff,
  authHeaders,
  canManage,
  onChanged,
}: {
  doctors: Doctor[];
  specializations: Specialization[];
  staffList: StaffOption[];
  canManageStaff: boolean;
  authHeaders: Record<string, string>;
  canManage: boolean;
  onChanged: () => void;
}) {
  const [specializationId, setSpecializationId] = useState('');
  const [nik, setNik] = useState('');
  const [fullName, setFullName] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [status, setStatus] = useState<'idle' | 'saving' | 'error'>('idle');
  const [error, setError] = useState('');
  const [linkingId, setLinkingId] = useState('');
  const [linkError, setLinkError] = useState<Record<string, string>>({});

  const doctorStaffOptions = staffList.filter((s) => s.role.kind === 'DOCTOR');
  const linkedElsewhere = new Set(
    doctors.filter((d) => d.staffProfileId).map((d) => d.staffProfileId as string),
  );

  const handleLinkStaff = async (doctor: Doctor, staffProfileId: string) => {
    setLinkingId(doctor.id);
    setLinkError((prev) => ({ ...prev, [doctor.id]: '' }));
    try {
      const res = await fetch(`${API_URL}/doctors/${doctor.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ staffProfileId }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message ?? 'Gagal mengaitkan akun staf');
      onChanged();
    } catch (err) {
      setLinkError((prev) => ({
        ...prev,
        [doctor.id]: err instanceof Error ? err.message : 'Gagal mengaitkan akun staf',
      }));
    } finally {
      setLinkingId('');
    }
  };

  const canSubmit = specializationId && nik.trim().length >= 5 && fullName.trim() && licenseNumber.trim();

  const handleAdd = async () => {
    if (!canSubmit) return;
    setStatus('saving');
    setError('');
    try {
      const res = await fetch(`${API_URL}/doctors`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ specializationId, nik, fullName, licenseNumber }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message ?? 'Gagal menambah dokter');
      setSpecializationId('');
      setNik('');
      setFullName('');
      setLicenseNumber('');
      setStatus('idle');
      onChanged();
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : 'Gagal menambah dokter');
    }
  };

  const toggleActive = async (doctor: Doctor) => {
    try {
      await fetch(`${API_URL}/doctors/${doctor.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ isActive: !doctor.isActive }),
      });
      onChanged();
    } catch {
      // sederhana — biarkan re-fetch berikutnya yang memperbaiki state kalau ini gagal
    }
  };

  return (
    <div className="bg-white rounded-2xl border overflow-hidden" style={{ borderColor: BORDER }}>
      <div className="px-6 py-4 border-b" style={{ borderColor: BORDER }}>
        <span className="text-sm font-semibold" style={{ color: INK }}>Dokter</span>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr style={{ background: '#F8FAF9' }}>
            {['Nama', 'NIK', 'No. SIP', 'Spesialisasi', 'Status', 'Akun Staf'].map((h) => (
              <th key={h} className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide" style={{ color: MUTED }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {doctors.map((doctor, i) => (
            <tr key={doctor.id} style={{ borderTop: i === 0 ? 'none' : `1px solid ${BORDER}` }}>
              <td className="px-6 py-3 font-semibold" style={{ color: INK }}>{doctor.fullName}</td>
              <td className="px-6 py-3" style={{ color: INK }}>{doctor.nik}</td>
              <td className="px-6 py-3" style={{ color: INK }}>{doctor.licenseNumber}</td>
              <td className="px-6 py-3">
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: ACCENT_SOFT, color: ACCENT }}>
                  {doctor.specialization.name}
                </span>
              </td>
              <td className="px-6 py-3">
                {canManage ? (
                  <button
                    onClick={() => toggleActive(doctor)}
                    className="text-xs font-semibold px-3 py-1.5 rounded-lg"
                    style={
                      doctor.isActive
                        ? { background: ACCENT_SOFT, color: ACCENT }
                        : { background: '#FBEAEA', color: '#C0392B' }
                    }
                  >
                    {doctor.isActive ? 'Aktif' : 'Nonaktif'}
                  </button>
                ) : (
                  <span
                    className="text-xs font-semibold px-2.5 py-1 rounded-full"
                    style={
                      doctor.isActive
                        ? { background: ACCENT_SOFT, color: ACCENT }
                        : { background: '#FBEAEA', color: '#C0392B' }
                    }
                  >
                    {doctor.isActive ? 'Aktif' : 'Nonaktif'}
                  </span>
                )}
              </td>
              <td className="px-6 py-3">
                {canManageStaff ? (
                  <div>
                    <select
                      value={doctor.staffProfileId ?? ''}
                      disabled={linkingId === doctor.id}
                      onChange={(e) => handleLinkStaff(doctor, e.target.value)}
                      className="rounded-lg border px-2 py-1.5 text-xs outline-none disabled:opacity-50"
                      style={{ borderColor: BORDER }}
                    >
                      <option value="">Belum ada akun</option>
                      {doctorStaffOptions
                        .filter((s) => s.id === doctor.staffProfileId || !linkedElsewhere.has(s.id))
                        .map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.fullName} ({s.email})
                          </option>
                        ))}
                    </select>
                    {linkError[doctor.id] && (
                      <p className="text-xs font-medium mt-1 text-[#C0392B]">{linkError[doctor.id]}</p>
                    )}
                  </div>
                ) : doctor.staffProfile ? (
                  <span style={{ color: INK }}>{doctor.staffProfile.fullName} ({doctor.staffProfile.user.email})</span>
                ) : (
                  <span style={{ color: MUTED }}>Belum ada akun</span>
                )}
              </td>
            </tr>
          ))}
          {doctors.length === 0 && (
            <tr>
              <td colSpan={6} className="px-6 py-4 text-sm" style={{ color: MUTED }}>
                Belum ada dokter.
              </td>
            </tr>
          )}
        </tbody>
      </table>
      {canManage && (
        <div className="px-6 py-4 border-t space-y-2" style={{ borderColor: BORDER }}>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={specializationId}
              onChange={(e) => setSpecializationId(e.target.value)}
              className="rounded-lg border px-3 py-2 text-sm outline-none"
              style={{ borderColor: BORDER }}
            >
              <option value="">Pilih spesialisasi...</option>
              {specializations.map((spec) => (
                <option key={spec.id} value={spec.id}>
                  {spec.name}
                </option>
              ))}
            </select>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nama lengkap + gelar, mis. dr. Andi, Sp.PD"
              className="rounded-lg border px-3 py-2 text-sm outline-none"
              style={{ borderColor: BORDER }}
            />
            <input
              value={nik}
              onChange={(e) => setNik(e.target.value)}
              placeholder="NIK"
              className="rounded-lg border px-3 py-2 text-sm outline-none"
              style={{ borderColor: BORDER }}
            />
            <input
              value={licenseNumber}
              onChange={(e) => setLicenseNumber(e.target.value)}
              placeholder="No. SIP"
              className="rounded-lg border px-3 py-2 text-sm outline-none"
              style={{ borderColor: BORDER }}
            />
          </div>
          <button
            onClick={handleAdd}
            disabled={status === 'saving' || !canSubmit}
            className="flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-lg text-white disabled:opacity-50"
            style={{ background: ACCENT }}
          >
            <Plus size={14} />
            Tambah Dokter
          </button>
          {error && <p className="text-xs font-medium text-[#C0392B]">{error}</p>}
        </div>
      )}
    </div>
  );
}

// --- Schedule ---

function ScheduleSection({
  doctors,
  poliList,
  authHeaders,
  canManage,
}: {
  doctors: Doctor[];
  poliList: Poli[];
  authHeaders: Record<string, string>;
  canManage: boolean;
}) {
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [schedules, setSchedules] = useState<DoctorSchedule[]>([]);
  const [loading, setLoading] = useState(false);

  const [poliId, setPoliId] = useState('');
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('12:00');
  const [patientQuota, setPatientQuota] = useState(20);
  const [status, setStatus] = useState<'idle' | 'saving' | 'error'>('idle');
  const [error, setError] = useState('');

  useEffect(() => {
    if (doctors.length > 0 && !selectedDoctorId) setSelectedDoctorId(doctors[0].id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctors]);

  const loadSchedules = async (doctorId: string) => {
    if (!doctorId) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/doctors/${doctorId}/schedules`, { headers: authHeaders });
      if (res.ok) setSchedules(await res.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSchedules(selectedDoctorId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDoctorId]);

  const handleAdd = async () => {
    if (!selectedDoctorId || !poliId) return;
    setStatus('saving');
    setError('');
    try {
      const res = await fetch(`${API_URL}/doctors/${selectedDoctorId}/schedules`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ poliId, dayOfWeek, startTime, endTime, patientQuota }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message ?? 'Gagal menambah jadwal');
      setStatus('idle');
      loadSchedules(selectedDoctorId);
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : 'Gagal menambah jadwal');
    }
  };

  const handleDelete = async (scheduleId: string) => {
    try {
      await fetch(`${API_URL}/doctors/schedules/${scheduleId}`, { method: 'DELETE', headers: authHeaders });
      loadSchedules(selectedDoctorId);
    } catch {
      // sederhana — biarkan re-fetch berikutnya yang memperbaiki state kalau ini gagal
    }
  };

  return (
    <div className="bg-white rounded-2xl border overflow-hidden" style={{ borderColor: BORDER }}>
      <div className="px-6 py-4 border-b flex items-center justify-between gap-3" style={{ borderColor: BORDER }}>
        <span className="text-sm font-semibold" style={{ color: INK }}>Jadwal Praktik</span>
        <select
          value={selectedDoctorId}
          onChange={(e) => setSelectedDoctorId(e.target.value)}
          className="rounded-lg border px-3 py-2 text-sm outline-none"
          style={{ borderColor: BORDER }}
        >
          {doctors.map((doctor) => (
            <option key={doctor.id} value={doctor.id}>
              {doctor.fullName}
            </option>
          ))}
        </select>
      </div>

      {doctors.length === 0 ? (
        <p className="px-6 py-4 text-sm" style={{ color: MUTED }}>Tambahkan dokter dulu sebelum atur jadwal.</p>
      ) : (
        <>
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: '#F8FAF9' }}>
                {['Poli', 'Hari', 'Jam', 'Kuota', ''].map((h) => (
                  <th key={h} className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide" style={{ color: MUTED }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={5} className="px-6 py-4 text-sm" style={{ color: MUTED }}>Memuat...</td>
                </tr>
              )}
              {!loading &&
                schedules.map((sch, i) => (
                  <tr key={sch.id} style={{ borderTop: i === 0 ? 'none' : `1px solid ${BORDER}` }}>
                    <td className="px-6 py-3" style={{ color: INK }}>{sch.poli.name}</td>
                    <td className="px-6 py-3" style={{ color: INK }}>{DAY_LABEL[sch.dayOfWeek]}</td>
                    <td className="px-6 py-3" style={{ color: INK }}>{sch.startTime}–{sch.endTime}</td>
                    <td className="px-6 py-3" style={{ color: INK }}>{sch.patientQuota} pasien</td>
                    <td className="px-6 py-3">
                      {canManage && (
                        <button
                          onClick={() => handleDelete(sch.id)}
                          className="text-xs font-semibold px-3 py-1.5 rounded-lg"
                          style={{ background: '#FBEAEA', color: '#C0392B' }}
                        >
                          Hapus
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              {!loading && schedules.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-4 text-sm" style={{ color: MUTED }}>
                    Belum ada jadwal buat dokter ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {canManage && (
            <div className="px-6 py-4 border-t space-y-2" style={{ borderColor: BORDER }}>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <select
                  value={poliId}
                  onChange={(e) => setPoliId(e.target.value)}
                  className="rounded-lg border px-3 py-2 text-sm outline-none"
                  style={{ borderColor: BORDER }}
                >
                  <option value="">Pilih poli...</option>
                  {poliList.map((poli) => (
                    <option key={poli.id} value={poli.id}>
                      {poli.name}
                    </option>
                  ))}
                </select>
                <select
                  value={dayOfWeek}
                  onChange={(e) => setDayOfWeek(Number(e.target.value))}
                  className="rounded-lg border px-3 py-2 text-sm outline-none"
                  style={{ borderColor: BORDER }}
                >
                  {Object.entries(DAY_LABEL).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="rounded-lg border px-3 py-2 text-sm outline-none"
                  style={{ borderColor: BORDER }}
                />
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="rounded-lg border px-3 py-2 text-sm outline-none"
                  style={{ borderColor: BORDER }}
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  value={patientQuota}
                  onChange={(e) => setPatientQuota(Number(e.target.value))}
                  placeholder="Kuota pasien"
                  className="w-40 rounded-lg border px-3 py-2 text-sm outline-none"
                  style={{ borderColor: BORDER }}
                />
                <button
                  onClick={handleAdd}
                  disabled={status === 'saving' || !poliId}
                  className="flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-lg text-white disabled:opacity-50"
                  style={{ background: ACCENT }}
                >
                  <Plus size={14} />
                  Tambah Jadwal
                </button>
              </div>
              {error && <p className="text-xs font-medium text-[#C0392B]">{error}</p>}
            </div>
          )}
        </>
      )}
    </div>
  );
}
