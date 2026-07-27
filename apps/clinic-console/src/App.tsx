import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import RequireAuth from './auth/RequireAuth';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import JadwalAntreanPage from './pages/JadwalAntreanPage';
import KonsultasiPage from './pages/KonsultasiPage';
import RekamMedisPage from './pages/RekamMedisPage';
import FarmasiPage from './pages/FarmasiPage';
import RegistrasiWalkInPage from './pages/RegistrasiWalkInPage';
import CheckInPage from './pages/CheckInPage';
import KasirPage from './pages/KasirPage';
import MasterTarifPage from './pages/MasterTarifPage';
import LanggananPage from './pages/LanggananPage';
import ProfilKlinikPage from './pages/ProfilKlinikPage';
import DokterJadwalPage from './pages/DokterJadwalPage';
import MasterRolePage from './pages/MasterRolePage';
import StaffPage from './pages/StaffPage';
import JadwalDokterPage from './pages/JadwalDokterPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            element={
              <RequireAuth>
                <Layout />
              </RequireAuth>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/jadwal-antrean" element={<JadwalAntreanPage />} />
            <Route path="/konsultasi" element={<KonsultasiPage />} />
            <Route path="/rekam-medis" element={<RekamMedisPage />} />
            <Route path="/farmasi" element={<FarmasiPage />} />
            <Route path="/registrasi-walkin" element={<RegistrasiWalkInPage />} />
            <Route path="/checkin" element={<CheckInPage />} />
            <Route path="/kasir" element={<KasirPage />} />
            <Route path="/master-tarif" element={<MasterTarifPage />} />
            <Route path="/langganan" element={<LanggananPage />} />
            <Route path="/profil-klinik" element={<ProfilKlinikPage />} />
            <Route path="/dokter" element={<DokterJadwalPage />} />
            <Route path="/master-role" element={<MasterRolePage />} />
            <Route path="/staff" element={<StaffPage />} />
            <Route path="/jadwal-dokter" element={<JadwalDokterPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
