import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Phone, Calendar, Lock, ArrowRight, Stethoscope, Check, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { ACCENT, BORDER, FONT_BODY, FONT_DISPLAY, INK, MUTED } from '../theme';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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

  if (success) {
    return (
      <main style={mainStyle}>
        <div style={{ ...cardStyle, textAlign: 'center' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 56,
              height: 56,
              borderRadius: '50%',
              background: '#EAF7F1',
              color: '#0E9C93',
              fontSize: '1.5rem',
              margin: '0 auto 1.25rem',
            }}
          >
            ✓
          </div>
          <h1 style={{ fontFamily: FONT_DISPLAY, fontSize: '1.375rem', fontWeight: 700, color: INK, margin: '0 0 0.6rem' }}>
            Registrasi berhasil
          </h1>
          <p style={{ color: MUTED, fontSize: '0.9rem', margin: '0 0 1.75rem', lineHeight: 1.6 }}>
            Akun kamu sudah dibuat. Silakan masuk untuk mulai booking dan lihat riwayat kunjungan.
          </p>
          <button type="button" onClick={() => navigate('/login')} style={buttonStyle}>
            Masuk sekarang
          </button>
        </div>
      </main>
    );
  }

  return (
    <main style={mainStyle}>
      <div style={cardStyle}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', justifyContent: 'center', marginBottom: '1.75rem' }}>
          <img src="/images/Logo.png" alt="SIM Klinik" style={{ height: 36, width: 'auto', objectFit: 'contain' }} />
          <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: '1.125rem', color: INK }}>SIM Klinik</span>
        </div>

        <h1 style={{ fontFamily: FONT_DISPLAY, fontSize: '1.375rem', fontWeight: 700, color: INK, margin: '0 0 0.4rem', textAlign: 'center' }}>
          Buat akun baru
        </h1>
        <p style={{ color: MUTED, fontSize: '0.9rem', margin: '0 0 1.75rem', textAlign: 'center' }}>
          Lengkapi data di bawah untuk mendaftar sebagai pasien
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
                    placeholder="Email"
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
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={8}
                      placeholder="Minimal 8 karakter"
                      style={{ ...inputStyle, paddingRight: '2rem' }}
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
                  {submitting ? 'Memproses...' : 'Daftar'}
                </button>
              </form>

        <p style={{ fontSize: '0.875rem', textAlign: 'center', color: MUTED, margin: '1.5rem 0 0' }}>
          Sudah punya akun?{' '}
          <Link to="/login" style={{ fontWeight: 600, color: ACCENT, textDecoration: 'none' }}>
            Masuk di sini
          </Link>
        </p>
      </div>
    </main>
  );
}

const mainStyle: React.CSSProperties = {
  minHeight: '100vh',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  background: '#F3F8FB',
  fontFamily: FONT_BODY,
  padding: '1.5rem',
};

const cardStyle: React.CSSProperties = {
  width: '100%',
  maxWidth: 400,
  background: '#fff',
  border: `1px solid ${BORDER}`,
  borderRadius: 16,
  padding: '2.5rem',
  boxShadow: '0 16px 40px -16px rgba(22,48,43,0.18)',
};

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