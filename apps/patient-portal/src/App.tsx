import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import RequireAuth from './auth/RequireAuth';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import BookingPage from './pages/BookingPage';
import RiwayatPage from './pages/RiwayatPage';
import InvoicePage from './pages/InvoicePage';
import ProfilPage from './pages/ProfilPage';

// RBAC: seluruh route di bawah Layout (kecuali /login) khusus aktor "Pasien" (sudah login).
// Staff klinik (Dokter/Perawat/Administrasi/ClinicAdmin) pakai apps/clinic-console, bukan app ini.
export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            element={
              <RequireAuth>
                <Layout />
              </RequireAuth>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/booking" element={<BookingPage />} />
            <Route path="/riwayat" element={<RiwayatPage />} />
            <Route path="/invoice" element={<InvoicePage />} />
            <Route path="/profil" element={<ProfilPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
