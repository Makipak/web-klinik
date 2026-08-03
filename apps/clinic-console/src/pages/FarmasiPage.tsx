import { useEffect, useMemo, useState } from 'react';
import { Plus, X, Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

const INK = '#16302B';
const MUTED = '#6B7873';
const BORDER = '#E5E9E7';
const ACCENT = '#2F6F62';
const ACCENT_SOFT = '#EAF1EE';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

interface PendingItem {
  id: string;
  dosage: string;
  quantity: number;
  status: string;
  medicine: { id: string; name: string; unitPrice: number };
  patient: { fullName: string };
  doctor: string | null;
}

interface Medicine {
  id: string;
  name: string;
  stock: number;
  minStockThreshold: number;
  unitPrice: number;
}

function stockStatus(medicine: Medicine): 'Aman' | 'Menipis' | 'Kritis' {
  if (medicine.stock <= medicine.minStockThreshold) return 'Kritis';
  if (medicine.stock <= medicine.minStockThreshold * 2) return 'Menipis';
  return 'Aman';
}

const statusColor: Record<string, string> = {
  Aman: ACCENT,
  Menipis: '#B8791A',
  Kritis: '#C0392B',
};

const OBAT_BARU = '__obat_baru__';

// Resep (PrescriptionItem) yang lahir dari KonsultasiPage (dokter tulis resep saat konsultasi)
// mendarat di sini sebagai PENDING, siap di-dispense. Stok obat sama-sama dipakai dropdown resep
// di KonsultasiPage (GET /pharmacy/medicines).
export default function FarmasiPage() {
  const { accessToken } = useAuth();
  const authHeaders = useMemo(() => ({ Authorization: `Bearer ${accessToken}` }), [accessToken]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [pending, setPending] = useState<PendingItem[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [dispensingId, setDispensingId] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [pilihan, setPilihan] = useState(OBAT_BARU);
  const [namaBaru, setNamaBaru] = useState('');
  const [hargaBaru, setHargaBaru] = useState('');
  const [jumlah, setJumlah] = useState('');
  const [formStatus, setFormStatus] = useState<'idle' | 'saving' | 'error'>('idle');
  const [formError, setFormError] = useState('');

  const isObatBaru = pilihan === OBAT_BARU;

  const load = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [pendingRes, medicinesRes] = await Promise.all([
        fetch(`${API_URL}/pharmacy/prescriptions/pending`, { headers: authHeaders }),
        fetch(`${API_URL}/pharmacy/medicines`, { headers: authHeaders }),
      ]);
      const pendingData = await pendingRes.json().catch(() => null);
      const medicinesData = await medicinesRes.json().catch(() => null);
      if (!pendingRes.ok) throw new Error(pendingData?.message ?? 'Gagal memuat resep');
      if (!medicinesRes.ok) throw new Error(medicinesData?.message ?? 'Gagal memuat stok obat');
      setPending(pendingData);
      setMedicines(medicinesData);
      setPilihan((prev) => (prev === OBAT_BARU ? prev : medicinesData.some((m: Medicine) => m.id === prev) ? prev : (medicinesData[0]?.id ?? OBAT_BARU)));
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Gagal memuat data farmasi');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resetForm = () => {
    setShowForm(false);
    setPilihan(medicines[0]?.id ?? OBAT_BARU);
    setNamaBaru('');
    setHargaBaru('');
    setJumlah('');
    setFormStatus('idle');
    setFormError('');
  };

  const handleDispense = async (id: string) => {
    setDispensingId(id);
    try {
      const res = await fetch(`${API_URL}/pharmacy/prescription-items/${id}/dispense`, {
        method: 'PATCH',
        headers: authHeaders,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message ?? 'Gagal dispense resep');
      await load();
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Gagal dispense resep');
    } finally {
      setDispensingId(null);
    }
  };

  const handleTambahStok = async () => {
    const jumlahTambah = Number(jumlah);
    if (!jumlahTambah || jumlahTambah <= 0) return;

    setFormStatus('saving');
    setFormError('');
    try {
      if (isObatBaru) {
        if (!namaBaru.trim() || !hargaBaru.trim()) return;
        const res = await fetch(`${API_URL}/pharmacy/medicines`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeaders },
          body: JSON.stringify({ name: namaBaru.trim(), stock: jumlahTambah, unitPrice: Number(hargaBaru) }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) throw new Error(Array.isArray(data?.message) ? data.message.join(', ') : (data?.message ?? 'Gagal menambah obat'));
      } else {
        const res = await fetch(`${API_URL}/pharmacy/medicines/${pilihan}/add-stock`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', ...authHeaders },
          body: JSON.stringify({ quantity: jumlahTambah }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) throw new Error(Array.isArray(data?.message) ? data.message.join(', ') : (data?.message ?? 'Gagal menambah stok'));
      }
      await load();
      resetForm();
    } catch (err) {
      setFormStatus('error');
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan stok obat');
    }
  };

  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }}>
      <p className="text-xs tracking-[0.15em] uppercase font-semibold mb-1" style={{ color: MUTED }}>Farmasi</p>
      <h1 className="text-2xl font-bold mb-6" style={{ color: INK }}>Dispense Resep & Stok Obat</h1>

      {loadError && (
        <p className="flex items-center gap-2 text-sm font-medium text-[#C0392B] mb-4">
          <AlertCircle size={15} />
          {loadError}
        </p>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Resep Masuk */}
        <div className="bg-white rounded-2xl border overflow-hidden" style={{ borderColor: BORDER }}>
          <div className="px-6 py-4 border-b flex items-center justify-between" style={{ borderColor: BORDER }}>
            <span className="text-sm font-semibold" style={{ color: INK }}>Resep Masuk</span>
            {!loading && (
              <span className="text-xs px-3 py-1 rounded-full font-semibold" style={{ background: ACCENT_SOFT, color: ACCENT }}>
                {pending.length} menunggu
              </span>
            )}
          </div>
          {loading ? (
            <div className="flex items-center gap-2 text-sm px-6 py-5" style={{ color: MUTED }}>
              <Loader2 size={16} className="animate-spin" />
              Memuat...
            </div>
          ) : pending.length === 0 ? (
            <p className="px-6 py-5 text-sm" style={{ color: MUTED }}>Tidak ada resep yang menunggu dispense.</p>
          ) : (
            <div className="divide-y" style={{ borderColor: BORDER }}>
              {pending.map((r) => (
                <div key={r.id} className="px-6 py-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold" style={{ color: INK }}>{r.patient.fullName}</p>
                    <p className="text-xs mt-0.5" style={{ color: MUTED }}>
                      {r.medicine.name} · Rp {r.medicine.unitPrice.toLocaleString('id-ID')} · {r.quantity} · {r.dosage}
                    </p>
                    <p className="text-xs" style={{ color: MUTED }}>{r.doctor ?? '-'}</p>
                  </div>
                  <button
                    onClick={() => handleDispense(r.id)}
                    disabled={dispensingId === r.id}
                    className="flex items-center gap-1.5 shrink-0 text-xs font-semibold px-3 py-1.5 rounded-lg text-white disabled:opacity-50"
                    style={{ background: ACCENT }}
                  >
                    {dispensingId === r.id && <Loader2 size={12} className="animate-spin" />}
                    Dispense
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Stok Obat */}
        <div className="bg-white rounded-2xl border overflow-hidden" style={{ borderColor: BORDER }}>
          <div className="px-6 py-4 border-b flex items-center justify-between" style={{ borderColor: BORDER }}>
            <span className="text-sm font-semibold" style={{ color: INK }}>Stok Obat</span>
            {!showForm && (
              <button
                onClick={() => setShowForm(true)}
                className="flex items-center gap-1.5 text-xs font-semibold"
                style={{ color: ACCENT }}
              >
                <Plus size={14} />
                Tambah Stok
              </button>
            )}
          </div>

          {showForm && (
            <div className="px-6 py-4 border-b space-y-3" style={{ borderColor: BORDER, background: '#F8FAF9' }}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wide" style={{ color: MUTED }}>Tambah Stok Obat</span>
                <button onClick={resetForm} style={{ color: MUTED }}>
                  <X size={15} />
                </button>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold" style={{ color: INK }}>Obat</label>
                <select
                  value={pilihan}
                  onChange={(e) => setPilihan(e.target.value)}
                  className="w-full rounded-lg border px-3 py-2 text-sm outline-none bg-white"
                  style={{ borderColor: BORDER }}
                >
                  {medicines.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                  <option value={OBAT_BARU}>+ Obat baru</option>
                </select>
              </div>

              {isObatBaru && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold" style={{ color: INK }}>Nama Obat</label>
                    <input
                      value={namaBaru}
                      onChange={(e) => setNamaBaru(e.target.value)}
                      placeholder="mis. Cetirizine 10mg (tablet)"
                      className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                      style={{ borderColor: BORDER }}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold" style={{ color: INK }}>Harga Satuan (Rp)</label>
                    <input
                      value={hargaBaru}
                      onChange={(e) => setHargaBaru(e.target.value)}
                      type="number"
                      min={0}
                      placeholder="mis. 2500"
                      className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                      style={{ borderColor: BORDER }}
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold" style={{ color: INK }}>
                  {isObatBaru ? 'Jumlah Stok Awal' : 'Jumlah Ditambahkan'}
                </label>
                <input
                  type="number"
                  min={1}
                  value={jumlah}
                  onChange={(e) => setJumlah(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                  style={{ borderColor: BORDER }}
                />
              </div>

              {formStatus === 'error' && (
                <p className="flex items-center gap-2 text-sm font-medium text-[#C0392B]">
                  <AlertCircle size={14} />
                  {formError}
                </p>
              )}

              <button
                onClick={handleTambahStok}
                disabled={
                  !jumlah ||
                  Number(jumlah) <= 0 ||
                  formStatus === 'saving' ||
                  (isObatBaru ? !namaBaru.trim() || !hargaBaru.trim() : !pilihan)
                }
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold text-white disabled:opacity-50"
                style={{ background: ACCENT }}
              >
                {formStatus === 'saving' && <Loader2 size={14} className="animate-spin" />}
                Simpan
              </button>
            </div>
          )}

          {loading ? (
            <div className="flex items-center gap-2 text-sm px-6 py-5" style={{ color: MUTED }}>
              <Loader2 size={16} className="animate-spin" />
              Memuat...
            </div>
          ) : medicines.length === 0 ? (
            <p className="px-6 py-5 text-sm" style={{ color: MUTED }}>Belum ada obat terdaftar.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr style={{ background: '#F8FAF9' }}>
                  {['Nama Obat', 'Harga', 'Stok', 'Status'].map((h) => (
                    <th key={h} className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide" style={{ color: MUTED }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {medicines.map((m, i) => (
                  <tr key={m.id} style={{ borderTop: i === 0 ? 'none' : `1px solid ${BORDER}` }}>
                    <td className="px-6 py-4" style={{ color: INK }}>{m.name}</td>
                    <td className="px-6 py-4" style={{ color: MUTED }}>Rp {m.unitPrice.toLocaleString('id-ID')}</td>
                    <td className="px-6 py-4" style={{ color: MUTED }}>{m.stock}</td>
                    <td className="px-6 py-4">
                      <span
                        className="text-xs font-semibold px-2.5 py-1 rounded-full"
                        style={{ color: statusColor[stockStatus(m)], background: `${statusColor[stockStatus(m)]}14` }}
                      >
                        {stockStatus(m)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
