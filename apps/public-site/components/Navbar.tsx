import Link from 'next/link';

// Navbar untuk aktor "Umum" (belum login) — lihat tech design doc §5 RBAC.
export default function Navbar() {
  return (
    <nav
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '1rem 2rem',
        borderBottom: '1px solid #e5e7eb',
        fontFamily: 'system-ui',
      }}
    >
      <Link href="/" style={{ fontWeight: 700, textDecoration: 'none', color: '#111' }}>
        SIM-Klinik
      </Link>
      <div style={{ display: 'flex', gap: '1.25rem' }}>
        <Link href="/search">Cari Poli / Klinik</Link>
        <Link href="/login">Masuk</Link>
        <Link href="/register">Daftar</Link>
      </div>
    </nav>
  );
}
