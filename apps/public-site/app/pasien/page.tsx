'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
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
  ChevronRight,
  CalendarDays,
  Clock,
  Stethoscope,
  Search,
  X,
  Sparkles,
} from 'lucide-react';

/* ------------------------------------------------------------------
   Halaman gabungan: Cari Dokter + Pendaftaran Pasien (satu halaman,
   satu alur). Menggantikan /pasien (form poli/klinik manual) dan
   /pasien/cari-dokter (pencarian dokter) yang sebelumnya terpisah.

   Alur baru:
   1) 'browse'    — cari dokter (nama/spesialisasi/poli) + kalender
                     filter hari. Layanan SIM Klinik (klinik yang
                     sudah berlangganan) SELALU tampil paling atas,
                     baik saat halaman baru dibuka maupun saat user
                     sedang mencari. Jadwal praktik di kartu dokter
                     hanya INFORMASI (tidak bisa diklik/dipilih).
   2) 'jadwal'    — muncul setelah klik "Buat Janji Temu" pada salah
                     satu dokter. Di sinilah pasien baru memilih
                     tanggal (dan otomatis jam sesuai jadwal dokter
                     pada hari itu).
   3) 'data-diri' — form NIK + data diri + pembayaran, seperti alur
                     lama.

   Catatan: dokter yang bukan bagian dari klinik langganan SIM Klinik
   (klinikId null) atau di luar Poli Umum/Poli Gigi belum bisa
   dijadwalkan online — tombol "Buat Janji Temu" akan menampilkan
   notifikasi, bukan redirect ke halaman lain (karena sekarang satu
   halaman).
------------------------------------------------------------------- */

// ---------- Poli & Klinik (klinik = pelanggan SIM Klinik) ----------

type Poli = { id: string; label: string };

// Poli yang bisa didaftarkan online HANYA tersedia di klinik pelanggan SIM Klinik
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
  supports: string[];
};

// Hanya klinik yang sudah berlangganan SIM Klinik yang masuk daftar ini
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

// ---------- Dokter ----------

const DAY_LABELS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const DAY_FULL_LABELS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const MONTH_LABELS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

type DoctorSchedule = { day: number; time: string }; // 0=Minggu ... 6=Sabtu

type Doctor = {
  id: string;
  name: string;
  specialization: string;
  poli: string;
  klinikId: number | null;
  klinikName: string | null;
  initials: string;
  color: string;
  schedules: DoctorSchedule[];
};

const AVATAR_COLORS = [
  'bg-[#DCE7FB] text-[#123E8F]',
  'bg-[#DFF3F1] text-[#0E7C74]',
  'bg-[#FCEEB5] text-[#8A6D00]',
  'bg-[#FBE1DC] text-[#B3401F]',
  'bg-[#E6E0FA] text-[#4B2FA8]',
];

// klinikId terisi = dokter praktik di klinik pelanggan SIM Klinik (Poli Umum/Gigi).
// klinikId null = dokter/poli di luar jaringan SIM Klinik, belum bisa dijadwalkan online.
const rawDoctors: Omit<Doctor, 'initials' | 'color'>[] = [
  {
    id: 'd1', name: 'dr. Rizki Ramadhan', specialization: 'Dokter Umum', poli: 'Poli Umum',
    klinikId: 2, klinikName: 'Klinik Muslimedika Tebet by SIM Klinik',
    schedules: [{ day: 1, time: '08:00 - 12:00' }, { day: 3, time: '08:00 - 12:00' }, { day: 5, time: '13:00 - 17:00' }],
  },
  {
    id: 'd3', name: 'drg. Bagus Wicaksono', specialization: 'Dokter Gigi', poli: 'Poli Gigi',
    klinikId: 1, klinikName: 'Klinik Armedika Kelapa Gading by SIM Klinik',
    schedules: [{ day: 1, time: '13:00 - 17:00' }, { day: 6, time: '09:00 - 13:00' }],
  },
  {
    id: 'd6', name: 'dr. Intan Permatasari', specialization: 'Dokter Umum', poli: 'Poli Umum',
    klinikId: 3, klinikName: 'Klinik Pintar Dermaga Raya',
    schedules: [{ day: 0, time: '09:00 - 12:00' }, { day: 2, time: '08:00 - 12:00' }],
  },
  {
    id: 'd2', name: 'dr. Amelia Putri, Sp.A', specialization: 'Spesialis Anak', poli: 'Poli Anak',
    klinikId: null, klinikName: null,
    schedules: [{ day: 2, time: '09:00 - 13:00' }, { day: 4, time: '09:00 - 13:00' }],
  },
  {
    id: 'd4', name: 'dr. Salsabila Hidayat, Sp.KK', specialization: 'Spesialis Kulit & Kelamin', poli: 'Poli Kulit',
    klinikId: null, klinikName: null,
    schedules: [{ day: 3, time: '13:00 - 17:00' }, { day: 5, time: '08:00 - 12:00' }],
  },
  {
    id: 'd5', name: 'dr. Fajar Nugroho, Sp.PD', specialization: 'Spesialis Penyakit Dalam', poli: 'Poli Penyakit Dalam',
    klinikId: null, klinikName: null,
    schedules: [{ day: 2, time: '13:00 - 17:00' }, { day: 4, time: '13:00 - 17:00' }, { day: 6, time: '08:00 - 11:00' }],
  },
  {
    id: 'd7', name: 'dr. Yusuf Maulana, Sp.OG', specialization: 'Spesialis Kandungan', poli: 'Poli Kandungan',
    klinikId: null, klinikName: null,
    schedules: [{ day: 1, time: '09:00 - 13:00' }, { day: 6, time: '13:00 - 16:00' }],
  },
  {
    id: 'd8', name: 'dr. Clara Anggraini, Sp.M', specialization: 'Spesialis Mata', poli: 'Poli Mata',
    klinikId: null, klinikName: null,
    schedules: [{ day: 4, time: '08:00 - 12:00' }],
  },
];

const DOCTORS: Doctor[] = rawDoctors.map((doc, i) => ({
  ...doc,
  initials: doc.name.replace(/^(dr\.|drg\.)\s*/i, '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase(),
  color: AVATAR_COLORS[i % AVATAR_COLORS.length],
}));

function isSimKlinikDoctor(doc: Doctor) {
  return doc.klinikId !== null;
}

function mapDoctorPoliToId(poliLabel: string): string | null {
  const normalized = poliLabel.trim().toLowerCase();
  if (normalized === 'poli umum') return 'umum';
  if (normalized === 'poli gigi') return 'gigi';
  return null;
}

function isOnlineBookable(doc: Doctor) {
  return isSimKlinikDoctor(doc) && mapDoctorPoliToId(doc.poli) !== null;
}

// ---------- Kalender (dipakai di step 'browse' & step 'jadwal') ----------

function buildCalendarGrid(year: number, monthIndex: number) {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startWeekday = firstOfMonth.getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  const cells: (Date | null)[] = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, monthIndex, d));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function isSameDay(a: Date | null, b: Date | null) {
  if (!a || !b) return false;
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function isPastDay(d: Date, today: Date) {
  const dd = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const tt = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return dd < tt;
}

// ---------- NIK (Dukcapil) ----------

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

const MOCK_PATIENTS: PatientRecord[] = [
  { nik: '3273010101950001', name: 'Siti Marwah', address: 'Jl. Merdeka No. 12, Bandung, Jawa Barat' },
  { nik: '3171050506880002', name: 'Bagas Aditya', address: 'Jl. Sudirman No. 45, Jakarta Pusat, DKI Jakarta' },
];

type PaymentMethod = 'bpjs' | 'asuransi' | 'umum';

// ---------- Step ----------

type Step = 'browse' | 'jadwal' | 'data-diri';

const stepTitles: Record<Step, string> = {
  browse: 'Cari Dokter',
  jadwal: 'Jadwal Kunjungan',
  'data-diri': 'Data Diri',
};

const stepOrder: Step[] = ['browse', 'jadwal', 'data-diri'];

export default function PasienPage() {
  const router = useRouter();
  const today = useMemo(() => new Date(), []);

  const [step, setStep] = useState<Step>('browse');

  // ---- Browse (cari dokter) ----
  const [query, setQuery] = useState('');
  const [dayFilter, setDayFilter] = useState<number | null>(null); // hari (0-6) dipakai untuk filter daftar dokter
  const [selectedBrowseDate, setSelectedBrowseDate] = useState<Date | null>(null); // tanggal spesifik yang diklik, dipakai untuk highlight visual saja
  const [browseViewYear, setBrowseViewYear] = useState(today.getFullYear());
  const [browseViewMonth, setBrowseViewMonth] = useState(today.getMonth());
  const [unavailableDoctor, setUnavailableDoctor] = useState<Doctor | null>(null);

  const browseCalendarCells = useMemo(() => buildCalendarGrid(browseViewYear, browseViewMonth), [browseViewYear, browseViewMonth]);
  const daysWithSchedule = useMemo(() => {
    const set = new Set<number>();
    DOCTORS.forEach((doc) => doc.schedules.forEach((s) => set.add(s.day)));
    return set;
  }, []);

  const filteredDoctors = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DOCTORS.filter((doc) => {
      const matchesQuery =
        q === '' ||
        doc.name.toLowerCase().includes(q) ||
        doc.specialization.toLowerCase().includes(q) ||
        doc.poli.toLowerCase().includes(q);
      const matchesDay = dayFilter === null || doc.schedules.some((s) => s.day === dayFilter);
      return matchesQuery && matchesDay;
    });
  }, [query, dayFilter]);

  // Layanan SIM Klinik selalu tampil paling atas — baik saat halaman baru
  // dibuka (query kosong) maupun saat sedang mencari.
  const simDoctors = useMemo(() => filteredDoctors.filter(isSimKlinikDoctor), [filteredDoctors]);
  const otherDoctors = useMemo(() => filteredDoctors.filter((d) => !isSimKlinikDoctor(d)), [filteredDoctors]);

  // ---- Jadwal (pilih tanggal & jam setelah "Buat Janji Temu") ----
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [scheduleViewYear, setScheduleViewYear] = useState(today.getFullYear());
  const [scheduleViewMonth, setScheduleViewMonth] = useState(today.getMonth());
  const [appointmentDate, setAppointmentDate] = useState<Date | null>(null);
  const [appointmentSchedule, setAppointmentSchedule] = useState<DoctorSchedule | null>(null);

  const scheduleCalendarCells = useMemo(
    () => buildCalendarGrid(scheduleViewYear, scheduleViewMonth),
    [scheduleViewYear, scheduleViewMonth],
  );
  const selectedDoctorDays = useMemo(
    () => new Set((selectedDoctor?.schedules ?? []).map((s) => s.day)),
    [selectedDoctor],
  );
  const selectedKlinik = useMemo(
    () => (selectedDoctor?.klinikId ? klinikList.find((k) => k.id === selectedDoctor.klinikId) ?? null : null),
    [selectedDoctor],
  );

  // ---- Data diri ----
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
    // reset kalender jadwal setiap kali ganti dokter
    setScheduleViewYear(today.getFullYear());
    setScheduleViewMonth(today.getMonth());
    setAppointmentDate(null);
    setAppointmentSchedule(
      selectedDoctor && selectedDoctor.schedules.length === 1 ? selectedDoctor.schedules[0] : null,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDoctor]);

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
    if (idx <= 0) {
      handleExit();
      return;
    }
    setStep(stepOrder[idx - 1]);
  };

  const goPrevMonth = (which: 'browse' | 'jadwal') => {
    const setYear = which === 'browse' ? setBrowseViewYear : setScheduleViewYear;
    const setMonth = which === 'browse' ? setBrowseViewMonth : setScheduleViewMonth;
    const month = which === 'browse' ? browseViewMonth : scheduleViewMonth;
    if (month === 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const goNextMonth = (which: 'browse' | 'jadwal') => {
    const setYear = which === 'browse' ? setBrowseViewYear : setScheduleViewYear;
    const setMonth = which === 'browse' ? setBrowseViewMonth : setScheduleViewMonth;
    const month = which === 'browse' ? browseViewMonth : scheduleViewMonth;
    if (month === 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const handleBuatJanji = (doc: Doctor) => {
    if (!isOnlineBookable(doc)) {
      setUnavailableDoctor(doc);
      return;
    }
    setUnavailableDoctor(null);
    setSelectedDoctor(doc);
    setStep('jadwal');
  };

  const handlePickAppointmentDate = (date: Date) => {
    if (!selectedDoctor) return;
    if (isPastDay(date, today)) return;
    const schedule = selectedDoctor.schedules.find((s) => s.day === date.getDay());
    if (!schedule) return; // tanggal tidak sesuai hari praktik dokter
    setAppointmentDate(date);
    setAppointmentSchedule(schedule);
  };

  const canProceedJadwal = useMemo(() => Boolean(appointmentDate && appointmentSchedule), [appointmentDate, appointmentSchedule]);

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
    setStep('browse');
    setQuery('');
    setDayFilter(null);
    setSelectedBrowseDate(null);
    setUnavailableDoctor(null);
    setSelectedDoctor(null);
    setAppointmentDate(null);
    setAppointmentSchedule(null);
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
    if (!appointmentDate || !appointmentSchedule) return '-';
    const label = appointmentDate.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    return `${label} · ${appointmentSchedule.time}`;
  }, [appointmentDate, appointmentSchedule]);

  if (submitted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white px-6 font-[Inter]">
        <div className="max-w-md text-center">
          <span className="mx-auto mb-6 grid h-16 w-16 place-items-center rounded-full bg-[#EAF7F1] text-[#0E9C93]">
            <CheckCircle2 size={32} />
          </span>
          <h1 className="mb-3 font-[Plus_Jakarta_Sans] text-2xl font-extrabold text-[#0B1F2E]">Pendaftaran berhasil</h1>
          <p className="mb-8 text-sm leading-relaxed text-[#5C6B7A]">
            Terima kasih, <span className="font-semibold text-[#0B1F2E]">{name}</span>. Janji temu Anda
            dengan <span className="font-semibold text-[#0B1F2E]">{selectedDoctor?.name}</span> di{' '}
            <span className="font-semibold text-[#0B1F2E]">{selectedDoctor?.klinikName}</span> sudah kami
            terima. Silakan tunggu konfirmasi dari petugas klinik.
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
      {/* Header + step indicator */}
      <section className="bg-gradient-to-b from-[#F3F8FB] to-white px-6 pt-10 pb-6 md:pt-14">
        <div className="mx-auto max-w-5xl">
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

          <div className="mb-5 flex items-center gap-2 max-w-2xl">
            {stepOrder.map((s) => {
              const currentIdx = stepOrder.indexOf(step);
              const i = stepOrder.indexOf(s);
              const isActive = i === currentIdx;
              const isDone = i < currentIdx;
              return (
                <div key={s} className="h-1.5 flex-1 rounded-full transition-colors" style={{ background: isActive || isDone ? '#1868DB' : '#E4EBF1' }} />
              );
            })}
          </div>

          <h1 className="font-[Plus_Jakarta_Sans] text-2xl font-extrabold text-[#0B1F2E] md:text-3xl">{stepTitles[step]}</h1>
          {step === 'browse' && (
            <p className="mt-2 max-w-xl text-sm text-[#5C6B7A]">
              Cari dokter berdasarkan nama, spesialisasi, atau poli. Layanan dari klinik pelanggan SIM
              Klinik selalu ditampilkan terlebih dahulu.
            </p>
          )}
        </div>
      </section>

      {/* ---------------- STEP: browse (cari dokter) ---------------- */}
      {step === 'browse' && (
        <>
          <div className="sticky top-0 z-20 border-b border-[#E4EBF1] bg-white/95 px-6 py-4 backdrop-blur">
            <div className="relative mx-auto max-w-xl">
              <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8A9AAA]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari nama dokter, spesialisasi, atau poli..."
                className="w-full rounded-full border border-[#E4EBF1] bg-white py-3 pl-11 pr-11 text-sm text-[#33424F] shadow-sm outline-none focus:border-[#1868DB]"
              />
              {query && (
                <button type="button" onClick={() => setQuery('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8A9AAA] hover:text-[#33424F]" aria-label="Hapus pencarian">
                  <X size={16} />
                </button>
              )}
            </div>
          </div>

          <section className="mx-auto max-w-6xl px-6 pb-20 pt-6">
            {unavailableDoctor && (
              <div className="mb-6 flex items-start gap-3 rounded-lg border border-[#F5D9B8] bg-[#FEF6EA] px-4 py-3 text-sm text-[#8A6D00]">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <div className="flex-1">
                  <p>
                    Anda memilih <span className="font-semibold">{unavailableDoctor.name}</span> dari{' '}
                    <span className="font-semibold">{unavailableDoctor.poli}</span>, namun poli ini belum
                    tersedia untuk pendaftaran online. Saat ini pendaftaran online hanya melayani Poli
                    Umum &amp; Poli Gigi di klinik yang sudah berlangganan SIM Klinik — silakan pilih
                    dokter lain, atau hubungi klinik terkait langsung.
                  </p>
                </div>
                <button type="button" onClick={() => setUnavailableDoctor(null)} aria-label="Tutup" className="shrink-0 text-[#8A6D00] hover:opacity-70">
                  <X size={15} />
                </button>
              </div>
            )}

            <div className="grid gap-8 md:grid-cols-[320px_1fr]">
              {/* Kalender filter hari */}
              <div className="sticky top-24 h-fit rounded-2xl border border-[#E4EBF1] bg-white p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <button type="button" onClick={() => goPrevMonth('browse')} className="grid h-8 w-8 place-items-center rounded-lg text-[#5C6B7A] hover:bg-[#F3F8FB]" aria-label="Bulan sebelumnya">
                    <ChevronLeft size={18} />
                  </button>
                  <p className="font-[Plus_Jakarta_Sans] text-sm font-bold text-[#0B1F2E]">{MONTH_LABELS[browseViewMonth]} {browseViewYear}</p>
                  <button type="button" onClick={() => goNextMonth('browse')} className="grid h-8 w-8 place-items-center rounded-lg text-[#5C6B7A] hover:bg-[#F3F8FB]" aria-label="Bulan berikutnya">
                    <ChevronRight size={18} />
                  </button>
                </div>

                <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-semibold text-[#8A9AAA]">
                  {DAY_LABELS.map((d) => <span key={d} className="py-1">{d}</span>)}
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {browseCalendarCells.map((date, i) => {
                    if (!date) return <span key={i} />;
                    const hasSchedule = daysWithSchedule.has(date.getDay());
                    const isSelected = isSameDay(date, selectedBrowseDate);
                    const isToday = isSameDay(date, today);
                    return (
                      <button
                        type="button"
                        key={i}
                        onClick={() => {
                          if (isSameDay(date, selectedBrowseDate)) {
                            setSelectedBrowseDate(null);
                            setDayFilter(null);
                          } else {
                            setSelectedBrowseDate(date);
                            setDayFilter(date.getDay());
                          }
                        }}
                        className={`relative flex h-9 w-9 items-center justify-center rounded-full text-sm transition-colors ${
                          isSelected ? 'bg-[#1868DB] font-bold text-white' : isToday ? 'border border-[#1868DB] text-[#1868DB] font-semibold' : 'text-[#33424F] hover:bg-[#F3F8FB]'
                        }`}
                      >
                        {date.getDate()}
                        {hasSchedule && !isSelected && <span className="absolute bottom-1 h-1 w-1 rounded-full bg-[#0E9C93]" />}
                      </button>
                    );
                  })}
                </div>

                {dayFilter !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      setDayFilter(null);
                      setSelectedBrowseDate(null);
                    }}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-[#E4EBF1] py-2 text-sm font-semibold text-[#5C6B7A] hover:bg-[#F3F8FB]"
                  >
                    <X size={14} />
                    Hapus filter hari
                  </button>
                )}

                <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-[#8A9AAA]">
                  <CalendarDays size={14} className="mt-0.5 shrink-0" />
                  Klik tanggal untuk melihat dokter yang praktik di hari itu. Titik hijau menandakan ada jadwal praktik.
                </p>
              </div>

              {/* Hasil */}
              <div>
                {/* --- Layanan SIM Klinik (selalu di atas) --- */}
                <div className="mb-3 flex items-center gap-2">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-[#EAF2FE] text-[#1868DB]">
                    <Sparkles size={13} />
                  </span>
                  <p className="font-[Plus_Jakarta_Sans] text-sm font-bold text-[#0B1F2E]">Layanan SIM Klinik</p>
                </div>

                {simDoctors.length === 0 ? (
                  <div className="mb-8 rounded-2xl border border-dashed border-[#E4EBF1] bg-[#FAFCFE] p-6 text-center text-sm text-[#8A9AAA]">
                    Tidak ada dokter SIM Klinik yang cocok dengan pencarian Anda.
                  </div>
                ) : (
                  <div className="mb-8 grid gap-4 sm:grid-cols-2">
                    {simDoctors.map((doc) => (
                      <DoctorCard key={doc.id} doc={doc} highlighted onBuatJanji={() => handleBuatJanji(doc)} />
                    ))}
                  </div>
                )}

                {/* --- Dokter lainnya (di luar SIM Klinik) --- */}
                {otherDoctors.length > 0 && (
                  <>
                    <div className="mb-3 flex items-center gap-2">
                      <span className="grid h-6 w-6 place-items-center rounded-full bg-[#F3F8FB] text-[#5C6B7A]">
                        <Stethoscope size={13} />
                      </span>
                      <p className="font-[Plus_Jakarta_Sans] text-sm font-bold text-[#0B1F2E]">Dokter Lainnya</p>
                      <span className="text-xs text-[#8A9AAA]">(belum tersedia untuk pendaftaran online)</span>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      {otherDoctors.map((doc) => (
                        <DoctorCard key={doc.id} doc={doc} highlighted={false} onBuatJanji={() => handleBuatJanji(doc)} />
                      ))}
                    </div>
                  </>
                )}

                {simDoctors.length === 0 && otherDoctors.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-[#E4EBF1] bg-[#FAFCFE] p-10 text-center">
                    <p className="font-[Plus_Jakarta_Sans] font-bold text-[#0B1F2E]">Tidak ada dokter ditemukan</p>
                    <p className="mt-1 text-sm text-[#8A9AAA]">Coba ubah kata kunci atau pilih hari lain.</p>
                  </div>
                )}
              </div>
            </div>
          </section>
        </>
      )}

      {/* ---------------- STEP: jadwal ---------------- */}
      {step === 'jadwal' && selectedDoctor && (
        <section className="mx-auto max-w-2xl px-6 pb-20">
          <div className="mb-6 flex items-center gap-4 rounded-2xl border border-[#E4EBF1] bg-white p-5 shadow-sm">
            <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-full font-[Plus_Jakarta_Sans] text-sm font-bold ${selectedDoctor.color}`}>
              {selectedDoctor.initials}
            </span>
            <div className="min-w-0">
              <p className="truncate font-[Plus_Jakarta_Sans] font-bold text-[#0B1F2E]">{selectedDoctor.name}</p>
              <p className="text-xs text-[#8A9AAA]">{selectedDoctor.specialization} · {selectedDoctor.poli}</p>
              {selectedKlinik && (
                <p className="mt-1 flex items-center gap-1 text-xs text-[#5C6B7A]">
                  <Building2 size={12} className="shrink-0 text-[#0E9C93]" />
                  {selectedKlinik.name}
                </p>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E4EBF1] bg-white p-6 shadow-sm">
            <label className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-[#0B1F2E]">
              <CalendarDays size={15} className="text-[#1868DB]" />
              Pilih Tanggal Kunjungan
            </label>

            <div className="mb-4 flex items-center justify-between">
              <button type="button" onClick={() => goPrevMonth('jadwal')} className="grid h-8 w-8 place-items-center rounded-lg text-[#5C6B7A] hover:bg-[#F3F8FB]" aria-label="Bulan sebelumnya">
                <ChevronLeft size={18} />
              </button>
              <p className="font-[Plus_Jakarta_Sans] text-sm font-bold text-[#0B1F2E]">{MONTH_LABELS[scheduleViewMonth]} {scheduleViewYear}</p>
              <button type="button" onClick={() => goNextMonth('jadwal')} className="grid h-8 w-8 place-items-center rounded-lg text-[#5C6B7A] hover:bg-[#F3F8FB]" aria-label="Bulan berikutnya">
                <ChevronRight size={18} />
              </button>
            </div>

            <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-semibold text-[#8A9AAA]">
              {DAY_LABELS.map((d) => <span key={d} className="py-1">{d}</span>)}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {scheduleCalendarCells.map((date, i) => {
                if (!date) return <span key={i} />;
                const isPractDay = selectedDoctorDays.has(date.getDay());
                const isPast = isPastDay(date, today);
                const isDisabled = isPast || !isPractDay;
                const isSelected = isSameDay(date, appointmentDate);
                return (
                  <button
                    type="button"
                    key={i}
                    disabled={isDisabled}
                    onClick={() => handlePickAppointmentDate(date)}
                    className="relative flex h-9 w-9 items-center justify-center rounded-full text-sm transition-colors"
                    style={{
                      color: isDisabled ? '#D1D5DB' : isSelected ? '#fff' : '#0B1F2E',
                      background: isSelected ? '#1868DB' : 'transparent',
                      fontWeight: isSelected ? 600 : 400,
                      cursor: isDisabled ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {date.getDate()}
                    {isPractDay && !isPast && !isSelected && <span className="absolute bottom-1 h-1 w-1 rounded-full bg-[#0E9C93]" />}
                  </button>
                );
              })}
            </div>

            <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-[#8A9AAA]">
              <Clock size={14} className="mt-0.5 shrink-0" />
              Hanya tanggal sesuai hari praktik {selectedDoctor.name} yang bisa dipilih (ditandai titik hijau).
            </p>

            {appointmentDate && appointmentSchedule && (
              <div className="mt-5 flex items-center gap-3 rounded-xl border border-[#1868DB] bg-[#EAF2FE] px-4 py-3">
                <Clock size={16} className="shrink-0 text-[#1868DB]" />
                <div>
                  <p className="text-sm font-semibold text-[#0B1F2E]">
                    {appointmentDate.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                  </p>
                  <p className="text-xs text-[#5C6B7A]">Jam {appointmentSchedule.time}</p>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setStep('data-diri')}
            disabled={!canProceedJadwal}
            className="mt-6 w-full rounded-lg bg-[#1868DB] py-3 font-[Plus_Jakarta_Sans] font-bold text-white transition-colors hover:bg-[#0F4EA8] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Lanjut ke Data Diri
          </button>
        </section>
      )}

      {/* ---------------- STEP: data-diri ---------------- */}
      {step === 'data-diri' && selectedDoctor && (
        <section className="mx-auto max-w-2xl px-6 pb-20">
          <div className="mb-6 rounded-lg bg-[#F3F8FB] px-4 py-3 text-xs space-y-1">
            <p className="text-[#5C6B7A]">Dokter: <span className="font-semibold text-[#0B1F2E]">{selectedDoctor.name}</span></p>
            <p className="text-[#5C6B7A]">Poli: <span className="font-semibold text-[#0B1F2E]">{selectedDoctor.poli}</span></p>
            <p className="text-[#5C6B7A]">Klinik: <span className="font-semibold text-[#0B1F2E]">{selectedDoctor.klinikName}</span></p>
            <p className="text-[#5C6B7A]">Jadwal: <span className="font-semibold text-[#0B1F2E]">{jadwalDisplay}</span></p>
          </div>

          <div className="space-y-6">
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
        </section>
      )}
    </div>
  );
}

// ---------- Kartu dokter (di step 'browse'; jadwal hanya info, tidak bisa diklik) ----------

function DoctorCard({ doc, highlighted, onBuatJanji }: { doc: Doctor; highlighted: boolean; onBuatJanji: () => void }) {
  return (
    <div
      className={`flex flex-col rounded-2xl border bg-white p-5 shadow-sm transition-shadow hover:shadow-md ${
        highlighted ? 'border-[#1868DB]/30' : 'border-[#E4EBF1]'
      }`}
    >
      <div className="mb-3 flex items-center gap-3">
        <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-full font-[Plus_Jakarta_Sans] text-sm font-bold ${doc.color}`}>{doc.initials}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-[Plus_Jakarta_Sans] font-bold text-[#0B1F2E]">{doc.name}</p>
          <p className="text-xs text-[#8A9AAA]">{doc.specialization}</p>
        </div>
        {highlighted && (
          <span className="shrink-0 rounded-full bg-[#EAF2FE] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#1868DB]">
            SIM Klinik
          </span>
        )}
      </div>

      <div className="mb-1 flex items-center gap-2 text-xs text-[#5C6B7A]">
        <MapPin size={13} className="shrink-0 text-[#1868DB]" />
        {doc.poli}
      </div>

      {doc.klinikName ? (
        <div className="mb-4 flex items-start gap-2 text-xs text-[#8A9AAA]">
          <Building2 size={13} className="mt-0.5 shrink-0 text-[#0E9C93]" />
          {doc.klinikName}
        </div>
      ) : (
        <div className="mb-4 flex items-start gap-2 text-xs text-[#8A9AAA]">
          <Building2 size={13} className="mt-0.5 shrink-0 text-[#C7D2DB]" />
          Klinik belum terdaftar di SIM Klinik
        </div>
      )}

      {/* Jadwal: informasi saja, tidak bisa diklik/dipilih di sini */}
      <div className="mb-4">
        <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#0B1F2E]">
          <Clock size={13} className="text-[#1868DB]" />
          Jadwal praktik
        </p>
        <div className="flex flex-wrap gap-2">
          {doc.schedules.map((s, i) => (
            <span
              key={i}
              className="rounded-full border border-[#E4EBF1] bg-[#F3F8FB] px-3 py-1 text-[11px] font-medium text-[#5C6B7A]"
            >
              {DAY_FULL_LABELS[s.day]} · {s.time}
            </span>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={onBuatJanji}
        className="mt-auto flex items-center justify-center gap-2 rounded-lg bg-[#1868DB] py-2.5 font-[Plus_Jakarta_Sans] text-sm font-bold text-white transition-colors hover:bg-[#0F4EA8]"
      >
        <Stethoscope size={15} />
        Buat Janji Temu
      </button>
    </div>
  );
}