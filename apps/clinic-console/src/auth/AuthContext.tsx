import { createContext, useContext, useState, ReactNode } from 'react';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

// Access token disimpan di memory saja (BUKAN localStorage) untuk mengurangi risiko XSS —
// pola sama seperti apps/patient-portal/src/auth/AuthContext.tsx. Konsekuensinya: refresh
// halaman browser akan logout, belum ada silent-refresh via refresh token.

export type AppRole = 'admin' | 'dokter' | 'perawat' | 'clinic-admin';

// PENTING: dipetakan dari `staffProfile.roleKind` (RoleKind enum di backend), BUKAN dari
// `staffProfile.role` (nama Role — bebas per klinik, lihat catatan RoleKind di schema.prisma).
// Sempat salah asumsi nama Role klinik manapun bakal persis "DOCTOR"/"NURSE"/"ADMIN"/
// "CLINIC_ADMIN" — itu cuma kebetulan benar buat data seed demo; klinik yang daftar sendiri
// bisa kasih nama Role apa saja ("Doktor", "Kasir Depan", dst), jadi personalisasi
// dashboard/sidebar HARUS lewat field yang independen dari nama bebas itu.
const ROLE_KIND_TO_APP_ROLE: Record<string, AppRole> = {
  DOCTOR: 'dokter',
  FARMASI_KASIR: 'perawat',
  ADMIN: 'admin',
  CLINIC_ADMIN: 'clinic-admin',
  // CUSTOM: sengaja tidak dipetakan — role tetap null, staff dengan Role "kind" CUSTOM lihat
  // nav yang tidak dibatasi per-role (cuma tunduk ke requiredPermission) + dashboard KPI umum.
};

interface LoginResponse {
  accessToken: string;
  user: {
    email: string;
    staffProfile: {
      id: string;
      tenantId: string;
      role: string;
      roleKind: string;
      permissions: string[];
      isSuperAdminTenant: boolean;
    } | null;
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
  /// true kalau staff ini punya permission tersebut, ATAU isSuperAdminTenant (bypass semua
  /// permission check DI TENANT-nya sendiri — lihat PermissionsGuard di backend, apps/api/src/auth/guards/permissions.guard.ts).
  /// Ini gating di level UI (sembunyikan menu/tombol) — otorisasi sesungguhnya tetap ditegakkan server.
  hasPermission: (permission: string) => boolean;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [role, setRole] = useState<AppRole | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [isSuperAdminTenant, setIsSuperAdminTenant] = useState(false);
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
    setRole(ROLE_KIND_TO_APP_ROLE[user.staffProfile.roleKind] ?? null);
    setUsername(user.email.split('@')[0]);
    setPermissions(user.staffProfile.permissions);
    setIsSuperAdminTenant(user.staffProfile.isSuperAdminTenant);
    setIsAuthenticated(true);
  }

  function logout() {
    setIsAuthenticated(false);
    setRole(null);
    setUsername(null);
    setAccessToken(null);
    setPermissions([]);
    setIsSuperAdminTenant(false);
  }

  function hasPermission(permission: string) {
    return isSuperAdminTenant || permissions.includes(permission);
  }

  return (
    <AuthContext.Provider value={{ isAuthenticated, role, username, accessToken, loading, login, logout, hasPermission }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
