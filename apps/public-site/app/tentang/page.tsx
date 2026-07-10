'use client';

import { useState } from 'react';
import {
  Target,
  Eye,
  HeartHandshake,
  ShieldCheck,
  Users,
  Building2,
  Rocket,
  Award,
  Lightbulb,
  Quote,
  ArrowUpRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

/* ------------------------------------------------------------------
   Tentang Kami — company about page.
   Diadaptasi dari prototype (klinik/src/routes/Tentang.tsx), sama
   persis secara visual — cuma sumber gambar diganti dari
   import.meta.glob (Vite) ke path statis /images/... (Next public/).

   Palette
   - ink #0B1F2E  slate #52667A  paper #FFFFFF  mist #F3F8FB
   - brand #1868DB  brand-ink #0F4EA8  teal #0E9C93  honey #F4C542
   Type — sudah di-load global lewat <link> di app/layout.tsx:
   Headings: "Plus Jakarta Sans" 700/800   Body: "Inter" 400/500/600
------------------------------------------------------------------- */

const krakatauLogo = '/images/logo/KIT.png';
// Foto sampul BUKU — sengaja terpisah dari foto tiap babak, supaya
// sampul tidak "nyontek" foto babak manapun.
const bookCoverImg = '/images/Logo.png';

const STATS = [
  { label: 'Klinik Terpasang', value: '450+', icon: <Building2 size={20} /> },
  { label: 'Pasien Terlayani', value: '150K+', icon: <Users size={20} /> },
  { label: 'Kota Tersebar', value: '60+', icon: <Rocket size={20} /> },
  { label: 'Tahun Beroperasi', value: '6+', icon: <Award size={20} /> },
];

const VALUES = [
  {
    icon: <ShieldCheck size={24} />,
    title: 'Keamanan Data',
    desc: 'Setiap data pasien dan klinik dilindungi enkripsi dan mengikuti standar keamanan yang ketat.',
  },
  {
    icon: <HeartHandshake size={24} />,
    title: 'Berpihak pada Pengguna',
    desc: 'Setiap fitur dirancang berdasarkan masukan nyata dari tenaga kesehatan dan klinik mitra.',
  },
  {
    icon: <Lightbulb size={24} />,
    title: 'Terus Berinovasi',
    desc: 'Kami memperbarui sistem secara berkala mengikuti regulasi dan kebutuhan layanan kesehatan terkini.',
  },
  {
    icon: <Users size={24} />,
    title: 'Kolaboratif',
    desc: 'Bekerja sama dengan Kemenkes, BPJS, dan mitra layanan kesehatan untuk ekosistem yang terhubung.',
  },
];

// Buku sejarah — TANPA label tahun. "layout" menentukan sisi mana foto
// "diberi ruang lebih" (top/bottom/left/right), sekaligus sisi mana teks
// mengambang, supaya tidak ada dua halaman berturut-turut yang terasa sama.
const TIMELINE = [
  {
    chapter: 'Prolog',
    title: 'Awal mula',
    desc: 'Dimulai sebagai proyek kecil untuk membantu satu klinik keluarga mengelola rekam medis secara digital.',
    image: '/images/book-5.png',
    layout: 'top',
    quote: 'Semua dimulai dari satu klinik keluarga yang ingin lebih rapi mengelola data pasiennya.',
  },
  {
    chapter: 'Bab I',
    title: 'Ekspansi produk',
    desc: 'Meluncurkan modul pembayaran, inventori, dan integrasi BPJS untuk klinik pratama di seluruh Indonesia.',
    image: '/images/book-3.png',
    layout: 'right',
    quote: 'Modul demi modul kami tambahkan, mengikuti apa yang benar-benar dibutuhkan klinik.',
  },
  {
    chapter: 'Bab II',
    title: 'Integrasi nasional',
    desc: 'Resmi terhubung dengan SATUSEHAT dan Mobile JKN, mendukung interoperabilitas data kesehatan nasional.',
    image: '/images/book-4.png',
    layout: 'left',
    quote: 'Terhubung dengan SATUSEHAT bukan sekadar fitur — ini komitmen pada standar nasional.',
  },
  {
    chapter: 'Bab III',
    title: 'Hari ini',
    desc: 'Dipercaya oleh ratusan klinik dari Sabang sampai Merauke, terus tumbuh bersama mitra layanan kesehatan.',
    image: '/images/book-2.png',
    layout: 'bottom',
    quote: 'Dari satu klinik keluarga, kini ratusan klinik mempercayakan operasionalnya pada kami.',
  },
];

const LEADERS = [
  { name: 'Ahmad Sanusi', role: 'Co-Founder & CEO', initials: 'AS', color: 'bg-[#DCE7FB] text-[#123E8F]' },
  { name: 'Sanusi Ahmad', role: 'Co-Founder & CTO', initials: 'SA', color: 'bg-[#DFF3F1] text-[#0E7C74]' },
  { name: 'Sanusi', role: 'Head of Product', initials: 'S', color: 'bg-[#FCEEB5] text-[#8A6D00]' },
  { name: 'Ahmad', role: 'Head of Partnerships', initials: 'A', color: 'bg-[#FBE1DC] text-[#B3401F]' },
];

const PARENT_COMPANY = {
  name: 'Krakatau Informasi Teknologi',
  short: 'Krakatau Information Technology',
  desc: 'SIM Klinik dikembangkan dan dikelola oleh Krakatau Informasi Teknologi, perusahaan teknologi informasi yang berpengalaman membangun sistem digital untuk sektor kesehatan, industri, dan pemerintahan di Indonesia.',
  points: [
    'Tim engineering dan support berbasis lokal',
    'Berpengalaman membangun sistem enterprise skala besar',
    'Komitmen jangka panjang terhadap keamanan dan keberlanjutan data',
  ],
};

function WhatsAppIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="#FFFFFF">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.29-1.39a9.9 9.9 0 0 0 4.75 1.21h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.87 9.87 0 0 0 12.04 2zm5.8 14.16c-.24.68-1.4 1.3-1.93 1.38-.49.08-1.11.11-1.79-.11-.41-.13-.94-.3-1.62-.6-2.85-1.23-4.71-4.1-4.85-4.29-.14-.19-1.16-1.54-1.16-2.94 0-1.4.73-2.09.99-2.37.26-.29.57-.36.76-.36.19 0 .38 0 .55.01.18.01.41-.07.64.49.24.58.81 2 .88 2.14.07.14.12.31.02.5-.09.19-.14.31-.28.48-.14.16-.29.36-.42.49-.14.14-.28.29-.12.57.16.28.71 1.17 1.53 1.9 1.05.94 1.93 1.23 2.21 1.37.28.14.44.12.61-.07.16-.19.7-.81.88-1.09.19-.28.37-.23.62-.14.26.09 1.63.77 1.91.91.28.14.47.21.53.33.07.12.07.68-.17 1.36z" />
    </svg>
  );
}

/* ====================================================================
   🎨 TEMA WARNA BUKU — GANTI SEMUA WARNA BUKU DARI SINI SAJA.
   ==================================================================== */
const BOOK_THEME = {
  bookColor: '#123A63',
  baseBg: '#0A2138',
  pageBorder: 'rgba(255,255,255,0.10)',
  titleText: '#FFFFFF',
  bodyText: '#D7E3F0',
  badgeBg: 'rgba(10,20,35,0.55)',
  badgeText: '#FFFFFF',
  pageNumberText: 'rgba(255,255,255,0.55)',
  hintText: '#F4C542',
  chapterLabelText: '#8FC0FF',
  ruleColor: 'rgba(255,255,255,0.18)',
  quoteText: '#DCE7FB',
  quoteIconColor: 'rgba(143,192,255,0.5)',
  quoteWatermarkColor: 'rgba(255,255,255,0.06)',
  scrimRGB: '6,15,26',
};

function textScrim() {
  const c = BOOK_THEME.scrimRGB;
  return `rgba(${c},0.5)`;
}

/* ------------------------------------------------------------------
   BookTimeline — "Perjalanan Kami" sebagai buku sejarah sungguhan.
   Foto jadi LATAR (z-0) di seluruh halaman; teks mengambang di atasnya
   (z-10) dengan scrim gradasi tipis. `layout` menentukan sisi teks
   mengambang, berganti-ganti tiap halaman.
------------------------------------------------------------------- */
function BookTimeline({ data }: { data: typeof TIMELINE }) {
  const [opened, setOpened] = useState(false);
  const [page, setPage] = useState(0);
  const total = data.length;

  const next = () => setPage((p) => Math.min(p + 1, total));
  const prev = () => setPage((p) => Math.max(p - 1, 0));
  const closeBook = () => {
    setOpened(false);
    setPage(0);
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 px-1">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#0E9C93] sm:text-xs">
          <BookOpen size={14} /> {opened ? 'Klik halaman untuk membuka' : 'Klik buku untuk membuka'}
        </span>
        {opened ? (
          <span className="flex items-center gap-3">
            <span className="font-[Plus_Jakarta_Sans] text-xs font-bold text-[#8A9AAA]">
              Hal. {Math.min(page + 1, total)} / {total}
            </span>
            <button
              type="button"
              onClick={closeBook}
              className="text-[11px] font-semibold text-[#8A9AAA] underline decoration-dotted underline-offset-2 hover:text-[#1868DB]"
            >
              Tutup buku
            </button>
          </span>
        ) : (
          <span className="font-[Plus_Jakarta_Sans] text-xs font-bold text-[#8A9AAA]">Buku tertutup</span>
        )}
      </div>

      <div
        className="relative mx-auto h-[400px] select-none sm:h-[460px] md:h-[520px]"
        style={{
          perspective: '2400px',
          width: '100%',
          maxWidth: opened ? '860px' : '420px',
          transition: 'max-width 700ms cubic-bezier(.4,.1,.2,1)',
        }}
      >
        {opened && (
          <div className="pointer-events-none absolute inset-y-3 left-1/2 z-30 w-3 -translate-x-1/2 bg-black/20 sm:w-6" />
        )}

        <div
          className="absolute inset-y-0 left-0 z-0 flex w-1/2 flex-col justify-between overflow-hidden rounded-l-2xl border p-2.5 text-white shadow-inner sm:p-4 md:p-5 lg:p-7"
          style={{ backgroundColor: BOOK_THEME.bookColor, borderColor: BOOK_THEME.pageBorder }}
        >
          <div className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center">
            <div
              className="relative flex h-20 w-20 items-center justify-center rounded-full border border-white/15 sm:h-28 sm:w-28 md:h-32 md:w-32 lg:h-44 lg:w-44"
              style={{ transform: 'rotate(-9deg)' }}
            >
              <div className="absolute inset-2 rounded-full border border-white/10 sm:inset-3" style={{ transform: 'rotate(16deg)' }} />
              <div className="absolute inset-0 rounded-full border border-dashed border-white/10" style={{ transform: 'rotate(-24deg)' }} />
              <img
                src={krakatauLogo}
                alt=""
                className="h-10 w-10 object-contain opacity-90 sm:h-16 sm:w-16 md:h-[72px] md:w-[72px] lg:h-24 lg:w-24"
                style={{ transform: 'rotate(9deg)', filter: 'brightness(0) invert(1) drop-shadow(0 6px 12px rgba(0,0,0,0.4))' }}
              />
            </div>
          </div>

          <div className="relative z-10">
            <p className="mb-1 hidden text-[11px] font-bold uppercase tracking-widest text-white/60 sm:block">Sebuah kisah</p>
            <p className="font-[Plus_Jakarta_Sans] text-[11px] font-extrabold leading-snug sm:text-sm md:text-base lg:text-2xl">
              Perjalanan Klinik Pintar
            </p>
          </div>
          <div className="relative z-10">
            <BookOpen size={16} className="mb-1.5 text-white/50 sm:mb-2 sm:h-5 sm:w-5 md:mb-3 lg:h-[26px] lg:w-[26px]" />
            <p className="hidden text-[10px] leading-relaxed text-white/70 sm:block md:text-[11px] lg:text-xs">
              Dari satu klinik keluarga, menjadi mitra ratusan klinik di seluruh Indonesia. Setiap babak, satu langkah baru.
            </p>
          </div>
        </div>

        <div
          className="absolute inset-y-0 right-0 z-0 w-1/2 overflow-hidden rounded-r-2xl border shadow-inner"
          style={{ backgroundColor: BOOK_THEME.bookColor, borderColor: BOOK_THEME.pageBorder }}
        >
          {opened && page === total && (
            <>
              <img
                src={krakatauLogo}
                alt=""
                aria-hidden
                className="pointer-events-none absolute -bottom-6 -right-6 h-24 w-24 object-contain opacity-[0.14] sm:-bottom-10 sm:-right-10 sm:h-40 sm:w-40 md:-bottom-14 md:-right-14 md:h-64 md:w-64 lg:-bottom-16 lg:-right-16 lg:h-72 lg:w-72"
                style={{ filter: 'brightness(0) invert(1)', transform: 'rotate(8deg)' }}
              />
              <div className="relative z-10 flex h-full flex-col items-center justify-center gap-1.5 p-2.5 text-center text-white sm:gap-3 sm:p-5 md:p-8">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-white/10 sm:h-9 sm:w-9 md:h-12 md:w-12">
                  <BookOpen size={13} className="text-white/80 sm:h-4 sm:w-4 md:h-[22px] md:w-[22px]" />
                </span>
                <p className="font-[Plus_Jakarta_Sans] text-[11px] font-extrabold leading-snug sm:text-sm md:text-xl">
                  Dan kisah ini terus berlanjut
                </p>
                <p className="hidden max-w-[220px] text-[11px] leading-relaxed text-white/70 sm:block sm:text-xs">
                  Babak berikutnya sedang kami tulis bersama ratusan klinik mitra di seluruh Indonesia.
                </p>
                <button
                  type="button"
                  onClick={() => setPage(0)}
                  className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-1 text-[9px] font-bold uppercase tracking-wide text-white/90 transition hover:bg-white/20 sm:mt-1 sm:gap-1.5 sm:px-4 sm:py-2 sm:text-xs"
                >
                  Baca dari awal <ChevronRight size={12} className="sm:hidden" />
                  <ChevronRight size={14} className="hidden sm:block" />
                </button>
              </div>
            </>
          )}
        </div>

        {data.map((t, i) => {
          const flipped = i < page;
          const zIndex = flipped ? i + 1 : 2 * total - i;
          const isNextToOpen = i === page;
          const imgSrc = t.image;
          const layout = t.layout as 'top' | 'bottom' | 'left' | 'right';
          const isLastChapter = i === data.length - 1;

          const textSide = layout === 'top' ? 'bottom' : layout === 'bottom' ? 'top' : layout === 'left' ? 'right' : 'left';
          const isVertical = textSide === 'top' || textSide === 'bottom';
          const textAreaClass = isVertical
            ? 'absolute inset-x-0 flex flex-col p-2.5 sm:p-4 md:p-6 ' +
              (textSide === 'bottom' ? 'bottom-0 justify-end' : 'top-0 justify-start') +
              ' h-[64%] sm:h-[60%] md:h-[58%]'
            : 'absolute inset-y-0 flex flex-col justify-center p-2.5 sm:p-4 md:p-6 ' +
              (textSide === 'right' ? 'right-0 justify-end' : 'left-0') +
              ' w-[92%] sm:w-[80%] md:w-[62%]';

          return (
            <div
              key={t.chapter}
              onClick={() => opened && (flipped ? setPage(i) : setPage(i + 1))}
              className={`absolute inset-y-0 right-0 w-1/2 transition-transform duration-[750ms] ease-[cubic-bezier(.4,.1,.2,1)] ${
                opened ? 'cursor-pointer' : 'cursor-default'
              }`}
              style={{
                transformStyle: 'preserve-3d',
                transformOrigin: 'left center',
                transform: flipped ? 'rotateY(-180deg)' : 'rotateY(0deg)',
                zIndex,
              }}
            >
              {/* ============ SISI DEPAN ============ */}
              <div
                className="absolute inset-0 overflow-hidden rounded-r-2xl border shadow-[6px_0_16px_-8px_rgba(0,0,0,0.35)]"
                style={{ backfaceVisibility: 'hidden', backgroundColor: BOOK_THEME.bookColor, borderColor: BOOK_THEME.pageBorder }}
              >
                <img
                  src={imgSrc}
                  alt={t.title}
                  className="pointer-events-none absolute left-1/2 top-1/2 z-0 h-[130%] w-[130%] -translate-x-1/2 -translate-y-1/2 object-cover"
                  style={{ objectPosition: layout }}
                />

                <div className="pointer-events-none absolute inset-0 z-[5]" style={{ backgroundColor: textScrim() }} />

                <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between p-1.5 sm:p-3 md:p-5">
                  <span
                    className="inline-flex items-center rounded-full px-1.5 py-0.5 font-[Plus_Jakarta_Sans] text-[9px] font-bold backdrop-blur-sm sm:px-2.5 sm:py-1 sm:text-[11px] md:text-xs"
                    style={{ backgroundColor: BOOK_THEME.badgeBg, color: BOOK_THEME.badgeText }}
                  >
                    {t.chapter}
                  </span>
                  {opened && isNextToOpen && page === 0 && (
                    <span
                      className="hidden items-center gap-1 text-[10px] font-semibold animate-pulse sm:inline-flex sm:text-[11px]"
                      style={{ color: BOOK_THEME.hintText }}
                    >
                      Klik untuk buka <ChevronRight size={12} />
                    </span>
                  )}
                </div>

                <div className={`z-10 ${textAreaClass}`}>
                  <h3 className="mb-1 font-[Plus_Jakarta_Sans] text-[11px] font-bold sm:mb-1.5 sm:text-sm md:mb-2 md:text-lg" style={{ color: BOOK_THEME.titleText }}>
                    {t.title}
                  </h3>
                  <p className="max-w-full text-[9px] leading-relaxed sm:max-w-[95%] sm:text-[11px] md:max-w-[85%] md:text-sm" style={{ color: BOOK_THEME.bodyText }}>
                    {t.desc}
                  </p>
                  <p className="mt-1 hidden font-[Plus_Jakarta_Sans] text-[10px] font-semibold sm:mt-2 sm:block md:mt-3 md:text-[11px]" style={{ color: BOOK_THEME.pageNumberText }}>
                    Hal. {i + 1}
                  </p>
                </div>
              </div>

              {/* ============ SISI BELAKANG — halaman "kutipan bab" ============ */}
              <div
                className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-l-2xl border p-2.5 sm:p-4 md:p-6 lg:p-8"
                style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', backgroundColor: BOOK_THEME.bookColor, borderColor: BOOK_THEME.pageBorder }}
              >
                {isLastChapter ? (
                  <img
                    src={krakatauLogo}
                    alt=""
                    aria-hidden
                    className="pointer-events-none absolute -bottom-6 -right-6 z-0 h-24 w-24 object-contain opacity-[0.16] sm:-bottom-10 sm:-right-10 sm:h-36 sm:w-36 md:-bottom-16 md:-right-16 md:h-56 md:w-56 lg:-bottom-20 lg:-right-20 lg:h-80 lg:w-80"
                    style={{ filter: 'brightness(0) invert(1)', transform: 'rotate(-10deg)' }}
                  />
                ) : (
                  <Quote
                    size={70}
                    className="pointer-events-none absolute -right-3 -top-3 sm:h-[110px] sm:w-[110px] sm:-right-5 sm:-top-5 md:h-[180px] md:w-[180px] md:-right-8 md:-top-8"
                    style={{ color: BOOK_THEME.quoteWatermarkColor }}
                    aria-hidden
                  />
                )}

                <div className="relative">
                  <span className="font-[Plus_Jakarta_Sans] text-[9px] font-bold uppercase tracking-widest sm:text-[11px] md:text-xs" style={{ color: BOOK_THEME.chapterLabelText }}>
                    {t.chapter}
                  </span>
                  <div className="mt-1.5 h-px w-6 sm:mt-2 sm:w-8 md:mt-3 md:w-10" style={{ backgroundColor: BOOK_THEME.ruleColor }} />
                </div>

                <div className="relative">
                  <Quote size={13} style={{ color: BOOK_THEME.quoteIconColor }} className="mb-1.5 sm:mb-2 sm:h-4 sm:w-4 md:mb-3 md:h-5 md:w-5" />
                  <p className="font-[Plus_Jakarta_Sans] text-[10px] font-semibold italic leading-relaxed sm:text-xs md:text-sm lg:text-base" style={{ color: BOOK_THEME.quoteText }}>
                    &ldquo;{t.quote}&rdquo;
                  </p>
                </div>

                <p className="relative hidden text-right font-[Plus_Jakarta_Sans] text-[11px] font-semibold sm:block" style={{ color: BOOK_THEME.pageNumberText }}>
                  Hal. {i + 1}
                </p>
              </div>
            </div>
          );
        })}

        {/* ============ SAMPUL LUAR (buku tertutup) ============ */}
        <div
          onClick={() => !opened && setOpened(true)}
          aria-hidden={opened}
          className="absolute inset-0 z-40 overflow-hidden rounded-2xl border text-center text-white transition-all duration-700 ease-[cubic-bezier(.4,.1,.2,1)]"
          style={{
            backgroundColor: BOOK_THEME.bookColor,
            borderColor: BOOK_THEME.pageBorder,
            transformOrigin: 'left center',
            transformStyle: 'preserve-3d',
            transform: opened ? 'rotateY(-150deg)' : 'rotateY(0deg)',
            opacity: opened ? 0 : 1,
            pointerEvents: opened ? 'none' : 'auto',
            cursor: opened ? 'default' : 'pointer',
            boxShadow: opened ? 'none' : '6px 6px 0 rgba(255,255,255,0.06), 12px 12px 0 rgba(255,255,255,0.03)',
          }}
        >
          <img src={bookCoverImg} alt="" className="absolute inset-0 z-0 h-full w-full object-contain" style={{ objectPosition: 'bottom' }} />
          <div className="absolute inset-0 z-[5]" style={{ backgroundColor: 'rgba(6,15,26,0.55)' }} />

          <div className="relative z-10 flex h-full flex-col items-center justify-center gap-2.5 p-6 sm:gap-3 sm:p-8">
            <BookOpen size={32} className="text-white/70 sm:h-10 sm:w-10" />
            <p className="font-[Plus_Jakarta_Sans] text-xl font-extrabold sm:text-2xl">Perjalanan Klinik Pintar</p>
            <p className="max-w-[240px] text-xs leading-relaxed text-white/70 sm:max-w-xs sm:text-sm">
              {total} babak kisah kami, dari langkah pertama hingga hari ini.
            </p>
            <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-[11px] font-bold uppercase tracking-wide text-white/90 animate-pulse sm:text-xs">
              Klik untuk membuka <ChevronRight size={14} />
            </span>
          </div>
        </div>
      </div>

      {opened && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={prev}
            disabled={page === 0}
            className="grid h-10 w-10 place-items-center rounded-full border border-[#E4EBF1] bg-white text-[#1868DB] shadow-sm transition hover:bg-[#EAF2FE] disabled:cursor-not-allowed disabled:opacity-30"
            aria-label="Halaman sebelumnya"
          >
            <ChevronLeft size={18} />
          </button>

          <div className="flex items-center gap-1.5">
            {data.map((t, i) => (
              <button
                key={t.chapter}
                type="button"
                onClick={() => setPage(i + 1)}
                aria-label={`Ke ${t.chapter}`}
                title={t.chapter}
                className={`h-1.5 rounded-full transition-all ${i < page ? 'w-6 bg-[#1868DB]' : 'w-1.5 bg-[#D6E1EC]'}`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={next}
            disabled={page === total}
            className="grid h-10 w-10 place-items-center rounded-full border border-[#E4EBF1] bg-white text-[#1868DB] shadow-sm transition hover:bg-[#EAF2FE] disabled:cursor-not-allowed disabled:opacity-30"
            aria-label="Halaman berikutnya"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </div>
  );
}

export default function TentangKamiPage() {
  return (
    <div className="min-h-screen bg-white font-[Inter] text-[#33424F]">
      {/* ---------------- Hero ---------------- */}
      <section className="bg-gradient-to-b from-[#F3F8FB] to-white px-6 pt-16 pb-14 md:pt-24 md:pb-20">
        <div className="mx-auto max-w-3xl text-center">
          <p className="mb-3 text-sm font-bold uppercase tracking-wide text-[#0E9C93]">Tentang Kami</p>
          <h1 className="mb-6 font-[Plus_Jakarta_Sans] text-4xl font-extrabold leading-[1.15] text-[#0B1F2E] md:text-5xl">
            Membantu klinik di Indonesia melayani pasien lebih baik
          </h1>
          <p className="mx-auto max-w-xl text-base leading-relaxed text-[#5C6B7A]">
            Kami membangun sistem rekam medis elektronik yang sederhana, aman, dan
            terhubung dengan layanan kesehatan nasional — supaya tenaga medis bisa
            fokus merawat pasien, bukan mengurus administrasi.
          </p>
        </div>
      </section>

      {/* ---------------- Dikembangkan Oleh ---------------- */}
      <section className="mx-auto max-w-6xl px-6 py-14">
        <div className="overflow-hidden rounded-3xl border border-[#E4EBF1] bg-[#F3F8FB] md:grid md:grid-cols-[auto_1fr] md:items-center">
          <div className="flex items-center justify-center p-8 md:p-10">
            <img src={krakatauLogo} alt="Logo PT Krakatau Informasi Teknologi" className="h-32 w-32 object-contain md:h-40 md:w-40" />
          </div>

          <div className="px-8 pb-8 md:py-10 md:pl-0 md:pr-10">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[#0E9C93]">Dikembangkan Oleh</p>
            <h2 className="mb-1 font-[Plus_Jakarta_Sans] text-2xl font-extrabold text-[#0B1F2E]">{PARENT_COMPANY.name}</h2>
            <p className="mb-4 text-sm font-semibold text-[#8A9AAA]">{PARENT_COMPANY.short}</p>
            <p className="mb-5 max-w-2xl text-sm leading-relaxed text-[#5C6B7A]">{PARENT_COMPANY.desc}</p>

            <ul className="mb-6 space-y-2">
              {PARENT_COMPANY.points.map((point) => (
                <li key={point} className="flex items-start gap-2 text-sm text-[#33424F]">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#EAF2FE] text-[#1868DB]">
                    <ShieldCheck size={12} />
                  </span>
                  {point}
                </li>
              ))}
            </ul>

            <button type="button" className="inline-flex items-center gap-1.5 font-[Plus_Jakarta_Sans] text-sm font-bold text-[#1868DB] hover:text-[#0F4EA8]">
              Kunjungi profil perusahaan
              <ArrowUpRight size={16} />
            </button>
          </div>
        </div>
      </section>

      {/* ---------------- Stats ---------------- */}
      <section className="mx-auto max-w-6xl px-6 py-14">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label} className="rounded-2xl border border-[#E4EBF1] bg-white p-6 text-center shadow-sm">
              <span className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-xl bg-[#EAF2FE] text-[#1868DB]">{s.icon}</span>
              <p className="font-[Plus_Jakarta_Sans] text-2xl font-extrabold text-[#0B1F2E]">{s.value}</p>
              <p className="mt-1 text-xs font-semibold text-[#8A9AAA]">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- Visi & Misi ---------------- */}
      <section className="mx-auto max-w-6xl px-6 py-14">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-[#E4EBF1] bg-[#F3F8FB] p-8">
            <span className="mb-4 grid h-12 w-12 place-items-center rounded-xl bg-white text-[#1868DB] shadow-sm">
              <Eye size={22} />
            </span>
            <h2 className="mb-3 font-[Plus_Jakarta_Sans] text-xl font-bold text-[#0B1F2E]">Visi Kami</h2>
            <p className="text-sm leading-relaxed text-[#5C6B7A]">
              Menjadi sistem manajemen klinik paling dipercaya di Indonesia, yang
              menghubungkan setiap fasilitas kesehatan primer dalam satu ekosistem
              data yang aman dan interoperable.
            </p>
          </div>
          <div className="rounded-2xl border border-[#E4EBF1] bg-[#F3F8FB] p-8">
            <span className="mb-4 grid h-12 w-12 place-items-center rounded-xl bg-white text-[#0E9C93] shadow-sm">
              <Target size={22} />
            </span>
            <h2 className="mb-3 font-[Plus_Jakarta_Sans] text-xl font-bold text-[#0B1F2E]">Misi Kami</h2>
            <ul className="space-y-2 text-sm leading-relaxed text-[#5C6B7A]">
              <li>• Menyederhanakan operasional klinik dari pendaftaran hingga pelaporan.</li>
              <li>• Memastikan data pasien tercatat aman sesuai standar Kemenkes.</li>
              <li>• Menghubungkan klinik dengan SATUSEHAT, BPJS, dan Mobile JKN.</li>
              <li>• Mendampingi klinik dari kota besar hingga daerah terpencil.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* ---------------- Nilai-nilai ---------------- */}
      <section className="bg-[#F3F8FB] px-6 py-16">
        <div className="mx-auto max-w-6xl">
          <div className="mb-10 max-w-xl">
            <p className="mb-2 text-sm font-bold uppercase tracking-wide text-[#0E9C93]">Nilai Kami</p>
            <h2 className="font-[Plus_Jakarta_Sans] text-3xl font-extrabold text-[#0B1F2E]">Prinsip yang kami pegang setiap hari</h2>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((v) => (
              <div key={v.title} className="rounded-2xl border border-[#E4EBF1] bg-white p-6 shadow-sm">
                <span className="mb-4 grid h-11 w-11 place-items-center rounded-xl bg-[#EAF2FE] text-[#1868DB]">{v.icon}</span>
                <h3 className="mb-2 font-[Plus_Jakarta_Sans] font-bold text-[#0B1F2E]">{v.title}</h3>
                <p className="text-sm leading-relaxed text-[#5C6B7A]">{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- Perjalanan Kami (Book Flip) ---------------- */}
      <section className="mx-auto max-w-4xl px-6 py-20">
        <div className="mb-10 text-center">
          <p className="mb-2 text-sm font-bold uppercase tracking-wide text-[#0E9C93]">Perjalanan Kami</p>
          <h2 className="font-[Plus_Jakarta_Sans] text-3xl font-extrabold text-[#0B1F2E]">Dari satu klinik, kini ratusan klinik</h2>
        </div>

        <BookTimeline data={TIMELINE} />
      </section>

      {/* ---------------- Tim Kami ---------------- */}
      <section className="bg-[#F3F8FB] px-6 py-16">
        <div className="mx-auto max-w-6xl">
          <div className="mb-10 max-w-xl">
            <p className="mb-2 text-sm font-bold uppercase tracking-wide text-[#0E9C93]">Tim Kami</p>
            <h2 className="font-[Plus_Jakarta_Sans] text-3xl font-extrabold text-[#0B1F2E]">Orang-orang di balik layar</h2>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {LEADERS.map((p) => (
              <div key={p.name} className="rounded-2xl border border-[#E4EBF1] bg-white p-6 text-center shadow-sm">
                <span className={`mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full font-[Plus_Jakarta_Sans] text-lg font-bold ${p.color}`}>
                  {p.initials}
                </span>
                <p className="font-[Plus_Jakarta_Sans] font-bold text-[#0B1F2E]">{p.name}</p>
                <p className="mt-1 text-xs text-[#8A9AAA]">{p.role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- Kutipan ---------------- */}
      <section className="mx-auto max-w-3xl px-6 py-20 text-center">
        <Quote size={28} className="mx-auto mb-5 text-[#1868DB]" />
        <p className="font-[Plus_Jakarta_Sans] text-xl font-semibold leading-relaxed text-[#0B1F2E] md:text-2xl">
          &ldquo;Kami percaya teknologi yang baik seharusnya tidak terasa seperti teknologi
          — cukup membuat pekerjaan tenaga medis jadi lebih ringan setiap hari.&rdquo;
        </p>
        <p className="mt-5 text-sm font-semibold text-[#8A9AAA]">Tim Klinik Pintar</p>
      </section>

      {/* ---------------- CTA ---------------- */}
      <section className="mx-auto max-w-4xl px-6 pb-24 text-center">
        <div className="rounded-3xl bg-gradient-to-br from-[#1868DB] to-[#0F4EA8] px-8 py-14 text-white">
          <h2 className="mb-4 font-[Plus_Jakarta_Sans] text-2xl font-extrabold md:text-3xl">
            Ingin klinik Anda ikut bertransformasi digital?
          </h2>
          <p className="mx-auto mb-8 max-w-lg text-sm leading-relaxed text-white/80">
            Bergabunglah dengan ratusan klinik yang sudah mempercayakan operasionalnya kepada kami.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <a
              href="/partner"
              className="rounded-lg bg-white px-6 py-3 font-[Plus_Jakarta_Sans] font-bold text-[#1868DB] hover:bg-[#F3F8FB]"
            >
              Daftar Sekarang
            </a>
            <button
              type="button"
              onClick={() => window.open('https://wa.me/6281234567890?text=Halo%2C%20saya%20ingin%20bertanya%20tentang%20layanan%20klinik', '_blank')}
              className="flex items-center justify-center gap-2 rounded-lg bg-[#25D366] px-6 py-3 font-[Plus_Jakarta_Sans] font-bold text-white hover:bg-[#1EBE5A]"
            >
              <WhatsAppIcon size={18} />
              Hubungi Kami
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
