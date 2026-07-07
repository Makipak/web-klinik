// TODO: wire ke GET /visits?status=waiting&date=today (BRD §4.3 — Dokter: jadwal & antrean realtime)
// WebSocket gateway antrean realtime belum diimplementasi — lihat README §Belum dikerjakan

const INK = '#16302B';
const ACCENT = '#2F6F62';
const ACCENT_SOFT = '#EAF1EE';
const MUTED = '#6B7873';
const BORDER = '#E5E9E7';

const mockAntrean = [
  { no: 1, nama: 'Siti Aminah', poli: 'Poli Umum', jam: '08:00', status: 'Sedang Diperiksa' },
  { no: 2, nama: 'Bagas Aditya', poli: 'Poli Umum', jam: '08:30', status: 'Menunggu' },
  { no: 3, nama: 'Rina Kusuma', poli: 'Poli Anak', jam: '09:00', status: 'Menunggu' },
  { no: 4, nama: 'Doni Prasetyo', poli: 'Poli Gigi', jam: '09:30', status: 'Menunggu' },
  { no: 5, nama: 'Lestari Wulandari', poli: 'Poli Umum', jam: '10:00', status: 'Selesai' },
];

const statusColor: Record<string, string> = {
  'Sedang Diperiksa': ACCENT,
  'Menunggu': '#B8791A',
  'Selesai': '#2E6DA6',
};

export default function JadwalAntreanPage() {
  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }}>
      <p className="text-xs tracking-[0.15em] uppercase font-semibold mb-1" style={{ color: MUTED }}>Daftar Periksa</p>
      <h1 className="text-2xl font-bold mb-6" style={{ color: INK }}>Jadwal & Antrean</h1>

      <div className="bg-white rounded-2xl border overflow-hidden" style={{ borderColor: BORDER }}>
        <div className="px-6 py-4 border-b flex items-center justify-between" style={{ borderColor: BORDER }}>
          <span className="text-sm font-semibold" style={{ color: INK }}>Antrean Hari Ini</span>
          <span className="text-xs px-3 py-1 rounded-full font-semibold" style={{ background: ACCENT_SOFT, color: ACCENT }}>
            {mockAntrean.filter(a => a.status !== 'Selesai').length} aktif
          </span>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr style={{ background: '#F8FAF9' }}>
              {['No', 'Nama Pasien', 'Poli', 'Jam', 'Status'].map(h => (
                <th key={h} className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide" style={{ color: MUTED }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {mockAntrean.map((row, i) => (
              <tr key={i} style={{ borderTop: `1px solid ${BORDER}` }}>
                <td className="px-6 py-4 font-semibold" style={{ color: INK }}>{row.no}</td>
                <td className="px-6 py-4" style={{ color: INK }}>{row.nama}</td>
                <td className="px-6 py-4" style={{ color: MUTED }}>{row.poli}</td>
                <td className="px-6 py-4" style={{ color: MUTED }}>{row.jam}</td>
                <td className="px-6 py-4">
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ color: statusColor[row.status], background: `${statusColor[row.status]}14` }}>
                    {row.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
