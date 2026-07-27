import { createContext, useContext, useState, ReactNode } from 'react';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

// Access token disimpan di memory saja (BUKAN localStorage) — pola sama seperti
// apps/clinic-console & apps/patient-portal. Refresh halaman = logout, belum ada
// silent-refresh via refresh token.

interface LoginResponse {
  accessToken: string;
  user: {
    email: string;
    platformAdmin: { id: string; fullName: string } | null;
  };
}

interface AuthState {
  isAuthenticated: boolean;
  fullName: string | null;
  accessToken: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [fullName, setFullName] = useState<string | null>(null);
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
    if (!user.platformAdmin) {
      throw new Error('Akun ini bukan akun Platform Admin');
    }

    setAccessToken(token);
    setFullName(user.platformAdmin.fullName);
    setIsAuthenticated(true);
  }

  function logout() {
    setIsAuthenticated(false);
    setFullName(null);
    setAccessToken(null);
  }

  return (
    <AuthContext.Provider value={{ isAuthenticated, fullName, accessToken, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
