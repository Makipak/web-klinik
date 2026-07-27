import { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Stethoscope,
  MapPin,
  Building2,
  Clock,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Wallet,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { ACCENT, ACCENT_SOFT, BORDER, FONT_BODY, FONT_DISPLAY, INK, MUTED } from '../theme';

// Alur booking poli-first (tech design doc §4.1) — disamakan dengan public-site
// `/pasien` ("Daftar Periksa"): cari dokter → pilih jadwal → konfirmasi. Beda dengan
// versi public-site, langkah "Data Diri" dihilangkan karena pasien di sini sudah
// login (nama & no. HP sudah ada dari AuthContext).
//
// SUDAH TERSAMBUNG BACKEND SUNGGUHAN: daftar dokter dari GET /public/doctors (data asli
// dari Master Dokter clinic-console, lintas klinik, tanpa NIK), submit booking dari
// POST /visits (bikin Visit sungguhan, muncul di Riwayat Kunjungan & Dashboard).
//
// "Keluhan" SENGAJA tidak ditanya di sini — Visit belum punya field buat itu (keluhan ada
// di MedicalRecord, diisi dokter saat konsultasi) — kalau ditanya di sini datanya cuma
// percuma, tidak akan tersimpan ke mana pun.
//
// Nomor kartu BPJS/polis asuransi SEKARANG opsional bisa diisi di sini (beda dari
// sebelumnya) — supaya staf tinggal KONFIRMASI pas check-in, bukan ngetik dari nol lagi
// (nutup keluhan "kok isi ulang di tempat, kan sudah booking online"). Tetap WAJIB dicek
// ulang staf terhadap kartu fisik saat check-in (lihat VisitsService.checkInVisit) — bukan
// langsung dipercaya begitu saja.

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

const DAY_FULL_LABELS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const DAY_LABELS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const MONTH_LABELS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

interface RemoteSchedule {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  patientQuota: number;
  poli: { id: string; name: string };
}

interface RemoteDoctor {
  id: string;
  fullName: string;
  licenseNumber: string;
  tenantId: string;
  specialization: { id: string; name: string; code: string };
  clinic: { id: string; name: string; address: string };
  schedules: RemoteSchedule[];
}

type Doctor = RemoteDoctor & { initials: string; poliNames: string };

function toDoctor(doc: RemoteDoctor): Doctor {
  return {
    ...doc,
    initials: doc.fullName.replace(/^(dr\.|drg\.)\s*/i, '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase(),
    poliNames: [...new Set(doc.schedules.map((s) => s.poli.name))].join(', '),
  };
}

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

function combineDateAndTime(date: Date, time: string): string {
  const [hours, minutes] = time.split(':').map(Number);
  const combined = new Date(date);
  combined.setHours(hours, minutes, 0, 0);
  return combined.toISOString();
}

const PAYMENT_TYPE_MAP = { bpjs: 'BPJS', asuransi: 'INSURANCE', umum: 'GENERAL' } as const;
type PaymentMethod = keyof typeof PAYMENT_TYPE_MAP;
type Step = 'browse' | 'jadwal' | 'konfirmasi';

const STEPS: { n: number; step: Step; label: string }[] = [
  { n: 1, step: 'browse', label: 'Cari Dokter' },
  { n: 2, step: 'jadwal', label: 'Pilih Jadwal' },
  { n: 3, step: 'konfirmasi', label: 'Konfirmasi' },
];

function Stepper({ current }: { current: Step }) {
  const currentIdx = STEPS.findIndex((s) => s.step === current);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.75rem', maxWidth: 480 }}>
      {STEPS.map((s, i) => (
        <div key={s.step} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1 }}>
          <span
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 28,
              height: 28,
              borderRadius: '50%',
              fontSize: '0.8125rem',
              fontWeight: 700,
              fontFamily: FONT_DISPLAY,
              color: i <= currentIdx ? '#fff' : MUTED,
              background: i <= currentIdx ? ACCENT : '#F3F6F5',
              flexShrink: 0,
            }}
          >
            {s.n}
          </span>
          {i < STEPS.length - 1 && (
            <div style={{ flex: 1, height: 2, background: i < currentIdx ? ACCENT : BORDER, borderRadius: 2 }} />
          )}
        </div>
      ))}
    </div>
  );
}

function DoctorCard({ doc, onBuatJanji }: { doc: Doctor; onBuatJanji: () => void }) {
  const hasSchedule = doc.schedules.length > 0;
  return (
    <div style={{ ...doctorCardStyle, border: `1px solid ${BORDER}` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
        <span style={avatarStyle}>{doc.initials}</span>
        <div style={{ minWidth: 0, flex: 1 }}>
          <p style={{ margin: 0, fontFamily: FONT_DISPLAY, fontWeight: 700, color: INK, fontSize: '0.9375rem' }}>{doc.fullName}</p>
          <p style={{ margin: '0.1rem 0 0', fontSize: '0.75rem', color: MUTED }}>{doc.specialization.name}</p>
        </div>
      </div>

      {doc.poliNames && (
        <p style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', margin: '0 0 0.35rem', fontSize: '0.8125rem', color: MUTED }}>
          <MapPin size={13} style={{ color: ACCENT, flexShrink: 0 }} /> {doc.poliNames}
        </p>
      )}
      <p style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', margin: '0 0 0.75rem', fontSize: '0.75rem', color: MUTED }}>
        <Building2 size={13} style={{ color: ACCENT, flexShrink: 0 }} />
        {doc.clinic.name}
      </p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1rem' }}>
        {doc.schedules.map((s) => (
          <span key={s.id} style={scheduleChipStyle}>
            {DAY_FULL_LABELS[s.dayOfWeek]} · {s.startTime}–{s.endTime}
          </span>
        ))}
        {!hasSchedule && <span style={scheduleChipStyle}>Belum ada jadwal praktik</span>}
      </div>

      <button
        type="button"
        onClick={onBuatJanji}
        disabled={!hasSchedule}
        style={{
          ...primaryButtonStyle,
          marginTop: 'auto',
          padding: '0.6rem 1rem',
          fontSize: '0.8125rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.4rem',
          opacity: hasSchedule ? 1 : 0.4,
          cursor: hasSchedule ? 'pointer' : 'not-allowed',
        }}
      >
        <Stethoscope size={14} /> Buat Janji Temu
      </button>
    </div>
  );
}

export default function BookingPage() {
  const { patientName, patientPhone, accessToken } = useAuth();
  const today = useMemo(() => new Date(), []);
  const [step, setStep] = useState<Step>('browse');

  // ---- browse (cari dokter) ----
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setLoadError('');
      try {
        const res = await fetch(`${API_URL}/public/doctors`);
        if (!res.ok) throw new Error('Gagal memuat daftar dokter');
        const data: RemoteDoctor[] = await res.json();
        if (!cancelled) setDoctors(data.map(toDoctor));
      } catch (err) {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : 'Gagal memuat daftar dokter');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredDoctors = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return doctors;
    return doctors.filter(
      (d) =>
        d.fullName.toLowerCase().includes(q) ||
        d.specialization.name.toLowerCase().includes(q) ||
        d.poliNames.toLowerCase().includes(q) ||
        d.clinic.name.toLowerCase().includes(q),
    );
  }, [doctors, query]);

  // ---- jadwal ----
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [appointmentDate, setAppointmentDate] = useState<Date | null>(null);
  const [appointmentSchedule, setAppointmentSchedule] = useState<RemoteSchedule | null>(null);

  const calendarCells = useMemo(() => buildCalendarGrid(viewYear, viewMonth), [viewYear, viewMonth]);
  const selectedDoctorDays = useMemo(() => new Set((selectedDoctor?.schedules ?? []).map((s) => s.dayOfWeek)), [selectedDoctor]);

  useEffect(() => {
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    setAppointmentDate(null);
    setAppointmentSchedule(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDoctor]);

  // ---- konfirmasi ----
  const [payment, setPayment] = useState<PaymentMethod>('umum');
  const [bpjsCardNumber, setBpjsCardNumber] = useState('');
  const [insuranceProvider, setInsuranceProvider] = useState('');
  const [policyNumber, setPolicyNumber] = useState('');
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'submitting' | 'error'>('idle');
  const [submitError, setSubmitError] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  function goPrevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else setViewMonth((m) => m - 1);
  }
  function goNextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else setViewMonth((m) => m + 1);
  }

  function handleBuatJanji(doc: Doctor) {
    setSelectedDoctor(doc);
    setStep('jadwal');
  }

  function handlePickDate(date: Date) {
    if (!selectedDoctor || isPastDay(date, today)) return;
    const schedule = selectedDoctor.schedules.find((s) => s.dayOfWeek === date.getDay());
    if (!schedule) return; // tanggal tidak sesuai hari praktik dokter
    setAppointmentDate(date);
    setAppointmentSchedule(schedule);
  }

  async function handleSubmit() {
    if (!selectedDoctor || !appointmentDate || !appointmentSchedule) return;
    setSubmitStatus('submitting');
    setSubmitError('');
    try {
      const body: Record<string, unknown> = {
        tenantId: selectedDoctor.tenantId,
        doctorId: selectedDoctor.id,
        visitDate: combineDateAndTime(appointmentDate, appointmentSchedule.startTime),
        paymentType: PAYMENT_TYPE_MAP[payment],
      };
      if (payment === 'bpjs' && bpjsCardNumber.trim()) body.bpjsCardNumber = bpjsCardNumber.trim();
      if (payment === 'asuransi' && insuranceProvider.trim() && policyNumber.trim()) {
        body.insuranceProvider = insuranceProvider.trim();
        body.policyNumber = policyNumber.trim();
      }
      const res = await fetch(`${API_URL}/visits`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message ?? 'Gagal membuat janji temu');
      setSubmitStatus('idle');
      setConfirmed(true);
    } catch (err) {
      setSubmitStatus('error');
      setSubmitError(err instanceof Error ? err.message : 'Gagal membuat janji temu');
    }
  }

  const jadwalDisplay = useMemo(() => {
    if (!appointmentDate || !appointmentSchedule) return '-';
    const label = appointmentDate.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    return `${label} · ${appointmentSchedule.startTime}–${appointmentSchedule.endTime}`;
  }, [appointmentDate, appointmentSchedule]);

  if (confirmed) {
    return (
      <div style={{ maxWidth: 480, textAlign: 'center', margin: '3rem auto 0' }}>
        <span style={successBadgeStyle}>
          <CheckCircle2 size={28} />
        </span>
        <h1 style={{ fontFamily: FONT_DISPLAY, fontSize: '1.375rem', fontWeight: 700, color: INK, margin: '0 0 0.75rem' }}>
          Janji Temu Berhasil Dibuat
        </h1>
        <p style={{ color: MUTED, fontSize: '0.9375rem', margin: 0, lineHeight: 1.6 }}>
          Janji temu Anda dengan <strong style={{ color: INK }}>{selectedDoctor?.fullName}</strong> di{' '}
          <strong style={{ color: INK }}>{selectedDoctor?.clinic.name}</strong> pada {jadwalDisplay} sudah tercatat —
          cek di <strong style={{ color: INK }}>Riwayat Kunjungan</strong> atau <strong style={{ color: INK }}>Dashboard</strong>.
        </p>
      </div>
    );
  }

  return (
    <div>
      <p style={eyebrowStyle}>Pendaftaran</p>
      <h1 style={titleStyle}>{STEPS.find((s) => s.step === step)?.label}</h1>
      <Stepper current={step} />

      {step === 'browse' && (
        <section>
          <div style={{ position: 'relative', maxWidth: 420, marginBottom: '1.5rem' }}>
            <Search size={16} style={searchIconStyle} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama dokter, spesialisasi, poli, atau klinik..."
              style={searchInputStyle}
            />
          </div>

          {loading && <p style={{ color: MUTED, fontSize: '0.875rem' }}>Memuat daftar dokter...</p>}

          {!loading && loadError && (
            <p style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#B91C1C', fontSize: '0.875rem' }}>
              <AlertCircle size={15} /> {loadError}
            </p>
          )}

          {!loading && !loadError && (
            filteredDoctors.length === 0 ? (
              <p style={emptyStateStyle}>Tidak ada dokter yang cocok dengan pencarian Anda.</p>
            ) : (
              <div style={cardGridStyle}>
                {filteredDoctors.map((doc) => (
                  <DoctorCard key={doc.id} doc={doc} onBuatJanji={() => handleBuatJanji(doc)} />
                ))}
              </div>
            )
          )}
        </section>
      )}

      {step === 'jadwal' && selectedDoctor && (
        <section style={{ maxWidth: 480 }}>
          <div style={doctorSummaryCardStyle}>
            <span style={avatarStyle}>{selectedDoctor.initials}</span>
            <div>
              <p style={{ margin: 0, fontFamily: FONT_DISPLAY, fontWeight: 700, color: INK }}>{selectedDoctor.fullName}</p>
              <p style={{ margin: '0.15rem 0 0', fontSize: '0.8125rem', color: MUTED }}>
                {selectedDoctor.specialization.name} · {selectedDoctor.poliNames}
              </p>
              <p style={{ margin: '0.35rem 0 0', fontSize: '0.75rem', color: MUTED, display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <Building2 size={12} /> {selectedDoctor.clinic.name}
              </p>
            </div>
          </div>

          <div style={calendarCardStyle}>
            <p style={{ margin: '0 0 0.75rem', fontSize: '0.875rem', fontWeight: 600, color: INK, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <CalendarDays size={15} /> Pilih Tanggal Kunjungan
            </p>
            <div style={calendarNavStyle}>
              <button type="button" onClick={goPrevMonth} style={calendarNavBtnStyle} aria-label="Bulan sebelumnya">
                <ChevronLeft size={16} />
              </button>
              <p style={{ margin: 0, fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: '0.875rem', color: INK }}>
                {MONTH_LABELS[viewMonth]} {viewYear}
              </p>
              <button type="button" onClick={goNextMonth} style={calendarNavBtnStyle} aria-label="Bulan berikutnya">
                <ChevronRight size={16} />
              </button>
            </div>

            <div style={calendarGridStyle}>
              {DAY_LABELS.map((d) => (
                <span key={d} style={calendarDayLabelStyle}>{d}</span>
              ))}
              {calendarCells.map((date, i) => {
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
                    onClick={() => handlePickDate(date)}
                    style={{
                      ...calendarCellStyle,
                      color: isDisabled ? '#C7D2CD' : isSelected ? '#fff' : INK,
                      background: isSelected ? ACCENT : 'transparent',
                      fontWeight: isSelected ? 700 : 500,
                      cursor: isDisabled ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {date.getDate()}
                  </button>
                );
              })}
            </div>

            {appointmentDate && appointmentSchedule && (
              <div style={selectedScheduleBoxStyle}>
                <Clock size={15} style={{ flexShrink: 0, color: ACCENT }} />
                <div>
                  <p style={{ margin: 0, fontSize: '0.875rem', fontWeight: 600, color: INK }}>
                    {appointmentDate.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                  </p>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: MUTED }}>
                    Jam {appointmentSchedule.startTime}–{appointmentSchedule.endTime}
                  </p>
                </div>
              </div>
            )}

            <p style={{ marginTop: '1rem', fontSize: '0.75rem', color: MUTED, display: 'flex', gap: '0.4rem' }}>
              <Clock size={13} style={{ flexShrink: 0, marginTop: 2 }} />
              Hanya tanggal sesuai hari praktik {selectedDoctor.fullName} yang bisa dipilih.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setStep('konfirmasi')}
            disabled={!appointmentDate}
            style={{ ...primaryButtonStyle, opacity: appointmentDate ? 1 : 0.4, cursor: appointmentDate ? 'pointer' : 'not-allowed' }}
          >
            Lanjut ke Konfirmasi
          </button>
        </section>
      )}

      {step === 'konfirmasi' && selectedDoctor && (
        <section style={{ maxWidth: 480 }}>
          <div style={summaryBoxStyle}>
            <p style={summaryLineStyle}>Memesan sebagai: <strong style={{ color: INK }}>{patientName}</strong></p>
            <p style={summaryLineStyle}>No. WhatsApp: <strong style={{ color: INK }}>{patientPhone ?? '-'}</strong></p>
            <p style={summaryLineStyle}>Dokter: <strong style={{ color: INK }}>{selectedDoctor.fullName}</strong></p>
            <p style={summaryLineStyle}>Poli: <strong style={{ color: INK }}>{selectedDoctor.poliNames}</strong></p>
            <p style={summaryLineStyle}>Klinik: <strong style={{ color: INK }}>{selectedDoctor.clinic.name}</strong></p>
            <p style={{ ...summaryLineStyle, margin: 0 }}>Jadwal: <strong style={{ color: INK }}>{jadwalDisplay}</strong></p>
          </div>

          <div style={formCardStyle}>
            <div>
              <span style={labelTextStyle}>Cara Pembayaran</span>
              <div style={paymentOptionsStyle}>
                {[
                  { key: 'bpjs' as const, label: 'BPJS', icon: <ShieldCheck size={16} /> },
                  { key: 'asuransi' as const, label: 'Asuransi', icon: <Building2 size={16} /> },
                  { key: 'umum' as const, label: 'Umum', icon: <Wallet size={16} /> },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setPayment(opt.key)}
                    style={payment === opt.key ? paymentOptionActiveStyle : paymentOptionStyle}
                  >
                    {opt.icon}
                    {opt.label}
                  </button>
                ))}
              </div>
              {payment === 'bpjs' && (
                <div style={{ marginTop: '0.75rem' }}>
                  <label style={smallLabelStyle}>Nomor Kartu BPJS (opsional)</label>
                  <input
                    type="text"
                    value={bpjsCardNumber}
                    onChange={(e) => setBpjsCardNumber(e.target.value)}
                    placeholder="mis. 0001234567890"
                    style={textInputStyle}
                  />
                </div>
              )}
              {payment === 'asuransi' && (
                <div style={{ marginTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  <div>
                    <label style={smallLabelStyle}>Penyedia Asuransi (opsional)</label>
                    <input
                      type="text"
                      value={insuranceProvider}
                      onChange={(e) => setInsuranceProvider(e.target.value)}
                      placeholder="mis. Allianz"
                      style={textInputStyle}
                    />
                  </div>
                  <div>
                    <label style={smallLabelStyle}>Nomor Polis (opsional)</label>
                    <input
                      type="text"
                      value={policyNumber}
                      onChange={(e) => setPolicyNumber(e.target.value)}
                      placeholder="mis. POL-9988"
                      style={textInputStyle}
                    />
                  </div>
                </div>
              )}
              <p style={{ fontSize: '0.75rem', color: MUTED, margin: '0.6rem 0 0' }}>
                {payment === 'umum'
                  ? 'Metode pembayaran umum, tidak perlu data tambahan.'
                  : 'Boleh dikosongkan kalau belum ingat — tetap dicek ulang staf terhadap kartu fisik saat Anda check-in di klinik.'}
              </p>
            </div>

            {submitStatus === 'error' && (
              <p style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#B91C1C', fontSize: '0.875rem', margin: 0 }}>
                <AlertCircle size={15} /> {submitError}
              </p>
            )}

            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitStatus === 'submitting'}
              style={{ ...primaryButtonStyle, marginTop: 0, opacity: submitStatus === 'submitting' ? 0.6 : 1 }}
            >
              {submitStatus === 'submitting' ? 'Menyimpan...' : 'Buat Janji Sekarang'}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

const eyebrowStyle: React.CSSProperties = {
  fontSize: '0.75rem', letterSpacing: '0.15em', textTransform: 'uppercase', fontWeight: 600, color: MUTED, margin: '0 0 0.25rem',
};

const titleStyle: React.CSSProperties = {
  fontFamily: FONT_DISPLAY, fontSize: '1.5rem', fontWeight: 700, color: INK, margin: '0 0 1.5rem',
};

const searchIconStyle: React.CSSProperties = {
  position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: MUTED, pointerEvents: 'none',
};

const searchInputStyle: React.CSSProperties = {
  width: '100%', padding: '0.75rem 1rem 0.75rem 2.5rem', border: `1px solid ${BORDER}`, borderRadius: 999,
  fontSize: '0.9375rem', fontFamily: FONT_BODY, outline: 'none', boxSizing: 'border-box',
};

const emptyStateStyle: React.CSSProperties = {
  padding: '1.5rem', textAlign: 'center', borderRadius: 14, border: `1px dashed ${BORDER}`,
  color: MUTED, fontSize: '0.875rem', marginBottom: '1.5rem',
};

const cardGridStyle: React.CSSProperties = {
  display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1rem', marginBottom: '2rem',
};

const doctorCardStyle: React.CSSProperties = {
  borderRadius: 16, padding: '1.25rem', background: '#fff', display: 'flex', flexDirection: 'column',
};

const avatarStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', justifyContent: 'center', width: 44, height: 44, borderRadius: '50%',
  background: ACCENT_SOFT, color: ACCENT, fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: '0.8125rem', flexShrink: 0,
};

const scheduleChipStyle: React.CSSProperties = {
  padding: '0.3rem 0.6rem', borderRadius: 999, border: `1px solid ${BORDER}`, background: '#F8FAF9',
  fontSize: '0.6875rem', fontWeight: 500, color: MUTED,
};

const doctorSummaryCardStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: '0.85rem', padding: '1.1rem', border: `1px solid ${BORDER}`,
  borderRadius: 16, marginBottom: '1.25rem', background: '#fff',
};

const calendarCardStyle: React.CSSProperties = { border: `1px solid ${BORDER}`, borderRadius: 16, padding: '1.25rem', background: '#fff' };
const calendarNavStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' };
const calendarNavBtnStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', justifyContent: 'center', width: 30, height: 30, borderRadius: 8,
  border: 'none', background: 'transparent', color: MUTED, cursor: 'pointer',
};
const calendarGridStyle: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, textAlign: 'center' };
const calendarDayLabelStyle: React.CSSProperties = { fontSize: '0.6875rem', fontWeight: 600, color: MUTED, padding: '0.3rem 0' };
const calendarCellStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', justifyContent: 'center', width: 34, height: 34, borderRadius: '50%',
  border: 'none', background: 'transparent', fontSize: '0.875rem', margin: '0 auto',
};

const selectedScheduleBoxStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: '0.6rem', marginTop: '1rem', padding: '0.75rem 1rem', borderRadius: 12, background: ACCENT_SOFT,
};

const summaryBoxStyle: React.CSSProperties = { padding: '0.85rem 1rem', borderRadius: 10, background: '#F8FAF9', fontSize: '0.8125rem', marginBottom: '1.25rem' };
const summaryLineStyle: React.CSSProperties = { margin: '0 0 0.3rem', color: MUTED };

const formCardStyle: React.CSSProperties = {
  display: 'flex', flexDirection: 'column', gap: '1.1rem', border: `1px solid ${BORDER}`, borderRadius: 16, padding: '1.5rem', background: '#fff',
};
const labelTextStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.875rem', fontWeight: 600, color: INK };
const smallLabelStyle: React.CSSProperties = { display: 'block', fontSize: '0.75rem', fontWeight: 600, color: INK, marginBottom: '0.35rem' };
const textInputStyle: React.CSSProperties = {
  width: '100%', padding: '0.65rem 0.85rem', border: `1px solid ${BORDER}`, borderRadius: 8,
  fontSize: '0.875rem', fontFamily: FONT_BODY, outline: 'none', boxSizing: 'border-box',
};

const paymentOptionsStyle: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem', marginTop: '0.5rem' };
const paymentOptionBaseStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', padding: '0.6rem',
  borderRadius: 8, fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer',
};
const paymentOptionStyle: React.CSSProperties = { ...paymentOptionBaseStyle, border: `1px solid ${BORDER}`, background: '#fff', color: MUTED };
const paymentOptionActiveStyle: React.CSSProperties = { ...paymentOptionBaseStyle, border: `1px solid ${ACCENT}`, background: ACCENT_SOFT, color: ACCENT };

const primaryButtonStyle: React.CSSProperties = {
  marginTop: '1.25rem', padding: '0.85rem 1.5rem', borderRadius: 10, border: 'none', background: ACCENT,
  color: '#fff', fontWeight: 600, fontSize: '0.9375rem', cursor: 'pointer', width: '100%',
};

const successBadgeStyle: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 56, height: 56, borderRadius: '50%',
  background: ACCENT_SOFT, color: ACCENT, marginBottom: '1rem',
};
