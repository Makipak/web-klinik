// TODO: wire ke GET /transactions?status=pending & POST /transactions/:id/pay (BRD §4.5 — Administrasi: kasir/billing)

import { useState } from 'react';

const INK = '#16302B';
const MUTED = '#6B7873';
const BORDER = '#E5E9E7';
const ACCENT = '#2F6F62';
const ACCENT_SOFT = '#EAF1EE';

const mockTagihan = [
  { id: 'INV-2381', pasien: 'Siti Aminah', layanan: 'Konsultasi Umum + Obat', total: 85000, status: 'Lunas' },
  { id: 'INV-2382', pasien: 'Bagas Aditya', layanan: 'Konsultasi Umum', total: 50000, status: 'Menunggu' },
  { id: 'INV-2383', pasien: 'Doni Prasetyo', layanan: 'Tindakan Gigi', total: 250000, status: 'Menunggu' },
  { id: 'INV-2384', pasien: 'Rina Kusuma', layanan: 'Konsultasi Anak + Obat', total: 120000, status: 'Lunas' },
];

const statusColor: Record<string, string> = { Lunas: ACCENT, Menunggu: '#B8791A' };

export default function KasirPage() {
  const [items, setItems] = useState(mockTagihan);

  const bayar = (id: string) => setItems(prev => prev.map(i => i.id === id ? { ...i, status: 'Lunas' } : i));

  const totalHariIni = items.filter(i => i.status === 'Lunas').reduce((s, i) => s + i.total, 0);

  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }}>
      <p className="text-xs tracking-[0.15em] uppercase font-semibold mb-1" style={{ color: MUTED }}>Administrasi</p>
      <h1 className="text-2xl font-bold mb-6" style={{ color: INK }}>Kasir & Billing</h1>

      <div className="mb-6 inline-flex items-center gap-3 px-5 py-3 rounded-2xl" style={{ background: ACCENT_SOFT }}>
        <span className="text-sm font-semibold" style={{ color: MUTED }}>Total Pendapatan Hari Ini</span>
        <span className="text-xl font-bold" style={{ color: ACCENT }}>Rp {totalHariIni.toLocaleString('id-ID')}</span>
      </div>

      <div className="bg-white rounded-2xl border overflow-hidden" style={{ borderColor: BORDER }}>
        <table className="w-full text-sm">
          <thead>
            <tr style={{ background: '#F8FAF9' }}>
              {['No Invoice', 'Pasien', 'Layanan', 'Total', 'Status', ''].map(h => (
                <th key={h} className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide" style={{ color: MUTED }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((row, i) => (
              <tr key={row.id} style={{ borderTop: i === 0 ? 'none' : `1px solid ${BORDER}` }}>
                <td className="px-6 py-4 font-semibold" style={{ color: INK }}>{row.id}</td>
                <td className="px-6 py-4" style={{ color: INK }}>{row.pasien}</td>
                <td className="px-6 py-4" style={{ color: MUTED }}>{row.layanan}</td>
                <td className="px-6 py-4 font-semibold" style={{ color: INK }}>Rp {row.total.toLocaleString('id-ID')}</td>
                <td className="px-6 py-4">
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ color: statusColor[row.status], background: `${statusColor[row.status]}14` }}>
                    {row.status}
                  </span>
                </td>
                <td className="px-6 py-4">
                  {row.status === 'Menunggu' && (
                    <button onClick={() => bayar(row.id)} className="text-xs font-semibold px-3 py-1.5 rounded-lg text-white" style={{ background: ACCENT }}>
                      Bayar
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
