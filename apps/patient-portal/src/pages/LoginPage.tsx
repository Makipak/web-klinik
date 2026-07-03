import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    login(email, password); // TODO: ganti dengan call POST /auth/login
    const redirectTo = (location.state as { from?: Location })?.from?.pathname ?? '/dashboard';
    navigate(redirectTo, { replace: true });
  }

  return (
    <main style={{ maxWidth: 420, margin: '0 auto' }}>
      <h1>Masuk sebagai Pasien</h1>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required style={inputStyle} />
        </label>
        <label>
          Kata sandi
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={inputStyle}
          />
        </label>
        <button type="submit" style={{ padding: '0.75rem', borderRadius: 6, marginTop: '0.5rem' }}>
          Masuk
        </button>
      </form>
    </main>
  );
}

const inputStyle: React.CSSProperties = { width: '100%', padding: '0.6rem', border: '1px solid #ccc', borderRadius: 6 };
