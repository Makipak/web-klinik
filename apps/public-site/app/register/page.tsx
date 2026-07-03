'use client';

import { useState } from 'react';

// Registrasi pasien baru — TODO (belum wired ke API): POST /auth/register (userType: PATIENT)

export default function RegisterPage() {
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '' });

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    // eslint-disable-next-line no-console
    console.log('TODO: call POST /auth/register', form);
  }

  return (
    <main style={{ fontFamily: 'system-ui', padding: '3rem 2rem', maxWidth: 420, margin: '0 auto' }}>
      <h1>Daftar Akun Pasien</h1>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <label>
          Nama lengkap
          <input name="fullName" value={form.fullName} onChange={handleChange} required style={inputStyle} />
        </label>
        <label>
          Email
          <input name="email" type="email" value={form.email} onChange={handleChange} required style={inputStyle} />
        </label>
        <label>
          No. HP
          <input name="phone" value={form.phone} onChange={handleChange} required style={inputStyle} />
        </label>
        <label>
          Kata sandi
          <input name="password" type="password" value={form.password} onChange={handleChange} required style={inputStyle} />
        </label>
        <button type="submit" style={{ padding: '0.75rem', borderRadius: 6, marginTop: '0.5rem' }}>
          Daftar
        </button>
      </form>
      <p style={{ marginTop: '1rem' }}>
        Sudah punya akun? <a href="/login">Masuk</a>
      </p>
    </main>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '0.6rem',
  border: '1px solid #ccc',
  borderRadius: 6,
};
