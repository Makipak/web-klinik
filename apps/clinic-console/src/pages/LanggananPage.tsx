// TODO: wire ke GET /subscriptions/current & GET /subscriptions/plans (BRD §4.6 — ClinicAdmin: kelola subscription)

const INK = '#16302B';
const MUTED = '#6B7873';
const BORDER = '#E5E9E7';
const ACCENT = '#2F6F62';
const ACCENT_SOFT = '#EAF1EE';

const mockLangganan = {
  paket: 'Siap',
  status: 'Aktif',
  mulai: '1 Januari 2026',
  berakhir: '31 Desember 2026',
  harga: 'Rp 285.000 / bulan',
};

const fiturPaket = [
  'Modul RME tanpa batas', 'Modul Pembayaran', 'Modul Inventori',
  'Modul Laporan', 'Modul Antrean', 'Reservasi Online',
  'Tanpa Batas Pasien & Kunjungan', 'Integrasi SATUSEHAT',
];

export default function LanggananPage() {
  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }}>
      <p className="text-xs tracking-[0.15em] uppercase font-semibold mb-1" style={{ color: MUTED }}>ClinicAdmin</p>
      <h1 className="text-2xl font-bold mb-6" style={{ color: INK }}>Langganan</h1>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Status langganan aktif */}
        <div className="bg-white rounded-2xl border p-6" style={{ borderColor: BORDER }}>
          <p className="text-xs font-bold uppercase tracking-wide mb-4" style={{ color: MUTED }}>Langganan Aktif</p>
          <div className="flex items-center gap-3 mb-6">
            <div>
              <p className="text-2xl font-bold" style={{ color: INK }}>Paket {mockLangganan.paket}</p>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: ACCENT_SOFT, color: ACCENT }}>{mockLangganan.status}</span>
            </div>
          </div>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between"><span style={{ color: MUTED }}>Mulai</span><span className="font-semibold" style={{ color: INK }}>{mockLangganan.mulai}</span></div>
            <div className="flex justify-between"><span style={{ color: MUTED }}>Berakhir</span><span className="font-semibold" style={{ color: INK }}>{mockLangganan.berakhir}</span></div>
            <div className="flex justify-between"><span style={{ color: MUTED }}>Harga</span><span className="font-semibold" style={{ color: INK }}>{mockLangganan.harga}</span></div>
          </div>
          <div className="mt-6 flex gap-3">
            <button className="flex-1 py-2.5 rounded-lg text-sm font-semibold text-white" style={{ background: ACCENT }}>Perpanjang</button>
            <button className="flex-1 py-2.5 rounded-lg text-sm font-semibold border" style={{ color: INK, borderColor: BORDER }}>Upgrade Paket</button>
          </div>
        </div>

        {/* Fitur yang didapat */}
        <div className="bg-white rounded-2xl border p-6" style={{ borderColor: BORDER }}>
          <p className="text-xs font-bold uppercase tracking-wide mb-4" style={{ color: MUTED }}>Fitur Paket {mockLangganan.paket}</p>
          <ul className="space-y-2.5">
            {fiturPaket.map(f => (
              <li key={f} className="flex items-center gap-2 text-sm" style={{ color: INK }}>
                <span className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 text-white text-xs font-bold" style={{ background: ACCENT }}>✓</span>
                {f}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
