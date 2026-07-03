import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';

// Guard route — hanya pasien yang sudah login boleh akses.
// RBAC: portal ini KHUSUS aktor "Pasien" (lihat tech design doc §5) — akses
// PatientProfile milik sendiri saja. Staff klinik pakai apps/clinic-console, bukan ini.
export default function RequireAuth({ children }: { children: React.ReactElement }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
