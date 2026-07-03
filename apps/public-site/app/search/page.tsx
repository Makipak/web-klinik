'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

// Hasil pencarian poli → daftar klinik yang tersedia (difilter/diurutkan, misal jarak terdekat)
// TODO (belum wired ke API): ganti mock dengan GET /clinics?poli=<slug>&near=<lat,lng>

const MOCK_CLINICS = [
  { slug: 'klinik-sehat-jaya', name: 'Klinik Sehat Jaya', address: 'Jl. Merdeka No. 12, Bandung', distanceKm: 1.2 },
  { slug: 'klinik-medika-utama', name: 'Klinik Medika Utama', address: 'Jl. Dago No. 45, Bandung', distanceKm: 2.8 },
  { slug: 'klinik-keluarga-sehat', name: 'Klinik Keluarga Sehat', address: 'Jl. Setiabudi No. 8, Bandung', distanceKm: 3.5 },
];

export default function SearchPage() {
  const params = useSearchParams();
  const q = params.get('q') ?? '';

  return (
    <main style={{ fontFamily: 'system-ui', padding: '2rem', maxWidth: 720, margin: '0 auto' }}>
      <h1>Hasil pencarian: {q || '(semua)'}</h1>
      <p style={{ color: '#555' }}>{MOCK_CLINICS.length} klinik tersedia, diurutkan dari jarak terdekat.</p>

      <ul style={{ listStyle: 'none', padding: 0, marginTop: '1.5rem' }}>
        {MOCK_CLINICS.map((clinic) => (
          <li key={clinic.slug} style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: '1rem', marginBottom: '0.75rem' }}>
            <Link href={`/clinics/${clinic.slug}`} style={{ fontWeight: 600, textDecoration: 'none', color: '#111' }}>
              {clinic.name}
            </Link>
            <p style={{ margin: '0.25rem 0', color: '#555' }}>{clinic.address}</p>
            <p style={{ margin: 0, fontSize: '0.9rem', color: '#888' }}>{clinic.distanceKm} km dari lokasi kamu</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
