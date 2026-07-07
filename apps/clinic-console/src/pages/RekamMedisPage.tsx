// TODO: wire ke GET /medical-records?patientId= (BRD §4.3 — Dokter: RME lengkap per pasien)

import { useState } from 'react';
import { Search } from 'lucide-react';

const INK = '#16302B';
const MUTED = '#6B7873';
const BORDER = '#E5E9E7';
const ACCENT = '#2F6F62';
const ACCENT_SOFT = '#EAF1EE';

const mockRME = [
  { id: 1, nama: 'Siti Aminah', nik: '3273010101950001', tanggal: '2026-07-01', diagnosis: 'J06.9 — ISPA', dokter: 'dr. Rizki Ramadhan' },
  { id: 2, nama: 'Bagas Aditya', nik: '3171050506880002', tanggal: '2026-06-28', diagnosis: 'G43.9 — Migrain', dokter: 'dr. Fajar Nugroho' },
  { id: 3, nama: 'Rina Kusuma', nik: '3201010203940003', tanggal: '2026-06-25', diagnosis: 'K29.7 — Gastritis', dokter: 'dr. Rizki Ramadhan' },
];

export default function RekamMedisPage() {
  const [query, setQuery] = useState('');
  const filtered = mockRME.filter(r =>
    r.nama.toLowerCase().includes(query.toLowerCase()) ||
    r.nik.includes(query)
  );

  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }}>
      <p className="text-xs tracking-[0.15em] uppercase font-semibold mb-1" style={{ color: MUTED }}>Rekam Medis</p>
      <h1 className="text-2xl font-bold mb-6" style={{ color: INK }}>Rekam Medis Pasien</h1>

      <div className="relative mb-4 max-w-sm">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: MUTED }} />
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Cari nama atau NIK..."
          className="w-full pl-9 pr-4 py-2.5 rounded-xl border text-sm outline-none"
          style={{ borderColor: BORDER }}
        />
      </div>

      <div className="bg-white rounded-2xl border overflow-hidden" style={{ borderColor: BORDER }}>
        <table className="w-full text-sm">
          <thead>
            <tr style={{ background: '#F8FAF9' }}>
              {['Nama Pasien', 'NIK', 'Tanggal', 'Diagnosis', 'Dokter', ''].map(h => (
                <th key={h} className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide" style={{ color: MUTED }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((row, i) => (
              <tr key={row.id} style={{ borderTop: i === 0 ? 'none' : `1px solid ${BORDER}` }}>
                <td className="px-6 py-4 font-semibold" style={{ color: INK }}>{row.nama}</td>
                <td className="px-6 py-4" style={{ color: MUTED }}>{row.nik}</td>
                <td className="px-6 py-4" style={{ color: MUTED }}>{row.tanggal}</td>
                <td className="px-6 py-4" style={{ color: INK }}>{row.diagnosis}</td>
                <td className="px-6 py-4" style={{ color: MUTED }}>{row.dokter}</td>
                <td className="px-6 py-4">
                  <button className="text-xs font-semibold px-3 py-1.5 rounded-lg" style={{ background: ACCENT_SOFT, color: ACCENT }}>
                    Lihat Detail
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
