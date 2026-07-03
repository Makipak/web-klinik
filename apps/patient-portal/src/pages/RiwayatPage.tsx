// Riwayat kunjungan — RBAC: "terbatas" (tech design doc §5), pasien hanya lihat
// ringkasan miliknya sendiri, BUKAN detail rekam medis lengkap (itu domain dokter).
// TODO (belum wired ke API): GET /patients/me/visits

const MOCK_VISITS = [
  { id: 'v1', date: '2026-06-20', clinic: 'Klinik Sehat Jaya', poli: 'Poli Umum', status: 'completed' },
  { id: 'v2', date: '2026-05-02', clinic: 'Klinik Medika Utama', poli: 'Poli Gigi & Mulut', status: 'completed' },
];

export default function RiwayatPage() {
  return (
    <div>
      <h1>Riwayat Kunjungan</h1>
      <table style={{ width: '100%', borderCollapse: 'collapse', maxWidth: 640 }}>
        <thead>
          <tr style={{ textAlign: 'left', borderBottom: '2px solid #ddd' }}>
            <th style={{ padding: '0.5rem 0' }}>Tanggal</th>
            <th>Klinik</th>
            <th>Poli</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {MOCK_VISITS.map((v) => (
            <tr key={v.id} style={{ borderBottom: '1px solid #eee' }}>
              <td style={{ padding: '0.5rem 0' }}>{v.date}</td>
              <td>{v.clinic}</td>
              <td>{v.poli}</td>
              <td>{v.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p style={{ color: '#888', fontSize: '0.9rem', marginTop: '1rem' }}>
        Catatan: diagnosis &amp; detail rekam medis lengkap tidak ditampilkan di sini — masih menunggu
        klarifikasi stakeholder soal batas akses data klinis untuk pasien (lihat Open Questions §8).
      </p>
    </div>
  );
}
