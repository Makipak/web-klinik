import { createContext, useContext, useState, ReactNode } from 'react';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

// Access token disimpan di memory saja (BUKAN localStorage) untuk mengurangi risiko XSS —
// pola sama seperti apps/patient-portal/src/auth/AuthContext.tsx. Konsekuensinya: refresh
// halaman browser akan logout, belum ada silent-refresh via refresh token.

// StaffRole dari Prisma enum (apps/api/prisma/schema.prisma): DOCTOR | NURSE | ADMIN | CLINIC_ADMIN
type AppRole = 'admin' | 'dokter' | 'perawat' | 'clinic-admin';

const STAFF_ROLE_TO_APP_ROLE: Record<string, AppRole> = {
  DOCTOR: 'dokter',
  NURSE: 'perawat',
  ADMIN: 'admin',
  CLINIC_ADMIN: 'clinic-admin',
};

interface LoginResponse {
  accessToken: string;
  user: {
    email: string;
    staffProfile: { id: string; tenantId: string; role: string } | null;
  };
}

interface AuthState {
  isAuthenticated: boolean;
  role: AppRole | null;
  username: string | null;
  accessToken: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [role, setRole] = useState<AppRole | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [loading] = useState(false);

  async function login(email: string, password: string) {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const message = Array.isArray(data?.message) ? data.message.join(', ') : data?.message;
      throw new Error(message ?? 'Gagal masuk');
    }

    const { accessToken: token, user } = data as LoginResponse;
    if (!user.staffProfile) {
      throw new Error('Akun ini bukan akun staf klinik');
    }

    setAccessToken(token);
    setRole(STAFF_ROLE_TO_APP_ROLE[user.staffProfile.role] ?? null);
    setUsername(user.email.split('@')[0]);
    setIsAuthenticated(true);
  }

  function logout() {
    setIsAuthenticated(false);
    setRole(null);
    setUsername(null);
    setAccessToken(null);
  }

  return (
    <AuthContext.Provider value={{ isAuthenticated, role, username, accessToken, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
