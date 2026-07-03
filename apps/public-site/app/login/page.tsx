'use client';

import { useState } from 'react';

// Login pasien — TODO (belum wired ke API): POST /auth/login, simpan JWT, redirect ke patient-portal

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    // eslint-disable-next-line no-console
    console.log('TODO: call POST /auth/login', { email, password });
  }

  return (
    <main style={{ fontFamily: 'system-ui', padding: '3rem 2rem', maxWidth: 420, margin: '0 auto' }}>
      <h1>Masuk</h1>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{ width: '100%', padding: '0.6rem', border: '1px solid #ccc', borderRadius: 6 }}
          />
        </label>
        <label>
          Kata sandi
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{ width: '100%', padding: '0.6rem', border: '1px solid #ccc', borderRadius: 6 }}
          />
        </label>
        <button type="submit" style={{ padding: '0.75rem', borderRadius: 6, marginTop: '0.5rem' }}>
          Masuk
        </button>
      </form>
      <p style={{ marginTop: '1rem' }}>
        Belum punya akun? <a href="/register">Daftar</a>
      </p>
    </main>
  );
}
