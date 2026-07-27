import { useState, useEffect } from 'react';
import { useLocation, useNavigate, Link, Outlet } from 'react-router-dom';
import {
  Home,
  ClipboardList,
  FileText,
  Stethoscope,
  Pill,
  Wallet,
  BarChart3,
  Info,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  LogOut,
  Shield,
  UserRound,
  KeyRound,
  Users,
  CalendarDays,
} from 'lucide-react';
import { useAuth, type AppRole } from '../auth/AuthContext';

import logoImg from '../assets/images/Logo.png';

const getLogo = (_filename: string) => logoImg;

const INK = '#16302B';
const ACCENT = '#2F6F62';
const ACCENT_SOFT = '#EAF1EE';
const MUTED = '#6B7873';
const BORDER = '#E5E9E7';

export const SIDEBAR_WIDTH_EXPANDED = 272;
export const SIDEBAR_WIDTH_COLLAPSED = 76;

type SidebarItem = {
  label: string;
  href: string;
  /// Kalau diisi, item ini cuma tampil buat role ini. Tanpa isi = tampil ke semua role
  /// (masih tunduk ke requiredPermission di level group kalau ada).
  roles?: AppRole[];
};
type SidebarGroup = {
  label: string;
  href?: string;
  icon: typeof Home;
  items?: SidebarItem[];
  /// Kalau diisi, group ini cuma tampil buat staff yang punya permission ini
  /// (atau isSuperAdminTenant) — lihat useAuth().hasPermission di Layout() di bawah.
  requiredPermission?: string;
  /// Kalau diisi, group ini cuma tampil buat role ini — dipakai buat membatasi tiap role staff
  /// ke menu kerjanya sendiri: dokter (Rekam Medis, Konsultasi), Farmasi/Kasir (token role
  /// `perawat`) ke (Farmasi, Kasir & Billing), Admin front-desk (token role `admin`) ke
  /// (Daftar Periksa, Jadwal Dokter read-only, + Rekam Medis buat lihat riwayat pasien saat
  /// registrasi/check-in). Menu "penuh" (Master Tarif, Laporan, Info, Dokter & Jadwal CRUD,
  /// Kelola Staff, Manajemen Akses) tetap eksklusif CLINIC_ADMIN.
  roles?: AppRole[];
};

// Cuma CLINIC_ADMIN — role `admin` (front-desk) sengaja TIDAK ikut di sini lagi: dulu admin
// dianggap "administratif umum" (lihat komentar lama), sekarang scope-nya dipersempit ke
// tugas pendaftaran/panggil-antrean/check-in saja (lihat ADMIN_FRONTDESK_ROLES di bawah).
const CLINIC_ADMIN_ONLY: AppRole[] = ['clinic-admin'];
const ADMIN_FRONTDESK_ROLES: AppRole[] = ['clinic-admin', 'admin'];
const FARMASI_KASIR_ROLES: AppRole[] = ['clinic-admin', 'perawat'];

const sidebarGroups: SidebarGroup[] = [
  { label: 'Beranda', href: '/dashboard', icon: Home },
  {
    label: 'Daftar Periksa',
    icon: ClipboardList,
    roles: ADMIN_FRONTDESK_ROLES,
    items: [
      { label: 'Registrasi Walk-In', href: '/registrasi-walkin' },
      { label: 'Jadwal & Antrean', href: '/jadwal-antrean' },
      { label: 'Check-In', href: '/checkin' },
    ],
  },
  {
    label: 'Jadwal Dokter',
    icon: CalendarDays,
    // View-only (dari GET /doctors + GET /doctors/:id/schedules, terbuka buat staf manapun) —
    // dibedain dari "Dokter & Jadwal" di bawah yang CRUD penuh & permission-gated. CLINIC_ADMIN
    // sengaja tidak diikutkan di sini biar tidak duplikat nav dengan "Dokter & Jadwal" miliknya.
    roles: ['admin'],
    items: [{ label: 'Jadwal Praktik Dokter', href: '/jadwal-dokter' }],
  },
  {
    label: 'Rekam Medis',
    icon: FileText,
    // Admin front-desk (`admin`) sengaja diikutkan — perlu lihat riwayat pasien saat
    // registrasi/check-in. Bukan kerjaan Farmasi/Kasir (`perawat`).
    roles: ['clinic-admin', 'dokter', 'admin'],
    items: [{ label: 'Rekam Medis Pasien', href: '/rekam-medis' }],
  },
  {
    label: 'Konsultasi & Tindakan',
    icon: Stethoscope,
    // Sama alasannya seperti Rekam Medis di atas.
    roles: ['clinic-admin', 'dokter'],
    items: [
      { label: 'Input Konsultasi', href: '/konsultasi' },
      // Master Tarif = mengatur tarif layanan, eksklusif CLINIC_ADMIN.
      { label: 'Master Tarif', href: '/master-tarif', roles: CLINIC_ADMIN_ONLY },
    ],
  },
  {
    label: 'Farmasi',
    icon: Pill,
    roles: FARMASI_KASIR_ROLES,
    items: [{ label: 'Dispense & Stok Obat', href: '/farmasi' }],
  },
  {
    label: 'Dokter & Jadwal',
    icon: UserRound,
    requiredPermission: 'doctors:manage',
    items: [{ label: 'Spesialisasi, Dokter & Jadwal', href: '/dokter' }],
  },
  {
    label: 'Kasir & Billing',
    icon: Wallet,
    roles: FARMASI_KASIR_ROLES,
    items: [{ label: 'Kasir', href: '/kasir' }],
  },
  {
    label: 'Laporan',
    icon: BarChart3,
    roles: CLINIC_ADMIN_ONLY,
    items: [{ label: 'Dashboard KPI', href: '/dashboard' }],
  },
  {
    label: 'Kelola Staff',
    icon: Users,
    requiredPermission: 'staff:manage',
    items: [{ label: 'Daftar Staf', href: '/staff' }],
  },
  {
    label: 'Manajemen Akses',
    icon: KeyRound,
    requiredPermission: 'roles:manage',
    items: [{ label: 'Master Role', href: '/master-role' }],
  },
  {
    label: 'Info',
    icon: Info,
    roles: CLINIC_ADMIN_ONLY,
    items: [
      { label: 'Profil Klinik', href: '/profil-klinik' },
      { label: 'Langganan', href: '/langganan' },
    ],
  },
];

function isGroupActive(group: SidebarGroup, pathname: string) {
  if (group.href) return pathname === group.href;
  return group.items?.some((item) => item.href && pathname.startsWith(item.href)) ?? false;
}

function SidebarGroupItem({
  group,
  collapsed,
  pathname,
}: {
  group: SidebarGroup;
  collapsed: boolean;
  pathname: string;
}) {
  const active = isGroupActive(group, pathname);
  const [open, setOpen] = useState(active);
  const Icon = group.icon;

  useEffect(() => {
    if (active) setOpen(true);
  }, [active]);

  if (!group.items) {
    return (
      <Link
        to={group.href!}
        title={collapsed ? group.label : undefined}
        className="flex items-center gap-3 mx-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors"
        style={{
          color: active ? ACCENT : INK,
          background: active ? ACCENT_SOFT : 'transparent',
          justifyContent: collapsed ? 'center' : 'flex-start',
        }}
      >
        <Icon size={19} className="shrink-0" />
        {!collapsed && <span className="truncate">{group.label}</span>}
      </Link>
    );
  }

  return (
    <div className="mx-2">
      <button
        onClick={() => setOpen((prev) => !prev)}
        title={collapsed ? group.label : undefined}
        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors"
        style={{
          color: active || open ? ACCENT : INK,
          background: active ? ACCENT_SOFT : 'transparent',
          justifyContent: collapsed ? 'center' : 'flex-start',
        }}
      >
        <Icon size={19} className="shrink-0" />
        {!collapsed && (
          <>
            <span className="flex-1 text-left truncate">{group.label}</span>
            <ChevronDown
              size={15}
              style={{
                transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 0.2s ease',
                color: MUTED,
              }}
            />
          </>
        )}
      </button>

      {!collapsed && (
        <div
          className="grid transition-[grid-template-rows] duration-200 ease-in-out"
          style={{ gridTemplateRows: open ? '1fr' : '0fr' }}
        >
          <div className="overflow-hidden">
            <div className="pt-1 pb-1 pl-[2.1rem] flex flex-col gap-0.5">
              {group.items.map((item) => {
                const itemActive = item.href ? pathname.startsWith(item.href) : false;
                return (
                  <Link
                    key={item.label}
                    to={item.href}
                    className="group relative flex items-center px-3 py-2 text-[13.5px] rounded-lg transition-colors"
                    style={{
                      color: itemActive ? ACCENT : MUTED,
                      background: itemActive ? ACCENT_SOFT : 'transparent',
                      fontWeight: itemActive ? 600 : 500,
                    }}
                  >
                    <span
                      className="absolute left-0 top-1/2 -translate-y-1/2 rounded-r-full transition-[height] duration-150"
                      style={{ background: ACCENT, width: 3, height: itemActive ? 16 : 0 }}
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Layout() {
  const { username, role, logout, hasPermission } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const width = collapsed ? SIDEBAR_WIDTH_COLLAPSED : SIDEBAR_WIDTH_EXPANDED;
  const roleAllows = (roles?: AppRole[]) => !roles || (!!role && roles.includes(role));
  const visibleGroups = sidebarGroups
    .filter((group) => !group.requiredPermission || hasPermission(group.requiredPermission))
    .filter((group) => roleAllows(group.roles))
    .map((group) => (group.items ? { ...group, items: group.items.filter((item) => roleAllows(item.roles)) } : group))
    .filter((group) => !group.items || group.items.length > 0);

  return (
    <div className="min-h-screen bg-[#F8FAF9]" style={{ fontFamily: "'Poppins', sans-serif" }}>
      <aside
        className="fixed left-0 top-0 z-40 h-screen bg-white border-r hidden lg:flex flex-col transition-[width] duration-200 ease-in-out"
        style={{ width, borderColor: BORDER }}
      >
        <div
          className="h-20 flex items-center gap-3 px-4 border-b shrink-0"
          style={{ borderColor: BORDER, justifyContent: collapsed ? 'center' : 'flex-start' }}
        >
          <img src={getLogo('Logo.png')} alt="SIM Klinik" className="h-9 w-auto object-contain shrink-0" />
          {!collapsed && (
            <span className="text-base font-bold tracking-tight truncate" style={{ color: INK }}>
              SIM Klinik
            </span>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto py-4 flex flex-col gap-1">
          {visibleGroups.map((group) => (
            <SidebarGroupItem
              key={group.label}
              group={group}
              collapsed={collapsed}
              pathname={location.pathname}
            />
          ))}
        </nav>

        <div className="px-2 pt-2 border-t shrink-0" style={{ borderColor: BORDER }}>
          <div
            className="flex items-center gap-3 px-2 py-2 rounded-xl mb-1"
            style={{ background: '#F3F6F5', justifyContent: collapsed ? 'center' : 'flex-start' }}
            title={collapsed ? (username ?? 'Staff') : undefined}
          >
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-white shrink-0"
              style={{ background: ACCENT }}
            >
              <Shield size={15} />
            </div>
            {!collapsed && (
              <div className="leading-tight min-w-0">
                <div className="text-sm font-semibold truncate" style={{ color: INK }}>
                  {username ?? '-'}
                </div>
                <div className="text-xs" style={{ color: MUTED }}>
                  Staff Klinik
                </div>
              </div>
            )}
          </div>

          <button
            onClick={handleLogout}
            title={collapsed ? 'Keluar' : undefined}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors hover:bg-gray-50"
            style={{ color: '#C0392B', justifyContent: collapsed ? 'center' : 'flex-start' }}
          >
            <LogOut size={17} className="shrink-0" />
            {!collapsed && <span>Keluar</span>}
          </button>
        </div>

        <div className="p-2 border-t shrink-0" style={{ borderColor: BORDER }}>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors hover:bg-gray-50"
            style={{ color: MUTED, justifyContent: collapsed ? 'center' : 'flex-start' }}
          >
            {collapsed ? <ChevronsRight size={19} /> : <ChevronsLeft size={19} />}
            {!collapsed && <span>Ciutkan menu</span>}
          </button>
        </div>
      </aside>

      <main
        className="pt-8 pb-16 px-5 sm:px-8 transition-[padding-left] duration-200 ease-in-out"
        style={{ paddingLeft: collapsed ? SIDEBAR_WIDTH_COLLAPSED + 20 : SIDEBAR_WIDTH_EXPANDED + 20 }}
      >
        <Outlet />
      </main>
    </div>
  );
}
