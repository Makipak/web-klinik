'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  IdCard,
  Loader2,
  CheckCircle2,
  Phone,
  MessageSquare,
  ShieldCheck,
  Building2,
  Wallet,
  User,
  MapPin,
  Cake,
  AlertCircle,
  ChevronLeft,
  CalendarDays,
  Clock,
  Stethoscope,
  Info,
} from 'lucide-react';

/* ------------------------------------------------------------------
   Alur Pendaftaran Pasien (full page, bukan modal). Diadaptasi dari
   prototype (klinik/src/routes/pasien/PatientPage.tsx).

   Step 1: Pilih Poli (Poli Umum / Poli Gigi — final)
   Step 2: Pilih Klinik (difilter sesuai poli yang dipilih)
   Step 3: Jadwal Kunjungan (tanggal, jam)
   Step 4: Data Diri

   TERHUBUNG DENGAN /pasien/cari-dokter:
   Di prototype (React Router), halaman ini membaca prefill lewat
   location.state. Next.js App Router tidak punya padanan langsung
   untuk itu, jadi prefill di sini dibaca dari QUERY PARAM
   (?poli=&klinik=&dokter=&jam=&tanggal=&catatan=) yang dikirim
   /pasien/cari-dokter lewat router.push().
------------------------------------------------------------------- */

type Poli = { id: string; label: string };

// Hanya 2 poli yang tersedia untuk pendaftaran online
const poliList: Poli[] = [
  { id: 'umum', label: 'Poli Umum' },
  { id: 'gigi', label: 'Poli Gigi' },
];

type Klinik = {
  id: number;
  name: string;
  address: string;
  initials: string;
  color: string;
  supports: string[]; // id poli yang tersedia di klinik ini
};

// Hanya klinik yang sudah berlangganan yang boleh masuk daftar ini
const klinikList: Klinik[] = [
  {
    id: 1,
    name: 'Klinik Armedika Kelapa Gading by SIM Klinik',
    address: 'Komp. Ruko Gading Bukit Indah, Jl. Gading Kirana I No.10, Kelapa Gading Barat, Jakarta Utara 14240',
    initials: 'A',
    color: '#2F6F62',
    supports: ['umum', 'gigi'],
  },
  {
    id: 2,
    name: 'Klinik Muslimedika Tebet by SIM Klinik',
    address: 'Jl. Tebet Barat I No.10, RT.4/RW.2, Tebet Bar., Kec. Tebet, Kota Jakarta Selatan',
    initials: 'M',
    color: '#1868DB',
    supports: ['umum'],
  },
  {
    id: 3,
    name: 'Klinik Pintar Dermaga Raya',
    address: 'Jl. Dermaga Raya No.79, RT.4/RW.8, Klender, Kec. Duren Sawit, Jakarta Timur 13470',
    initials: 'KP',
    color: '#C97B4A',
    supports: ['umum', 'gigi'],
  },
];

type JamSlot = { time: string; dokter: string };

const jamSlots: JamSlot[] = [
  { time: '08.00 - 08.30', dokter: 'dr. Ayu Kartika' },
  { time: '08.30 - 09.00', dokter: 'dr. Ayu Kartika' },
  { time: '09.00 - 09.30', dokter: 'dr. Rangga Saputra' },
  { time: '09.30 - 10.00', dokter: 'dr. Rangga Saputra' },
  { time: '10.30 - 11.00', dokter: 'dr. Salsa Amelia' },
  { time: '13.00 - 13.30', dokter: 'dr. Ayu Kartika' },
];

function generateCalendarDays() {
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  const lastDate = new Date(year, month + 1, 0).getDate();
  const firstDayOffset = new Date(year, month, 1).getDay();

  const days: (number | null)[] = Array(firstDayOffset).fill(null);
  for (let d = 1; d <= lastDate; d++) days.push(d);
  return { days, todayDate: today.getDate() };
}

const hariLabel = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

// ---------- Data & helper NIK (Dukcapil) ----------

const PROVINCE_CODES: Record<string, string> = {
  '11': 'Aceh', '12': 'Sumatera Utara', '13': 'Sumatera Barat', '14': 'Riau',
  '15': 'Jambi', '16': 'Sumatera Selatan', '17': 'Bengkulu', '18': 'Lampung',
  '19': 'Kepulauan Bangka Belitung', '21': 'Kepulauan Riau', '31': 'DKI Jakarta',
  '32': 'Jawa Barat', '33': 'Jawa Tengah', '34': 'DI Yogyakarta', '35': 'Jawa Timur',
  '36': 'Banten', '51': 'Bali', '52': 'Nusa Tenggara Barat', '53': 'Nusa Tenggara Timur',
  '61': 'Kalimantan Barat', '62': 'Kalimantan Tengah', '63': 'Kalimantan Selatan',
  '64': 'Kalimantan Timur', '65': 'Kalimantan Utara', '71': 'Sulawesi Utara',
  '72': 'Sulawesi Tengah', '73': 'Sulawesi Selatan', '74': 'Sulawesi Tenggara',
  '75': 'Gorontalo', '76': 'Sulawesi Barat', '81': 'Maluku', '82': 'Maluku Utara',
  '91': 'Papua Barat', '94': 'Papua',
};

type ParsedNIK = {
  valid: boolean;
  error?: string;
  gender?: 'Laki-laki' | 'Perempuan';
  birthDate?: Date;
  age?: number;
  province?: string;
};

function parseNIK(nikRaw: string): ParsedNIK {
  const nik = nikRaw.trim();
  if (nik.length !== 16 || !/^\d{16}$/.test(nik)) {
    return { valid: false, error: 'NIK harus terdiri dari 16 digit angka.' };
  }

  const provinceCode = nik.slice(0, 2);
  let day = parseInt(nik.slice(6, 8), 10);
  const month = parseInt(nik.slice(8, 10), 10);
  const yy = parseInt(nik.slice(10, 12), 10);

  let gender: 'Laki-laki' | 'Perempuan' = 'Laki-laki';
  if (day > 40) {
    day -= 40;
    gender = 'Perempuan';
  }

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return { valid: false, error: 'Format tanggal lahir pada NIK tidak valid.' };
  }

  const today = new Date();
  let year = 2000 + yy;
  let birthDate = new Date(year, month - 1, day);
  if (birthDate > today) {
    year = 1900 + yy;
    birthDate = new Date(year, month - 1, day);
  }

  let age = today.getFullYear() - birthDate.getFullYear();
  const hasHadBirthdayThisYear =
    today.getMonth() > birthDate.getMonth() ||
    (today.getMonth() === birthDate.getMonth() && today.getDate() >= birthDate.getDate());
  if (!hasHadBirthdayThisYear) age -= 1;

  return {
    valid: true,
    gender,
    birthDate,
    age,
    province: PROVINCE_CODES[provinceCode] ?? 'Wilayah tidak dikenali',
  };
}

type PatientRecord = { nik: string; name: string; address: string };

// Simulasi "database" pasien yang sudah pernah terdaftar di klinik.
const MOCK_PATIENTS: PatientRecord[] = [
  { nik: '3273010101950001', name: 'Siti Marwah', address: 'Jl. Merdeka No. 12, Bandung, Jawa Barat' },
  { nik: '3171050506880002', name: 'Bagas Aditya', address: 'Jl. Sudirman No. 45, Jakarta Pusat, DKI Jakarta' },
];

type PaymentMethod = 'bpjs' | 'asuransi' | 'umum';

type Step = 'poli' | 'klinik' | 'jadwal' | 'data-diri';

const stepTitles: Record<Step, string> = {
  poli: 'Pilih Poli',
  klinik: 'Pilih Klinik',
  jadwal: 'Jadwal Kunjungan',
  'data-diri': 'Data Diri',
};

const stepOrder: Step[] = ['poli', 'klinik', 'jadwal', 'data-diri'];

function resolveEntryStep(poli: Poli | null, klinik: Klinik | null, hasConfirmedSchedule: boolean): Step {
  if (poli && klinik && hasConfirmedSchedule) return 'data-diri';
  if (poli && klinik) return 'jadwal';
  if (poli) return 'klinik';
  return 'poli';
}

function PendaftaranPasien() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Prefill dari query param, dikirim oleh /pasien/cari-dokter.
  const prefill = useMemo(() => {
    const poliId = searchParams.get('poli');
    const klinikIdRaw = searchParams.get('klinik');
    return {
      poliId: poliId ?? null,
      klinikId: klinikIdRaw ? Number(klinikIdRaw) : null,
      klinikName: searchParams.get('klinikNama'),
      doctorName: searchParams.get('dokter'),
      scheduleTime: searchParams.get('jam'),
      scheduleDateLabel: searchParams.get('tanggalLabel'),
      referralNote: searchParams.get('catatan') ?? undefined,
      originalPoliLabel: searchParams.get('poliLabel') ?? undefined,
    };
  }, [searchParams]);

  const prefillPoli = prefill.poliId ? poliList.find((p) => p.id === prefill.poliId) ?? null : null;

  const prefillKlinik =
    prefillPoli && prefill.klinikId
      ? klinikList.find((k) => k.id === prefill.klinikId && k.supports.includes(prefillPoli.id)) ?? null
      : null;

  const hasConfirmedSchedule = Boolean(prefill.scheduleTime && prefill.scheduleDateLabel);

  const entryStep = useMemo(
    () => resolveEntryStep(prefillPoli, prefillKlinik, hasConfirmedSchedule),
    [prefillPoli, prefillKlinik, hasConfirmedSchedule],
  );

  const [step, setStep] = useState<Step>(entryStep);

  const [selectedPoli, setSelectedPoli] = useState<Poli | null>(prefillPoli);
  const [selectedKlinik, setSelectedKlinik] = useState<Klinik | null>(prefillKlinik);

  const [tanggal, setTanggal] = useState<number | null>(null);
  const [jam, setJam] = useState<JamSlot | null>(
    hasConfirmedSchedule ? { time: prefill.scheduleTime as string, dokter: prefill.doctorName ?? '-' } : null,
  );
  const { days, todayDate } = useMemo(() => generateCalendarDays(), []);

  const [nik, setNik] = useState('');
  const [nikStatus, setNikStatus] = useState<'idle' | 'loading' | 'found' | 'new' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [parsed, setParsed] = useState<ParsedNIK | null>(null);

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [complaint, setComplaint] = useState('');
  const [payment, setPayment] = useState<PaymentMethod>('bpjs');
  const [bpjsNumber, setBpjsNumber] = useState('');
  const [insuranceName, setInsuranceName] = useState('');
  const [insuranceNumber, setInsuranceNumber] = useState('');

  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setSelectedPoli(prefillPoli);
    setSelectedKlinik(prefillKlinik);
    setStep(entryStep);
    setTanggal(null);
    setJam(hasConfirmedSchedule ? { time: prefill.scheduleTime as string, dokter: prefill.doctorName ?? '-' } : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefill.poliId, prefill.klinikId, prefill.scheduleTime, prefill.scheduleDateLabel]);

  const filteredKlinik = useMemo(() => {
    if (!selectedPoli) return [];
    return klinikList.filter((k) => k.supports.includes(selectedPoli.id));
  }, [selectedPoli]);

  const canProceedJadwal = useMemo(() => Boolean(tanggal && jam), [tanggal, jam]);

  const canSubmit = useMemo(() => {
    if (nikStatus !== 'found' && nikStatus !== 'new') return false;
    if (!name.trim() || !whatsapp.trim() || !complaint.trim()) return false;
    if (payment === 'bpjs' && !bpjsNumber.trim()) return false;
    if (payment === 'asuransi' && (!insuranceName.trim() || !insuranceNumber.trim())) return false;
    return true;
  }, [nikStatus, name, whatsapp, complaint, payment, bpjsNumber, insuranceName, insuranceNumber]);

  const handleExit = () => router.back();

  const handleBack = () => {
    const idx = stepOrder.indexOf(step);
    const entryIdx = stepOrder.indexOf(entryStep);
    if (idx <= entryIdx) {
      handleExit();
      return;
    }
    setStep(stepOrder[idx - 1]);
  };

  const handleNikChange = (value: string) => {
    const digitsOnly = value.replace(/\D/g, '').slice(0, 16);
    setNik(digitsOnly);
    setNikStatus('idle');
    setParsed(null);
  };

  const handleLookup = () => {
    const result = parseNIK(nik);
    if (!result.valid) {
      setNikStatus('error');
      setErrorMsg(result.error ?? 'NIK tidak valid.');
      return;
    }

    setNikStatus('loading');
    setErrorMsg('');

    setTimeout(() => {
      const existing = MOCK_PATIENTS.find((p) => p.nik === nik);
      setParsed(result);
      if (existing) {
        setName(existing.name);
        setAddress(existing.address);
        setNikStatus('found');
      } else {
        setName('');
        setAddress('');
        setNikStatus('new');
      }
    }, 700);
  };

  const handleSubmit = () => {
    if (!canSubmit) return;
    // TODO: kirim ke API pendaftaran
    setSubmitted(true);
  };

  const handleReset = () => {
    setStep(entryStep);
    setSelectedPoli(prefillPoli);
    setSelectedKlinik(prefillKlinik);
    setTanggal(null);
    setJam(hasConfirmedSchedule ? { time: prefill.scheduleTime as string, dokter: prefill.doctorName ?? '-' } : null);
    setNik('');
    setNikStatus('idle');
    setParsed(null);
    setName('');
    setAddress('');
    setWhatsapp('');
    setComplaint('');
    setPayment('bpjs');
    setBpjsNumber('');
    setInsuranceName('');
    setInsuranceNumber('');
    setSubmitted(false);
  };

  const jadwalDisplay = useMemo(() => {
    if (prefill.scheduleDateLabel && jam) {
      return `${prefill.scheduleDateLabel} · ${jam.time} (${jam.dokter})`;
    }
    if (tanggal && jam) {
      return `${tanggal} — ${jam.time} (${jam.dokter})`;
    }
    return '-';
  }, [prefill.scheduleDateLabel, tanggal, jam]);

  const referralBanner = prefill.referralNote ? (
    <div className="mb-6 flex items-start gap-2 rounded-lg border border-[#D9E8FC] bg-[#EAF2FE] px-4 py-3 text-xs text-[#0F4EA8]">
      <Info size={15} className="mt-0.5 shrink-0" />
      <span>{prefill.referralNote}</span>
    </div>
  ) : null;

  if (submitted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white px-6 font-[Inter]">
        <div className="max-w-md text-center">
          <span className="mx-auto mb-6 grid h-16 w-16 place-items-center rounded-full bg-[#EAF7F1] text-[#0E9C93]">
            <CheckCircle2 size={32} />
          </span>
          <h1 className="mb-3 font-[Plus_Jakarta_Sans] text-2xl font-extrabold text-[#0B1F2E]">Pendaftaran berhasil</h1>
          <p className="mb-8 text-sm leading-relaxed text-[#5C6B7A]">
            Terima kasih, <span className="font-semibold text-[#0B1F2E]">{name}</span>. Data pendaftaran
            Anda di <span className="font-semibold text-[#0B1F2E]">{selectedKlinik?.name}</span> sudah kami
            terima. Silakan tunggu panggilan dari petugas untuk proses selanjutnya.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="rounded-lg bg-[#1868DB] px-6 py-3 font-[Plus_Jakarta_Sans] font-bold text-white hover:bg-[#0F4EA8]"
          >
            Daftarkan Pasien Lain
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white font-[Inter] text-[#33424F]">
      {/* Header halaman + step indicator */}
      <section className="bg-gradient-to-b from-[#F3F8FB] to-white px-6 pt-10 pb-6 md:pt-14">
        <div className="mx-auto max-w-2xl">
          <div className="mb-6 flex items-center gap-2">
            <button
              type="button"
              onClick={handleBack}
              className="grid h-8 w-8 place-items-center rounded-full border border-[#E4EBF1] bg-white text-[#0B1F2E] hover:bg-[#F3F8FB]"
              aria-label="Kembali"
            >
              <ChevronLeft size={16} />
            </button>
            <p className="text-sm font-bold uppercase tracking-wide text-[#0E9C93]">Pendaftaran Pasien</p>
          </div>

          <div className="mb-5 flex items-center gap-2">
            {stepOrder.map((s) => {
              const currentIdx = stepOrder.indexOf(step);
              const i = stepOrder.indexOf(s);
              const isActive = i === currentIdx;
              const isDone = i < currentIdx;
              return (
                <div key={s} className="flex flex-1 items-center gap-2">
                  <div className="h-1.5 flex-1 rounded-full transition-colors" style={{ background: isActive || isDone ? '#1868DB' : '#E4EBF1' }} />
                </div>
              );
            })}
          </div>

          <h1 className="font-[Plus_Jakarta_Sans] text-2xl font-extrabold text-[#0B1F2E] md:text-3xl">{stepTitles[step]}</h1>
        </div>
      </section>

      <section className="mx-auto max-w-2xl px-6 pb-20">
        {/* ---- STEP 1: Pilih Poli ---- */}
        {step === 'poli' && (
          <>
            {referralBanner}
            <div className="rounded-2xl border border-[#E4EBF1] bg-white shadow-sm">
              {poliList.map((p) => (
                <div key={p.id} className="flex items-center justify-between border-b border-[#E4EBF1] px-6 py-4 last:border-0">
                  <div className="flex items-center gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#EAF2FE] text-[#1868DB]">
                      <Stethoscope size={16} />
                    </span>
                    <span className="font-semibold text-[15px] text-[#0B1F2E]">{p.label}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPoli(p);
                      setSelectedKlinik(null);
                      setStep('klinik');
                    }}
                    className="shrink-0 rounded-lg border border-[#1868DB] px-5 py-1.5 text-sm font-semibold text-[#1868DB] hover:bg-[#EAF2FE]"
                  >
                    Pilih
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ---- STEP 2: Pilih Klinik ---- */}
        {step === 'klinik' && (
          <>
            {referralBanner}
            <div className="rounded-2xl border border-[#E4EBF1] bg-white shadow-sm">
              {filteredKlinik.map((k) => (
                <div key={k.id} className="flex items-center gap-4 border-b border-[#E4EBF1] px-6 py-4 last:border-0">
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-lg font-bold text-white" style={{ background: k.color }}>
                    {k.initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-[15px] text-[#0B1F2E]">{k.name}</p>
                    <p className="mt-1 flex items-start gap-1 text-xs text-[#8A9AAA]">
                      <MapPin size={12} className="mt-0.5 shrink-0" />
                      {k.address}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedKlinik(k);
                      setStep('jadwal');
                    }}
                    className="shrink-0 rounded-lg border border-[#1868DB] px-5 py-1.5 text-sm font-semibold text-[#1868DB] hover:bg-[#EAF2FE]"
                  >
                    Pilih
                  </button>
                </div>
              ))}
              {filteredKlinik.length === 0 && (
                <p className="px-6 py-8 text-center text-sm text-[#8A9AAA]">Tidak ada klinik yang tersedia untuk poli ini.</p>
              )}
            </div>
          </>
        )}

        {/* ---- STEP 3: Jadwal Kunjungan ---- */}
        {step === 'jadwal' && (
          <div className="space-y-6">
            {referralBanner}

            <div className="rounded-lg bg-[#F3F8FB] px-4 py-3 text-xs space-y-1">
              <p className="text-[#5C6B7A]">Poli: <span className="font-semibold text-[#0B1F2E]">{selectedPoli?.label}</span></p>
              <p className="text-[#5C6B7A]">Klinik: <span className="font-semibold text-[#0B1F2E]">{selectedKlinik?.name}</span></p>
            </div>

            <div className="rounded-2xl border border-[#E4EBF1] bg-white p-6 shadow-sm">
              <label className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-[#0B1F2E]">
                <CalendarDays size={15} className="text-[#1868DB]" />
                Tanggal Kunjungan
              </label>
              <div className="grid grid-cols-7 gap-1 text-center text-xs text-[#8A9AAA] mb-2">
                {hariLabel.map((h) => <span key={h}>{h}</span>)}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {days.map((d, i) => {
                  if (d === null) return <div key={i} />;
                  const isPast = d < todayDate;
                  const isSelected = tanggal === d;
                  return (
                    <button
                      key={i}
                      type="button"
                      disabled={isPast}
                      onClick={() => setTanggal(d)}
                      className="aspect-square rounded-md text-sm flex items-center justify-center transition-colors"
                      style={{
                        color: isPast ? '#D1D5DB' : isSelected ? '#fff' : '#0B1F2E',
                        background: isSelected ? '#1868DB' : 'transparent',
                        fontWeight: isSelected ? 600 : 400,
                      }}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-[#E4EBF1] bg-white p-6 shadow-sm">
              <label className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-[#0B1F2E]">
                <Clock size={15} className="text-[#1868DB]" />
                Jam Konsultasi
              </label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {jamSlots.map((j) => {
                  const isSelected = jam?.time === j.time;
                  return (
                    <button
                      key={j.time}
                      type="button"
                      onClick={() => setJam(j)}
                      className={`rounded-lg border px-4 py-3 text-left transition-colors ${isSelected ? 'border-[#1868DB] bg-[#EAF2FE]' : 'border-[#E4EBF1] hover:bg-[#F3F8FB]'}`}
                    >
                      <p className="text-sm font-semibold text-[#0B1F2E]">{j.time}</p>
                      <p className="text-xs text-[#8A9AAA]">{j.dokter}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setStep('data-diri')}
              disabled={!canProceedJadwal}
              className="w-full rounded-lg bg-[#1868DB] py-3 font-[Plus_Jakarta_Sans] font-bold text-white transition-colors hover:bg-[#0F4EA8] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Lanjut ke Data Diri
            </button>
          </div>
        )}

        {/* ---- STEP 4: Data Diri ---- */}
        {step === 'data-diri' && (
          <div className="space-y-6">
            <div className="rounded-lg bg-[#F3F8FB] px-4 py-3 text-xs space-y-1">
              <p className="text-[#5C6B7A]">Poli: <span className="font-semibold text-[#0B1F2E]">{selectedPoli?.label}</span></p>
              <p className="text-[#5C6B7A]">Klinik: <span className="font-semibold text-[#0B1F2E]">{selectedKlinik?.name}</span></p>
              <p className="text-[#5C6B7A]">Jadwal: <span className="font-semibold text-[#0B1F2E]">{jadwalDisplay}</span></p>
            </div>

            <div className="rounded-2xl border border-[#E4EBF1] bg-white p-6 shadow-sm">
              <label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">Nomor Induk Kependudukan (NIK)</label>
              <p className="mb-3 text-xs leading-relaxed text-[#8A9AAA]">
                Data diri akan terisi otomatis jika NIK sudah pernah terdaftar. Kalau pasien baru,
                tanggal lahir dan jenis kelamin tetap terbaca langsung dari NIK.
              </p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <IdCard size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8A9AAA]" />
                  <input
                    type="text"
                    inputMode="numeric"
                    value={nik}
                    onChange={(e) => handleNikChange(e.target.value)}
                    placeholder="Masukkan 16 digit NIK"
                    maxLength={16}
                    className="w-full rounded-lg border border-[#E4EBF1] bg-white py-3 pl-11 pr-4 text-sm tracking-wide text-[#33424F] outline-none focus:border-[#1868DB]"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleLookup}
                  disabled={nik.length !== 16 || nikStatus === 'loading'}
                  className="flex items-center justify-center gap-2 rounded-lg bg-[#1868DB] px-6 py-3 font-[Plus_Jakarta_Sans] text-sm font-bold text-white transition-colors hover:bg-[#0F4EA8] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {nikStatus === 'loading' ? <Loader2 size={16} className="animate-spin" /> : <IdCard size={16} />}
                  {nikStatus === 'loading' ? 'Mencari...' : 'Cari Data'}
                </button>
              </div>

              {nikStatus === 'error' && (
                <p className="mt-3 flex items-center gap-2 text-sm font-medium text-[#C0392B]">
                  <AlertCircle size={15} />
                  {errorMsg}
                </p>
              )}
              {nikStatus === 'found' && parsed && (
                <p className="mt-3 flex items-center gap-2 text-sm font-medium text-[#0E9C93]">
                  <CheckCircle2 size={15} />
                  Ditemukan pasien terdaftar — data diri terisi otomatis.
                </p>
              )}
              {nikStatus === 'new' && parsed && (
                <p className="mt-3 flex items-center gap-2 text-sm font-medium text-[#8A6D00]">
                  <AlertCircle size={15} />
                  NIK belum terdaftar. Data lahir terbaca dari NIK, silakan lengkapi nama & alamat.
                </p>
              )}
            </div>

            {parsed && (nikStatus === 'found' || nikStatus === 'new') && (
              <div className="rounded-2xl border border-[#E4EBF1] bg-[#FAFCFE] p-6">
                <p className="mb-4 text-xs font-bold uppercase tracking-wide text-[#8A9AAA]">Data terbaca dari NIK</p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="flex items-start gap-2">
                    <Cake size={16} className="mt-0.5 shrink-0 text-[#1868DB]" />
                    <div>
                      <p className="text-xs text-[#8A9AAA]">Tanggal Lahir</p>
                      <p className="text-sm font-semibold text-[#0B1F2E]">
                        {parsed.birthDate?.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <User size={16} className="mt-0.5 shrink-0 text-[#1868DB]" />
                    <div>
                      <p className="text-xs text-[#8A9AAA]">Jenis Kelamin / Usia</p>
                      <p className="text-sm font-semibold text-[#0B1F2E]">{parsed.gender} · {parsed.age} tahun</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin size={16} className="mt-0.5 shrink-0 text-[#1868DB]" />
                    <div>
                      <p className="text-xs text-[#8A9AAA]">Provinsi (kode wilayah NIK)</p>
                      <p className="text-sm font-semibold text-[#0B1F2E]">{parsed.province}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {parsed && (nikStatus === 'found' || nikStatus === 'new') && (
              <div className="space-y-6 rounded-2xl border border-[#E4EBF1] bg-white p-6 shadow-sm">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">Nama Lengkap</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nama sesuai KTP"
                    disabled={nikStatus === 'found'}
                    className="w-full rounded-lg border border-[#E4EBF1] bg-white px-4 py-3 text-sm text-[#33424F] outline-none focus:border-[#1868DB] disabled:bg-[#F3F8FB] disabled:text-[#5C6B7A]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">Alamat</label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Alamat domisili saat ini"
                    disabled={nikStatus === 'found'}
                    className="w-full rounded-lg border border-[#E4EBF1] bg-white px-4 py-3 text-sm text-[#33424F] outline-none focus:border-[#1868DB] disabled:bg-[#F3F8FB] disabled:text-[#5C6B7A]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">Nomor WhatsApp</label>
                  <div className="relative">
                    <Phone size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8A9AAA]" />
                    <input
                      type="tel"
                      inputMode="numeric"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value.replace(/[^\d+]/g, ''))}
                      placeholder="08xxxxxxxxxx"
                      className="w-full rounded-lg border border-[#E4EBF1] bg-white py-3 pl-11 pr-4 text-sm text-[#33424F] outline-none focus:border-[#1868DB]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">Keluhan</label>
                  <div className="relative">
                    <MessageSquare size={16} className="pointer-events-none absolute left-4 top-3.5 text-[#8A9AAA]" />
                    <textarea
                      value={complaint}
                      onChange={(e) => setComplaint(e.target.value)}
                      placeholder="Ceritakan keluhan yang dirasakan..."
                      rows={3}
                      className="w-full resize-none rounded-lg border border-[#E4EBF1] bg-white py-3 pl-11 pr-4 text-sm text-[#33424F] outline-none focus:border-[#1868DB]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">Cara Pembayaran</label>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {[
                      { key: 'bpjs' as const, label: 'BPJS Kesehatan', icon: <ShieldCheck size={18} /> },
                      { key: 'asuransi' as const, label: 'Asuransi', icon: <Building2 size={18} /> },
                      { key: 'umum' as const, label: 'Umum / Pribadi', icon: <Wallet size={18} /> },
                    ].map((opt) => (
                      <button
                        type="button"
                        key={opt.key}
                        onClick={() => setPayment(opt.key)}
                        className={`flex items-center gap-2 rounded-lg border px-4 py-3 text-sm font-semibold transition-colors ${
                          payment === opt.key ? 'border-[#1868DB] bg-[#EAF2FE] text-[#1868DB]' : 'border-[#E4EBF1] text-[#5C6B7A] hover:bg-[#F3F8FB]'
                        }`}
                      >
                        {opt.icon}
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {payment === 'bpjs' && (
                    <input
                      type="text"
                      value={bpjsNumber}
                      onChange={(e) => setBpjsNumber(e.target.value)}
                      placeholder="Nomor Kartu / Peserta BPJS"
                      className="mt-3 w-full rounded-lg border border-[#E4EBF1] bg-white px-4 py-3 text-sm text-[#33424F] outline-none focus:border-[#1868DB]"
                    />
                  )}

                  {payment === 'asuransi' && (
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        value={insuranceName}
                        onChange={(e) => setInsuranceName(e.target.value)}
                        placeholder="Nama Perusahaan Asuransi"
                        className="w-full rounded-lg border border-[#E4EBF1] bg-white px-4 py-3 text-sm text-[#33424F] outline-none focus:border-[#1868DB]"
                      />
                      <input
                        type="text"
                        value={insuranceNumber}
                        onChange={(e) => setInsuranceNumber(e.target.value)}
                        placeholder="Nomor Polis / Kartu"
                        className="w-full rounded-lg border border-[#E4EBF1] bg-white px-4 py-3 text-sm text-[#33424F] outline-none focus:border-[#1868DB]"
                      />
                    </div>
                  )}

                  {payment === 'umum' && (
                    <p className="mt-3 text-xs text-[#8A9AAA]">Pembayaran dilakukan langsung di kasir setelah pemeriksaan.</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={!canSubmit}
                  className="w-full rounded-lg bg-[#1868DB] py-3 font-[Plus_Jakarta_Sans] font-bold text-white transition-colors hover:bg-[#0F4EA8] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Daftar Sekarang
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

export default function PasienPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center text-sm text-[#8A9AAA]">Memuat...</div>}>
      <PendaftaranPasien />
    </Suspense>
  );
}
