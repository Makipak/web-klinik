import { useEffect, useMemo, useState } from 'react';
import { Loader2, AlertCircle, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

const INK = '#16302B';
const MUTED = '#6B7873';
const BORDER = '#E5E9E7';
const ACCENT = '#2F6F62';
const ACCENT_SOFT = '#EAF1EE';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

interface Permission {
  id: string;
  name: string;
  menuGroup: string;
  description: string | null;
}

type RoleKind = 'CLINIC_ADMIN' | 'DOCTOR' | 'FARMASI_KASIR' | 'ADMIN' | 'CUSTOM';

interface Role {
  id: string;
  name: string;
  description: string | null;
  kind: RoleKind;
  rolePermissions: { permission: Permission }[];
  _count: { staffProfiles: number };
}

const NEW_ROLE_ID = '__new__';

// Dashboard/sidebar bawaan clinic-console mana yang dipakai staff dengan Role ini — LEPAS dari
// nama Role (bebas) dan LEPAS dari checklist permission di bawah (itu tetap otorisasi
// sesungguhnya). Lihat catatan RoleKind di apps/api/prisma/schema.prisma.
const ROLE_KIND_OPTIONS: { value: RoleKind; label: string; hint: string }[] = [
  { value: 'CUSTOM', label: 'Umum', hint: 'Tanpa dashboard/sidebar khusus — cuma tunduk ke permission di bawah' },
  { value: 'DOCTOR', label: 'Dokter', hint: 'Dashboard & menu Rekam Medis, Konsultasi' },
  { value: 'FARMASI_KASIR', label: 'Farmasi & Kasir', hint: 'Dashboard & menu Farmasi, Kasir & Billing' },
  { value: 'ADMIN', label: 'Admin Pendaftaran', hint: 'Dashboard & menu Daftar Periksa, Jadwal Dokter' },
  { value: 'CLINIC_ADMIN', label: 'Admin Klinik', hint: 'Dashboard KPI & akses menu penuh' },
];

export default function MasterRolePage() {
  const { accessToken, hasPermission } = useAuth();
  const canManage = hasPermission('roles:manage');
  const authHeaders = useMemo(() => ({ Authorization: `Bearer ${accessToken}` }), [accessToken]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);

  const loadAll = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [rolesRes, permissionsRes] = await Promise.all([
        fetch(`${API_URL}/roles`, { headers: authHeaders }),
        fetch(`${API_URL}/permissions`, { headers: authHeaders }),
      ]);
      if (!rolesRes.ok || !permissionsRes.ok) throw new Error('Gagal memuat data role');
      const rolesData: Role[] = await rolesRes.json();
      setRoles(rolesData);
      setPermissions(await permissionsRes.json());
      setSelectedRoleId((prev) => prev ?? rolesData[0]?.id ?? null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Gagal memuat data role');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const permissionsByGroup = useMemo(() => {
    const groups = new Map<string, Permission[]>();
    for (const permission of permissions) {
      const list = groups.get(permission.menuGroup) ?? [];
      list.push(permission);
      groups.set(permission.menuGroup, list);
    }
    return groups;
  }, [permissions]);

  const selectedRole = selectedRoleId === NEW_ROLE_ID ? null : roles.find((r) => r.id === selectedRoleId) ?? null;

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
      <h1 className="text-2xl font-bold mb-6" style={{ color: INK }}>Master Role</h1>

      {loadError && (
        <p className="flex items-center gap-2 text-sm font-medium text-[#C0392B] mb-4">
          <AlertCircle size={15} />
          {loadError}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6 max-w-5xl">
        <div className="bg-white rounded-2xl border overflow-hidden h-fit" style={{ borderColor: BORDER }}>
          <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: BORDER }}>
            <span className="text-sm font-semibold" style={{ color: INK }}>Daftar Role</span>
            {canManage && (
              <button onClick={() => setSelectedRoleId(NEW_ROLE_ID)} className="text-xs font-semibold" style={{ color: ACCENT }}>
                + Baru
              </button>
            )}
          </div>
          <div className="flex flex-col">
            {roles.map((role) => (
              <button
                key={role.id}
                onClick={() => setSelectedRoleId(role.id)}
                className="text-left px-5 py-3 border-b last:border-b-0"
                style={{
                  borderColor: BORDER,
                  background: selectedRoleId === role.id ? ACCENT_SOFT : 'transparent',
                }}
              >
                <div className="text-sm font-semibold" style={{ color: selectedRoleId === role.id ? ACCENT : INK }}>
                  {role.name}
                </div>
                <div className="text-xs mt-0.5" style={{ color: MUTED }}>
                  {role.rolePermissions.length} permission &middot; {role._count.staffProfiles} staff
                </div>
              </button>
            ))}
          </div>
        </div>

        {selectedRoleId && (
          <RoleEditor
            key={selectedRoleId}
            role={selectedRole}
            isNew={selectedRoleId === NEW_ROLE_ID}
            permissionsByGroup={permissionsByGroup}
            authHeaders={authHeaders}
            canManage={canManage}
            onSaved={(roleId) => {
              setSelectedRoleId(roleId);
              loadAll();
            }}
            onDeleted={() => {
              setSelectedRoleId(null);
              loadAll();
            }}
          />
        )}
      </div>
    </div>
  );
}

function RoleEditor({
  role,
  isNew,
  permissionsByGroup,
  authHeaders,
  canManage,
  onSaved,
  onDeleted,
}: {
  role: Role | null;
  isNew: boolean;
  permissionsByGroup: Map<string, Permission[]>;
  authHeaders: Record<string, string>;
  canManage: boolean;
  onSaved: (roleId: string) => void;
  onDeleted: () => void;
}) {
  const [name, setName] = useState(role?.name ?? '');
  const [description, setDescription] = useState(role?.description ?? '');
  const [kind, setKind] = useState<RoleKind>(role?.kind ?? 'CUSTOM');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    new Set(role?.rolePermissions.map((rp) => rp.permission.id) ?? []),
  );
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'error'>('idle');
  const [saveError, setSaveError] = useState('');
  const [deleteStatus, setDeleteStatus] = useState<'idle' | 'deleting' | 'error'>('idle');
  const [deleteError, setDeleteError] = useState('');

  const togglePermission = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSave = async () => {
    if (!name.trim()) return;
    setSaveStatus('saving');
    setSaveError('');
    try {
      const body = { name, description: description || undefined, kind, permissionIds: Array.from(selectedIds) };
      const res = isNew
        ? await fetch(`${API_URL}/roles`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...authHeaders },
            body: JSON.stringify(body),
          })
        : await fetch(`${API_URL}/roles/${role!.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', ...authHeaders },
            body: JSON.stringify(body),
          });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message ?? 'Gagal menyimpan role');
      setSaveStatus('idle');
      onSaved(data.id);
    } catch (err) {
      setSaveStatus('error');
      setSaveError(err instanceof Error ? err.message : 'Gagal menyimpan role');
    }
  };

  const handleDelete = async () => {
    if (!role) return;
    setDeleteStatus('deleting');
    setDeleteError('');
    try {
      const res = await fetch(`${API_URL}/roles/${role.id}`, { method: 'DELETE', headers: authHeaders });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.message ?? 'Gagal menghapus role');
      }
      onDeleted();
    } catch (err) {
      setDeleteStatus('error');
      setDeleteError(err instanceof Error ? err.message : 'Gagal menghapus role');
    }
  };

  return (
    <div className="bg-white rounded-2xl border p-6 space-y-5" style={{ borderColor: BORDER }}>
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <label className="mb-1.5 block text-xs font-semibold" style={{ color: INK }}>Nama Role</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={!canManage}
            className="w-full rounded-lg border px-3 py-2 text-sm outline-none disabled:opacity-60"
            style={{ borderColor: BORDER }}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold" style={{ color: INK }}>Deskripsi (opsional)</label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={!canManage}
            className="w-full rounded-lg border px-3 py-2 text-sm outline-none disabled:opacity-60"
            style={{ borderColor: BORDER }}
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold" style={{ color: INK }}>Dashboard & Menu Bawaan</label>
        <select
          value={kind}
          onChange={(e) => setKind(e.target.value as RoleKind)}
          disabled={!canManage}
          className="w-full sm:w-72 rounded-lg border px-3 py-2 text-sm outline-none disabled:opacity-60 bg-white"
          style={{ borderColor: BORDER }}
        >
          {ROLE_KIND_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
        <p className="mt-1.5 text-xs" style={{ color: MUTED }}>
          {ROLE_KIND_OPTIONS.find((opt) => opt.value === kind)?.hint} — tidak menggantikan checklist Permission di
          bawah, cuma menentukan tampilan bawaan yang dilihat staff dengan Role ini.
        </p>
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide" style={{ color: MUTED }}>Permission</p>
        <div className="space-y-4">
          {Array.from(permissionsByGroup.entries()).map(([group, items]) => (
            <div key={group}>
              <p className="mb-1.5 text-xs font-semibold" style={{ color: INK }}>{group}</p>
              <div className="grid sm:grid-cols-2 gap-2">
                {items.map((permission) => (
                  <label
                    key={permission.id}
                    className="flex items-start gap-2 text-sm rounded-lg border px-3 py-2"
                    style={{ borderColor: BORDER }}
                  >
                    <input
                      type="checkbox"
                      checked={selectedIds.has(permission.id)}
                      onChange={() => togglePermission(permission.id)}
                      disabled={!canManage}
                      className="mt-0.5"
                    />
                    <span>
                      <span className="font-semibold block" style={{ color: INK }}>{permission.name}</span>
                      {permission.description && (
                        <span className="text-xs" style={{ color: MUTED }}>{permission.description}</span>
                      )}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {canManage && (
        <div className="flex items-center justify-between pt-2 border-t" style={{ borderColor: BORDER }}>
          <div>
            {saveStatus === 'error' && (
              <p className="flex items-center gap-2 text-sm font-medium text-[#C0392B]">
                <AlertCircle size={14} />
                {saveError}
              </p>
            )}
            {deleteStatus === 'error' && (
              <p className="flex items-center gap-2 text-sm font-medium text-[#C0392B]">
                <AlertCircle size={14} />
                {deleteError}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {!isNew && (
              <button
                onClick={handleDelete}
                disabled={deleteStatus === 'deleting'}
                className="flex items-center gap-1.5 text-xs font-semibold px-4 py-2.5 rounded-lg disabled:opacity-50"
                style={{ background: '#FBEAEA', color: '#C0392B' }}
              >
                <Trash2 size={14} />
                Hapus Role
              </button>
            )}
            <button
              onClick={handleSave}
              disabled={saveStatus === 'saving' || !name.trim()}
              className="flex items-center gap-1.5 text-xs font-semibold px-4 py-2.5 rounded-lg text-white disabled:opacity-50"
              style={{ background: ACCENT }}
            >
              {saveStatus === 'saving' ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
              {isNew ? 'Buat Role' : 'Simpan Perubahan'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
