import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export default function Layout() {
  const { isAuthenticated, patientName, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div style={{ fontFamily: 'system-ui' }}>
      <nav
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '1rem 2rem',
          borderBottom: '1px solid #e5e7eb',
        }}
      >
        <Link to="/dashboard" style={{ fontWeight: 700, textDecoration: 'none', color: '#111' }}>
          SIM-Klinik — Portal Pasien
        </Link>
        {isAuthenticated && (
          <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'center' }}>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/booking">Booking</Link>
            <Link to="/riwayat">Riwayat Kunjungan</Link>
            <Link to="/invoice">Invoice</Link>
            <Link to="/profil">Profil</Link>
            <span style={{ color: '#888' }}>Halo, {patientName}</span>
            <button onClick={handleLogout}>Keluar</button>
          </div>
        )}
      </nav>
      <div style={{ padding: '2rem' }}>
        <Outlet />
      </div>
    </div>
  );
}
