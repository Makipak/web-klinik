// TODO: wire ke GET /pharmacy/prescriptions & GET /pharmacy/stock (BRD §4.4 — Perawat: dispense resep & stok obat)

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

const mockStok = [
  { nama: 'Amoxicillin 500mg', stok: 48, satuan: 'kapsul', status: 'Aman' },
  { nama: 'Paracetamol 500mg', stok: 12, satuan: 'tablet', status: 'Menipis' },
  { nama: 'Omeprazole 20mg', stok: 30, satuan: 'kapsul', status: 'Aman' },
  { nama: 'Antasida Doen', stok: 5, satuan: 'tablet', status: 'Kritis' },
];

const statusColor: Record<string, string> = {
  Menunggu: '#B8791A', Selesai: '#2E6DA6',
  Aman: ACCENT, Menipis: '#B8791A', Kritis: '#C0392B',
};

export default function FarmasiPage() {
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
          <div className="px-6 py-4 border-b" style={{ borderColor: BORDER }}>
            <span className="text-sm font-semibold" style={{ color: INK }}>Stok Obat</span>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: '#F8FAF9' }}>
                {['Nama Obat', 'Stok', 'Status'].map(h => (
                  <th key={h} className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide" style={{ color: MUTED }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {mockStok.map((s, i) => (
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
