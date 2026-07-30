import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHospitalUser } from '@fortawesome/free-solid-svg-icons';
import { useAuth } from '../auth/AuthContext';
import heroImage from '../../src/assets/images/login-hero.jpg';
import logoImage from '../../src/assets/images/logo.png';

const ACCENT = '#0D47A1';
const ACCENT_DARK = '#1866d4';
const INK = '#16302B';
const MUTED = '#6B7873';
const BORDER = '#E5E7EB';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal masuk');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="smk-console-shell">
      <style>{`
        * { box-sizing: border-box; }
        html, body { margin: 0; padding: 0; }

        .smk-console-shell {
          display: flex;
          width: 100%;
          min-height: 100dvh;
          margin: 0;
          padding: 0;
          overflow: hidden;
          font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
        }

        .smk-console-side,
        .smk-console-form {
          flex: 0 0 50%;
          width: 50%;
          min-height: 100dvh;
        }

        .smk-console-side {
          position: relative;
          overflow: hidden;
          margin: 0;
          padding: 0;
        }

        .smk-console-side img.smk-hero-photo {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: center;
          display: block;
        }
        .smk-console-overlay {
          position: absolute;
          inset: 0;
          background: linear-gradient(
            180deg,
            rgba(22, 92, 150, 0.88) 0%,
            rgba(28, 115, 185, 0.72) 45%,
            rgba(20, 101, 171, 0.92) 100%
          );
        }

        .smk-console-side-content {
          position: relative;
          z-index: 1;
          height: 100%;
          min-height: 100dvh;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          padding: 3rem;
        }

        .smk-console-input {
          width: 100%;
          border: 1px solid ${BORDER};
          border-radius: 10px;
          padding: 0.65rem 0.85rem;
          font-size: 0.875rem;
          outline: none;
          transition: border-color 0.15s ease, box-shadow 0.15s ease;
        }

        .smk-console-input:focus {
          border-color: ${ACCENT};
          box-shadow: 0 0 0 3px rgba(13,71,161,0.15);
        }

        @media (max-width: 1024px) {
          .smk-console-side-content { padding: 2.25rem; }
          .smk-console-form { padding: 1.75rem !important; }
        }

        @media (max-width: 768px) {
          .smk-console-side { display: none; }
          .smk-console-form {
            flex: 1 1 100%;
            width: 100%;
          }
        }
      `}</style>

      {/* Left panel — admin console branding, with photo */}
      <div className="smk-console-side">
        <img className="smk-hero-photo" src={heroImage} alt="" />
        <div className="smk-console-overlay" />
        <div className="smk-console-side-content">
          <div
            style={{
              position: 'relative',
              zIndex: 1,
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              gap: '0.6rem',
              margin: 0,
              padding: 0,
            }}
          >
            <img
              src={logoImage}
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
            <span style={{ fontWeight: 700, fontSize: '1.0625rem', color: '#fff', lineHeight: 1, margin: 0 }}>
              SIM Klinik <span style={{ fontWeight: 500, color: 'rgba(255,255,255,0.65)' }}>· Konsol</span>
            </span>
          </div>

          <div style={{ position: 'relative', zIndex: 1 }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.35rem 0.75rem',
                borderRadius: 999,
                border: '1px solid rgba(255,255,255,0.3)',
                color: 'rgba(255,255,255,0.9)',
                fontSize: '0.75rem',
                fontWeight: 600,
                letterSpacing: '0.04em',
                marginBottom: '1.25rem',
              }}
            >
              <FontAwesomeIcon icon={faHospitalUser}  style={{ fontSize: 14 }} />
              AKSES STAF
            </div>
            <h1
              style={{
                fontWeight: 700,
                fontSize: 'clamp(2rem, 3.6vw, 2.75rem)',
                lineHeight: 1.1,
                color: '#fff',
                margin: '0 0 1rem',
                letterSpacing: '-0.01em',
              }}
            >
              Kelola operasional
              <br />
              klinik dari satu tempat.
            </h1>
            <p style={{ color: 'rgba(255,255,255,0.78)', fontSize: '0.9375rem', lineHeight: 1.6, maxWidth: 380, margin: 0 }}>
              Jadwal, rekam medis, dan data pasien dalam satu konsol yang sama untuk seluruh tim.
            </p>
          </div>

          <p style={{ position: 'relative', zIndex: 1, color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', margin: 0 }}>
            Khusus untuk staf & administrator klinik yang terdaftar.
          </p>
        </div>
      </div>

      {/* Right panel — login form */}
      <div className="smk-console-form" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff', padding: '2rem' }}>
        <div style={{ width: '100%', maxWidth: 360 }}>
          <span style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.12em', color: ACCENT, marginBottom: '0.6rem' }}>
            MASUK KONSOL
          </span>
          <h2 style={{ fontWeight: 700, fontSize: '1.625rem', color: INK, margin: '0 0 0.5rem' }}>
            Masuk ke akun Anda
          </h2>
          <p style={{ color: MUTED, fontSize: '0.875rem', margin: '0 0 1.75rem', lineHeight: 1.6 }}>
            Silakan login untuk melanjutkan ke konsol klinik.
          </p>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8125rem', fontWeight: 600, color: INK }}>
                <Mail size={15} color={MUTED} />
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                className="smk-console-input"
                style={{ marginTop: '0.5rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8125rem', fontWeight: 600, color: INK }}>
                <Lock size={15} color={MUTED} />
                Password
              </label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center', marginTop: '0.5rem' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="smk-console-input"
                  style={{ paddingRight: '2.25rem' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  style={{
                    position: 'absolute',
                    right: '0.65rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    cursor: 'pointer',
                    color: MUTED,
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {errorMsg && (
              <p style={{ fontSize: '0.875rem', margin: 0, borderRadius: 8, padding: '0.6rem 0.75rem', background: '#FEF2F2', color: '#B91C1C' }}>
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                width: '100%',
                padding: '0.75rem',
                borderRadius: 10,
                border: 'none',
                background: ACCENT_DARK,
                color: '#fff',
                fontWeight: 600,
                fontSize: '0.9375rem',
                cursor: 'pointer',
                opacity: loading ? 0.65 : 1,
                transition: 'opacity 0.15s ease',
              }}
            >
              {loading ? 'Memproses...' : 'Masuk'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}