// TODO: wire ke POST /visits/:id/diagnosis (BRD §4.3 — Dokter: input diagnosis, lihat EMR pasien)

const INK = '#16302B';
const MUTED = '#6B7873';
const BORDER = '#E5E9E7';
const ACCENT = '#2F6F62';

const mockPasien = [
  { id: 1, nama: 'Siti Aminah', nik: '3273010101950001', keluhan: 'Demam dan batuk 3 hari', poli: 'Poli Umum' },
  { id: 2, nama: 'Bagas Aditya', nik: '3171050506880002', keluhan: 'Sakit kepala berulang', poli: 'Poli Umum' },
];

export default function KonsultasiPage() {
  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }}>
      <p className="text-xs tracking-[0.15em] uppercase font-semibold mb-1" style={{ color: MUTED }}>Konsultasi & Tindakan</p>
      <h1 className="text-2xl font-bold mb-6" style={{ color: INK }}>Input Konsultasi</h1>

      <div className="bg-white rounded-2xl border overflow-hidden" style={{ borderColor: BORDER }}>
        <div className="px-6 py-4 border-b" style={{ borderColor: BORDER }}>
          <span className="text-sm font-semibold" style={{ color: INK }}>Pasien Menunggu Konsultasi</span>
        </div>
        <div className="divide-y" style={{ borderColor: BORDER }}>
          {mockPasien.map((p) => (
            <div key={p.id} className="px-6 py-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold" style={{ color: INK }}>{p.nama}</p>
                <p className="text-xs mt-0.5" style={{ color: MUTED }}>NIK: {p.nik} · {p.poli}</p>
                <p className="text-xs mt-1" style={{ color: MUTED }}>Keluhan: {p.keluhan}</p>
              </div>
              <button className="shrink-0 px-4 py-2 rounded-lg text-sm font-semibold text-white" style={{ background: ACCENT }}>
                Mulai Konsultasi
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
