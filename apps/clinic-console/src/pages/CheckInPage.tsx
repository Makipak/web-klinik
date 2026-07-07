// TODO: wire ke POST /visits/:id/checkin & GET /visits?status=booked (BRD §4.5 — Administrasi: verifikasi BPJS/asuransi saat check-in)

import { useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';

const INK = '#16302B';
const MUTED = '#6B7873';
const BORDER = '#E5E9E7';
const ACCENT = '#2F6F62';

const mockBooking = [
  { id: 1, nama: 'Doni Prasetyo', poli: 'Poli Gigi', jam: '09:30', pembayaran: 'BPJS', noBpjs: '0001234567890', verified: false },
  { id: 2, nama: 'Lestari Wulandari', poli: 'Poli Umum', jam: '10:00', pembayaran: 'Umum', noBpjs: '-', verified: false },
  { id: 3, nama: 'Rina Kusuma', poli: 'Poli Anak', jam: '10:30', pembayaran: 'Asuransi', noBpjs: 'POL-9988', verified: false },
];

export default function CheckInPage() {
  const [items, setItems] = useState(mockBooking);

  const toggle = (id: number) => setItems(prev => prev.map(i => i.id === id ? { ...i, verified: !i.verified } : i));

  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }}>
      <p className="text-xs tracking-[0.15em] uppercase font-semibold mb-1" style={{ color: MUTED }}>Administrasi</p>
      <h1 className="text-2xl font-bold mb-6" style={{ color: INK }}>Check-In Pasien</h1>

      <div className="bg-white rounded-2xl border overflow-hidden" style={{ borderColor: BORDER }}>
        <div className="px-6 py-4 border-b" style={{ borderColor: BORDER }}>
          <span className="text-sm font-semibold" style={{ color: INK }}>Booking Hari Ini — Verifikasi BPJS / Asuransi</span>
        </div>
        <div className="divide-y" style={{ borderColor: BORDER }}>
          {items.map(item => (
            <div key={item.id} className="px-6 py-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold" style={{ color: INK }}>{item.nama}</p>
                <p className="text-xs mt-0.5" style={{ color: MUTED }}>{item.poli} · {item.jam} · {item.pembayaran}</p>
                {item.pembayaran !== 'Umum' && <p className="text-xs" style={{ color: MUTED }}>No: {item.noBpjs}</p>}
              </div>
              <button
                onClick={() => toggle(item.id)}
                className="flex items-center gap-2 shrink-0 px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
                style={item.verified ? { background: '#EAF7F1', color: ACCENT } : { background: '#FBEAE8', color: '#C0392B' }}
              >
                {item.verified ? <><CheckCircle2 size={15} />Terverifikasi</> : <><XCircle size={15} />Belum Verifikasi</>}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
