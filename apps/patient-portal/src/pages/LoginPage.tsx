import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock, ArrowRight, Stethoscope } from 'lucide-react';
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
    <main className="smk-login-shell" style={{ fontFamily: FONT_BODY }}>
      <style>{`
        * { box-sizing: border-box; }
        html, body { margin: 0; padding: 0; }

        .smk-login-shell {
          display: flex;
          width: 100%;
          min-height: 100dvh;
          margin: 0;
          padding: 0;
          overflow: hidden;
        }

        .smk-login-hero,
        .smk-login-form-panel {
          flex: 0 0 50%;
          width: 50%;
          min-height: 100dvh;
        }

        .smk-login-hero {
          position: relative;
          overflow: hidden;
          margin: 0;
          padding: 0;
        }

        .smk-login-hero img {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: center;
          display: block;
        }

        .smk-login-hero-overlay {
          position: absolute;
          inset: 0;
          background: linear-gradient(180deg, rgba(15,64,74,0.88) 0%, rgba(19,93,102,0.80) 45%, rgba(12,52,60,0.92) 100%);
        }

        .smk-login-hero-content {
          position: relative;
          z-index: 1;
          height: 100%;
          min-height: 100dvh;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          padding: 3rem;
        }

        .smk-login-form-panel {
          display: flex;
          align-items: center;
          justify-content: center;
          background: #FFFFFF;
          padding: 2rem;
        }

        @media (max-width: 1024px) {
          .smk-login-hero-content {
            padding: 2.25rem;
          }
          .smk-login-form-panel {
            padding: 1.75rem;
          }
        }

        /* Below tablet width: hide the photo entirely, form takes the full screen */
        @media (max-width: 768px) {
          .smk-login-hero {
            display: none;
          }
          .smk-login-form-panel {
            flex: 1 1 100%;
            width: 100%;
            padding: 1.5rem;
          }
        }

        @media (max-width: 400px) {
          .smk-login-form-panel {
            padding: 1.25rem;
          }
        }
      `}</style>

      {/* Left panel — brand / hero (hidden on mobile) */}
      <div className="smk-login-hero">
        <img src={heroImage} alt="" />
        <div className="smk-login-hero-overlay" />
        <div className="smk-login-hero-content">
          <div
            style={{
              position: 'relative',
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              gap: '0.6rem',
              margin: 0,
              padding: 0,
            }}
          >
            <img
              src="/images/Logo.png"
              alt="SIM Klinik"
              style={{
                position: 'static',
                display: 'block',
                height: 34,
                width: 34,
                minWidth: 34,
                maxWidth: 34,
                objectFit: 'contain',
                flexShrink: 0,
                margin: 0,
                top: 'auto',
                left: 'auto',
                filter: 'brightness(0) invert(1)',
              }}
            />
            <span
              style={{
                display: 'block',
                fontFamily: FONT_DISPLAY,
                fontWeight: 700,
                fontSize: '1.0625rem',
                lineHeight: 1,
                color: '#fff',
                margin: 0,
              }}
            >
              SIM Klinik
            </span>
          </div>

          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.35rem 0.75rem',
                borderRadius: 999,
                border: '1px solid rgba(255,255,255,0.35)',
                color: 'rgba(255,255,255,0.9)',
                fontSize: '0.75rem',
                fontWeight: 600,
                letterSpacing: '0.04em',
                marginBottom: '1.25rem',
              }}
            >
              <Stethoscope size={14} />
              PORTAL PASIEN
            </div>
            <h1
              style={{
                fontFamily: FONT_DISPLAY,
                fontWeight: 700,
                fontSize: 'clamp(2.25rem, 4vw, 3rem)',
                lineHeight: 1.08,
                color: '#fff',
                margin: '0 0 1rem',
                letterSpacing: '-0.01em',
              }}
            >
              Kesehatan Anda,
              <br />
              satu langkah lebih dekat.
            </h1>
            <p style={{ color: 'rgba(255,255,255,0.82)', fontSize: '0.95rem', lineHeight: 1.6, maxWidth: 360, margin: 0 }}>
              Pantau jadwal booking, riwayat kunjungan, dan invoice Anda kapan saja, di mana saja.
            </p>
          </div>
        </div>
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
                placeholder="nama@email.com"
                style={inputStyle}
              />
            </label>
            <label style={labelStyle}>
              <span style={labelTextStyle}>
                <Lock size={15} color={MUTED} />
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

            <button type="submit" disabled={submitting} style={{ ...buttonStyle, opacity: submitting ? 0.7 : 1 }}>
              {submitting ? 'Memproses...' : 'Masuk'}
              {!submitting && <ArrowRight size={16} />}
            </button>
          </form>

          <p style={{ fontSize: '0.875rem', color: MUTED, margin: '2rem 0 0' }}>
            Belum punya akun?{' '}
            <Link to="/register" style={{ fontWeight: 600, color: ACCENT, textDecoration: 'none' }}>
              Daftar di sini
            </Link>
          </p>
        </div>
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