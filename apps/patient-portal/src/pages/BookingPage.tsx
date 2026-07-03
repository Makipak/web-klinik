import { useState } from 'react';

// Alur booking poli-first (tech design doc §4.1):
// pilih poli → pilih klinik tersedia → pilih dokter & jadwal → konfirmasi
// TODO (belum wired ke API): GET /polis, GET /clinics?poli=, GET /doctors?clinic=&poli=, POST /visits

const MOCK_POLIS = ['Poli Umum', 'Poli Gigi & Mulut', 'Poli Anak'];
const MOCK_CLINICS = ['Klinik Sehat Jaya', 'Klinik Medika Utama'];
const MOCK_DOCTORS = ['dr. Andi Wijaya', 'drg. Sarah Putri'];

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
      <div>
        <h1>Booking Berhasil Dibuat</h1>
        <p>
          {poli} — {doctor} di {clinic}, {scheduleDate}
        </p>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 480 }}>
      <h1>Booking Baru</h1>

      {step === 1 && (
        <section>
          <h2>1. Pilih Poli</h2>
          {MOCK_POLIS.map((p) => (
            <button key={p} onClick={() => { setPoli(p); setStep(2); }} style={optionStyle}>
              {p}
            </button>
          ))}
        </section>
      )}

      {step === 2 && (
        <section>
          <h2>2. Pilih Klinik ({poli})</h2>
          {MOCK_CLINICS.map((c) => (
            <button key={c} onClick={() => { setClinic(c); setStep(3); }} style={optionStyle}>
              {c}
            </button>
          ))}
        </section>
      )}

      {step === 3 && (
        <section>
          <h2>3. Pilih Dokter &amp; Jadwal</h2>
          {MOCK_DOCTORS.map((d) => (
            <button
              key={d}
              onClick={() => setDoctor(d)}
              style={{ ...optionStyle, background: doctor === d ? '#eee' : undefined }}
            >
              {d}
            </button>
          ))}
          <input
            type="datetime-local"
            value={scheduleDate}
            onChange={(e) => setScheduleDate(e.target.value)}
            style={{ display: 'block', marginTop: '0.75rem', padding: '0.5rem' }}
          />
          <button
            onClick={handleConfirm}
            disabled={!doctor || !scheduleDate}
            style={{ marginTop: '1rem', padding: '0.75rem 1.5rem', borderRadius: 6 }}
          >
            Konfirmasi Booking
          </button>
        </section>
      )}
    </div>
  );
}

const optionStyle: React.CSSProperties = {
  display: 'block',
  width: '100%',
  textAlign: 'left',
  padding: '0.75rem',
  marginBottom: '0.5rem',
  border: '1px solid #ddd',
  borderRadius: 6,
};
