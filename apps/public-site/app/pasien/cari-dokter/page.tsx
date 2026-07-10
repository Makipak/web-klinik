'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Stethoscope,
  X,
  CalendarDays,
  Building2,
  AlertCircle,
  Check,
} from 'lucide-react';

/* ------------------------------------------------------------------
   Cari Dokter — search by name and/or by practice schedule (calendar).
   Diadaptasi dari prototype (klinik/src/routes/pasien/CariDokter.tsx).

   ALUR TERHUBUNG DENGAN /pasien:
   User pilih dokter, lalu WAJIB pilih salah satu jadwal praktik dokter
   tsb (kecuali dokter hanya punya 1 jadwal, otomatis terpilih). Setelah
   itu klik "Buat Janji Temu" -> data dikirim lewat QUERY PARAM ke
   /pasien (bukan router state seperti di prototype React Router —
   Next.js App Router tidak punya padanan langsung untuk itu).
------------------------------------------------------------------- */

const DAY_LABELS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const DAY_FULL_LABELS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const MONTH_LABELS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

type DoctorSchedule = { day: number; time: string }; // day: 0=Minggu ... 6=Sabtu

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

const rawDoctors: Omit<Doctor, 'initials' | 'color'>[] = [
  {
    id: 'd1', name: 'dr. Rizki Ramadhan', specialization: 'Dokter Umum', poli: 'Poli Umum',
    klinikId: 2, klinikName: 'Klinik Muslimedika Tebet by SIM Klinik',
    schedules: [{ day: 1, time: '08:00 - 12:00' }, { day: 3, time: '08:00 - 12:00' }, { day: 5, time: '13:00 - 17:00' }],
  },
  {
    id: 'd2', name: 'dr. Amelia Putri, Sp.A', specialization: 'Spesialis Anak', poli: 'Poli Anak',
    klinikId: null, klinikName: null,
    schedules: [{ day: 2, time: '09:00 - 13:00' }, { day: 4, time: '09:00 - 13:00' }],
  },
  {
    id: 'd3', name: 'drg. Bagus Wicaksono', specialization: 'Dokter Gigi', poli: 'Poli Gigi',
    klinikId: 1, klinikName: 'Klinik Armedika Kelapa Gading by SIM Klinik',
    schedules: [{ day: 1, time: '13:00 - 17:00' }, { day: 6, time: '09:00 - 13:00' }],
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
    id: 'd6', name: 'dr. Intan Permatasari', specialization: 'Dokter Umum', poli: 'Poli Umum',
    klinikId: 3, klinikName: 'Klinik Pintar Dermaga Raya',
    schedules: [{ day: 0, time: '09:00 - 12:00' }, { day: 2, time: '08:00 - 12:00' }],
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

function isSameSchedule(a: DoctorSchedule | undefined, b: DoctorSchedule) {
  return !!a && a.day === b.day && a.time === b.time;
}

function nextDateForWeekday(targetDay: number, from: Date): Date {
  const result = new Date(from);
  const diff = (targetDay - result.getDay() + 7) % 7;
  result.setDate(result.getDate() + diff);
  return result;
}

function mapDoctorPoliToId(poliLabel: string): string | null {
  const normalized = poliLabel.trim().toLowerCase();
  if (normalized === 'poli umum') return 'umum';
  if (normalized === 'poli gigi') return 'gigi';
  return null;
}

export default function CariDokterPage() {
  const router = useRouter();
  const today = useMemo(() => new Date(), []);
  const [query, setQuery] = useState('');
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());

  const [chosenSchedule, setChosenSchedule] = useState<Record<string, DoctorSchedule>>({});
  const [scheduleWarning, setScheduleWarning] = useState<Record<string, string>>({});

  const calendarCells = useMemo(() => buildCalendarGrid(viewYear, viewMonth), [viewYear, viewMonth]);

  const selectedWeekday = selectedDate ? selectedDate.getDay() : null;

  const filteredDoctors = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DOCTORS.filter((doc) => {
      const matchesName = q === '' || doc.name.toLowerCase().includes(q) || doc.specialization.toLowerCase().includes(q) || doc.poli.toLowerCase().includes(q);
      const matchesDay = selectedWeekday === null || doc.schedules.some((s) => s.day === selectedWeekday);
      return matchesName && matchesDay;
    });
  }, [query, selectedWeekday]);

  const daysWithSchedule = useMemo(() => {
    const set = new Set<number>();
    DOCTORS.forEach((doc) => doc.schedules.forEach((s) => set.add(s.day)));
    return set;
  }, []);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handlePickDate = (date: Date) => {
    setSelectedDate((cur) => (isSameDay(cur, date) ? null : date));
  };

  const handleChooseSchedule = (docId: string, schedule: DoctorSchedule) => {
    setScheduleWarning((prev) => ({ ...prev, [docId]: '' }));
    setChosenSchedule((prev) => {
      if (isSameSchedule(prev[docId], schedule)) {
        const next = { ...prev };
        delete next[docId];
        return next;
      }
      return { ...prev, [docId]: schedule };
    });
  };

  const handleBuatJanji = (doc: Doctor) => {
    const poliId = mapDoctorPoliToId(doc.poli);

    if (!poliId || !doc.klinikId) {
      const params = new URLSearchParams();
      if (poliId) params.set('poli', poliId);
      params.set('poliLabel', doc.poli);
      params.set(
        'catatan',
        `Anda memilih ${doc.name} dari ${doc.poli}, namun poli ini belum tersedia untuk pendaftaran online. Saat ini pendaftaran online hanya melayani Poli Umum & Poli Gigi — silakan pilih salah satu, atau hubungi klinik langsung untuk poli lainnya.`,
      );
      router.push(`/pasien?${params.toString()}`);
      return;
    }

    let schedule = chosenSchedule[doc.id];
    if (!schedule && doc.schedules.length === 1) {
      schedule = doc.schedules[0];
    }
    if (!schedule) {
      setScheduleWarning((prev) => ({ ...prev, [doc.id]: 'Pilih salah satu jadwal praktik dokter terlebih dahulu.' }));
      return;
    }

    const appointmentDate = selectedDate && selectedDate.getDay() === schedule.day ? selectedDate : nextDateForWeekday(schedule.day, today);
    const scheduleDateLabel = appointmentDate.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const referralNote = `Janji temu dengan ${doc.name} (${doc.specialization}) di ${doc.klinikName}, ${scheduleDateLabel} pukul ${schedule.time}. Poli, klinik, dan jadwal sudah otomatis terisi — tinggal lengkapi data diri.`;

    const params = new URLSearchParams();
    params.set('poli', poliId);
    params.set('klinik', String(doc.klinikId));
    if (doc.klinikName) params.set('klinikNama', doc.klinikName);
    params.set('dokter', doc.name);
    params.set('jam', schedule.time);
    params.set('tanggalLabel', scheduleDateLabel);
    params.set('catatan', referralNote);
    params.set('poliLabel', doc.poli);

    router.push(`/pasien?${params.toString()}`);
  };

  return (
    <div className="min-h-screen bg-white font-[Inter] text-[#33424F]">
      {/* ---------------- Header (judul, tidak ikut sticky) ---------------- */}
      <section className="bg-gradient-to-b from-[#F3F8FB] to-white px-6 pt-16 pb-8 md:pt-20">
        <div className="mx-auto max-w-5xl text-center">
          <p className="mb-2 text-sm font-bold uppercase tracking-wide text-[#0E9C93]">Cari Dokter</p>
          <h1 className="font-[Plus_Jakarta_Sans] text-3xl font-extrabold text-[#0B1F2E] md:text-4xl">Temukan dokter sesuai kebutuhan Anda</h1>
        </div>
      </section>

      {/* ---------------- Search bar (sticky, selalu terlihat saat scroll) ---------------- */}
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

      {/* ---------------- Calendar + Results ---------------- */}
      <section className="mx-auto max-w-6xl px-6 pb-20">
        <div className="grid gap-8 md:grid-cols-[320px_1fr]">
          {/* Calendar */}
          <div className="sticky top-24 h-fit rounded-2xl border border-[#E4EBF1] bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <button type="button" onClick={goPrevMonth} className="grid h-8 w-8 place-items-center rounded-lg text-[#5C6B7A] hover:bg-[#F3F8FB]" aria-label="Bulan sebelumnya">
                <ChevronLeft size={18} />
              </button>
              <p className="font-[Plus_Jakarta_Sans] text-sm font-bold text-[#0B1F2E]">{MONTH_LABELS[viewMonth]} {viewYear}</p>
              <button type="button" onClick={goNextMonth} className="grid h-8 w-8 place-items-center rounded-lg text-[#5C6B7A] hover:bg-[#F3F8FB]" aria-label="Bulan berikutnya">
                <ChevronRight size={18} />
              </button>
            </div>

            <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-semibold text-[#8A9AAA]">
              {DAY_LABELS.map((d) => <span key={d} className="py-1">{d}</span>)}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarCells.map((date, i) => {
                if (!date) return <span key={i} />;
                const hasSchedule = daysWithSchedule.has(date.getDay());
                const isSelected = isSameDay(date, selectedDate);
                const isToday = isSameDay(date, today);

                return (
                  <button
                    type="button"
                    key={i}
                    onClick={() => handlePickDate(date)}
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

            {selectedDate && (
              <button type="button" onClick={() => setSelectedDate(null)} className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-[#E4EBF1] py-2 text-sm font-semibold text-[#5C6B7A] hover:bg-[#F3F8FB]">
                <X size={14} />
                Hapus filter tanggal
              </button>
            )}

            <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-[#8A9AAA]">
              <CalendarDays size={14} className="mt-0.5 shrink-0" />
              Klik tanggal untuk melihat dokter yang praktik di hari itu. Titik hijau menandakan ada jadwal praktik.
            </p>
          </div>

          {/* Results */}
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-[#5C6B7A]">
                Menampilkan <span className="font-semibold text-[#0B1F2E]">{filteredDoctors.length}</span> dokter
                {selectedDate && (
                  <>
                    {' '}untuk hari{' '}
                    <span className="font-semibold text-[#0B1F2E]">
                      {DAY_LABELS[selectedDate.getDay()]}, {selectedDate.getDate()} {MONTH_LABELS[selectedDate.getMonth()]}
                    </span>
                  </>
                )}
              </p>
            </div>

            {filteredDoctors.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#E4EBF1] bg-[#FAFCFE] p-10 text-center">
                <p className="font-[Plus_Jakarta_Sans] font-bold text-[#0B1F2E]">Tidak ada dokter ditemukan</p>
                <p className="mt-1 text-sm text-[#8A9AAA]">Coba ubah kata kunci atau pilih tanggal lain.</p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {filteredDoctors.map((doc) => {
                  const selectedForDoc = chosenSchedule[doc.id];
                  const needsExplicitPick = doc.schedules.length > 1;
                  const singleSchedule = !needsExplicitPick ? doc.schedules[0] : null;

                  return (
                    <div key={doc.id} className="flex flex-col rounded-2xl border border-[#E4EBF1] bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
                      <div className="mb-3 flex items-center gap-3">
                        <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-full font-[Plus_Jakarta_Sans] text-sm font-bold ${doc.color}`}>{doc.initials}</span>
                        <div className="min-w-0">
                          <p className="truncate font-[Plus_Jakarta_Sans] font-bold text-[#0B1F2E]">{doc.name}</p>
                          <p className="text-xs text-[#8A9AAA]">{doc.specialization}</p>
                        </div>
                      </div>

                      <div className="mb-1 flex items-center gap-2 text-xs text-[#5C6B7A]">
                        <MapPin size={13} className="shrink-0 text-[#1868DB]" />
                        {doc.poli}
                      </div>

                      {doc.klinikName && (
                        <div className="mb-4 flex items-start gap-2 text-xs text-[#8A9AAA]">
                          <Building2 size={13} className="mt-0.5 shrink-0 text-[#0E9C93]" />
                          {doc.klinikName}
                        </div>
                      )}
                      {!doc.klinikName && <div className="mb-4" />}

                      {needsExplicitPick ? (
                        <div className="mb-4">
                          <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#0B1F2E]">
                            <Clock size={13} className="text-[#1868DB]" />
                            Pilih jadwal praktik
                          </p>
                          <div className="space-y-2">
                            {doc.schedules.map((s, i) => {
                              const isChosen = isSameSchedule(selectedForDoc, s);
                              return (
                                <button
                                  type="button"
                                  key={i}
                                  onClick={() => handleChooseSchedule(doc.id, s)}
                                  className={`flex w-full items-center gap-3 rounded-xl border-2 px-3 py-2.5 text-left transition-colors ${
                                    isChosen ? 'border-[#1868DB] bg-[#EAF2FE]' : 'border-[#E4EBF1] bg-white hover:border-[#1868DB]/40 hover:bg-[#F3F8FB]'
                                  }`}
                                >
                                  <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${isChosen ? 'border-[#1868DB] bg-[#1868DB]' : 'border-[#C7D2DB] bg-white'}`}>
                                    {isChosen && <Check size={12} className="text-white" />}
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span className="block text-sm font-semibold text-[#0B1F2E]">{DAY_FULL_LABELS[s.day]}</span>
                                    <span className="block text-xs text-[#5C6B7A]">Jam {s.time}</span>
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        singleSchedule && (
                          <div className="mb-4 flex items-center gap-3 rounded-xl border border-[#E4EBF1] bg-[#F3F8FB] px-3 py-2.5">
                            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#0E9C93] text-xs font-bold text-white">{DAY_LABELS[singleSchedule.day]}</span>
                            <span>
                              <span className="block text-sm font-semibold text-[#0B1F2E]">{DAY_FULL_LABELS[singleSchedule.day]}</span>
                              <span className="block text-xs text-[#5C6B7A]">Jam {singleSchedule.time}</span>
                            </span>
                          </div>
                        )
                      )}

                      {scheduleWarning[doc.id] && (
                        <p className="mb-3 flex items-center gap-1.5 text-[11px] font-semibold text-[#C0392B]">
                          <AlertCircle size={12} />
                          {scheduleWarning[doc.id]}
                        </p>
                      )}

                      <button
                        type="button"
                        onClick={() => handleBuatJanji(doc)}
                        className="mt-auto flex items-center justify-center gap-2 rounded-lg bg-[#1868DB] py-2.5 font-[Plus_Jakarta_Sans] text-sm font-bold text-white transition-colors hover:bg-[#0F4EA8]"
                      >
                        <Stethoscope size={15} />
                        Buat Janji Temu
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
