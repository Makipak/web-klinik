import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { ACCENT, FONT_BODY, FONT_DISPLAY, INK, MUTED } from '../theme';

// Situs utama (marketing/direktori publik) — app terpisah, port 3000. Belum ada SSO lintas
// app (lihat CLAUDE.md), jadi ini cuma navigasi biasa, bukan pertukaran sesi.
const PUBLIC_SITE_URL = import.meta.env.VITE_PUBLIC_SITE_URL ?? 'http://localhost:3000';

export default function Layout() {
  const { patientName, patientNumber, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div style={{ fontFamily: FONT_BODY, color: INK, minHeight: '100vh' }}>
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: 80,
          padding: '0 2rem',
          borderBottom: '1px solid #E5E9E7',
          fontFamily: FONT_DISPLAY,
        }}
      >
        <Link to="/dashboard" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', textDecoration: 'none' }}>
          <img src="/images/Logo.png" alt="SIM Klinik" style={{ height: 40, width: 'auto', objectFit: 'contain' }} />
          <span style={{ fontSize: '1.125rem', fontWeight: 700, letterSpacing: '-0.01em', color: INK }}>
            SIM Klinik <span style={{ fontWeight: 500, color: MUTED }}>— Portal Pasien</span>
          </span>
        </Link>
        <nav style={{ display: 'flex', gap: '1.5rem', alignItems: 'center', fontSize: '0.9375rem' }}>
          <Link to="/dashboard" style={navLinkStyle}>Dashboard</Link>
          <Link to="/booking" style={navLinkStyle}>Booking</Link>
          <Link to="/riwayat" style={navLinkStyle}>Riwayat Kunjungan</Link>
          <Link to="/invoice" style={navLinkStyle}>Invoice</Link>
          <Link to="/profil" style={navLinkStyle}>Profil</Link>
          <a href={PUBLIC_SITE_URL} style={{ ...navLinkStyle, color: MUTED }}>Situs Utama</a>
          <span style={{ color: MUTED }}>
            Halo, {patientName}
            {patientNumber && (
              <span style={patientNumberBadgeStyle} title="Nomor Pasien">
                No. Pasien {patientNumber}
              </span>
            )}
          </span>
          <button onClick={handleLogout} style={logoutButtonStyle}>
            Keluar
          </button>
        </nav>
      </header>
      <div style={{ padding: '2rem', maxWidth: 1180, margin: '0 auto' }}>
        <Outlet />
      </div>
    </div>
  );
}

const navLinkStyle: React.CSSProperties = { color: INK, textDecoration: 'none', fontWeight: 500 };

const patientNumberBadgeStyle: React.CSSProperties = {
  marginLeft: '0.5rem',
  padding: '0.2rem 0.6rem',
  borderRadius: 999,
  background: '#F1F5F3',
  color: ACCENT,
  fontWeight: 700,
  fontSize: '0.8125rem',
  letterSpacing: '0.02em',
};

const logoutButtonStyle: React.CSSProperties = {
  padding: '0.5rem 1rem',
  borderRadius: 8,
  border: `1px solid ${ACCENT}`,
  color: ACCENT,
  background: 'transparent',
  fontWeight: 600,
  fontFamily: FONT_BODY,
  cursor: 'pointer',
};
