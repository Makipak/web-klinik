import { useEffect, useMemo, useState } from 'react';
import { Loader2, CheckCircle2, Phone, MessageSquare, ShieldCheck, Building2, Wallet, AlertCircle, Stethoscope, IdCard } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

const INK = '#16302B';
const MUTED = '#6B7873';
const ACCENT_SOFT = '#EAF2FE';
const ACCENT = '#1868DB';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

type PaymentMethod = 'bpjs' | 'asuransi' | 'umum';

const PAYMENT_TYPE_MAP: Record<PaymentMethod, 'BPJS' | 'INSURANCE' | 'GENERAL'> = {
  bpjs: 'BPJS',
  asuransi: 'INSURANCE',
  umum: 'GENERAL',
};

interface Poli {
  id: string;
  name: string;
}

interface AvailableDoctor {
  id: string;
  fullName: string;
  specialization: string;
  startTime: string;
  endTime: string;
  remainingQuota: number;
}

interface PatientLookup {
  patientProfileId: string;
  fullName: string;
  nik: string | null;
  patientNumber: string;
  lastBpjsCardNumber: string | null;
  lastInsurance: { provider: string; policyNumber: string } | null;
}

export default function RegistrasiWalkInPage() {
  const { accessToken } = useAuth();
  const authHeaders = useMemo(() => ({ Authorization: `Bearer ${accessToken}` }), [accessToken]);

  const [name, setName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [complaint, setComplaint] = useState('');
  const [payment, setPayment] = useState<PaymentMethod>('bpjs');
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'submitting' | 'error'>('idle');
  const [submitError, setSubmitError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [queueNumber, setQueueNumber] = useState<number | null>(null);
  const [patientNumber, setPatientNumber] = useState<string | null>(null);

  const [poliList, setPoliList] = useState<Poli[]>([]);
  const [poliId, setPoliId] = useState('');
  const [doctors, setDoctors] = useState<AvailableDoctor[]>([]);
  const [doctorId, setDoctorId] = useState('');
  const [doctorsLoading, setDoctorsLoading] = useState(false);
  const [doctorsError, setDoctorsError] = useState('');

  const [nik, setNik] = useState('');
  const [bpjsCardNumber, setBpjsCardNumber] = useState('');
  const [sepNumber, setSepNumber] = useState('');
  const [referralNumber, setReferralNumber] = useState('');
  const [insuranceProvider, setInsuranceProvider] = useState('');
  const [policyNumber, setPolicyNumber] = useState('');
  const [returningPatient, setReturningPatient] = useState<PatientLookup | null>(null);
  const [lookupStatus, setLookupStatus] = useState<'idle' | 'loading'>('idle');

  useEffect(() => {
    let cancelled = false;
    async function loadPoli() {
      try {
        const res = await fetch(`${API_URL}/poli`, { headers: authHeaders });
        const data = await res.json().catch(() => null);
        if (res.ok && !cancelled) setPoliList(data);
      } catch {
        // sederhana — daftar poli kosong kalau gagal, staf tinggal refresh halaman
      }
    }
    loadPoli();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setDoctorId('');
    setDoctors([]);
    setDoctorsError('');
    if (!poliId) return;

    let cancelled = false;
    async function loadDoctors() {
      setDoctorsLoading(true);
      try {
        const res = await fetch(`${API_URL}/doctors/available?poliId=${poliId}`, { headers: authHeaders });
        const data = await res.json().catch(() => null);
        if (!res.ok) throw new Error(data?.message ?? 'Gagal memuat daftar dokter');
        if (!cancelled) {
          setDoctors(data);
          if (data.length === 0) setDoctorsError('Tidak ada dokter tersedia di poli ini hari ini (jadwal kosong atau kuota sudah penuh).');
        }
      } catch (err) {
        if (!cancelled) setDoctorsError(err instanceof Error ? err.message : 'Gagal memuat daftar dokter');
      } finally {
        if (!cancelled) setDoctorsLoading(false);
      }
    }
    loadDoctors();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [poliId]);

  // Cek pasien-by-nomor-HP begitu staf selesai ngetik nomor — kalau pasien lama, pre-fill
  // nomor BPJS/polis asuransi kunjungan terakhirnya (jangan sampai diketik ulang tiap
  // kunjungan, sama alasannya dengan pre-fill di CheckInPage). Read-only, tidak bikin
  // identitas baru — identitas baru cuma dibuat pas submit form beneran.
  const handlePhoneBlur = async () => {
    setReturningPatient(null);
    if (whatsapp.trim().length < 8) return;
    setLookupStatus('loading');
    try {
      const res = await fetch(`${API_URL}/patients/lookup?phone=${encodeURIComponent(whatsapp.trim())}`, { headers: authHeaders });
      if (!res.ok) return;
      const data: PatientLookup | null = await res.json();
      if (!data) return;
      setReturningPatient(data);
      if (data.nik) setNik(data.nik);
      if (data.lastBpjsCardNumber) setBpjsCardNumber(data.lastBpjsCardNumber);
      if (data.lastInsurance) {
        setInsuranceProvider(data.lastInsurance.provider);
        setPolicyNumber(data.lastInsurance.policyNumber);
      }
    } catch {
      // sederhana — kalau lookup gagal, staf tetap bisa lanjut isi manual
    } finally {
      setLookupStatus('idle');
    }
  };

  const canSubmit = useMemo(() => {
    const hasClaimInfo =
      payment === 'umum' ||
      (payment === 'bpjs' && bpjsCardNumber.trim().length >= 5) ||
      (payment === 'asuransi' && insuranceProvider.trim() !== '' && policyNumber.trim() !== '');
    return Boolean(name.trim() && dateOfBirth && whatsapp.trim() && complaint.trim() && poliId && doctorId && hasClaimInfo);
  }, [name, dateOfBirth, whatsapp, complaint, poliId, doctorId, payment, bpjsCardNumber, insuranceProvider, policyNumber]);

  const handleReset = () => {
    setName(''); setDateOfBirth(''); setWhatsapp(''); setComplaint('');
    setPayment('bpjs');
    setPoliId(''); setDoctorId(''); setDoctors([]); setDoctorsError('');
    setNik('');
    setBpjsCardNumber(''); setSepNumber(''); setReferralNumber('');
    setInsuranceProvider(''); setPolicyNumber(''); setReturningPatient(null);
    setSubmitStatus('idle'); setSubmitError(''); setSubmitted(false); setQueueNumber(null); setPatientNumber(null);
  };

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSubmitStatus('submitting');
    setSubmitError('');
    try {
      // Identitas pasien (tanpa akun, tanpa NIK) — sama seperti alur guest booking
      // di public-site. NIK diisi terpisah oleh staf setelah verifikasi KTP fisik.
      const res = await fetch(`${API_URL}/patients/guest`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName: name, phone: whatsapp, dateOfBirth }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const message = data && typeof data.message === 'string' ? data.message : 'Gagal mendaftarkan pasien, silakan coba lagi.';
        throw new Error(message);
      }

      // Pasien walk-in fisiknya sudah di depan staf — BPJS/asuransi langsung diverifikasi
      // di sini, Visit lahir langsung berstatus "sudah check-in" (tidak mampir ke antrean
      // Check-In, itu khusus buat booking online).
      const visitBody: Record<string, unknown> = {
        patientProfileId: data.patientProfileId,
        doctorId,
        paymentType: PAYMENT_TYPE_MAP[payment],
      };
      if (nik.trim()) visitBody.nik = nik.trim();
      if (payment === 'bpjs') {
        visitBody.bpjsCardNumber = bpjsCardNumber.trim();
        if (sepNumber.trim()) visitBody.sepNumber = sepNumber.trim();
        if (referralNumber.trim()) visitBody.referralNumber = referralNumber.trim();
      } else if (payment === 'asuransi') {
        visitBody.insuranceProvider = insuranceProvider.trim();
        visitBody.policyNumber = policyNumber.trim();
      }

      const visitRes = await fetch(`${API_URL}/visits/walkin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify(visitBody),
      });
      const visitData = await visitRes.json().catch(() => null);
      if (!visitRes.ok) {
        const message = Array.isArray(visitData?.message) ? visitData.message.join(', ') : (typeof visitData?.message === 'string' ? visitData.message : 'Pasien tersimpan, tapi gagal mendaftarkan kunjungan — coba lagi.');
        throw new Error(message);
      }

      setSubmitStatus('idle');
      setQueueNumber(visitData?.queueNumber ?? null);
      setPatientNumber(data?.patientNumber ?? null);
      setSubmitted(true);
    } catch (err) {
      setSubmitStatus('error');
      setSubmitError(err instanceof Error ? err.message : 'Gagal mendaftarkan pasien, silakan coba lagi.');
    }
  };

  if (submitted) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="max-w-md text-center">
          <span className="mx-auto mb-6 grid h-16 w-16 place-items-center rounded-full bg-[#EAF7F1] text-[#0E9C93]"><CheckCircle2 size={32} /></span>
          <h2 className="mb-3 font-bold text-xl" style={{ color: INK }}>Pendaftaran berhasil</h2>
          <p className="mb-1 text-sm text-[#5C6B7A]">Pasien <span className="font-semibold" style={{ color: INK }}>{name}</span> berhasil didaftarkan dan sudah check-in.</p>
          {patientNumber && (
            <p className="mb-4 text-sm text-[#5C6B7A]">No. Pasien: <span className="font-semibold" style={{ color: INK }}>{patientNumber}</span></p>
          )}
          {queueNumber !== null && (
            <div className="mb-8 inline-flex flex-col items-center rounded-2xl border border-[#E4EBF1] bg-[#F8FAFC] px-8 py-4">
              <span className="text-xs font-semibold uppercase tracking-wide text-[#8A9AAA]">Nomor Antrian</span>
              <span className="text-4xl font-bold" style={{ color: ACCENT }}>{queueNumber}</span>
            </div>
          )}
          <button onClick={handleReset} className="rounded-lg bg-[#1868DB] px-6 py-3 font-bold text-white hover:bg-[#0F4EA8] text-sm">Daftarkan Pasien Lain</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }}>
      <p className="text-xs tracking-[0.15em] uppercase font-semibold mb-1" style={{ color: MUTED }}>Administrasi</p>
      <h1 className="text-2xl font-bold mb-6" style={{ color: INK }}>Registrasi Walk-In</h1>

      <div className="max-w-2xl space-y-6">
        <div className="space-y-5 rounded-2xl border border-[#E4EBF1] bg-white p-6 shadow-sm">
          <div><label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">Nama Lengkap</label><input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Nama lengkap" className="w-full rounded-lg border border-[#E4EBF1] px-4 py-3 text-sm outline-none focus:border-[#1868DB]" /></div>
          <div><label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">Tanggal Lahir</label><input type="date" value={dateOfBirth} onChange={e => setDateOfBirth(e.target.value)} max={new Date().toISOString().slice(0, 10)} className="w-full rounded-lg border border-[#E4EBF1] px-4 py-3 text-sm outline-none focus:border-[#1868DB]" /></div>
          <div>
            <label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">Nomor WhatsApp</label>
            <div className="relative">
              <Phone size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8A9AAA]" />
              <input type="tel" value={whatsapp} onChange={e => setWhatsapp(e.target.value.replace(/[^\d+]/g, ''))} onBlur={handlePhoneBlur} placeholder="08xxxxxxxxxx" className="w-full rounded-lg border border-[#E4EBF1] py-3 pl-11 pr-4 text-sm outline-none focus:border-[#1868DB]" />
              {lookupStatus === 'loading' && <Loader2 size={15} className="animate-spin absolute right-4 top-1/2 -translate-y-1/2 text-[#8A9AAA]" />}
            </div>
            {returningPatient && (
              <p className="mt-2 text-xs font-semibold" style={{ color: ACCENT }}>
                Pasien terdaftar sebelumnya: {returningPatient.fullName} · No. Pasien {returningPatient.patientNumber}
              </p>
            )}
          </div>

          <div>
            <label className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-[#0B1F2E]">
              NIK (opsional)
              {returningPatient?.nik && (
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded" style={{ background: ACCENT_SOFT, color: ACCENT }}>
                  terisi dari kunjungan sebelumnya
                </span>
              )}
            </label>
            <div className="relative">
              <IdCard size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8A9AAA]" />
              <input type="text" value={nik} onChange={e => setNik(e.target.value.replace(/\D/g, '').slice(0, 16))} placeholder="16 digit sesuai KTP" className="w-full rounded-lg border border-[#E4EBF1] py-3 pl-11 pr-4 text-sm outline-none focus:border-[#1868DB]" />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#8A9AAA]">Cocokkan dengan KTP fisik pasien. Boleh dikosongkan kalau pasien kebetulan tidak bawa KTP, bisa dilengkapi lain kali.</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">Poli</label>
              <div className="relative">
                <Building2 size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8A9AAA]" />
                <select
                  value={poliId}
                  onChange={(e) => setPoliId(e.target.value)}
                  className="w-full appearance-none rounded-lg border border-[#E4EBF1] bg-white py-3 pl-11 pr-4 text-sm outline-none focus:border-[#1868DB]"
                >
                  <option value="">Pilih poli...</option>
                  {poliList.map((poli) => (
                    <option key={poli.id} value={poli.id}>{poli.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">Dokter</label>
              <div className="relative">
                <Stethoscope size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8A9AAA]" />
                <select
                  value={doctorId}
                  onChange={(e) => setDoctorId(e.target.value)}
                  disabled={!poliId || doctorsLoading || doctors.length === 0}
                  className="w-full appearance-none rounded-lg border border-[#E4EBF1] bg-white py-3 pl-11 pr-4 text-sm outline-none focus:border-[#1868DB] disabled:opacity-50"
                >
                  <option value="">{doctorsLoading ? 'Memuat...' : 'Pilih dokter...'}</option>
                  {doctors.map((doctor) => (
                    <option key={doctor.id} value={doctor.id}>
                      {doctor.fullName} — {doctor.startTime}-{doctor.endTime} (sisa {doctor.remainingQuota})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          {!poliId && <p className="text-xs leading-relaxed text-[#8A9AAA]">Pilih poli dulu untuk lihat dokter yang praktik hari ini.</p>}
          {poliId && doctorsError && (
            <p className="flex items-center gap-2 text-xs font-medium text-[#C0392B]"><AlertCircle size={13} />{doctorsError}</p>
          )}

          <div><label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">Keluhan</label><div className="relative"><MessageSquare size={16} className="pointer-events-none absolute left-4 top-3.5 text-[#8A9AAA]" /><textarea value={complaint} onChange={e => setComplaint(e.target.value)} placeholder="Ceritakan keluhan..." rows={3} className="w-full resize-none rounded-lg border border-[#E4EBF1] py-3 pl-11 pr-4 text-sm outline-none focus:border-[#1868DB]" /></div></div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">Cara Pembayaran</label>
            <div className="grid grid-cols-3 gap-3">
              {[{ key: 'bpjs' as const, label: 'BPJS', icon: <ShieldCheck size={16} /> }, { key: 'asuransi' as const, label: 'Asuransi', icon: <Building2 size={16} /> }, { key: 'umum' as const, label: 'Umum', icon: <Wallet size={16} /> }].map(opt => (
                <button key={opt.key} onClick={() => setPayment(opt.key)} className={`flex items-center gap-2 rounded-lg border px-4 py-3 text-sm font-semibold transition-colors ${payment === opt.key ? 'border-[#1868DB] bg-[#EAF2FE] text-[#1868DB]' : 'border-[#E4EBF1] text-[#5C6B7A]'}`}>{opt.icon}{opt.label}</button>
              ))}
            </div>

            {payment === 'bpjs' && (
              <div className="mt-3 rounded-lg p-4 space-y-3" style={{ background: '#F8FAFC' }}>
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#0B1F2E]">
                    Nomor Kartu BPJS
                    {returningPatient?.lastBpjsCardNumber && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded" style={{ background: ACCENT_SOFT, color: ACCENT }}>
                        terisi dari kunjungan sebelumnya
                      </span>
                    )}
                  </label>
                  <input value={bpjsCardNumber} onChange={e => setBpjsCardNumber(e.target.value)} placeholder="mis. 0001234567890" className="w-full rounded-lg border border-[#E4EBF1] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#1868DB]" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#0B1F2E]">No. SEP (opsional)</label>
                    <input value={sepNumber} onChange={e => setSepNumber(e.target.value)} className="w-full rounded-lg border border-[#E4EBF1] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#1868DB]" />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#0B1F2E]">No. Rujukan (opsional)</label>
                    <input value={referralNumber} onChange={e => setReferralNumber(e.target.value)} className="w-full rounded-lg border border-[#E4EBF1] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#1868DB]" />
                  </div>
                </div>
              </div>
            )}

            {payment === 'asuransi' && (
              <div className="mt-3 rounded-lg p-4 space-y-3" style={{ background: '#F8FAFC' }}>
                {returningPatient?.lastInsurance && (
                  <span className="inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded" style={{ background: ACCENT_SOFT, color: ACCENT }}>
                    terisi dari kunjungan sebelumnya
                  </span>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#0B1F2E]">Penyedia Asuransi</label>
                    <input value={insuranceProvider} onChange={e => setInsuranceProvider(e.target.value)} placeholder="mis. Allianz" className="w-full rounded-lg border border-[#E4EBF1] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#1868DB]" />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#0B1F2E]">Nomor Polis</label>
                    <input value={policyNumber} onChange={e => setPolicyNumber(e.target.value)} placeholder="mis. POL-9988" className="w-full rounded-lg border border-[#E4EBF1] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#1868DB]" />
                  </div>
                </div>
              </div>
            )}
          </div>
          {submitStatus === 'error' && <p className="flex items-center gap-2 text-sm font-medium text-[#C0392B]"><AlertCircle size={15} />{submitError}</p>}
          <button onClick={handleSubmit} disabled={!canSubmit || submitStatus === 'submitting'} className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1868DB] py-3 font-bold text-white hover:bg-[#0F4EA8] disabled:opacity-40 text-sm">
            {submitStatus === 'submitting' && <Loader2 size={16} className="animate-spin" />}
            {submitStatus === 'submitting' ? 'Menyimpan...' : 'Daftarkan & Check-In Pasien'}
          </button>
        </div>
      </div>
    </div>
  );
}
