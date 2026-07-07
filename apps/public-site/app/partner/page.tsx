'use client';

import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, ThumbsUp, Network, BedDouble, ShieldCheck, FileText, CalendarCheck, Wallet, Boxes, BarChart3 } from 'lucide-react';

const FONT_IMPORT = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Inter:wght@400;500;600&display=swap');

@keyframes marquee-left {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}
@keyframes marquee-right {
  from { transform: translateX(-50%); }
  to { transform: translateX(0); }
}
.marquee-track {
  animation-timing-function: linear;
  animation-iteration-count: infinite;
  will-change: transform;
}
`;

type FeatureTab = {
  key: string;
  label: string;
  title: string;
  icon: React.ComponentType<{ size?: number | string }>;
  points: { title: string; desc: string }[];
};

const FEATURE_TABS: FeatureTab[] = [
  {
    key: 'rme', label: 'Rekam Medis', icon: FileText,
    title: 'Rekam Medis Elektronik sesuai Permenkes',
    points: [
      { title: 'Rekam medis standar internasional', desc: 'Sesuai standar data Kemenkes dan FHIR (HL7), dengan ICD 10 dan ICD 9 CM, ditampilkan dalam format SOAP, serta dilengkapi odontogram dan telekonsultasi.' },
      { title: 'Keamanan data pasien terjamin', desc: 'Setiap perubahan data tercatat otomatis di sistem, dilindungi enkripsi dan sertifikasi, serta dilengkapi pengaturan hak akses per peran.' },
      { title: 'Terintegrasi ke stok inventori farmasi', desc: 'Resep obat, BHP, dan vaksin pada resume medis terhubung langsung ke inventori, sehingga stok selalu akurat tanpa pencatatan ganda.' },
    ],
  },
  {
    key: 'pendaftaran', label: 'Pendaftaran', icon: CalendarCheck,
    title: 'Pendaftaran pasien tanpa antre panjang',
    points: [
      { title: 'Reservasi online 24 jam', desc: 'Pasien memesan jadwal lewat microsite klinik kapan pun, lengkap dengan pilihan dokter dan poliklinik.' },
      { title: 'Antrean otomatis dan rapi', desc: 'Nomor antrean tersusun berdasarkan jadwal, mengurangi penumpukan pasien di ruang tunggu.' },
      { title: 'Data pasien tersinkron', desc: 'Setiap pendaftaran langsung terhubung ke rekam medis, tanpa entri data berulang.' },
    ],
  },
  {
    key: 'pembayaran', label: 'Pembayaran', icon: Wallet,
    title: 'Modul pembayaran yang transparan',
    points: [
      { title: 'Kuitansi otomatis', desc: 'Setiap transaksi menghasilkan kuitansi digital yang bisa dikirim langsung ke pasien.' },
      { title: 'Rekap kas harian', desc: 'Arus kas klinik terekap otomatis per shift, per kasir, dan per metode pembayaran.' },
      { title: 'Terhubung ke laporan keuangan', desc: 'Semua transaksi masuk ke laporan tanpa perlu rekap manual di akhir bulan.' },
    ],
  },
  {
    key: 'inventori', label: 'Inventori', icon: Boxes,
    title: 'Kelola stok obat dan alat kesehatan',
    points: [
      { title: 'Stok real-time', desc: 'Setiap resep dan penjualan langsung mengurangi stok, mencegah selisih catatan.' },
      { title: 'Notifikasi stok menipis', desc: 'Klinik mendapat peringatan otomatis sebelum obat penting kehabisan.' },
      { title: 'Manajemen kadaluarsa', desc: 'Obat mendekati tanggal kadaluarsa ditandai agar mudah dipantau apoteker.' },
    ],
  },
  {
    key: 'laporan', label: 'Laporan', icon: BarChart3,
    title: 'Laporan operasional dalam satu dashboard',
    points: [
      { title: 'Laporan kunjungan pasien', desc: 'Pantau jumlah kunjungan, diagnosa terbanyak, dan performa tiap poliklinik.' },
      { title: 'Laporan keuangan klinik', desc: 'Ringkasan pendapatan, komisi tenaga kesehatan, dan biaya operasional tersaji rapi.' },
      { title: 'Ekspor kapan saja', desc: 'Semua laporan dapat diunduh dalam format yang siap dipakai untuk rapat atau audit.' },
    ],
  },
  {
    key: 'integrasi', label: 'Integrasi', icon: Network,
    title: 'Terhubung dengan sistem nasional',
    points: [
      { title: 'SATUSEHAT', desc: 'Data rekam medis dilaporkan otomatis sesuai regulasi interoperabilitas Kemenkes.' },
      { title: 'BPJS Kesehatan', desc: 'Klaim dan verifikasi peserta terhubung langsung lewat PCare BPJS.' },
      { title: 'Mobile JKN', desc: 'Pasien peserta JKN dapat terverifikasi tanpa proses manual di loket.' },
    ],
  },
];

type Plan = {
  key: string; name: string; tagline: string; original: string | null;
  price: string; unit: string;
  highlight: { icon: React.ReactNode; text: string } | null;
  fitur: string[]; layanan: string[];
};

const PLANS: Plan[] = [
  { key: 'mandiri', name: 'Mandiri', tagline: 'Cocok untuk praktik mandiri', original: null, price: 'Rp0', unit: '/Gratis', highlight: null, fitur: ['Modul RME', 'Odontogram', '1 Poliklinik', '4 Akun', '2 Tenaga Kesehatan', 'Tanpa Batas Pasien', 'Tanpa Batas Kunjungan', 'Modul Pemeriksaan Lab', 'Modul Layanan', 'Email Notifikasi', 'Bebas s/d 1000 RME', 'Bebas s/d 1000 Kuitansi', 'Bebas s/d 50 Inventori'], layanan: ['Training Online'] },
  { key: 'siap', name: 'Siap', tagline: 'Cocok untuk klinik pratama', original: 'Rp300ribu', price: 'Rp285ribu', unit: '/bulan', highlight: { icon: <ThumbsUp size={16} />, text: 'Paling populer' }, fitur: ['Semua di Paket Mandiri', 'Modul Pembayaran', 'Modul Inventori', 'Modul Laporan', 'Modul Antrean', 'Reservasi Online', 'Tanpa Batas Pasien', 'Tanpa Batas Nakes', 'Tanpa Batas Kunjungan', 'Tanpa Batas Poliklinik', 'Tanpa Batas RME', 'Tanpa Batas Kuitansi', 'Tanpa Batas Inventori'], layanan: ['Training Online', 'Integrasi SATUSEHAT', 'Training Offline (Jabodetabek)'] },
  { key: 'jaringan', name: 'Tumbuh Jaringan', tagline: 'Cocok untuk klinik jejaring', original: 'Rp600ribu', price: 'Rp570ribu', unit: '/bulan', highlight: { icon: <Network size={16} />, text: 'Untuk Klinik Jejaring' }, fitur: ['Semua di Paket Mandiri dan Paket Siap', 'Integrasi Antarcabang', 'Modul Telekonsultasi', 'Modul Komisi', 'Microsite Klinik'], layanan: ['Training Online', 'Training Offline (Jabodetabek)', 'Integrasi SATUSEHAT', 'Integrasi BPJS', 'Grup WhatsApp'] },
  { key: 'ranap', name: 'Tumbuh Ranap', tagline: 'Cocok untuk klinik rawat inap', original: 'Rp600ribu', price: 'Rp570ribu', unit: '/bulan', highlight: { icon: <BedDouble size={16} />, text: 'Untuk Klinik Ranap' }, fitur: ['Semua di Paket Mandiri dan Paket Siap', 'Modul Rawat Inap', 'Modul Komisi', 'Modul Telekonsultasi', 'Microsite Klinik'], layanan: ['Training Online', 'Training Offline (Jabodetabek)', 'Integrasi SATUSEHAT', 'Integrasi BPJS', 'Grup WhatsApp'] },
];

const DURATIONS = [{ key: '3', label: '3 Bulan' }, { key: '6', label: '6 Bulan' }, { key: '12', label: '12 Bulan' }, { key: '24', label: '24 Bulan' }] as const;
const PREVIEW_COUNT = 4;

const PARTNER_LOGOS = ['logo/Allianz.svg.webp', 'logo/AXA_Mandiri_Logo.png', 'logo/BNI_Life.png', 'logo/bpjs.jpg', 'logo/BRI_Life_logo.svg.webp', 'logo/generali.png', 'logo/jkn.jpg', 'logo/Kimia_Farma_logo.svg.webp', 'logo/LogoMandiriInHealth.png', 'logo/Manulife_logo.svg.webp', 'logo/MSIG_logo.png', 'logo/satusehat.jpg'];
const logoRow1 = [...PARTNER_LOGOS.slice(0, 6), ...PARTNER_LOGOS.slice(0, 6)];
const logoRow2 = [...PARTNER_LOGOS.slice(6), ...PARTNER_LOGOS.slice(6)];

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
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#EAF2FE] text-[#1868DB]"><ShieldCheck size={15} /></span>
        </div>
        <p className="mb-4 text-sm text-[#5C6B7A]">{plan.tagline}</p>
        {plan.original && <span className="text-sm text-[#B7C2CC] line-through">{plan.original}</span>}
        <p className="font-[Plus_Jakarta_Sans] text-2xl font-extrabold text-[#0B1F2E]">{displayPrice}<span className="text-sm font-medium text-[#8A9AAA]">{plan.unit}</span></p>
      </div>
      {plan.highlight && (
        <div className={`mx-6 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${plan.key === 'siap' ? 'bg-[#FEF6DA] text-[#8A6D00]' : 'bg-[#EAF7F1] text-[#12805F]'}`}>
          {plan.highlight.icon}{plan.highlight.text}
        </div>
      )}
      <div className="mt-4 px-6">
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[#8A9AAA]">Sudah termasuk...</p>
        <ul className="space-y-2 text-sm">
          {previewFitur.map((item) => <li key={item} className="flex items-start gap-2 text-[#33424F]"><Check size={16} className="mt-0.5 shrink-0 text-[#0E9C93]" />{item}</li>)}
        </ul>
      </div>
      <button type="button" onClick={onToggle} className="mt-3 flex items-center justify-between px-6 py-3 text-left font-[Plus_Jakarta_Sans] text-sm font-bold text-[#1868DB]" aria-expanded={open}>
        {open ? 'Sembunyikan' : `Lihat ${hiddenCount} lainnya`}
        {open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
      </button>
      {open && (
        <div className="space-y-5 px-6 pb-2 text-sm">
          {restFitur.length > 0 && <ul className="space-y-2">{restFitur.map((item) => <li key={item} className="flex items-start gap-2 text-[#33424F]"><Check size={16} className="mt-0.5 shrink-0 text-[#0E9C93]" />{item}</li>)}</ul>}
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[#8A9AAA]">Layanan</p>
            <ul className="space-y-2">{plan.layanan.map((item) => <li key={item} className="flex items-start gap-2 text-[#33424F]"><Check size={16} className="mt-0.5 shrink-0 text-[#0E9C93]" />{item}</li>)}</ul>
          </div>
          <button type="button" className="inline-block pb-2 text-sm font-semibold text-[#1868DB] underline underline-offset-2">Perbandingan fitur lengkap</button>
        </div>
      )}
      <div className="mt-auto p-6 pt-4">
        <button type="button" className="w-full rounded-lg bg-[#1868DB] py-2.5 font-[Plus_Jakarta_Sans] font-bold text-white transition-colors hover:bg-[#0F4EA8]">Daftar Sekarang</button>
      </div>
    </div>
  );
}

export default function PartnerPage() {
  const [activeTab, setActiveTab] = useState(FEATURE_TABS[0].key);
  const [duration, setDuration] = useState<(typeof DURATIONS)[number]['key']>('3');
  const [allOpen, setAllOpen] = useState(false);
  const activeFeature = FEATURE_TABS.find((t) => t.key === activeTab)!;

  return (
    <div className="min-h-screen bg-white font-[Inter] text-[#33424F]">
      <style>{FONT_IMPORT}</style>

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#F3F8FB] to-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 pt-16 pb-10 md:grid-cols-[1fr_1.15fr] md:pt-8 md:pb-14">
          <div>
            <h1 className="font-[Plus_Jakarta_Sans] text-4xl font-extrabold leading-[1.1] text-[#0B1F2E] md:text-5xl">
              Aplikasi Rekam Medis Elektronik yang{' '}
              <span className="text-[#0E9C93]">mengurangi waktu tunggu pasien hingga 50%</span>
            </h1>
            <p className="mt-6 max-w-md text-base leading-relaxed text-[#5C6B7A]">Siap memudahkan operasional mulai dari pendaftaran, kelola stok, hingga implementasi RME — semuanya dalam satu sistem klinik.</p>
            <div className="mt-8 flex flex-wrap gap-4">
              <a href="/partner/register" className="rounded-lg bg-[#1868DB] px-6 py-3 font-[Plus_Jakarta_Sans] font-bold text-white hover:bg-[#0F4EA8]">Daftar sekarang</a>
              <button type="button" className="rounded-lg border border-[#1868DB] px-6 py-3 font-[Plus_Jakarta_Sans] font-bold text-[#1868DB] hover:bg-[#EAF2FE]">Jadwalkan demo</button>
            </div>
            <div className="mt-6">
              <p className="mb-3 text-sm font-semibold text-[#8A9AAA]">Terintegrasi</p>
              <div className="flex flex-wrap items-center gap-6">
                <img src="/images/logo/satusehat.jpg" alt="SATUSEHAT" className="h-8 w-auto object-contain" />
                <img src="/images/logo/bpjs.jpg" alt="PCare BPJS" className="h-8 w-auto object-contain" />
                <img src="/images/logo/jkn.jpg" alt="JKN" className="h-8 w-auto object-contain" />
              </div>
            </div>
          </div>
          <img src="/images/logo/klinik1.png" alt="Tampilan dashboard aplikasi" className="w-full rounded-2xl border border-[#E4EBF1] shadow-[0_30px_60px_-25px_rgba(11,31,46,0.35)]" />
        </div>
      </section>

      {/* Feature tabs */}
      <section className="mx-auto max-w-7xl px-6 pt-10 pb-6">
        <p className="mb-2 text-sm font-bold uppercase tracking-wide text-[#0E9C93]">Fitur</p>
        <h2 className="mb-7 max-w-xl font-[Plus_Jakarta_Sans] text-3xl font-extrabold text-[#0B1F2E]">Satu sistem untuk seluruh alur klinik</h2>
        <div className="mb-2 flex flex-wrap gap-2 border-b border-[#E4EBF1]">
          {FEATURE_TABS.map((tab) => {
            const TabIcon = tab.icon;
            return (
              <button type="button" key={tab.key} onClick={() => setActiveTab(tab.key)} className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${activeTab === tab.key ? 'border-[#1868DB] text-[#1868DB]' : 'border-transparent text-[#5C6B7A] hover:text-[#0B1F2E]'}`}>
                <TabIcon size={16} />{tab.label}
              </button>
            );
          })}
        </div>
        <div className="grid gap-10 md:grid-cols-2 md:items-center">
          <div>
            <h3 className="mb-6 font-[Plus_Jakarta_Sans] text-2xl font-bold text-[#0B1F2E]">{activeFeature.title}</h3>
            <ul className="space-y-6">
              {activeFeature.points.map((point) => (
                <li key={point.title} className="flex gap-3">
                  <span className="mt-1 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#EAF7F1] text-[#0E9C93]"><Check size={14} /></span>
                  <div>
                    <p className="font-[Plus_Jakarta_Sans] font-bold text-[#0B1F2E]">{point.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-[#5C6B7A]">{point.desc}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <img src="/images/logo/klinik2.webp" alt={activeFeature.title} className="w-full" />
        </div>
      </section>

      {/* Pricing */}
      <section className="bg-[#F3F8FB] py-20">
        <div className="mx-auto max-w-7xl px-6">
          <p className="mb-2 text-sm font-bold uppercase tracking-wide text-[#0E9C93]">Paket</p>
          <h2 className="mb-8 font-[Plus_Jakarta_Sans] text-3xl font-extrabold text-[#0B1F2E]">Pilihan paket sesuai kebutuhan klinik Anda</h2>
          <div className="mb-10 flex flex-wrap items-center gap-4">
            <div className="flex gap-2 rounded-xl bg-white p-1.5 shadow-sm">
              {DURATIONS.map((d) => (
                <button type="button" key={d.key} onClick={() => setDuration(d.key)} className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${duration === d.key ? 'bg-[#1868DB] text-white' : 'text-[#5C6B7A] hover:bg-[#EAF2FE]'}`}>{d.label}</button>
              ))}
            </div>
            <p className="text-sm"><span className="font-bold text-[#D6336C]">Diskon 5%</span> + hingga <span className="font-bold text-[#D6336C]">12,5%</span> untuk durasi 6–24 bulan</p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            {PLANS.map((plan) => <PriceCard key={plan.key} plan={plan} duration={duration} open={allOpen} onToggle={() => setAllOpen((cur) => !cur)} />)}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="grid items-center gap-12 md:grid-cols-2">
          <img src="/images/logo/klinik3.webp" alt="Tampilan aplikasi" className="w-full order-first md:order-none" />
          <div>
            <h2 className="mb-6 font-[Plus_Jakarta_Sans] text-3xl font-extrabold text-[#0B1F2E]">Siap optimalkan operasional klinik Anda?</h2>
            <ul className="space-y-4 text-[#33424F]">
              {['Fitur lengkap dan berbasis web', 'Terintegrasi SATUSEHAT, PCare BPJS, Mobile JKN', 'Dukungan implementasi di fasyankes', 'Kamus Obat Elektronik terintegrasi RxPERT'].map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#EAF7F1] text-[#0E9C93]"><Check size={14} /></span>{item}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-4">
              <a href="/partner/register" className="rounded-lg bg-[#1868DB] px-6 py-3 font-[Plus_Jakarta_Sans] font-bold text-white hover:bg-[#0F4EA8]">Daftar Sekarang</a>
              <button type="button" className="rounded-lg border border-[#1868DB] px-6 py-3 font-[Plus_Jakarta_Sans] font-bold text-[#1868DB] hover:bg-[#EAF2FE]">Jadwalkan demo</button>
            </div>
          </div>
        </div>
      </section>

      {/* Partner logos marquee */}
      <section className="overflow-hidden bg-white py-16">
        <div className="mx-auto max-w-7xl px-6">
          <p className="mb-8 text-center text-sm font-semibold text-[#8A9AAA]">Dipercaya oleh berbagai klinik dan mitra</p>
        </div>
        <div className="relative mb-6 h-14 overflow-hidden" style={{ maskImage: 'linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)', WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)' }}>
          <div className="marquee-track flex items-center gap-12 whitespace-nowrap w-max" style={{ animationDuration: '20s', animationName: 'marquee-left' }}>
            {logoRow1.map((src, i) => <img key={`r1-${i}`} src={`/images/${src}`} alt="" className="h-12 w-auto shrink-0 object-contain opacity-90 transition hover:opacity-100" />)}
          </div>
        </div>
        <div className="relative h-14 overflow-hidden" style={{ maskImage: 'linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)', WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)' }}>
          <div className="marquee-track flex items-center gap-12 whitespace-nowrap w-max" style={{ animationDuration: '24s', animationName: 'marquee-right' }}>
            {logoRow2.map((src, i) => <img key={`r2-${i}`} src={`/images/${src}`} alt="" className="h-12 w-auto shrink-0 object-contain opacity-90 transition hover:opacity-100" />)}
          </div>
        </div>
      </section>
    </div>
  );
}
