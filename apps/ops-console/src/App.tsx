import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import RequireAuth from './auth/RequireAuth';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import ClinicsPage from './pages/ClinicsPage';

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
            <Route path="/clinics" element={<ClinicsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/clinics" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
