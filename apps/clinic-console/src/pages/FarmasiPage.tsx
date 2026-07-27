// TODO: wire ke GET /pharmacy/prescriptions & GET /pharmacy/stock (BRD §4.4 — Perawat: dispense resep & stok obat)
// "Tambah Stok" di bawah juga masih local state (useState) doang, belum POST ke backend —
// nunggu modul Pharmacy sungguhan (lihat catatan modul di CLAUDE.md).

import { useState } from 'react';
import { Plus, X } from 'lucide-react';

const INK = '#16302B';
const MUTED = '#6B7873';
const BORDER = '#E5E9E7';
const ACCENT = '#2F6F62';
const ACCENT_SOFT = '#EAF1EE';

const mockResep = [
  { id: 1, pasien: 'Siti Aminah', obat: 'Amoxicillin 500mg', jumlah: '10 kapsul', dokter: 'dr. Rizki Ramadhan', status: 'Menunggu' },
  { id: 2, pasien: 'Bagas Aditya', obat: 'Paracetamol 500mg', jumlah: '6 tablet', dokter: 'dr. Fajar Nugroho', status: 'Menunggu' },
  { id: 3, pasien: 'Rina Kusuma', obat: 'Omeprazole 20mg', jumlah: '7 kapsul', dokter: 'dr. Rizki Ramadhan', status: 'Selesai' },
];

type StokObat = { nama: string; stok: number; satuan: string; status: 'Aman' | 'Menipis' | 'Kritis' };

const initialStok: StokObat[] = [
  { nama: 'Amoxicillin 500mg', stok: 48, satuan: 'kapsul', status: 'Aman' },
  { nama: 'Paracetamol 500mg', stok: 12, satuan: 'tablet', status: 'Menipis' },
  { nama: 'Omeprazole 20mg', stok: 30, satuan: 'kapsul', status: 'Aman' },
  { nama: 'Antasida Doen', stok: 5, satuan: 'tablet', status: 'Kritis' },
];

function computeStatus(stok: number): StokObat['status'] {
  if (stok < 10) return 'Kritis';
  if (stok < 20) return 'Menipis';
  return 'Aman';
}

const statusColor: Record<string, string> = {
  Menunggu: '#B8791A', Selesai: '#2E6DA6',
  Aman: ACCENT, Menipis: '#B8791A', Kritis: '#C0392B',
};

const OBAT_BARU = '__obat_baru__';

export default function FarmasiPage() {
  const [stokObat, setStokObat] = useState<StokObat[]>(initialStok);
  const [showForm, setShowForm] = useState(false);
  const [pilihan, setPilihan] = useState(initialStok[0]?.nama ?? OBAT_BARU);
  const [namaBaru, setNamaBaru] = useState('');
  const [satuanBaru, setSatuanBaru] = useState('');
  const [jumlah, setJumlah] = useState('');

  const isObatBaru = pilihan === OBAT_BARU;

  const resetForm = () => {
    setShowForm(false);
    setPilihan(stokObat[0]?.nama ?? OBAT_BARU);
    setNamaBaru('');
    setSatuanBaru('');
    setJumlah('');
  };

  const handleTambahStok = () => {
    const jumlahTambah = Number(jumlah);
    if (!jumlahTambah || jumlahTambah <= 0) return;

    if (isObatBaru) {
      if (!namaBaru.trim() || !satuanBaru.trim()) return;
      setStokObat((prev) => [
        ...prev,
        { nama: namaBaru.trim(), satuan: satuanBaru.trim(), stok: jumlahTambah, status: computeStatus(jumlahTambah) },
      ]);
    } else {
      setStokObat((prev) =>
        prev.map((s) => {
          if (s.nama !== pilihan) return s;
          const stokBaru = s.stok + jumlahTambah;
          return { ...s, stok: stokBaru, status: computeStatus(stokBaru) };
        }),
      );
    }
    resetForm();
  };

  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }}>
      <p className="text-xs tracking-[0.15em] uppercase font-semibold mb-1" style={{ color: MUTED }}>Farmasi</p>
      <h1 className="text-2xl font-bold mb-6" style={{ color: INK }}>Dispense Resep & Stok Obat</h1>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Resep Masuk */}
        <div className="bg-white rounded-2xl border overflow-hidden" style={{ borderColor: BORDER }}>
          <div className="px-6 py-4 border-b flex items-center justify-between" style={{ borderColor: BORDER }}>
            <span className="text-sm font-semibold" style={{ color: INK }}>Resep Masuk</span>
            <span className="text-xs px-3 py-1 rounded-full font-semibold" style={{ background: ACCENT_SOFT, color: ACCENT }}>
              {mockResep.filter(r => r.status === 'Menunggu').length} menunggu
            </span>
          </div>
          <div className="divide-y" style={{ borderColor: BORDER }}>
            {mockResep.map(r => (
              <div key={r.id} className="px-6 py-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold" style={{ color: INK }}>{r.pasien}</p>
                  <p className="text-xs mt-0.5" style={{ color: MUTED }}>{r.obat} · {r.jumlah}</p>
                  <p className="text-xs" style={{ color: MUTED }}>{r.dokter}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ color: statusColor[r.status], background: `${statusColor[r.status]}14` }}>
                    {r.status}
                  </span>
                  {r.status === 'Menunggu' && (
                    <button className="text-xs font-semibold px-3 py-1.5 rounded-lg text-white" style={{ background: ACCENT }}>
                      Dispense
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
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
                  {stokObat.map((s) => (
                    <option key={s.nama} value={s.nama}>{s.nama}</option>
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
                      placeholder="mis. Cetirizine 10mg"
                      className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                      style={{ borderColor: BORDER }}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold" style={{ color: INK }}>Satuan</label>
                    <input
                      value={satuanBaru}
                      onChange={(e) => setSatuanBaru(e.target.value)}
                      placeholder="mis. tablet"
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

              <button
                onClick={handleTambahStok}
                disabled={!jumlah || Number(jumlah) <= 0 || (isObatBaru && (!namaBaru.trim() || !satuanBaru.trim()))}
                className="w-full py-2.5 rounded-lg text-sm font-semibold text-white disabled:opacity-50"
                style={{ background: ACCENT }}
              >
                Simpan
              </button>
            </div>
          )}

          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: '#F8FAF9' }}>
                {['Nama Obat', 'Stok', 'Status'].map(h => (
                  <th key={h} className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide" style={{ color: MUTED }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {stokObat.map((s, i) => (
                <tr key={s.nama} style={{ borderTop: i === 0 ? 'none' : `1px solid ${BORDER}` }}>
                  <td className="px-6 py-4" style={{ color: INK }}>{s.nama}</td>
                  <td className="px-6 py-4" style={{ color: MUTED }}>{s.stok} {s.satuan}</td>
                  <td className="px-6 py-4">
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ color: statusColor[s.status], background: `${statusColor[s.status]}14` }}>
                      {s.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
