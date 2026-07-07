'use client';

import { useState } from 'react';
import {
  FileText,
  CalendarCheck,
  Wallet,
  BarChart3,
  Boxes,
  Users,
  Building2,
  Handshake,
  UserRound,
  ThumbsUp,
  Network,
  BedDouble,
  ShieldCheck,
  Check,
  ChevronDown,
  ChevronUp,
  ArrowRight,
} from 'lucide-react';

const DISPLAY = 'font-[Plus_Jakarta_Sans] font-bold';
const DISPLAY_ITALIC = 'font-[Plus_Jakarta_Sans] font-bold italic';
const BODY = 'font-[Inter] font-normal';
const MONO = 'font-[Plus_Jakarta_Sans] font-extrabold tracking-tight';

const FONT_IMPORT = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Inter:wght@400;500;600&display=swap');
`;

const STAT_ITEMS = [
  { label: 'Kunjungan', value: '150K+', icon: <Users size={22} /> },
  { label: 'Klinik', value: '450+', icon: <Building2 size={22} /> },
  { label: 'Kerjasama', value: '85+', icon: <Handshake size={22} /> },
  { label: 'User / Dokter', value: '1.2K+', icon: <UserRound size={22} /> },
];

const FEATURE_ITEMS = [
  { label: 'Rekam Medis', icon: <FileText size={26} /> },
  { label: 'Pendaftaran', icon: <CalendarCheck size={26} /> },
  { label: 'Pembayaran', icon: <Wallet size={26} /> },
  { label: 'Inventori', icon: <Boxes size={26} /> },
  { label: 'Laporan', icon: <BarChart3 size={26} /> },
  { label: 'Integrasi', icon: <Network size={26} /> },
];

type Plan = {
  key: string;
  name: string;
  tagline: string;
  original: string | null;
  price: string;
  unit: string;
  highlight: { icon: React.ReactNode; text: string } | null;
  fitur: string[];
  layanan: string[];
};

const PLANS: Plan[] = [
  {
    key: 'mandiri',
    name: 'Mandiri',
    tagline: 'Cocok untuk praktik mandiri',
    original: null,
    price: 'Rp0',
    unit: '/Gratis',
    highlight: null,
    fitur: ['Modul RME', 'Odontogram', '1 Poliklinik', '4 Akun', '2 Tenaga Kesehatan', 'Tanpa Batas Pasien', 'Tanpa Batas Kunjungan', 'Modul Pemeriksaan Lab', 'Modul Layanan', 'Email Notifikasi', 'Bebas s/d 1000 RME', 'Bebas s/d 1000 Kuitansi', 'Bebas s/d 50 Inventori'],
    layanan: ['Training Online'],
  },
  {
    key: 'siap',
    name: 'Siap',
    tagline: 'Cocok untuk klinik pratama',
    original: 'Rp300ribu',
    price: 'Rp285ribu',
    unit: '/bulan',
    highlight: { icon: <ThumbsUp size={16} />, text: 'Paling populer' },
    fitur: ['Semua di Paket Mandiri', 'Modul Pembayaran', 'Modul Inventori', 'Modul Laporan', 'Modul Antrean', 'Reservasi Online', 'Tanpa Batas Pasien', 'Tanpa Batas Nakes', 'Tanpa Batas Kunjungan', 'Tanpa Batas Poliklinik', 'Tanpa Batas RME', 'Tanpa Batas Kuitansi', 'Tanpa Batas Inventori'],
    layanan: ['Training Online', 'Integrasi SATUSEHAT', 'Training Offline (Jabodetabek)'],
  },
  {
    key: 'jaringan',
    name: 'Tumbuh Jaringan',
    tagline: 'Cocok untuk klinik jejaring',
    original: 'Rp600ribu',
    price: 'Rp570ribu',
    unit: '/bulan',
    highlight: { icon: <Network size={16} />, text: 'Untuk Klinik Jejaring' },
    fitur: ['Semua di Paket Mandiri dan Paket Siap', 'Integrasi Antarcabang', 'Modul Telekonsultasi', 'Modul Komisi', 'Microsite Klinik'],
    layanan: ['Training Online', 'Training Offline (Jabodetabek)', 'Integrasi SATUSEHAT', 'Integrasi BPJS', 'Grup WhatsApp'],
  },
  {
    key: 'ranap',
    name: 'Tumbuh Ranap',
    tagline: 'Cocok untuk klinik rawat inap',
    original: 'Rp600ribu',
    price: 'Rp570ribu',
    unit: '/bulan',
    highlight: { icon: <BedDouble size={16} />, text: 'Untuk Klinik Ranap' },
    fitur: ['Semua di Paket Mandiri dan Paket Siap', 'Modul Rawat Inap', 'Modul Komisi', 'Modul Telekonsultasi', 'Microsite Klinik'],
    layanan: ['Training Online', 'Training Offline (Jabodetabek)', 'Integrasi SATUSEHAT', 'Integrasi BPJS', 'Grup WhatsApp'],
  },
];

const DURATIONS = [
  { key: '3', label: '3 Bulan' },
  { key: '6', label: '6 Bulan' },
  { key: '12', label: '12 Bulan' },
  { key: '24', label: '24 Bulan' },
] as const;

const PREVIEW_COUNT = 4;

function BadgeIcon() {
  return (
    <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#EAF2FE] text-[#1868DB]">
      <ShieldCheck size={15} />
    </span>
  );
}

function PriceCard({ plan, duration, open, onToggle }: { plan: Plan; duration: string; open: boolean; onToggle: () => void }) {
  const factor: Record<string, number> = { '3': 1, '6': 0.95, '12': 0.9, '24': 0.875 };
  const numeric = plan.price === 'Rp0' ? 0 : parseInt(plan.price.replace(/\D/g, ''), 10);
  const scaled = Math.round((numeric * factor[duration]) / 5) * 5;
  const displayPrice = plan.price === 'Rp0' ? 'Rp0' : `Rp${scaled}ribu`;
  const previewFitur = plan.fitur.slice(0, PREVIEW_COUNT);
  const restFitur = plan.fitur.slice(PREVIEW_COUNT);
  const hiddenCount = restFitur.length + plan.layanan.length;

  return (
    <div className={`flex flex-col rounded-2xl border bg-white transition-shadow ${plan.key === 'siap' ? 'border-[#F4C542] shadow-[0_20px_45px_-25px_rgba(244,197,66,0.7)]' : 'border-[#E4EBF1] shadow-sm'}`}>
      <div className="p-6">
        <div className="mb-3 flex items-center gap-2">
          <h3 className="font-[Plus_Jakarta_Sans] text-lg font-bold text-[#0B1F2E]">{plan.name}</h3>
          <BadgeIcon />
        </div>
        <p className="mb-4 text-sm text-[#5C6B7A]">{plan.tagline}</p>
        {plan.original && <span className="text-sm text-[#B7C2CC] line-through">{plan.original}</span>}
        <p className="font-[Plus_Jakarta_Sans] text-2xl font-extrabold text-[#0B1F2E]">
          {displayPrice}<span className="text-sm font-medium text-[#8A9AAA]">{plan.unit}</span>
        </p>
      </div>
      {plan.highlight && (
        <div className={`mx-6 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${plan.key === 'siap' ? 'bg-[#FEF6DA] text-[#8A6D00]' : 'bg-[#EAF7F1] text-[#12805F]'}`}>
          {plan.highlight.icon}{plan.highlight.text}
        </div>
      )}
      <div className="mt-4 px-6">
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[#8A9AAA]">Sudah termasuk...</p>
        <ul className="space-y-2 text-sm">
          {previewFitur.map((item) => (
            <li key={item} className="flex items-start gap-2 text-[#33424F]">
              <Check size={16} className="mt-0.5 shrink-0 text-[#0E9C93]" />{item}
            </li>
          ))}
        </ul>
      </div>
      <button type="button" onClick={onToggle} className="mt-3 flex items-center justify-between px-6 py-3 text-left font-[Plus_Jakarta_Sans] text-sm font-bold text-[#1868DB]" aria-expanded={open}>
        {open ? 'Sembunyikan' : `Lihat ${hiddenCount} lainnya`}
        {open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
      </button>
      {open && (
        <div className="space-y-5 px-6 pb-2 text-sm">
          {restFitur.length > 0 && (
            <ul className="space-y-2">
              {restFitur.map((item) => (
                <li key={item} className="flex items-start gap-2 text-[#33424F]">
                  <Check size={16} className="mt-0.5 shrink-0 text-[#0E9C93]" />{item}
                </li>
              ))}
            </ul>
          )}
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[#8A9AAA]">Layanan</p>
            <ul className="space-y-2">
              {plan.layanan.map((item) => (
                <li key={item} className="flex items-start gap-2 text-[#33424F]">
                  <Check size={16} className="mt-0.5 shrink-0 text-[#0E9C93]" />{item}
                </li>
              ))}
            </ul>
          </div>
          <button type="button" className="inline-block pb-2 text-sm font-semibold text-[#1868DB] underline underline-offset-2">
            Perbandingan fitur lengkap
          </button>
        </div>
      )}
      <div className="mt-auto p-6 pt-4">
        <button type="button" className="w-full rounded-lg bg-[#1868DB] py-2.5 font-[Plus_Jakarta_Sans] font-bold text-white transition-colors hover:bg-[#0F4EA8]">
          Daftar Sekarang
        </button>
      </div>
    </div>
  );
}

export default function HomePage() {
  const [duration, setDuration] = useState<(typeof DURATIONS)[number]['key']>('3');
  const [allOpen, setAllOpen] = useState(false);

  return (
    <div className={`${BODY} bg-white min-h-screen text-[#33424F] antialiased overflow-x-hidden`}>
      <style>{FONT_IMPORT}</style>

      {/* Section 1: Hero */}
      <section className="w-full overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 md:px-10 pt-2 pb-0 grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <div>
            <h1 className={`${DISPLAY} tracking-tight text-5xl md:text-6xl lg:text-[4rem] leading-[1.05] mb-6 text-[#0B1F2E]`}>
              Kelola Klinik Anda dalam{' '}
              <span className={`${DISPLAY_ITALIC} text-[#1868DB]`}>Satu Platform</span> Terpadu
            </h1>
            <p className="text-lg text-[#5C6B7A] mb-9 max-w-md leading-relaxed font-medium">
              Rekam medis, antrean, dan keuangan berjalan dalam satu sistem — supaya tim Anda fokus merawat pasien, bukan mengurus kertas.
            </p>
            <p className="text-xs tracking-[0.2em] uppercase text-[#8A9AAA] font-bold mb-5">Terintegrasi Dengan</p>
            <div className="flex flex-wrap gap-8 items-center">
              <img src="/images/satusehat.jpg" alt="SATUSEHAT" className="h-9 w-auto" />
              <img src="/images/bpjs.jpg" alt="BPJS Kesehatan" className="h-9 w-auto" />
              <img src="/images/jkn.jpg" alt="Kemenkes" className="h-9 w-auto" />
            </div>
          </div>
          <div className="relative flex items-end justify-center max-w-[520px] mx-auto w-full self-end">
            <div className="absolute -top-8 -right-4 w-72 h-72 rounded-full bg-[#1868DB]/[0.10] blur-3xl" aria-hidden="true" />
            <div className="absolute -bottom-10 -left-8 w-64 h-64 rounded-full bg-[#0E9C93]/[0.12] blur-3xl" aria-hidden="true" />
            <img
              src="/images/hero.png"
              alt="Tampilan dashboard klinik"
              className="relative w-full h-[560px] md:h-[620px] object-cover drop-shadow-[0_25px_35px_rgba(11,31,46,0.18)]"
              style={{
                objectPosition: '50% 15%',
                maskImage: 'radial-gradient(ellipse 90% 95% at 50% 30%, black 70%, transparent 100%)',
                WebkitMaskImage: 'radial-gradient(ellipse 90% 95% at 50% 30%, black 70%, transparent 100%)',
              }}
            />
          </div>
        </div>
      </section>

      {/* Section 2: Stats */}
      <section className="bg-gradient-to-br from-[#0B1F2E] to-[#0F4EA8] text-white py-16">
        <div className="max-w-7xl mx-auto px-6 md:px-10 grid grid-cols-2 md:grid-cols-4 gap-6">
          {STAT_ITEMS.map((item) => (
            <div key={item.label} className="group text-center p-6 rounded-3xl border border-white/10 bg-white/[0.03] backdrop-blur-sm transition-all duration-300 hover:bg-white/[0.06] hover:border-white/20 hover:-translate-y-1">
              <div className="w-12 h-12 mx-auto mb-5 flex items-center justify-center rounded-2xl bg-white/5 border border-white/10 text-[#9DBCD8] transition-all duration-300 group-hover:text-white">
                {item.icon}
              </div>
              <h3 className={`${MONO} text-3xl md:text-4xl mb-1 text-white`}>{item.value}</h3>
              <p className="text-[11px] uppercase tracking-[0.15em] text-[#9DBCD8] font-semibold">{item.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 3: Fitur Unggulan */}
      <section className="max-w-7xl mx-auto py-24 px-6 md:px-10">
        <div className="text-center mb-16">
          <span className="text-xs tracking-[0.15em] uppercase text-[#0E9C93] font-bold">Fitur Unggulan</span>
          <h2 className={`${DISPLAY} text-3xl md:text-4xl mt-3 text-[#0B1F2E]`}>Solusi Terpadu Klinik Anda</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
          {FEATURE_ITEMS.map((item) => (
            <div key={item.label} className="group flex flex-col items-center p-6 rounded-3xl border border-[#E4EBF1] hover:border-[#1868DB]/50 hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
              <div className="w-16 h-16 bg-white border border-[#E4EBF1] rounded-2xl mb-5 flex items-center justify-center text-[#1868DB] group-hover:bg-[#1868DB] group-hover:text-white transition-all duration-300">
                {item.icon}
              </div>
              <h4 className={`${DISPLAY} text-sm text-[#0B1F2E] text-center`}>{item.label}</h4>
            </div>
          ))}
        </div>
        <div className="flex justify-end mt-12">
          <button type="button" className={`${DISPLAY} group inline-flex items-center gap-2 text-sm text-[#1868DB] hover:text-[#0F4EA8] transition-colors duration-300 rounded-full px-2 py-1`}>
            Lihat Selengkapnya
            <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
          </button>
        </div>
      </section>

      {/* Section 4: Artikel */}
      <section className="bg-[#F3F8FB] py-2 px-6 md:px-10">
        <div className="text-center mb-16">
          <span className="text-xs tracking-[0.15em] uppercase text-[#0E9C93] font-bold">Bacaan</span>
          <h2 className={`${DISPLAY} text-3xl md:text-4xl mt-3 text-[#0B1F2E]`}>Artikel Kesehatan</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-8 max-w-7xl mx-auto">
          {[0, 1, 2].map((i) => (
            <button type="button" key={i} className="group bg-white rounded-3xl overflow-hidden border border-[#E4EBF1] hover:border-[#1868DB]/50 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 text-left">
              <div className="h-48 overflow-hidden">
                <img src="/images/artikel-1.png" alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
              </div>
              <div className="p-6">
                <span className={`${MONO} text-[10px] uppercase tracking-[0.1em] text-[#8A9AAA]`}>2026</span>
                <p className={`${DISPLAY} mt-2 text-[#0B1F2E] group-hover:text-[#1868DB] transition-colors duration-300`}>Update Regulasi Kesehatan 2026</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Section 5: Paket */}
      <section className="bg-[#F3F8FB] py-20">
        <div className="mx-auto max-w-7xl px-6">
          <p className="mb-2 text-sm font-bold uppercase tracking-wide text-[#0E9C93]">Paket</p>
          <h2 className="mb-8 font-[Plus_Jakarta_Sans] text-3xl font-extrabold text-[#0B1F2E]">Pilihan paket sesuai kebutuhan klinik Anda</h2>
          <div className="mb-10 flex flex-wrap items-center gap-4">
            <div className="flex gap-2 rounded-xl bg-white p-1.5 shadow-sm">
              {DURATIONS.map((d) => (
                <button type="button" key={d.key} onClick={() => setDuration(d.key)} className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${duration === d.key ? 'bg-[#1868DB] text-white' : 'text-[#5C6B7A] hover:bg-[#EAF2FE]'}`}>
                  {d.label}
                </button>
              ))}
            </div>
            <p className="text-sm">
              <span className="font-bold text-[#D6336C]">Diskon 5%</span> + hingga{' '}
              <span className="font-bold text-[#D6336C]">12,5%</span> untuk durasi 6–24 bulan
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            {PLANS.map((plan) => (
              <PriceCard key={plan.key} plan={plan} duration={duration} open={allOpen} onToggle={() => setAllOpen((cur) => !cur)} />
            ))}
          </div>
        </div>
      </section>

      {/* Section 6: Asuransi */}
      <section className="py-16 text-center px-6">
        <p className="text-xs uppercase tracking-[0.15em] text-[#8A9AAA] mb-8 font-semibold">Didukung Oleh</p>
        <div className="flex flex-wrap justify-center gap-12 items-center">
          {['Allianz.webp', 'generali.png', 'Manulife.webp', 'MSIG.png'].map((filename, i) => (
            <img key={i} src={`/images/${filename}`} alt="" className="h-8 w-auto opacity-60 hover:opacity-100 hover:scale-110 transition-all duration-300" />
          ))}
        </div>
      </section>
    </div>
  );
}
