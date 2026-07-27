import { useEffect, useMemo, useState } from 'react';
import { Loader2, AlertCircle, Plus, X, Shield } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

const INK = '#16302B';
const MUTED = '#6B7873';
const BORDER = '#E5E9E7';
const ACCENT = '#2F6F62';
const ACCENT_SOFT = '#EAF1EE';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

interface Role {
  id: string;
  name: string;
}

interface Staff {
  id: string;
  fullName: string | null;
  email: string | null;
  phone: string | null;
  isSuperAdminTenant: boolean;
  role: Role;
  createdAt: string;
}

export default function StaffPage() {
  const { accessToken } = useAuth();
  const authHeaders = useMemo(() => ({ Authorization: `Bearer ${accessToken}` }), [accessToken]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [staff, setStaff] = useState<Staff[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [showForm, setShowForm] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [staffRes, rolesRes] = await Promise.all([
        fetch(`${API_URL}/staff`, { headers: authHeaders }),
        fetch(`${API_URL}/roles`, { headers: authHeaders }),
      ]);
      const staffData = await staffRes.json().catch(() => null);
      const rolesData = await rolesRes.json().catch(() => null);
      if (!staffRes.ok) throw new Error(staffData?.message ?? 'Gagal memuat daftar staf');
      if (!rolesRes.ok) throw new Error(rolesData?.message ?? 'Gagal memuat daftar role');
      setStaff(staffData);
      setRoles(rolesData);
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

  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-xs tracking-[0.15em] uppercase font-semibold mb-1" style={{ color: MUTED }}>ClinicAdmin</p>
          <h1 className="text-2xl font-bold" style={{ color: INK }}>Kelola Staff</h1>
        </div>
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-1.5 text-sm font-semibold px-4 py-2.5 rounded-lg text-white"
            style={{ background: ACCENT }}
          >
            <Plus size={15} />
            Tambah Staf
          </button>
        )}
      </div>

      {loadError && (
        <p className="flex items-center gap-2 text-sm font-medium text-[#C0392B] mb-4">
          <AlertCircle size={15} />
          {loadError}
        </p>
      )}

      {showForm && (
        <AddStaffForm
          roles={roles}
          authHeaders={authHeaders}
          onCancel={() => setShowForm(false)}
          onCreated={() => {
            setShowForm(false);
            loadAll();
          }}
        />
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-sm" style={{ color: MUTED }}>
          <Loader2 size={16} className="animate-spin" />
          Memuat...
        </div>
      ) : (
        <div className="bg-white rounded-2xl border overflow-hidden max-w-4xl" style={{ borderColor: BORDER }}>
          <div className="px-6 py-4 border-b" style={{ borderColor: BORDER }}>
            <span className="text-sm font-semibold" style={{ color: INK }}>{staff.length} Staf Terdaftar</span>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: '#F8FAF9' }}>
                {['Nama', 'Email', 'HP', 'Role'].map((h) => (
                  <th key={h} className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide" style={{ color: MUTED }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {staff.map((s, i) => (
                <tr key={s.id} style={{ borderTop: i === 0 ? 'none' : `1px solid ${BORDER}` }}>
                  <td className="px-6 py-4" style={{ color: INK }}>
                    <div className="flex items-center gap-2">
                      {s.fullName ?? '—'}
                      {s.isSuperAdminTenant && (
                        <span title="Admin klinik pendiri — akses penuh">
                          <Shield size={13} style={{ color: ACCENT }} />
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4" style={{ color: MUTED }}>{s.email ?? '—'}</td>
                  <td className="px-6 py-4" style={{ color: MUTED }}>{s.phone ?? '—'}</td>
                  <td className="px-6 py-4">
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: ACCENT_SOFT, color: ACCENT }}>
                      {s.role.name}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function AddStaffForm({
  roles,
  authHeaders,
  onCancel,
  onCreated,
}: {
  roles: Role[];
  authHeaders: Record<string, string>;
  onCancel: () => void;
  onCreated: () => void;
}) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [roleId, setRoleId] = useState(roles[0]?.id ?? '');
  const [status, setStatus] = useState<'idle' | 'saving' | 'error'>('idle');
  const [error, setError] = useState('');

  const currentRoleId = roleId || roles[0]?.id || '';
  const canSubmit = fullName.trim() && email.trim() && password.length >= 8 && currentRoleId;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setStatus('saving');
    setError('');
    try {
      const res = await fetch(`${API_URL}/staff`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          password,
          roleId: currentRoleId,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(Array.isArray(data?.message) ? data.message.join(', ') : (data?.message ?? 'Gagal menambah staf'));
      onCreated();
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : 'Gagal menambah staf');
    }
  };

  return (
    <div className="bg-white rounded-2xl border p-6 mb-6 max-w-4xl" style={{ borderColor: BORDER }}>
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm font-semibold" style={{ color: INK }}>Tambah Staf Baru</span>
        <button onClick={onCancel} style={{ color: MUTED }}>
          <X size={16} />
        </button>
      </div>

      <div className="grid sm:grid-cols-2 gap-3 mb-3">
        <div>
          <label className="mb-1.5 block text-xs font-semibold" style={{ color: INK }}>Nama Lengkap</label>
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="mis. Wulan Sari"
            className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
            style={{ borderColor: BORDER }}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold" style={{ color: INK }}>Role</label>
          <select
            value={currentRoleId}
            onChange={(e) => setRoleId(e.target.value)}
            className="w-full rounded-lg border px-3 py-2 text-sm outline-none bg-white"
            style={{ borderColor: BORDER }}
          >
            {roles.map((r) => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold" style={{ color: INK }}>Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="staf@klinik.test"
            className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
            style={{ borderColor: BORDER }}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold" style={{ color: INK }}>No. HP (opsional)</label>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="08xxxxxxxxxx"
            className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
            style={{ borderColor: BORDER }}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-xs font-semibold" style={{ color: INK }}>Password Awal</label>
          <input
            type="text"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimal 8 karakter"
            className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
            style={{ borderColor: BORDER }}
          />
          <p className="text-xs mt-1" style={{ color: MUTED }}>
            Sampaikan langsung ke staf yang bersangkutan — belum ada alur ganti password sendiri/email undangan.
          </p>
        </div>
      </div>

      {status === 'error' && (
        <p className="flex items-center gap-2 text-sm font-medium text-[#C0392B] mb-3">
          <AlertCircle size={14} />
          {error}
        </p>
      )}

      <button
        onClick={handleSubmit}
        disabled={!canSubmit || status === 'saving'}
        className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white disabled:opacity-50"
        style={{ background: ACCENT }}
      >
        {status === 'saving' && <Loader2 size={14} className="animate-spin" />}
        {status === 'saving' ? 'Menyimpan...' : 'Simpan Staf Baru'}
      </button>
    </div>
  );
}
