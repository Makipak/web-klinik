import { useState, type FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, LogIn } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

const ACCENT = '#2F6F62';
const INK = '#16302B';
const MUTED = '#6B7873';
const BORDER = '#E5E7EB';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    // TODO: replace dengan call API asli POST /auth/login
    if (!email || !password) {
      setErrorMsg('Email dan password wajib diisi');
      setLoading(false);
      return;
    }

    login(email, password);
    setLoading(false);
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm bg-white border rounded-xl p-8" style={{ borderColor: BORDER }}>
        <div className="flex items-center gap-2 justify-center mb-6">
          <div
            className="w-9 h-9 rounded-md flex items-center justify-center text-white text-sm font-semibold"
            style={{ background: ACCENT }}
          >
            SK
          </div>
          <span className="font-semibold text-[16px]" style={{ color: INK }}>
            SIM Klinik
          </span>
        </div>

        <h1 className="text-xl font-semibold text-center" style={{ color: INK }}>
          Masuk ke akun Anda
        </h1>
        <p className="text-sm text-center mt-1" style={{ color: MUTED }}>
          Silakan login untuk melanjutkan
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="text-sm font-medium flex items-center gap-1.5" style={{ color: INK }}>
              <Mail size={15} />
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="mt-1.5 w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2"
              style={{ borderColor: BORDER }}
            />
          </div>

          <div>
            <label className="text-sm font-medium flex items-center gap-1.5" style={{ color: INK }}>
              <Lock size={15} />
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2"
              style={{ borderColor: BORDER }}
            />
          </div>

          {errorMsg && (
            <p className="text-sm rounded-lg px-3 py-2" style={{ background: '#FEF2F2', color: '#B91C1C' }}>
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium text-white disabled:opacity-60"
            style={{ background: ACCENT }}
          >
            <LogIn size={16} />
            {loading ? 'Memproses...' : 'Masuk'}
          </button>
        </form>

        <p className="text-sm text-center mt-6" style={{ color: MUTED }}>
          Belum punya akun?{' '}
          <Link to="/register" className="font-medium" style={{ color: ACCENT }}>
            Daftar di sini
          </Link>
        </p>
      </div>
    </div>
  );
}
