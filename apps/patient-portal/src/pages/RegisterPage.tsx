import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Phone, Calendar, Lock, ArrowRight, Stethoscope, Check } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { ACCENT, BORDER, FONT_BODY, FONT_DISPLAY, INK, MUTED } from '../theme';
// Ganti path & nama file ini sesuai foto yang ada di folder assets kamu
import heroImage from '../../src/assets/images/register-hero.jpg';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError('Password minimal 8 karakter');
      return;
    }

    setSubmitting(true);
    try {
      await register({ fullName, email, phone, dateOfBirth, password });
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mendaftar');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="smk-register-shell" style={{ fontFamily: FONT_BODY }}>
      <style>{`
        * { box-sizing: border-box; }
        html, body { margin: 0; padding: 0; }

        .smk-register-shell {
          display: flex;
          width: 100%;
          min-height: 100dvh;
          margin: 0;
          padding: 0;
          overflow: hidden;
        }

        .smk-register-hero,
        .smk-register-form-panel {
          flex: 0 0 50%;
          width: 50%;
          min-height: 100dvh;
        }

        .smk-register-hero {
          position: relative;
          overflow: hidden;
          margin: 0;
          padding: 0;
        }

        .smk-register-hero img {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: center;
          display: block;
        }

        .smk-register-hero-overlay {
          position: absolute;
          inset: 0;
          background: linear-gradient(180deg, rgba(15,64,74,0.88) 0%, rgba(19,93,102,0.80) 45%, rgba(12,52,60,0.92) 100%);
        }

        .smk-register-hero-content {
          position: relative;
          z-index: 1;
          height: 100%;
          min-height: 100dvh;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          padding: 3rem;
        }

        .smk-register-form-panel {
          display: flex;
          align-items: center;
          justify-content: center;
          background: #FFFFFF;
          padding: 2rem;
          overflow-y: auto;
        }

        @media (max-width: 1024px) {
          .smk-register-hero-content {
            padding: 2.25rem;
          }
          .smk-register-form-panel {
            padding: 1.75rem;
          }
        }

        /* Below tablet width: hide the photo entirely, form takes the full screen */
        @media (max-width: 768px) {
          .smk-register-hero {
            display: none;
          }
          .smk-register-form-panel {
            flex: 1 1 100%;
            width: 100%;
            padding: 1.5rem;
          }
        }

        @media (max-width: 400px) {
          .smk-register-form-panel {
            padding: 1.25rem;
          }
        }
      `}</style>

      {/* Left panel — brand / hero (hidden on mobile) */}
      <div className="smk-register-hero">
        <img src={heroImage} alt="" />
        <div className="smk-register-hero-overlay" />
        <div className="smk-register-hero-content">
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
              Satu akun untuk
              <br />
              semua kebutuhan klinik.
            </h1>
            <p style={{ color: 'rgba(255,255,255,0.82)', fontSize: '0.95rem', lineHeight: 1.6, maxWidth: 360, margin: 0 }}>
              Daftar sekali, lalu booking jadwal, lihat riwayat kunjungan, dan invoice kapan saja.
            </p>
          </div>
        </div>
      </div>

      {/* Right panel — form (only thing shown on mobile) */}
      <div className="smk-register-form-panel">
        <div style={{ width: '100%', maxWidth: 400 }}>
          {success ? (
            <div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 52,
                  height: 52,
                  borderRadius: '50%',
                  background: '#EAF7F1',
                  color: '#0E9C93',
                  margin: '0 auto 1.25rem',
                }}
              >
                <Check size={24} strokeWidth={2.5} />
              </div>
              <h2 style={{ fontFamily: FONT_DISPLAY, fontSize: '1.75rem', fontWeight: 700, color: INK, margin: '0 0 0.5rem' }}>
                Registrasi berhasil
              </h2>
              <p style={{ color: MUTED, fontSize: '0.9rem', margin: '0 0 2rem', lineHeight: 1.6 }}>
                Akun kamu sudah dibuat. Silakan masuk untuk mulai booking dan lihat riwayat kunjungan.
              </p>
              <button type="button" onClick={() => navigate('/login')} style={buttonStyle}>
                Masuk sekarang
                <ArrowRight size={16} />
              </button>
            </div>
          ) : (
            <div>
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
                DAFTAR
              </span>
              <h2 style={{ fontFamily: FONT_DISPLAY, fontSize: '1.75rem', fontWeight: 700, color: INK, margin: '0 0 0.5rem' }}>
                Buat akun baru
              </h2>
              <p style={{ color: MUTED, fontSize: '0.9rem', margin: '0 0 2rem', lineHeight: 1.6 }}>
                Lengkapi data di bawah untuk mendaftar sebagai pasien.
              </p>

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
                <label style={labelStyle}>
                  <span style={labelTextStyle}>
                    <User size={15} color={MUTED} />
                    Nama lengkap
                  </span>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    placeholder="Nama sesuai KTP"
                    style={inputStyle}
                  />
                </label>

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

                <div style={{ display: 'flex', gap: '1rem' }}>
                  <label style={{ ...labelStyle, flex: 1 }}>
                    <span style={labelTextStyle}>
                      <Phone size={15} color={MUTED} />
                      No. HP
                    </span>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                      placeholder="08xxxxxxxxxx"
                      style={inputStyle}
                    />
                  </label>

                  <label style={{ ...labelStyle, flex: 1 }}>
                    <span style={labelTextStyle}>
                      <Calendar size={15} color={MUTED} />
                      Tgl lahir
                    </span>
                    <input
                      type="date"
                      value={dateOfBirth}
                      onChange={(e) => setDateOfBirth(e.target.value)}
                      required
                      style={inputStyle}
                    />
                  </label>
                </div>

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
                    minLength={8}
                    placeholder="Minimal 8 karakter"
                    style={inputStyle}
                  />
                </label>

                {error && (
                  <p style={{ fontSize: '0.875rem', margin: 0, borderRadius: 8, padding: '0.6rem 0.75rem', background: '#FEF2F2', color: '#B91C1C' }}>
                    {error}
                  </p>
                )}

                <button type="submit" disabled={submitting} style={{ ...buttonStyle, opacity: submitting ? 0.7 : 1 }}>
                  {submitting ? 'Memproses...' : 'Daftar'}
                  {!submitting && <ArrowRight size={16} />}
                </button>
              </form>

              <p style={{ fontSize: '0.875rem', color: MUTED, margin: '1.75rem 0 0' }}>
                Sudah punya akun?{' '}
                <Link to="/login" style={{ fontWeight: 600, color: ACCENT, textDecoration: 'none' }}>
                  Masuk di sini
                </Link>
              </p>
            </div>
          )}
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
  width: '100%',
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
  marginTop: '0.25rem',
  width: '100%',
  transition: 'opacity 0.15s ease',
};