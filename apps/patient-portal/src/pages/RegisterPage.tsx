import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Phone, Calendar, Lock, UserPlus, ArrowLeft } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { ACCENT, BORDER, FONT_BODY, FONT_DISPLAY, INK, MUTED } from '../theme';

// Situs utama (marketing/direktori publik) — app terpisah, port 3000. Belum ada SSO lintas
// app (lihat CLAUDE.md), jadi ini cuma navigasi biasa, bukan pertukaran sesi.
const PUBLIC_SITE_URL = import.meta.env.VITE_PUBLIC_SITE_URL ?? 'http://localhost:3000';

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

  if (success) {
    return (
      <main style={mainStyle}>
        <div style={{ ...cardStyle, textAlign: 'center' }}>
          <span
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
              marginBottom: '1.25rem',
            }}
          >
            ✓
          </span>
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
      <div style={{ width: '100%', maxWidth: 400 }}>
        <a
          href={PUBLIC_SITE_URL}
          style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.875rem', color: MUTED, textDecoration: 'none', marginBottom: '1rem' }}
        >
          <ArrowLeft size={15} />
          Kembali ke Beranda SIM Klinik
        </a>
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

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <label style={labelStyle}>
            <span style={labelTextStyle}>
              <User size={15} />
              Nama lengkap
            </span>
            <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} required placeholder="Nama sesuai KTP" style={inputStyle} />
          </label>

          <label style={labelStyle}>
            <span style={labelTextStyle}>
              <Mail size={15} />
              Email
            </span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="nama@email.com" style={inputStyle} />
          </label>

          <label style={labelStyle}>
            <span style={labelTextStyle}>
              <Phone size={15} />
              No. HP
            </span>
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required placeholder="08xxxxxxxxxx" style={inputStyle} />
          </label>

          <label style={labelStyle}>
            <span style={labelTextStyle}>
              <Calendar size={15} />
              Tanggal lahir
            </span>
            <input type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} required style={inputStyle} />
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

          <button type="submit" disabled={submitting} style={buttonStyle}>
            <UserPlus size={16} />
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
  width: '100%',
};
