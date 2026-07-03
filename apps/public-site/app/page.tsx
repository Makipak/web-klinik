'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

// Landing page direktori publik — entry point pasien "poli-first"
// (lihat tech design doc §2 & §4.1: cari poli/spesialisasi dulu, baru klinik yang tersedia)
//
// TODO (belum wired ke API): ganti mock daftar poli dengan GET /service-categories

const MOCK_POLI_LIST = [
  'Poli Umum',
  'Poli Gigi & Mulut',
  'Poli Anak',
  'Poli Kesehatan Saraf',
  'Vaksinasi',
  'Konsultasi Psikolog',
];

export default function HomePage() {
  const router = useRouter();
  const [query, setQuery] = useState('');

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    router.push(`/search?q=${encodeURIComponent(query)}`);
  }

  return (
    <main style={{ fontFamily: 'system-ui', padding: '3rem 2rem', maxWidth: 720, margin: '0 auto' }}>
      <h1>Butuh layanan kesehatan apa hari ini?</h1>
      <p style={{ color: '#555' }}>
        Cari berdasarkan poli/spesialisasi — kami tampilkan klinik terdekat yang tersedia.
      </p>

      <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.5rem', marginTop: '1.5rem' }}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Misal: Poli Gigi, Vaksinasi, Konsultasi Psikolog..."
          style={{ flex: 1, padding: '0.75rem', border: '1px solid #ccc', borderRadius: 6 }}
        />
        <button type="submit" style={{ padding: '0.75rem 1.5rem', borderRadius: 6 }}>
          Cari
        </button>
      </form>

      <div style={{ marginTop: '2rem' }}>
        <p style={{ fontWeight: 600 }}>Poli populer:</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          {MOCK_POLI_LIST.map((poli) => (
            <button
              key={poli}
              onClick={() => router.push(`/search?q=${encodeURIComponent(poli)}`)}
              style={{ padding: '0.5rem 1rem', borderRadius: 999, border: '1px solid #ddd', background: '#fafafa' }}
            >
              {poli}
            </button>
          ))}
        </div>
      </div>
    </main>
  );
}
