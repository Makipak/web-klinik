'use client';

import { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Check,
  ChevronDown,
  ThumbsUp,
  Network,
  BedDouble,
  ShieldCheck,
  Building2,
  User,
  Phone,
  Mail,
  MapPin,
  CircleCheck,
  AlertCircle,
  Loader2,
  Lock,
} from 'lucide-react';
import { apiPost, ApiError } from '../../../lib/api';

const CLINIC_CONSOLE_URL = process.env.NEXT_PUBLIC_CLINIC_CONSOLE_URL ?? 'http://localhost:3003';

/* ------------------------------------------------------------------
   Form Pendaftaran Klinik (jadi mitra/tenant SIM-Klinik) — 3 langkah:
   Isi Data -> Pilih Paket -> Konfirmasi. Diadaptasi dari prototype
   (klinik/src/routes/klinik/FormClinic.tsx).

   Catatan: sebelumnya route ini isinya alur pendaftaran PASIEN (NIK
   lookup) yang salah tempel dari prototype — sudah dipindah ke
   app/pasien/page.tsx, tempat yang benar untuk alur itu.
------------------------------------------------------------------- */

const FASKES_TYPES = [
  'Klinik Pratama',
  'Klinik Utama',
  'Praktik Dokter Mandiri',
  'Praktik Dokter Mandiri Gigi',
  'Puskesmas',
  'Apotek',
  'Laboratorium',
  'Rumah Sakit',
];

const JABATAN_OPTIONS = ['Pemilik / Manajer Faskes', 'Dokter', 'Staf Faskes', 'Lainnya'];

const REFERRAL_OPTIONS = ['Google', 'Asosiasi/komunitas', 'Media sosial', 'Event', 'Lainnya'];

type Plan = {
  key: string;
  name: string;
  tagline: string;
  price: string;
  unit: string;
  highlight: { icon: React.ReactNode; text: string } | null;
  fitur: string[];
};

const PLANS: Plan[] = [
  {
    key: 'mandiri',
    name: 'Mandiri',
    tagline: 'Cocok untuk praktik mandiri',
    price: 'Rp0',
    unit: '/Gratis',
    highlight: null,
    fitur: ['Modul RME', '1 Poliklinik', '4 Akun', 'Tanpa Batas Pasien'],
  },
  {
    key: 'siap',
    name: 'Siap',
    tagline: 'Cocok untuk klinik pratama',
    price: 'Rp285ribu',
    unit: '/bulan',
    highlight: { icon: <ThumbsUp size={14} />, text: 'Paling populer' },
    fitur: ['Semua di Paket Mandiri', 'Modul Pembayaran & Inventori', 'Integrasi SATUSEHAT'],
  },
  {
    key: 'jaringan',
    name: 'Tumbuh Jaringan',
    tagline: 'Cocok untuk klinik jejaring',
    price: 'Rp570ribu',
    unit: '/bulan',
    highlight: { icon: <Network size={14} />, text: 'Untuk Klinik Jejaring' },
    fitur: ['Semua di Paket Siap', 'Integrasi Antarcabang', 'Modul Telekonsultasi'],
  },
  {
    key: 'ranap',
    name: 'Tumbuh Ranap',
    tagline: 'Cocok untuk klinik rawat inap',
    price: 'Rp570ribu',
    unit: '/bulan',
    highlight: { icon: <BedDouble size={14} />, text: 'Untuk Klinik Ranap' },
    fitur: ['Semua di Paket Siap', 'Modul Rawat Inap', 'Modul Komisi'],
  },
];

const PLAN_NAME_TO_KEY: Record<string, string> = PLANS.reduce(
  (acc, plan) => ({ ...acc, [plan.name.toLowerCase()]: plan.key }),
  {} as Record<string, string>,
);

const DURATIONS = [
  { key: '3', label: '3 Bulan', factor: 1 },
  { key: '6', label: '6 Bulan', factor: 0.95 },
  { key: '12', label: '12 Bulan', factor: 0.9 },
  { key: '24', label: '24 Bulan', factor: 0.875 },
] as const;

const STEPS = [
  { n: 1, label: 'Lengkapi data' },
  { n: 2, label: 'Pilih paket' },
  { n: 3, label: 'Konfirmasi' },
] as const;

function Stepper({ current }: { current: number }) {
  return (
    <div className="mx-auto mb-10 flex max-w-md items-center justify-between">
      {STEPS.map((s, i) => (
        <div key={s.n} className="flex flex-1 items-center">
          <div className="flex flex-col items-center gap-2">
            <span
              className={`grid h-9 w-9 place-items-center rounded-full font-[Plus_Jakarta_Sans] text-sm font-bold transition-colors ${
                current > s.n ? 'bg-[#0E9C93] text-white' : current === s.n ? 'bg-[#1868DB] text-white' : 'bg-[#F3F8FB] text-[#8A9AAA]'
              }`}
            >
              {current > s.n ? <Check size={16} /> : s.n}
            </span>
            <span className={`text-xs font-semibold ${current === s.n ? 'text-[#0B1F2E]' : 'text-[#8A9AAA]'}`}>{s.label}</span>
          </div>
          {i < STEPS.length - 1 && (
            <div className={`mx-2 h-0.5 flex-1 -translate-y-3 rounded ${current > s.n ? 'bg-[#0E9C93]' : 'bg-[#E4EBF1]'}`} />
          )}
        </div>
      ))}
    </div>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
  required?: boolean;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">
        {label}
        {required && <span className="text-[#C0392B]">*</span>}
      </label>
      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full appearance-none rounded-lg border border-[#E4EBF1] bg-white px-4 py-3 text-sm text-[#33424F] outline-none focus:border-[#1868DB]"
        >
          <option value="">Pilih salah satu</option>
          {options.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
        <ChevronDown size={16} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#8A9AAA]" />
      </div>
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
  icon,
  required,
  type = 'text',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  icon?: React.ReactNode;
  required?: boolean;
  type?: string;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">
        {label}
        {required && <span className="text-[#C0392B]">*</span>}
      </label>
      <div className="relative">
        {icon && <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8A9AAA]">{icon}</span>}
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full rounded-lg border border-[#E4EBF1] bg-white py-3 ${icon ? 'pl-11' : 'pl-4'} pr-4 text-sm text-[#33424F] outline-none focus:border-[#1868DB]`}
        />
      </div>
    </div>
  );
}

function FormDaftarKlinik() {
  const searchParams = useSearchParams();
  const [step, setStep] = useState(1);

  // ---- Step 1: Data Faskes ----
  const [faskesName, setFaskesName] = useState('');
  const [faskesPhone, setFaskesPhone] = useState('');
  const [faskesEmail, setFaskesEmail] = useState('');
  const [faskesAddress, setFaskesAddress] = useState('');
  const [faskesType, setFaskesType] = useState('');

  // ---- Step 1: Data Diri ----
  const [picName, setPicName] = useState('');
  const [picWhatsapp, setPicWhatsapp] = useState('');
  const [picEmail, setPicEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [jabatan, setJabatan] = useState('');
  const [referral, setReferral] = useState('');
  const [agree, setAgree] = useState(false);

  // ---- Step 2: Paket ----
  const initialPlanFromQuery = useMemo(() => {
    const paketParam = searchParams.get('paket');
    if (!paketParam) return 'siap';
    return PLAN_NAME_TO_KEY[paketParam.toLowerCase()] ?? 'siap';
  }, [searchParams]);

  const planPreselected = Boolean(searchParams.get('paket'));

  const [selectedPlan, setSelectedPlan] = useState<string>(initialPlanFromQuery);
  const [duration, setDuration] = useState<(typeof DURATIONS)[number]['key']>('3');

  const [submitStatus, setSubmitStatus] = useState<'idle' | 'submitting' | 'error'>('idle');
  const [submitError, setSubmitError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const step1Valid = useMemo(() => {
    return Boolean(
      faskesName.trim() &&
        faskesPhone.trim() &&
        faskesEmail.trim() &&
        faskesAddress.trim() &&
        faskesType &&
        picName.trim() &&
        picWhatsapp.trim() &&
        picEmail.trim() &&
        password.length >= 8 &&
        password === confirmPassword &&
        jabatan &&
        referral &&
        agree,
    );
  }, [
    faskesName,
    faskesPhone,
    faskesEmail,
    faskesAddress,
    faskesType,
    picName,
    picWhatsapp,
    picEmail,
    password,
    confirmPassword,
    jabatan,
    referral,
    agree,
  ]);

  const activePlan = PLANS.find((p) => p.key === selectedPlan)!;
  const durationInfo = DURATIONS.find((d) => d.key === duration)!;

  const totalPrice = useMemo(() => {
    if (activePlan.price === 'Rp0') return 'Rp0';
    const numeric = parseInt(activePlan.price.replace(/\D/g, ''), 10);
    const scaled = Math.round((numeric * durationInfo.factor) / 5) * 5;
    return `Rp${scaled}ribu`;
  }, [activePlan, durationInfo]);

  const handleSubmit = async () => {
    if (!step1Valid || submitStatus === 'submitting') return;
    setSubmitStatus('submitting');
    setSubmitError('');
    try {
      // Bikin Clinic + akun CLINIC_ADMIN sungguhan. Step "Pilih Paket"/durasi di
      // atas masih kosmetik untuk sekarang — belum ada ClinicSubscription yang
      // dibuat (butuh seed SubscriptionPlan & alur billing, di luar scope ini).
      await apiPost('/clinics/register', {
        clinicName: faskesName,
        clinicAddress: faskesAddress,
        picName,
        picEmail,
        picPhone: picWhatsapp,
        password,
      });
      setSubmitStatus('idle');
      setSubmitted(true);
    } catch (err) {
      setSubmitStatus('error');
      setSubmitError(err instanceof ApiError ? err.message : 'Gagal mendaftar, silakan coba lagi.');
    }
  };

  if (submitted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white px-6 font-[Inter]">
        <div className="max-w-md text-center">
          <span className="mx-auto mb-6 grid h-16 w-16 place-items-center rounded-full bg-[#EAF7F1] text-[#0E9C93]">
            <CircleCheck size={32} />
          </span>
          <h1 className="mb-3 font-[Plus_Jakarta_Sans] text-2xl font-extrabold text-[#0B1F2E]">Pendaftaran berhasil</h1>
          <p className="mb-8 text-sm leading-relaxed text-[#5C6B7A]">
            Terima kasih, <span className="font-semibold text-[#0B1F2E]">{faskesName}</span>. Akun Anda
            sudah aktif — silakan login ke Console Klinik pakai email{' '}
            <span className="font-semibold text-[#0B1F2E]">{picEmail}</span> dan password yang barusan dibuat.
          </p>
          <a
            href={`${CLINIC_CONSOLE_URL}/login`}
            className="inline-block rounded-lg bg-[#1868DB] px-6 py-3 font-[Plus_Jakarta_Sans] font-bold text-white hover:bg-[#0F4EA8]"
          >
            Login ke Console Klinik
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white pb-32 font-[Inter] text-[#33424F]">
      <section className="bg-gradient-to-b from-[#F3F8FB] to-white px-6 pt-14 pb-8">
        <div className="mx-auto max-w-3xl text-center">
          <p className="mb-2 text-sm font-bold uppercase tracking-wide text-[#0E9C93]">Form Pendaftaran</p>
          <h1 className="mb-2 font-[Plus_Jakarta_Sans] text-3xl font-extrabold text-[#0B1F2E] md:text-4xl">Daftar Klinik</h1>
          <p className="mb-8 text-sm text-[#8A9AAA]">
            Klinik Anda sudah terdaftar?{' '}
            <a href={`${CLINIC_CONSOLE_URL}/login`} className="font-semibold text-[#1868DB] underline underline-offset-2">
              Masuk ke Console Klinik
            </a>
          </p>
          <Stepper current={step} />
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-6">
        {/* ---------------- STEP 1: Isi Data ---------------- */}
        {step === 1 && (
          <div className="space-y-8">
            {planPreselected && (
              <div className="flex items-center gap-2 rounded-xl border border-[#1868DB]/30 bg-[#EAF2FE] px-4 py-3">
                <ShieldCheck size={16} className="text-[#1868DB]" />
                <p className="text-sm text-[#0B1F2E]">
                  Paket pilihan Anda: <span className="font-bold">{activePlan.name}</span> — bisa diubah di langkah berikutnya
                </p>
              </div>
            )}

            <div className="rounded-2xl border border-[#E4EBF1] bg-white p-6 shadow-sm">
              <div className="mb-5 flex items-center gap-2">
                <Building2 size={18} className="text-[#1868DB]" />
                <h2 className="font-[Plus_Jakarta_Sans] text-lg font-bold text-[#0B1F2E]">Data Fasilitas Kesehatan</h2>
              </div>
              <div className="space-y-5">
                <TextField label="Nama" value={faskesName} onChange={setFaskesName} placeholder="Nama fasilitas kesehatan" required />
                <div className="grid gap-5 sm:grid-cols-2">
                  <TextField label="Nomor telepon" value={faskesPhone} onChange={setFaskesPhone} placeholder="08xxxxxxxxxx" icon={<Phone size={16} />} required />
                  <TextField label="Email" value={faskesEmail} onChange={setFaskesEmail} placeholder="email" icon={<Mail size={16} />} required type="email" />
                </div>
                <TextField label="Alamat" value={faskesAddress} onChange={setFaskesAddress} placeholder="Alamat lengkap fasilitas kesehatan" icon={<MapPin size={16} />} required />
                <p className="text-xs text-[#8A9AAA]">Nomor telepon, email, dan alamat fasilitas kesehatan diperlukan untuk pembuatan akun</p>
                <SelectField label="Tipe" value={faskesType} onChange={setFaskesType} options={FASKES_TYPES} required />
              </div>
            </div>

            <div className="rounded-2xl border border-[#E4EBF1] bg-white p-6 shadow-sm">
              <div className="mb-5 flex items-center gap-2">
                <User size={18} className="text-[#1868DB]" />
                <h2 className="font-[Plus_Jakarta_Sans] text-lg font-bold text-[#0B1F2E]">Data Diri</h2>
              </div>
              <div className="space-y-5">
                <TextField label="Nama" value={picName} onChange={setPicName} placeholder="Nama lengkap Anda" required />
                <div className="grid gap-5 sm:grid-cols-2">
                  <TextField label="WhatsApp" value={picWhatsapp} onChange={setPicWhatsapp} placeholder="08xxxxxxxxxx" icon={<Phone size={16} />} required />
                  <TextField label="Email" value={picEmail} onChange={setPicEmail} placeholder="email" icon={<Mail size={16} />} required type="email" />
                </div>
                <p className="text-xs text-[#8A9AAA]">Instruksi dan bukti pembayaran akan dikirim ke email di atas</p>
                <div className="grid gap-5 sm:grid-cols-2">
                  <TextField label="Password" value={password} onChange={setPassword} placeholder="Minimal 8 karakter" icon={<Lock size={16} />} required type="password" />
                  <TextField label="Konfirmasi Password" value={confirmPassword} onChange={setConfirmPassword} placeholder="Ulangi password" icon={<Lock size={16} />} required type="password" />
                </div>
                {password && confirmPassword && password !== confirmPassword && (
                  <p className="flex items-center gap-2 text-xs font-medium text-[#C0392B]">
                    <AlertCircle size={13} />
                    Password tidak cocok
                  </p>
                )}
                <p className="text-xs text-[#8A9AAA]">Password ini dipakai untuk login ke Console Klinik setelah pendaftaran</p>
                <SelectField label="Jabatan Anda" value={jabatan} onChange={setJabatan} options={JABATAN_OPTIONS} required />

                <div>
                  <label className="mb-3 block text-sm font-semibold text-[#0B1F2E]">
                    Dari mana Anda mengetahui Aplikasi SIM Klinik? <span className="text-[#C0392B]">*</span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {REFERRAL_OPTIONS.map((opt) => (
                      <button
                        type="button"
                        key={opt}
                        onClick={() => setReferral(opt)}
                        className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                          referral === opt ? 'border-[#1868DB] bg-[#EAF2FE] text-[#1868DB]' : 'border-[#E4EBF1] text-[#5C6B7A] hover:bg-[#F3F8FB]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-start gap-3 text-sm text-[#5C6B7A]">
                  <input
                    type="checkbox"
                    checked={agree}
                    onChange={(e) => setAgree(e.target.checked)}
                    className="mt-1 h-4 w-4 shrink-0 accent-[#1868DB]"
                  />
                  <span>
                    Saya menyetujui{' '}
                    <a href="/syarat-ketentuan" target="_blank" rel="noopener noreferrer" className="font-semibold text-[#1868DB] underline underline-offset-2">
                      Syarat dan Ketentuan
                    </a>{' '}
                    dan{' '}
                    <a href="/kebijakan-privasi" target="_blank" rel="noopener noreferrer" className="font-semibold text-[#1868DB] underline underline-offset-2">
                      kebijakan privasi
                    </a>{' '}
                    SIM Klinik
                  </span>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* ---------------- STEP 2: Pilih Paket ---------------- */}
        {step === 2 && (
          <div>
            <div className="mb-6 flex flex-wrap items-center gap-2 rounded-xl bg-[#F3F8FB] p-1.5 w-fit">
              {DURATIONS.map((d) => (
                <button
                  type="button"
                  key={d.key}
                  onClick={() => setDuration(d.key)}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                    duration === d.key ? 'bg-[#1868DB] text-white' : 'text-[#5C6B7A] hover:bg-white'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {PLANS.map((plan) => {
                const isSelected = selectedPlan === plan.key;
                return (
                  <button
                    type="button"
                    key={plan.key}
                    onClick={() => setSelectedPlan(plan.key)}
                    className={`relative flex flex-col rounded-2xl border p-5 text-left transition-all ${
                      isSelected ? 'border-[#1868DB] bg-[#EAF2FE] shadow-sm' : 'border-[#E4EBF1] bg-white hover:border-[#1868DB]/40'
                    }`}
                  >
                    {isSelected && (
                      <span className="absolute right-4 top-4 grid h-6 w-6 place-items-center rounded-full bg-[#1868DB] text-white">
                        <Check size={14} />
                      </span>
                    )}
                    <div className="mb-1 flex items-center gap-2">
                      <ShieldCheck size={16} className="text-[#1868DB]" />
                      <h3 className="font-[Plus_Jakarta_Sans] font-bold text-[#0B1F2E]">{plan.name}</h3>
                    </div>
                    <p className="mb-3 text-xs text-[#8A9AAA]">{plan.tagline}</p>
                    {plan.highlight && (
                      <span className="mb-3 inline-flex w-fit items-center gap-1 rounded-full bg-[#FEF6DA] px-2.5 py-1 text-[11px] font-semibold text-[#8A6D00]">
                        {plan.highlight.icon}
                        {plan.highlight.text}
                      </span>
                    )}
                    <p className="mb-3 font-[Plus_Jakarta_Sans] text-xl font-extrabold text-[#0B1F2E]">
                      {plan.price}
                      <span className="text-xs font-medium text-[#8A9AAA]">{plan.unit}</span>
                    </p>
                    <ul className="space-y-1.5 text-xs text-[#5C6B7A]">
                      {plan.fitur.map((f) => (
                        <li key={f} className="flex items-start gap-1.5">
                          <Check size={13} className="mt-0.5 shrink-0 text-[#0E9C93]" />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ---------------- STEP 3: Konfirmasi ---------------- */}
        {step === 3 && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-[#E4EBF1] bg-white p-6 shadow-sm">
              <h2 className="mb-4 font-[Plus_Jakarta_Sans] text-lg font-bold text-[#0B1F2E]">Data Faskes</h2>
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div><dt className="text-[#8A9AAA]">Nama</dt><dd className="font-semibold text-[#0B1F2E]">{faskesName}</dd></div>
                <div><dt className="text-[#8A9AAA]">Tipe</dt><dd className="font-semibold text-[#0B1F2E]">{faskesType}</dd></div>
                <div><dt className="text-[#8A9AAA]">Telepon</dt><dd className="font-semibold text-[#0B1F2E]">{faskesPhone}</dd></div>
                <div><dt className="text-[#8A9AAA]">Email</dt><dd className="font-semibold text-[#0B1F2E]">{faskesEmail}</dd></div>
                <div className="sm:col-span-2"><dt className="text-[#8A9AAA]">Alamat</dt><dd className="font-semibold text-[#0B1F2E]">{faskesAddress}</dd></div>
              </dl>
            </div>

            <div className="rounded-2xl border border-[#E4EBF1] bg-white p-6 shadow-sm">
              <h2 className="mb-4 font-[Plus_Jakarta_Sans] text-lg font-bold text-[#0B1F2E]">Data Diri</h2>
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div><dt className="text-[#8A9AAA]">Nama</dt><dd className="font-semibold text-[#0B1F2E]">{picName}</dd></div>
                <div><dt className="text-[#8A9AAA]">Jabatan</dt><dd className="font-semibold text-[#0B1F2E]">{jabatan}</dd></div>
                <div><dt className="text-[#8A9AAA]">WhatsApp</dt><dd className="font-semibold text-[#0B1F2E]">{picWhatsapp}</dd></div>
                <div><dt className="text-[#8A9AAA]">Email</dt><dd className="font-semibold text-[#0B1F2E]">{picEmail}</dd></div>
              </dl>
            </div>

            <div className="rounded-2xl border border-[#1868DB] bg-[#EAF2FE] p-6">
              <h2 className="mb-4 font-[Plus_Jakarta_Sans] text-lg font-bold text-[#0B1F2E]">Paket Dipilih</h2>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-[Plus_Jakarta_Sans] font-bold text-[#0B1F2E]">{activePlan.name}</p>
                  <p className="text-xs text-[#5C6B7A]">Durasi {DURATIONS.find((d) => d.key === duration)?.label}</p>
                </div>
                <p className="font-[Plus_Jakarta_Sans] text-xl font-extrabold text-[#1868DB]">{totalPrice}</p>
              </div>
            </div>

            {submitStatus === 'error' && (
              <p className="flex items-center gap-2 rounded-lg bg-[#FBE1DC] px-4 py-3 text-sm font-medium text-[#C0392B]">
                <AlertCircle size={15} />
                {submitError}
              </p>
            )}
          </div>
        )}
      </section>

      {/* ---------------- Sticky bottom bar ---------------- */}
      <div className="fixed bottom-0 left-0 z-30 w-full border-t border-[#E4EBF1] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-6 py-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[#8A9AAA]">Total Biaya</p>
            {step === 1 ? (
              <p className="text-sm text-[#5C6B7A]">Anda akan memilih paket pada halaman selanjutnya</p>
            ) : (
              <p className="font-[Plus_Jakarta_Sans] text-xl font-extrabold text-[#0B1F2E]">
                {totalPrice}
                <span className="text-xs font-medium text-[#8A9AAA]"> {activePlan.unit}</span>
              </p>
            )}
          </div>

          <div className="flex items-center gap-3">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="rounded-lg border border-[#E4EBF1] px-5 py-3 font-[Plus_Jakarta_Sans] text-sm font-bold text-[#5C6B7A] hover:bg-[#F3F8FB]"
              >
                Kembali
              </button>
            )}

            {step === 1 && (
              <button
                type="button"
                disabled={!step1Valid}
                onClick={() => setStep(2)}
                className="rounded-lg bg-[#1868DB] px-6 py-3 font-[Plus_Jakarta_Sans] text-sm font-bold text-white transition-colors hover:bg-[#0F4EA8] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Lanjut ke Pilih Paket
              </button>
            )}

            {step === 2 && (
              <button
                type="button"
                onClick={() => setStep(3)}
                className="rounded-lg bg-[#1868DB] px-6 py-3 font-[Plus_Jakarta_Sans] text-sm font-bold text-white transition-colors hover:bg-[#0F4EA8]"
              >
                Lanjut ke Konfirmasi
              </button>
            )}

            {step === 3 && (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitStatus === 'submitting'}
                className="flex items-center justify-center gap-2 rounded-lg bg-[#0E9C93] px-6 py-3 font-[Plus_Jakarta_Sans] text-sm font-bold text-white transition-colors hover:bg-[#0C8078] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitStatus === 'submitting' && <Loader2 size={16} className="animate-spin" />}
                {submitStatus === 'submitting' ? 'Mendaftarkan...' : 'Daftar Sekarang'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PartnerRegisterPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center text-sm text-[#8A9AAA]">Memuat...</div>}>
      <FormDaftarKlinik />
    </Suspense>
  );
}
