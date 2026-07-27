import { useEffect, useMemo, useState } from 'react';
import { Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

const INK = '#16302B';
const MUTED = '#6B7873';
const BORDER = '#E5E9E7';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

type ClinicStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';

interface Clinic {
  id: string;
  name: string;
  slug: string;
  address: string;
  status: ClinicStatus;
  createdAt: string;
  staffCount: number;
  doctorCount: number;
}

const STATUS_BADGE: Record<ClinicStatus, { bg: string; text: string; label: string }> = {
  ACTIVE: { bg: '#EAF6EF', text: '#1E7A46', label: 'Aktif' },
  INACTIVE: { bg: '#F1F2F4', text: '#6B7873', label: 'Nonaktif' },
  SUSPENDED: { bg: '#FBEAEA', text: '#C0392B', label: 'Suspended' },
};

export default function ClinicsPage() {
  const { accessToken } = useAuth();
  const authHeaders = useMemo(() => ({ Authorization: `Bearer ${accessToken}` }), [accessToken]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [updateError, setUpdateError] = useState('');

  const loadClinics = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetch(`${API_URL}/platform-admin/clinics`, { headers: authHeaders });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message ?? 'Gagal memuat daftar klinik');
      setClinics(data);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Gagal memuat daftar klinik');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClinics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleStatusChange = async (clinicId: string, status: ClinicStatus) => {
    setUpdatingId(clinicId);
    setUpdateError('');
    try {
      const res = await fetch(`${API_URL}/platform-admin/clinics/${clinicId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message ?? 'Gagal mengubah status klinik');
      setClinics((prev) => prev.map((c) => (c.id === clinicId ? { ...c, status } : c)));
    } catch (err) {
      setUpdateError(err instanceof Error ? err.message : 'Gagal mengubah status klinik');
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm" style={{ color: MUTED }}>
        <Loader2 size={16} className="animate-spin" />
        Memuat...
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1" style={{ color: INK }}>
        Semua Klinik
      </h1>
      <p className="text-sm mb-6" style={{ color: MUTED }}>
        {clinics.length} klinik terdaftar lintas tenant
      </p>

      {loadError && (
        <p className="flex items-center gap-2 text-sm font-medium text-[#C0392B] mb-4">
          <AlertCircle size={15} />
          {loadError}
        </p>
      )}
      {updateError && (
        <p className="flex items-center gap-2 text-sm font-medium text-[#C0392B] mb-4">
          <AlertCircle size={15} />
          {updateError}
        </p>
      )}

      <div className="bg-white rounded-2xl border overflow-hidden" style={{ borderColor: BORDER }}>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left" style={{ borderColor: BORDER }}>
              <th className="px-5 py-3 font-semibold" style={{ color: MUTED }}>
                Nama Klinik
              </th>
              <th className="px-5 py-3 font-semibold" style={{ color: MUTED }}>
                Slug
              </th>
              <th className="px-5 py-3 font-semibold" style={{ color: MUTED }}>
                Staff
              </th>
              <th className="px-5 py-3 font-semibold" style={{ color: MUTED }}>
                Dokter
              </th>
              <th className="px-5 py-3 font-semibold" style={{ color: MUTED }}>
                Terdaftar
              </th>
              <th className="px-5 py-3 font-semibold" style={{ color: MUTED }}>
                Status
              </th>
            </tr>
          </thead>
          <tbody>
            {clinics.map((clinic) => {
              const badge = STATUS_BADGE[clinic.status];
              return (
                <tr key={clinic.id} className="border-b last:border-b-0" style={{ borderColor: BORDER }}>
                  <td className="px-5 py-3">
                    <div className="font-semibold" style={{ color: INK }}>
                      {clinic.name}
                    </div>
                    <div className="text-xs" style={{ color: MUTED }}>
                      {clinic.address}
                    </div>
                  </td>
                  <td className="px-5 py-3" style={{ color: MUTED }}>
                    {clinic.slug}
                  </td>
                  <td className="px-5 py-3" style={{ color: INK }}>
                    {clinic.staffCount}
                  </td>
                  <td className="px-5 py-3" style={{ color: INK }}>
                    {clinic.doctorCount}
                  </td>
                  <td className="px-5 py-3" style={{ color: MUTED }}>
                    {new Date(clinic.createdAt).toLocaleDateString('id-ID')}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="text-xs font-semibold px-2.5 py-1 rounded-full"
                        style={{ background: badge.bg, color: badge.text }}
                      >
                        {badge.label}
                      </span>
                      <select
                        value={clinic.status}
                        disabled={updatingId === clinic.id}
                        onChange={(e) => handleStatusChange(clinic.id, e.target.value as ClinicStatus)}
                        className="text-xs border rounded-lg px-2 py-1 outline-none disabled:opacity-50"
                        style={{ borderColor: BORDER, color: INK }}
                      >
                        <option value="ACTIVE">Aktif</option>
                        <option value="INACTIVE">Nonaktif</option>
                        <option value="SUSPENDED">Suspended</option>
                      </select>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
