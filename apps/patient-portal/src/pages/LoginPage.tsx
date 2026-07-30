import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock, ArrowRight, Stethoscope, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { ACCENT, BORDER, FONT_BODY, FONT_DISPLAY, INK, MUTED } from '../theme';
// Ganti path & nama file ini sesuai foto yang ada di folder assets kamu
import heroImage from '../../src/assets/images/login-hero.jpg';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
      <div
        style={{
          width: '100%',
          maxWidth: 400,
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

      {/* Right panel — form (only thing shown on mobile) */}
      <div className="smk-login-form-panel">
        <div style={{ width: '100%', maxWidth: 380 }}>
          <span
            style={{
              display: 'block',
              fontSize: '0.75rem',
              fontWeight: 700,
              letterSpacing: '0.12em',
              color: ACCENT,
              marginBottom: '0.6rem',
            }}
          >
            MASUK
          </span>
          <h2 style={{ fontFamily: FONT_DISPLAY, fontSize: '1.75rem', fontWeight: 700, color: INK, margin: '0 0 0.5rem' }}>
            Selamat datang kembali
          </h2>
          <p style={{ color: MUTED, fontSize: '0.9rem', margin: '0 0 2rem', lineHeight: 1.6 }}>
            Masuk untuk mengelola booking, riwayat kunjungan, dan invoice kamu.
          </p>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <label style={labelStyle}>
              <span style={labelTextStyle}>
                <Mail size={15} color={MUTED} />
                Email
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="Email"
                style={inputStyle}
              />
            </label>
            <label style={labelStyle}>
              <span style={labelTextStyle}>
                <Lock size={15} color={MUTED} />
                Kata sandi
              </span>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  style={{ ...inputStyle, width: '100%', paddingRight: '2rem' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  style={{
                    position: 'absolute',
                    right: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'none',
                    border: 'none',
                    padding: '0.25rem',
                    cursor: 'pointer',
                    color: MUTED,
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            {error && (
              <p style={{ fontSize: '0.875rem', margin: 0, borderRadius: 8, padding: '0.6rem 0.75rem', background: '#FEF2F2', color: '#B91C1C' }}>
                {error}
              </p>
            )}

            <button type="submit" disabled={submitting} style={{ ...buttonStyle, opacity: submitting ? 0.7 : 1 }}>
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
      </div>
    </main>
  );
}

const labelStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '0.45rem',
  fontSize: '0.8125rem',
  fontWeight: 600,
  color: INK,
};

const labelTextStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '0.4rem',
};

const inputStyle: React.CSSProperties = {
  padding: '0.7rem 0',
  border: 'none',
  borderBottom: `1.5px solid ${BORDER}`,
  borderRadius: 0,
  fontSize: '0.9375rem',
  fontFamily: FONT_BODY,
  background: 'transparent',
  outline: 'none',
};

const buttonStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '0.5rem',
  padding: '0.8rem',
  borderRadius: 8,
  border: 'none',
  background: ACCENT,
  color: '#fff',
  fontWeight: 600,
  fontSize: '0.9375rem',
  fontFamily: FONT_BODY,
  cursor: 'pointer',
  marginTop: '0.5rem',
  transition: 'opacity 0.15s ease',
};