import { useState } from 'react';
import { ACCENT, ACCENT_SOFT, BORDER, FONT_DISPLAY, INK, MUTED } from '../theme';

// Alur booking poli-first (tech design doc §4.1):
// pilih poli → pilih klinik tersedia → pilih dokter & jadwal → konfirmasi
// TODO (belum wired ke API): GET /polis, GET /clinics?poli=, GET /doctors?clinic=&poli=, POST /visits

const MOCK_POLIS = ['Poli Umum', 'Poli Gigi & Mulut', 'Poli Anak'];
const MOCK_CLINICS = ['Klinik Sehat Jaya', 'Klinik Medika Utama'];
const MOCK_DOCTORS = ['dr. Andi Wijaya', 'drg. Sarah Putri'];

const STEPS = [
  { n: 1, label: 'Pilih Poli' },
  { n: 2, label: 'Pilih Klinik' },
  { n: 3, label: 'Dokter & Jadwal' },
] as const;

function Stepper({ current }: { current: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.75rem', maxWidth: 480 }}>
      {STEPS.map((s, i) => (
        <div key={s.n} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1 }}>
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
              color: current >= s.n ? '#fff' : MUTED,
              background: current >= s.n ? ACCENT : '#F3F6F5',
              flexShrink: 0,
            }}
          >
            {s.n}
          </span>
          {i < STEPS.length - 1 && (
            <div style={{ flex: 1, height: 2, background: current > s.n ? ACCENT : BORDER, borderRadius: 2 }} />
          )}
        </div>
      ))}
    </div>
  );
}

export default function BookingPage() {
  const [step, setStep] = useState(1);
  const [poli, setPoli] = useState('');
  const [clinic, setClinic] = useState('');
  const [doctor, setDoctor] = useState('');
  const [scheduleDate, setScheduleDate] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  function handleConfirm() {
    // eslint-disable-next-line no-console
    console.log('TODO: call POST /visits', { poli, clinic, doctor, scheduleDate });
    setConfirmed(true);
  }

  if (confirmed) {
    return (
      <div style={{ maxWidth: 480, textAlign: 'center', margin: '2rem auto 0' }}>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 56,
            height: 56,
            borderRadius: '50%',
            background: ACCENT_SOFT,
            color: ACCENT,
            fontSize: '1.5rem',
            marginBottom: '1rem',
          }}
        >
          ✓
        </span>
        <h1 style={{ fontFamily: FONT_DISPLAY, fontSize: '1.375rem', fontWeight: 700, color: INK, margin: '0 0 0.75rem' }}>
          Booking Berhasil Dibuat
        </h1>
        <p style={{ color: MUTED, fontSize: '0.9375rem', margin: 0 }}>
          {poli} — {doctor} di {clinic}, {scheduleDate}
        </p>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 480 }}>
      <p style={{ fontSize: '0.75rem', letterSpacing: '0.15em', textTransform: 'uppercase', fontWeight: 600, color: MUTED, margin: '0 0 0.25rem' }}>
        Pendaftaran
      </p>
      <h1 style={{ fontFamily: FONT_DISPLAY, fontSize: '1.5rem', fontWeight: 700, color: INK, margin: '0 0 1.5rem' }}>
        Booking Baru
      </h1>

      <Stepper current={step} />

      {step === 1 && (
        <section>
          <h2 style={sectionTitleStyle}>Pilih Poli</h2>
          {MOCK_POLIS.map((p) => (
            <button key={p} onClick={() => { setPoli(p); setStep(2); }} style={optionStyle}>
              {p}
            </button>
          ))}
        </section>
      )}

      {step === 2 && (
        <section>
          <h2 style={sectionTitleStyle}>Pilih Klinik ({poli})</h2>
          {MOCK_CLINICS.map((c) => (
            <button key={c} onClick={() => { setClinic(c); setStep(3); }} style={optionStyle}>
              {c}
            </button>
          ))}
        </section>
      )}

      {step === 3 && (
        <section>
          <h2 style={sectionTitleStyle}>Pilih Dokter &amp; Jadwal</h2>
          {MOCK_DOCTORS.map((d) => (
            <button
              key={d}
              onClick={() => setDoctor(d)}
              style={doctor === d ? { ...optionStyle, borderColor: ACCENT, background: ACCENT_SOFT, color: ACCENT, fontWeight: 600 } : optionStyle}
            >
              {d}
            </button>
          ))}
          <input
            type="datetime-local"
            value={scheduleDate}
            onChange={(e) => setScheduleDate(e.target.value)}
            style={inputStyle}
          />
          <button onClick={handleConfirm} disabled={!doctor || !scheduleDate} style={confirmButtonStyle}>
            Konfirmasi Booking
          </button>
        </section>
      )}
    </div>
  );
}

const sectionTitleStyle: React.CSSProperties = {
  fontFamily: FONT_DISPLAY,
  fontSize: '1rem',
  fontWeight: 700,
  color: INK,
  margin: '0 0 0.75rem',
};

const optionStyle: React.CSSProperties = {
  display: 'block',
  width: '100%',
  textAlign: 'left',
  padding: '0.85rem 1rem',
  marginBottom: '0.6rem',
  border: `1px solid ${BORDER}`,
  borderRadius: 10,
  background: '#fff',
  color: INK,
  fontSize: '0.9375rem',
  cursor: 'pointer',
};

const inputStyle: React.CSSProperties = {
  display: 'block',
  marginTop: '0.75rem',
  padding: '0.75rem 1rem',
  border: `1px solid ${BORDER}`,
  borderRadius: 10,
  fontSize: '0.9375rem',
  width: '100%',
  boxSizing: 'border-box',
};

const confirmButtonStyle: React.CSSProperties = {
  marginTop: '1.25rem',
  padding: '0.85rem 1.5rem',
  borderRadius: 10,
  border: 'none',
  background: ACCENT,
  color: '#fff',
  fontWeight: 600,
  fontSize: '0.9375rem',
  cursor: 'pointer',
  width: '100%',
};
