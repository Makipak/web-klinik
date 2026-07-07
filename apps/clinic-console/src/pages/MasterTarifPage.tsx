// TODO: wire ke GET /clinics/:id/tariffs & POST /clinics/:id/tariffs (BRD §4.6 — ClinicAdmin: master tarif)

import { useState } from 'react';

const INK = '#16302B';
const MUTED = '#6B7873';
const BORDER = '#E5E9E7';
const ACCENT = '#2F6F62';
const ACCENT_SOFT = '#EAF1EE';

const mockTarif = [
  { id: 1, nama: 'Konsultasi Umum', kategori: 'Konsultasi', harga: 50000 },
  { id: 2, nama: 'Konsultasi Spesialis', kategori: 'Konsultasi', harga: 150000 },
  { id: 3, nama: 'Tindakan Gigi Cabut', kategori: 'Tindakan', harga: 200000 },
  { id: 4, nama: 'Tindakan Jahit Luka', kategori: 'Tindakan', harga: 120000 },
  { id: 5, nama: 'Pemeriksaan Lab Darah Lengkap', kategori: 'Laboratorium', harga: 180000 },
];

export default function MasterTarifPage() {
  const [items] = useState(mockTarif);

  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }}>
      <p className="text-xs tracking-[0.15em] uppercase font-semibold mb-1" style={{ color: MUTED }}>ClinicAdmin</p>
      <h1 className="text-2xl font-bold mb-6" style={{ color: INK }}>Master Tarif</h1>

      <div className="bg-white rounded-2xl border overflow-hidden" style={{ borderColor: BORDER }}>
        <div className="px-6 py-4 border-b flex items-center justify-between" style={{ borderColor: BORDER }}>
          <span className="text-sm font-semibold" style={{ color: INK }}>Daftar Tarif Konsultasi & Tindakan</span>
          <button className="text-sm font-semibold px-4 py-2 rounded-lg text-white" style={{ background: ACCENT }}>+ Tambah Tarif</button>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr style={{ background: '#F8FAF9' }}>
              {['Nama Layanan', 'Kategori', 'Harga', ''].map(h => (
                <th key={h} className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide" style={{ color: MUTED }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((row, i) => (
              <tr key={row.id} style={{ borderTop: i === 0 ? 'none' : `1px solid ${BORDER}` }}>
                <td className="px-6 py-4 font-semibold" style={{ color: INK }}>{row.nama}</td>
                <td className="px-6 py-4">
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: ACCENT_SOFT, color: ACCENT }}>{row.kategori}</span>
                </td>
                <td className="px-6 py-4 font-semibold" style={{ color: INK }}>Rp {row.harga.toLocaleString('id-ID')}</td>
                <td className="px-6 py-4">
                  <button className="text-xs font-semibold px-3 py-1.5 rounded-lg" style={{ background: ACCENT_SOFT, color: ACCENT }}>Edit</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
