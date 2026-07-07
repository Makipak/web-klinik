import { createContext, useContext, useState, ReactNode } from 'react';

// PLACEHOLDER auth context — belum wired ke JWT/API asli.
// TODO: ganti login() supaya panggil POST /auth/login,
// simpan access token di memory + refresh token di httpOnly cookie (jangan localStorage).
// Role mapping: admin | dokter | perawat | user (dari response API)

type AppRole = 'admin' | 'dokter' | 'perawat' | 'user';

interface AuthState {
  isAuthenticated: boolean;
  role: AppRole | null;
  username: string | null;
  loading: boolean;
  login: (email: string, password: string, role?: AppRole) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [role, setRole] = useState<AppRole | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [loading] = useState(false);

  function login(email: string, _password: string, r: AppRole = 'admin') {
    // TODO: replace dengan call API asli
    setIsAuthenticated(true);
    setRole(r);
    setUsername(email.split('@')[0]);
  }

  function logout() {
    setIsAuthenticated(false);
    setRole(null);
    setUsername(null);
  }

  return (
    <AuthContext.Provider value={{ isAuthenticated, role, username, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
