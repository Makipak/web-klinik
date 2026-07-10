// Detail klinik — info, poli/layanan & harga, daftar dokter (akses "Umum", belum login)
// (lihat tech design doc §5: aktor Umum boleh lihat "info klinik & harga")
// TODO (belum wired ke API): ganti mock dengan GET /clinics/:slug

const MOCK_SERVICES = [
  { poli: 'Poli Umum', name: 'Konsultasi Dokter Umum', price: 75000 },
  { poli: 'Poli Gigi & Mulut', name: 'Konsultasi Dokter Gigi', price: 100000 },
  { poli: 'Poli Anak', name: 'Konsultasi Dokter Spesialis Anak', price: 150000 },
];

const MOCK_DOCTORS = [
  { name: 'dr. Andi Wijaya', poli: 'Poli Umum' },
  { name: 'drg. Sarah Putri', poli: 'Poli Gigi & Mulut' },
];

function formatIdr(value: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value);
}

const PATIENT_PORTAL_URL = process.env.NEXT_PUBLIC_PATIENT_PORTAL_URL ?? 'http://localhost:3002';

export default function ClinicDetailPage({ params }: { params: { slug: string } }) {
  return (
    <main style={{ fontFamily: 'system-ui', padding: '2rem', maxWidth: 720, margin: '0 auto' }}>
      <h1>Klinik ({params.slug})</h1>
      <p style={{ color: '#555' }}>Jl. Contoh No. 1 — buka 08.00–20.00 WIB</p>

      <section style={{ marginTop: '2rem' }}>
        <h2>Layanan & Harga</h2>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            {MOCK_SERVICES.map((s) => (
              <tr key={s.name} style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: '0.5rem 0' }}>{s.name}</td>
                <td style={{ padding: '0.5rem 0', color: '#888' }}>{s.poli}</td>
                <td style={{ padding: '0.5rem 0', textAlign: 'right' }}>{formatIdr(s.price)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section style={{ marginTop: '2rem' }}>
        <h2>Dokter</h2>
        <ul>
          {MOCK_DOCTORS.map((d) => (
            <li key={d.name}>
              {d.name} — {d.poli}
            </li>
          ))}
        </ul>
      </section>

      <a
        href={`${PATIENT_PORTAL_URL}/login`}
        style={{ display: 'inline-block', marginTop: '1.5rem', padding: '0.75rem 1.5rem', background: '#111', color: '#fff', borderRadius: 6, textDecoration: 'none' }}
      >
        Masuk untuk booking
      </a>
    </main>
  );
}
