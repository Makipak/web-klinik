'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Shield, Stethoscope, HeartPulse, ChevronDown, Menu, X } from 'lucide-react';

const INK = '#16302B';
const ACCENT = '#39B1D1';
const ACCENT_SOFT = '#EAF1EE';
const MUTED = '#6B7873';

// Login sesungguhnya ("sesi" beneran) cuma ada di Patient Portal (app terpisah, port 3002) —
// public-site cukup arahkan langsung ke sana, tanpa form login duplikat di sini.
const PATIENT_PORTAL_URL = process.env.NEXT_PUBLIC_PATIENT_PORTAL_URL ?? 'http://localhost:3002';

type MenuRole = 'guest';

type MenuItem = {
  label: string;
  href: string;
  publicForGuest?: boolean;
};

type MenuGroup = {
  label: string;
  href?: string;
  items?: MenuItem[];
  allowedRoles: MenuRole[];
};

const menuGroups: MenuGroup[] = [
  { label: 'Beranda', href: '/', allowedRoles: ['guest'] },
  {
    label: 'Daftar Periksa',
    allowedRoles: ['guest'],
    items: [
      { label: 'Pendaftaran Pasien Baru', href: '/pasien' },
      { label: 'Cari Dokter', href: '/pasien/cari-dokter' },
    ],
  },
  {
    label: 'Info',
    allowedRoles: ['guest'],
    items: [{ label: 'Tentang Kami', href: '/tentang', publicForGuest: true }],
  },
];

function NavItem({ group }: { group: MenuGroup }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!group.items) {
    return (
      <Link href={group.href!} className="flex items-center px-3.5 py-2.5 rounded-lg text-[15px] font-medium transition-colors hover:bg-gray-50" style={{ color: INK }}>
        {group.label}
      </Link>
    );
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-[15px] font-medium transition-colors duration-150"
        style={{ color: open ? ACCENT : INK, background: open ? ACCENT_SOFT : 'transparent' }}
      >
        {group.label}
        <ChevronDown size={15} style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s ease', color: open ? ACCENT : MUTED }} />
      </button>
      <div
        className="absolute top-full right-0 mt-2 w-64 origin-top-right rounded-xl border border-gray-100 bg-white py-2 z-[999] transition-[opacity,transform] duration-150"
        style={{ boxShadow: '0 12px 32px -8px rgba(22,48,43,0.18)', opacity: open ? 1 : 0, transform: open ? 'translateY(0) scale(1)' : 'translateY(-6px) scale(0.98)', pointerEvents: open ? 'auto' : 'none' }}
      >
        {group.items.map((item) => (
          <Link key={item.label} href={item.href} onClick={() => setOpen(false)} className="group relative flex items-center px-4 py-2.5 text-sm transition-colors" style={{ color: INK }}>
            <span className="absolute left-0 top-1/2 -translate-y-1/2 h-0 w-[3px] rounded-r-full transition-[height] duration-150 group-hover:h-5" style={{ background: ACCENT }} />
            <span className="pl-3 group-hover:pl-4 transition-[padding] duration-150">{item.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

function MobileNavItem({ group, onNavigate }: { group: MenuGroup; onNavigate: () => void }) {
  const [open, setOpen] = useState(false);

  if (!group.items) {
    return (
      <Link href={group.href!} onClick={onNavigate} className="block px-4 py-3.5 text-[15px] font-medium rounded-xl transition-colors active:bg-gray-100" style={{ color: INK }}>
        {group.label}
      </Link>
    );
  }

  return (
    <div className="rounded-xl overflow-hidden" style={{ background: open ? ACCENT_SOFT : 'transparent' }}>
      <button onClick={() => setOpen((prev) => !prev)} className="w-full flex items-center justify-between px-4 py-3.5 text-[15px] font-medium transition-colors" style={{ color: open ? ACCENT : INK }}>
        {group.label}
        <ChevronDown size={17} style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s ease', color: open ? ACCENT : MUTED }} />
      </button>
      <div className="grid transition-[grid-template-rows] duration-200 ease-in-out" style={{ gridTemplateRows: open ? '1fr' : '0fr' }}>
        <div className="overflow-hidden">
          <div className="pb-2 pl-2">
            {group.items.map((item) => (
              <Link key={item.label} href={item.href} onClick={onNavigate} className="group relative flex items-center px-4 py-2.5 ml-2 text-sm rounded-lg transition-colors active:bg-white" style={{ color: INK }}>
                <span className="absolute left-0 top-1/2 -translate-y-1/2 h-0 w-[3px] rounded-r-full transition-[height] duration-150 group-hover:h-5" style={{ background: ACCENT }} />
                <span className="pl-3">{item.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobilePanelRef = useRef<HTMLDivElement>(null);
  const hamburgerBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        mobilePanelRef.current && !mobilePanelRef.current.contains(e.target as Node) &&
        hamburgerBtnRef.current && !hamburgerBtnRef.current.contains(e.target as Node)
      ) setMobileOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <>
      <header className="fixed top-0 left-0 w-full z-50 h-20 bg-white border-b border-gray-200 flex items-center px-4 sm:px-6 lg:px-8 gap-2" style={{ fontFamily: "'Poppins', sans-serif" }}>
        <div className="flex items-center gap-3 mr-4 lg:mr-8 shrink-0">
          <img src="/images/Logo.png" alt="SIM Klinik" className="h-11 lg:h-14 w-auto object-contain" />
          <span className="text-lg lg:text-xl font-bold tracking-tight whitespace-nowrap" style={{ color: INK }}>SIM Klinik</span>
        </div>

        <div className="ml-auto hidden lg:flex items-center gap-4">
          <nav className="flex items-center gap-1.5">
            {menuGroups.map((group) => <NavItem key={group.label} group={group} />)}
          </nav>
          <Link href="/partner" className="px-4 py-2.5 rounded-lg text-sm font-semibold text-white transition-colors hover:opacity-90" style={{ background: ACCENT }}>
            Join Klinik
          </Link>
          <div className="flex items-center gap-2">
            <a href={`${PATIENT_PORTAL_URL}/login`} className="px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors" style={{ color: INK }}>
              Masuk
            </a>
          </div>
        </div>

        <button
          ref={hamburgerBtnRef}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="ml-auto lg:hidden flex items-center justify-center w-11 h-11 rounded-xl transition-colors active:bg-gray-100"
          style={{ color: INK, background: '#F3F6F5' }}
          aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </header>

      <div className="h-20" />

      <div
        ref={mobilePanelRef}
        className="fixed top-20 left-0 w-full z-40 lg:hidden grid transition-[grid-template-rows] duration-250 ease-in-out"
        style={{ gridTemplateRows: mobileOpen ? '1fr' : '0fr' }}
      >
        <div className="overflow-hidden">
          <div className="bg-white border-b border-gray-200 max-h-[calc(100vh-5rem)] overflow-y-auto" style={{ boxShadow: '0 16px 32px -12px rgba(22,48,43,0.15)' }}>
            <div className="flex items-center gap-2 mx-4 mt-4">
              <a href={`${PATIENT_PORTAL_URL}/login`} onClick={() => setMobileOpen(false)} className="flex-1 text-center px-4 py-2.5 rounded-xl text-sm font-medium border transition-colors" style={{ color: INK, borderColor: '#E5E9E7' }}>
                Masuk
              </a>
            </div>
            <div className="px-4 pt-4">
              <Link href="/partner" onClick={() => setMobileOpen(false)} className="block w-full text-center px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition-colors" style={{ background: ACCENT }}>
                Join Klinik
              </Link>
            </div>
            <nav className="px-3 py-4 flex flex-col gap-1">
              {menuGroups.map((group) => <MobileNavItem key={group.label} group={group} onNavigate={() => setMobileOpen(false)} />)}
            </nav>
          </div>
        </div>
      </div>
    </>
  );
}
