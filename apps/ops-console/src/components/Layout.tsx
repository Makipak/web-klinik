import { Outlet } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

const INK = '#16302B';
const ACCENT = '#2F6F62';
const MUTED = '#6B7873';
const BORDER = '#E5E7EB';

export default function Layout() {
  const { fullName, logout } = useAuth();

  return (
    <div className="min-h-screen bg-gray-50" style={{ fontFamily: "'Poppins', sans-serif" }}>
      <header
        className="bg-white border-b px-6 py-3 flex items-center justify-between"
        style={{ borderColor: BORDER }}
      >
        <div className="flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-md flex items-center justify-center text-white text-xs font-semibold"
            style={{ background: ACCENT }}
          >
            SK
          </div>
          <span className="font-semibold text-[15px]" style={{ color: INK }}>
            SIM-Klinik Ops Console
          </span>
        </div>

        <div className="flex items-center gap-4">
          <span className="text-sm" style={{ color: MUTED }}>
            {fullName}
          </span>
          <button
            onClick={logout}
            className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg"
            style={{ color: '#C0392B' }}
          >
            <LogOut size={14} />
            Keluar
          </button>
        </div>
      </header>

      <main className="p-6">
        <Outlet />
      </main>
    </div>
  );
}
