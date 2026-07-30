import { useEffect, useState } from 'react';
import { Loader2, AlertCircle, Plus } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

const INK = '#16302B';
const MUTED = '#6B7873';
const BORDER = '#E5E9E7';
const ACCENT = '#2F6F62';
const ACCENT_SOFT = '#EAF1EE';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

interface ConsultationType {
  id: string;
  name: string;
  basePrice: number;
  isActive: boolean;
}

// Master Tarif — CRUD ConsultationType, dipakai dokter di dropdown "Jenis Konsultasi" saat
// submit konsultasi (KonsultasiPage) buat bikin baris biaya konsultasi di Invoice. Baru nangani
// tarif konsultasi — tarif tindakan (ProcedureType) belum ada UI/endpoint, lihat gap di CLAUDE.md.
export default function MasterTarifPage() {
  const { accessToken, hasPermission } = useAuth();
  const canManage = hasPermission('tariffs:manage');
  const authHeaders = { Authorization: `Bearer ${accessToken}` };

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [items, setItems] = useState<ConsultationType[]>([]);

  const [name, setName] = useState('');
  const [basePrice, setBasePrice] = useState('');
  const [status, setStatus] = useState<'idle' | 'saving' | 'error'>('idle');
  const [error, setError] = useState('');

  const [editingId, setEditingId] = useState('');
  const [editPrice, setEditPrice] = useState('');

  const load = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetch(`${API_URL}/consultation-types`, { headers: authHeaders });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message ?? 'Gagal memuat tarif konsultasi');
      setItems(data);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Gagal memuat tarif konsultasi');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const canSubmit = name.trim() && Number(basePrice) > 0;

  const handleAdd = async () => {
    if (!canSubmit) return;
    setStatus('saving');
    setError('');
    try {
      const res = await fetch(`${API_URL}/consultation-types`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ name: name.trim(), basePrice: Number(basePrice) }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message ?? 'Gagal menambah tarif');
      setName('');
      setBasePrice('');
      setStatus('idle');
      load();
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : 'Gagal menambah tarif');
    }
  };

  const startEdit = (item: ConsultationType) => {
    setEditingId(item.id);
    setEditPrice(String(item.basePrice));
  };

  const saveEdit = async (id: string) => {
    try {
      const res = await fetch(`${API_URL}/consultation-types/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ basePrice: Number(editPrice) }),
      });
      if (!res.ok) throw new Error();
      setEditingId('');
      load();
    } catch {
      // sederhana — biarkan re-fetch berikutnya yang memperbaiki state kalau ini gagal
    }
  };

  const toggleActive = async (item: ConsultationType) => {
    try {
      await fetch(`${API_URL}/consultation-types/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      load();
    } catch {
      // sederhana — biarkan re-fetch berikutnya yang memperbaiki state kalau ini gagal
    }
  };

  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }}>
      <p className="text-xs tracking-[0.15em] uppercase font-semibold mb-1" style={{ color: MUTED }}>ClinicAdmin</p>
      <h1 className="text-2xl font-bold mb-6" style={{ color: INK }}>Master Tarif</h1>

      {loadError && (
        <p className="flex items-center gap-2 text-sm font-medium text-[#C0392B] mb-4">
          <AlertCircle size={15} />
          {loadError}
        </p>
      )}

      <div className="bg-white rounded-2xl border overflow-hidden max-w-3xl" style={{ borderColor: BORDER }}>
        <div className="px-6 py-4 border-b" style={{ borderColor: BORDER }}>
          <span className="text-sm font-semibold" style={{ color: INK }}>Tarif Konsultasi</span>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 text-sm px-6 py-5" style={{ color: MUTED }}>
            <Loader2 size={16} className="animate-spin" />
            Memuat...
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: '#F8FAF9' }}>
                {['Nama Layanan', 'Harga', 'Status', ''].map((h) => (
                  <th key={h} className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide" style={{ color: MUTED }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((item, i) => (
                <tr key={item.id} style={{ borderTop: i === 0 ? 'none' : `1px solid ${BORDER}` }}>
                  <td className="px-6 py-3 font-semibold" style={{ color: INK }}>{item.name}</td>
                  <td className="px-6 py-3" style={{ color: INK }}>
                    {editingId === item.id ? (
                      <input
                        type="number"
                        min={0}
                        value={editPrice}
                        onChange={(e) => setEditPrice(e.target.value)}
                        className="w-32 rounded-lg border px-2 py-1 text-sm outline-none"
                        style={{ borderColor: BORDER }}
                      />
                    ) : (
                      `Rp ${item.basePrice.toLocaleString('id-ID')}`
                    )}
                  </td>
                  <td className="px-6 py-3">
                    {canManage ? (
                      <button
                        onClick={() => toggleActive(item)}
                        className="text-xs font-semibold px-3 py-1.5 rounded-lg"
                        style={item.isActive ? { background: ACCENT_SOFT, color: ACCENT } : { background: '#FBEAEA', color: '#C0392B' }}
                      >
                        {item.isActive ? 'Aktif' : 'Nonaktif'}
                      </button>
                    ) : (
                      <span
                        className="text-xs font-semibold px-2.5 py-1 rounded-full"
                        style={item.isActive ? { background: ACCENT_SOFT, color: ACCENT } : { background: '#FBEAEA', color: '#C0392B' }}
                      >
                        {item.isActive ? 'Aktif' : 'Nonaktif'}
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-3">
                    {canManage &&
                      (editingId === item.id ? (
                        <div className="flex items-center gap-2">
                          <button onClick={() => saveEdit(item.id)} className="text-xs font-semibold px-3 py-1.5 rounded-lg text-white" style={{ background: ACCENT }}>
                            Simpan
                          </button>
                          <button onClick={() => setEditingId('')} className="text-xs font-semibold" style={{ color: MUTED }}>
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button onClick={() => startEdit(item)} className="text-xs font-semibold px-3 py-1.5 rounded-lg" style={{ background: ACCENT_SOFT, color: ACCENT }}>
                          Edit
                        </button>
                      ))}
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-4 text-sm" style={{ color: MUTED }}>
                    Belum ada tarif konsultasi.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}

        {canManage && (
          <div className="px-6 py-4 border-t space-y-2" style={{ borderColor: BORDER }}>
            <div className="flex gap-2">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama layanan, mis. Konsultasi Dokter Umum"
                className="flex-1 rounded-lg border px-3 py-2 text-sm outline-none"
                style={{ borderColor: BORDER }}
              />
              <input
                type="number"
                min={0}
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
                placeholder="Harga (Rp)"
                className="w-40 rounded-lg border px-3 py-2 text-sm outline-none"
                style={{ borderColor: BORDER }}
              />
              <button
                onClick={handleAdd}
                disabled={status === 'saving' || !canSubmit}
                className="flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-lg text-white disabled:opacity-50 whitespace-nowrap"
                style={{ background: ACCENT }}
              >
                <Plus size={14} />
                Tambah
              </button>
            </div>
            {error && <p className="text-xs font-medium text-[#C0392B]">{error}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
