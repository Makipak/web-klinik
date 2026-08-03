import { createContext, useContext, useState, ReactNode } from 'react';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

// Access token disimpan di memory saja (BUKAN localStorage) untuk mengurangi risiko XSS.
// Konsekuensinya: refresh halaman browser akan logout — belum ada silent-refresh via refresh token.

interface LoginResponse {
  accessToken: string;
  user: {
    email: string;
    phone: string | null;
    patientProfile: { id: string; fullName: string; patientNumber: string } | null;
  };
}

interface RegisterPayload {
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  password: string;
}

interface AuthState {
  isAuthenticated: boolean;
  patientName: string | null;
  patientProfileId: string | null;
  patientPhone: string | null;
  patientNumber: string | null;
  accessToken: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [patientName, setPatientName] = useState<string | null>(null);
  const [patientProfileId, setPatientProfileId] = useState<string | null>(null);
  const [patientPhone, setPatientPhone] = useState<string | null>(null);
  const [patientNumber, setPatientNumber] = useState<string | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);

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
    setAccessToken(token);
    setPatientName(user.patientProfile?.fullName ?? user.email);
    setPatientProfileId(user.patientProfile?.id ?? null);
    setPatientPhone(user.phone);
    setPatientNumber(user.patientProfile?.patientNumber ?? null);
    setIsAuthenticated(true);
  }

  async function register(payload: RegisterPayload) {
    const res = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const message = Array.isArray(data?.message) ? data.message.join(', ') : data?.message;
      throw new Error(message ?? 'Gagal mendaftar');
    }
  }

  function logout() {
    setIsAuthenticated(false);
    setPatientName(null);
    setPatientProfileId(null);
    setPatientPhone(null);
    setPatientNumber(null);
    setAccessToken(null);
  }

  return (
    <AuthContext.Provider
      value={{ isAuthenticated, patientName, patientProfileId, patientPhone, patientNumber, accessToken, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
