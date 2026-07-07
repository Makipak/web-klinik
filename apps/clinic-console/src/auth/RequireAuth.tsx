import { Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';

/**
 * Bungkus semua route di clinic-console dengan komponen ini.
 * - Belum login (isAuthenticated false) -> redirect ke /login
 * - Sudah login                         -> tampilkan halaman yang dimaksud
 */
export default function RequireAuth({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  return <>{children}</>;
}
