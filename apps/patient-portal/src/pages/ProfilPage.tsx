import { useState } from 'react';
import { ACCENT, BORDER, FONT_DISPLAY, INK, MUTED } from '../theme';

// TODO (belum wired ke API): GET/PUT /patients/me — akses PatientProfile milik sendiri saja (RBAC §5)

export default function ProfilPage() {
  const [form, setForm] = useState({
    fullName: 'Nama Pasien Contoh',
    dateOfBirth: '1995-01-01',
    phone: '081234567890',
    email: 'pasien@contoh.id',
  });

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  return (
    <div style={{ maxWidth: 420 }}>
      <p style={{ fontSize: '0.75rem', letterSpacing: '0.15em', textTransform: 'uppercase', fontWeight: 600, color: MUTED, margin: '0 0 0.25rem' }}>
        Akun
      </p>
      <h1 style={{ fontFamily: FONT_DISPLAY, fontSize: '1.5rem', fontWeight: 700, color: INK, margin: '0 0 1.5rem' }}>
        Profil Saya
      </h1>

      <form
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
          background: '#fff',
          border: `1px solid ${BORDER}`,
          borderRadius: 16,
          padding: '1.5rem',
        }}
        onSubmit={(e) => e.preventDefault()}
      >
        <label style={labelStyle}>
          Nama lengkap
          <input name="fullName" value={form.fullName} onChange={handleChange} style={inputStyle} />
        </label>
        <label style={labelStyle}>
          Tanggal lahir
          <input name="dateOfBirth" type="date" value={form.dateOfBirth} onChange={handleChange} style={inputStyle} />
        </label>
        <label style={labelStyle}>
          No. HP
          <input name="phone" value={form.phone} onChange={handleChange} style={inputStyle} />
        </label>
        <label style={labelStyle}>
          Email
          <input name="email" type="email" value={form.email} onChange={handleChange} style={inputStyle} />
        </label>
        <button type="submit" style={buttonStyle}>
          Simpan Perubahan
        </button>
      </form>
    </div>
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

const inputStyle: React.CSSProperties = {
  padding: '0.65rem 0.75rem',
  border: `1px solid ${BORDER}`,
  borderRadius: 8,
  fontSize: '0.9375rem',
};

const buttonStyle: React.CSSProperties = {
  padding: '0.75rem',
  borderRadius: 8,
  border: 'none',
  background: ACCENT,
  color: '#fff',
  fontWeight: 600,
  fontSize: '0.9375rem',
  cursor: 'pointer',
  marginTop: '0.25rem',
};
