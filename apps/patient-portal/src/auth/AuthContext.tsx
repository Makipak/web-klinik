import { createContext, useContext, useState, ReactNode } from 'react';

// PLACEHOLDER auth context — belum wired ke JWT/API asli.
// TODO: ganti `login()` supaya benar-benar panggil POST /auth/login,
// simpan access token di memory + refresh token di httpOnly cookie (jangan localStorage
// untuk token, rawan XSS), lalu isi `patientProfileId` dari response.

interface AuthState {
  isAuthenticated: boolean;
  patientName: string | null;
  login: (email: string, password: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [patientName, setPatientName] = useState<string | null>(null);

  function login(email: string, _password: string) {
    // TODO: replace dengan call API asli
    setIsAuthenticated(true);
    setPatientName(email.split('@')[0]);
  }

  function logout() {
    setIsAuthenticated(false);
    setPatientName(null);
  }

  return (
    <AuthContext.Provider value={{ isAuthenticated, patientName, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
