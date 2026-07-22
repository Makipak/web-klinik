import { useEffect, useState } from 'react';
import { Loader2, AlertCircle, Pencil, X } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

const INK = '#16302B';
const MUTED = '#6B7873';
const BORDER = '#E5E9E7';
const ACCENT = '#2F6F62';
const ACCENT_SOFT = '#EAF1EE';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

// `myProfile.role` datang langsung dari nama Role staff ini di RBAC (Role.name — bukan
// role yang sudah dipetakan AuthContext), jadi label-nya dipetakan terpisah dari sini.
const ROLE_LABEL: Record<string, string> = {
  CLINIC_ADMIN: 'Admin Klinik',
  ADMIN: 'Administrasi',
  DOCTOR: 'Dokter',
  NURSE: 'Perawat',
};

interface ClinicProfile {
  clinic: { id: string; name: string; slug: string; address: string };
  myProfile: { fullName: string | null; email: string | null; role: string | null };
}

export default function ProfilKlinikPage() {
  const { accessToken, role } = useAuth();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [data, setData] = useState<ClinicProfile | null>(null);

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'error'>('idle');
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setLoadError('');
      try {
        const res = await fetch(`${API_URL}/clinics/me`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        const json = await res.json().catch(() => null);
        if (!res.ok) throw new Error(json?.message ?? 'Gagal memuat profil klinik');
        if (!cancelled) {
          setData(json);
          setName(json.clinic.name);
          setAddress(json.clinic.address);
        }
      } catch (err) {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : 'Gagal memuat profil klinik');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  const handleSave = async () => {
    setSaveStatus('saving');
    setSaveError('');
    try {
      const res = await fetch(`${API_URL}/clinics/me`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({ name, address }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.message ?? 'Gagal menyimpan perubahan');
      setData((prev) => (prev ? { ...prev, clinic: { ...prev.clinic, name: json.name, address: json.address } } : prev));
      setSaveStatus('idle');
      setEditing(false);
    } catch (err) {
      setSaveStatus('error');
      setSaveError(err instanceof Error ? err.message : 'Gagal menyimpan perubahan');
    }
  };

  const canEdit = role === 'clinic-admin';

  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }}>
      <p className="text-xs tracking-[0.15em] uppercase font-semibold mb-1" style={{ color: MUTED }}>Administrasi</p>
      <h1 className="text-2xl font-bold mb-6" style={{ color: INK }}>Profil Klinik</h1>

      {loading && (
        <div className="flex items-center gap-2 text-sm" style={{ color: MUTED }}>
          <Loader2 size={16} className="animate-spin" />
          Memuat...
        </div>
      )}

      {!loading && loadError && (
        <p className="flex items-center gap-2 text-sm font-medium text-[#C0392B]">
          <AlertCircle size={15} />
          {loadError}
        </p>
      )}

      {!loading && data && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 max-w-4xl">
          <div className="bg-white rounded-2xl border p-6" style={{ borderColor: BORDER }}>
            <div className="flex items-center justify-between mb-4">
              <p className="text-xs font-bold uppercase tracking-wide" style={{ color: MUTED }}>Data Klinik</p>
              {canEdit && !editing && (
                <button
                  onClick={() => setEditing(true)}
                  className="flex items-center gap-1.5 text-xs font-semibold"
                  style={{ color: ACCENT }}
                >
                  <Pencil size={13} />
                  Edit
                </button>
              )}
              {editing && (
                <button
                  onClick={() => {
                    setEditing(false);
                    setName(data.clinic.name);
                    setAddress(data.clinic.address);
                    setSaveStatus('idle');
                  }}
                  className="flex items-center gap-1.5 text-xs font-semibold"
                  style={{ color: MUTED }}
                >
                  <X size={13} />
                  Batal
                </button>
              )}
            </div>

            {!editing ? (
              <div className="space-y-3 text-sm">
                <div className="flex justify-between"><span style={{ color: MUTED }}>Nama Klinik</span><span className="font-semibold" style={{ color: INK }}>{data.clinic.name}</span></div>
                <div className="flex justify-between gap-4"><span style={{ color: MUTED }}>Alamat</span><span className="font-semibold text-right" style={{ color: INK }}>{data.clinic.address}</span></div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold" style={{ color: INK }}>Nama Klinik</label>
                  <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border px-3 py-2 text-sm outline-none" style={{ borderColor: BORDER }} />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold" style={{ color: INK }}>Alamat</label>
                  <input value={address} onChange={(e) => setAddress(e.target.value)} className="w-full rounded-lg border px-3 py-2 text-sm outline-none" style={{ borderColor: BORDER }} />
                </div>
                {saveStatus === 'error' && (
                  <p className="flex items-center gap-2 text-sm font-medium text-[#C0392B]">
                    <AlertCircle size={14} />
                    {saveError}
                  </p>
                )}
                <button
                  onClick={handleSave}
                  disabled={saveStatus === 'saving' || !name.trim() || !address.trim()}
                  className="flex items-center justify-center gap-2 w-full py-2.5 rounded-lg text-sm font-semibold text-white disabled:opacity-60"
                  style={{ background: ACCENT }}
                >
                  {saveStatus === 'saving' && <Loader2 size={14} className="animate-spin" />}
                  {saveStatus === 'saving' ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border p-6" style={{ borderColor: BORDER }}>
            <p className="text-xs font-bold uppercase tracking-wide mb-4" style={{ color: MUTED }}>Login Sebagai</p>
            <div className="flex items-center gap-3 mb-4">
              <div>
                <p className="text-lg font-bold" style={{ color: INK }}>{data.myProfile.fullName ?? '—'}</p>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: ACCENT_SOFT, color: ACCENT }}>
                  {(data.myProfile.role && ROLE_LABEL[data.myProfile.role]) ?? data.myProfile.role ?? '—'}
                </span>
              </div>
            </div>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between"><span style={{ color: MUTED }}>Email</span><span className="font-semibold" style={{ color: INK }}>{data.myProfile.email}</span></div>
            </div>
            {!canEdit && (
              <p className="mt-4 text-xs" style={{ color: MUTED }}>
                Cuma Admin Klinik yang bisa mengubah data klinik.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
