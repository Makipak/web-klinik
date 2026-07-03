import { Link } from 'react-router-dom';

// TODO (belum wired ke API): ganti mock dengan GET /patients/me/summary

const MOCK_UPCOMING_VISIT = {
  clinicName: 'Klinik Sehat Jaya',
  poli: 'Poli Gigi & Mulut',
  doctor: 'drg. Sarah Putri',
  date: '2026-07-10T09:00:00',
};

export default function DashboardPage() {
  return (
    <div>
      <h1>Dashboard</h1>
      <section style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: '1rem', maxWidth: 480 }}>
        <h2 style={{ marginTop: 0 }}>Booking Mendatang</h2>
        <p>
          {MOCK_UPCOMING_VISIT.poli} — {MOCK_UPCOMING_VISIT.doctor}
          <br />
          {MOCK_UPCOMING_VISIT.clinicName}
          <br />
          {new Date(MOCK_UPCOMING_VISIT.date).toLocaleString('id-ID')}
        </p>
      </section>

      <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem' }}>
        <Link to="/booking">Buat booking baru</Link>
        <Link to="/riwayat">Lihat riwayat kunjungan</Link>
        <Link to="/invoice">Lihat invoice</Link>
      </div>
    </div>
  );
}
