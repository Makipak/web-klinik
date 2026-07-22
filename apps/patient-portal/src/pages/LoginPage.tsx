import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock, LogIn, ArrowLeft } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { ACCENT, BORDER, FONT_BODY, FONT_DISPLAY, INK, MUTED } from '../theme';

// Situs utama (marketing/direktori publik) — app terpisah, port 3000. Belum ada SSO lintas
// app (lihat CLAUDE.md), jadi ini cuma navigasi biasa, bukan pertukaran sesi.
const PUBLIC_SITE_URL = import.meta.env.VITE_PUBLIC_SITE_URL ?? 'http://localhost:3000';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      const redirectTo = (location.state as { from?: Location })?.from?.pathname ?? '/dashboard';
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk');
      setSubmitting(false);
    }
  }

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#F3F8FB',
        fontFamily: FONT_BODY,
        padding: '1.5rem',
      }}
    >
      <div style={{ width: '100%', maxWidth: 400 }}>
        <a
          href={PUBLIC_SITE_URL}
          style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.875rem', color: MUTED, textDecoration: 'none', marginBottom: '1rem' }}
        >
          <ArrowLeft size={15} />
          Kembali ke Beranda SIM Klinik
        </a>
        <div
          style={{
            background: '#fff',
            border: `1px solid ${BORDER}`,
            borderRadius: 16,
            padding: '2.5rem',
            boxShadow: '0 16px 40px -16px rgba(22,48,43,0.18)',
          }}
        >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', justifyContent: 'center', marginBottom: '1.75rem' }}>
          <img src="/images/Logo.png" alt="SIM Klinik" style={{ height: 36, width: 'auto', objectFit: 'contain' }} />
          <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: '1.125rem', color: INK }}>SIM Klinik</span>
        </div>

        <h1 style={{ fontFamily: FONT_DISPLAY, fontSize: '1.375rem', fontWeight: 700, color: INK, margin: '0 0 0.4rem', textAlign: 'center' }}>
          Masuk ke akun Anda
        </h1>
        <p style={{ color: MUTED, fontSize: '0.9rem', margin: '0 0 1.75rem', textAlign: 'center' }}>
          Kelola booking, riwayat kunjungan, dan invoice kamu di sini.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <label style={labelStyle}>
            <span style={labelTextStyle}>
              <Mail size={15} />
              Email
            </span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="nama@email.com"
              style={inputStyle}
            />
          </label>
          <label style={labelStyle}>
            <span style={labelTextStyle}>
              <Lock size={15} />
              Kata sandi
            </span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="••••••••"
              style={inputStyle}
            />
          </label>

          {error && (
            <p style={{ fontSize: '0.875rem', margin: 0, borderRadius: 8, padding: '0.6rem 0.75rem', background: '#FEF2F2', color: '#B91C1C' }}>
              {error}
            </p>
          )}

          <button type="submit" disabled={submitting} style={buttonStyle}>
            <LogIn size={16} />
            {submitting ? 'Memproses...' : 'Masuk'}
          </button>
        </form>

        <p style={{ fontSize: '0.875rem', textAlign: 'center', color: MUTED, margin: '1.5rem 0 0' }}>
          Belum punya akun?{' '}
          <Link to="/register" style={{ fontWeight: 600, color: ACCENT, textDecoration: 'none' }}>
            Daftar di sini
          </Link>
        </p>
        </div>
      </div>
    </main>
  );
}

const labelStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '0.4rem',
  fontSize: '0.875rem',
  fontWeight: 600,
  color: INK,
};

const labelTextStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '0.4rem',
};

const inputStyle: React.CSSProperties = {
  padding: '0.65rem 0.75rem',
  border: `1px solid ${BORDER}`,
  borderRadius: 8,
  fontSize: '0.9375rem',
  fontFamily: FONT_BODY,
};

const buttonStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '0.5rem',
  padding: '0.75rem',
  borderRadius: 8,
  border: 'none',
  background: ACCENT,
  color: '#fff',
  fontWeight: 600,
  fontSize: '0.9375rem',
  fontFamily: FONT_BODY,
  cursor: 'pointer',
  marginTop: '0.25rem',
};
