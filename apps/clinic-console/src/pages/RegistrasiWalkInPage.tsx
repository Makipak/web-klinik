// TODO: sisa data booking (poli/dokter/keluhan/payment) belum dikirim ke POST /visits — modul itu belum ada

import { useMemo, useState } from 'react';
import { Loader2, CheckCircle2, Phone, MessageSquare, ShieldCheck, Building2, Wallet, AlertCircle } from 'lucide-react';

const INK = '#16302B';
const MUTED = '#6B7873';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

type PaymentMethod = 'bpjs' | 'asuransi' | 'umum';

export default function RegistrasiWalkInPage() {
  const [name, setName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [complaint, setComplaint] = useState('');
  const [payment, setPayment] = useState<PaymentMethod>('bpjs');
  const [bpjsNumber, setBpjsNumber] = useState('');
  const [insuranceName, setInsuranceName] = useState('');
  const [insuranceNumber, setInsuranceNumber] = useState('');
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'submitting' | 'error'>('idle');
  const [submitError, setSubmitError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const canSubmit = useMemo(() => {
    if (!name.trim() || !dateOfBirth || !whatsapp.trim() || !complaint.trim()) return false;
    if (payment === 'bpjs' && !bpjsNumber.trim()) return false;
    if (payment === 'asuransi' && (!insuranceName.trim() || !insuranceNumber.trim())) return false;
    return true;
  }, [name, dateOfBirth, whatsapp, complaint, payment, bpjsNumber, insuranceName, insuranceNumber]);

  const handleReset = () => {
    setName(''); setDateOfBirth(''); setWhatsapp(''); setComplaint('');
    setPayment('bpjs'); setBpjsNumber(''); setInsuranceName(''); setInsuranceNumber('');
    setSubmitStatus('idle'); setSubmitError(''); setSubmitted(false);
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
      setSubmitStatus('idle');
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
          <p className="mb-8 text-sm text-[#5C6B7A]">Pasien <span className="font-semibold" style={{ color: INK }}>{name}</span> berhasil didaftarkan.</p>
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
            <div className="relative"><Phone size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8A9AAA]" /><input type="tel" value={whatsapp} onChange={e => setWhatsapp(e.target.value.replace(/[^\d+]/g, ''))} placeholder="08xxxxxxxxxx" className="w-full rounded-lg border border-[#E4EBF1] py-3 pl-11 pr-4 text-sm outline-none focus:border-[#1868DB]" /></div>
            <p className="mt-2 text-xs leading-relaxed text-[#8A9AAA]">NIK diisi terpisah setelah ini, sambil mencocokkan KTP asli pasien.</p>
          </div>
          <div><label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">Keluhan</label><div className="relative"><MessageSquare size={16} className="pointer-events-none absolute left-4 top-3.5 text-[#8A9AAA]" /><textarea value={complaint} onChange={e => setComplaint(e.target.value)} placeholder="Ceritakan keluhan..." rows={3} className="w-full resize-none rounded-lg border border-[#E4EBF1] py-3 pl-11 pr-4 text-sm outline-none focus:border-[#1868DB]" /></div></div>
          <div>
            <label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">Cara Pembayaran</label>
            <div className="grid grid-cols-3 gap-3">
              {[{ key: 'bpjs' as const, label: 'BPJS', icon: <ShieldCheck size={16} /> }, { key: 'asuransi' as const, label: 'Asuransi', icon: <Building2 size={16} /> }, { key: 'umum' as const, label: 'Umum', icon: <Wallet size={16} /> }].map(opt => (
                <button key={opt.key} onClick={() => setPayment(opt.key)} className={`flex items-center gap-2 rounded-lg border px-4 py-3 text-sm font-semibold transition-colors ${payment === opt.key ? 'border-[#1868DB] bg-[#EAF2FE] text-[#1868DB]' : 'border-[#E4EBF1] text-[#5C6B7A]'}`}>{opt.icon}{opt.label}</button>
              ))}
            </div>
            {payment === 'bpjs' && <input type="text" value={bpjsNumber} onChange={e => setBpjsNumber(e.target.value)} placeholder="Nomor Kartu BPJS" className="mt-3 w-full rounded-lg border border-[#E4EBF1] px-4 py-3 text-sm outline-none focus:border-[#1868DB]" />}
            {payment === 'asuransi' && <div className="mt-3 grid gap-3 sm:grid-cols-2"><input type="text" value={insuranceName} onChange={e => setInsuranceName(e.target.value)} placeholder="Nama Asuransi" className="w-full rounded-lg border border-[#E4EBF1] px-4 py-3 text-sm outline-none focus:border-[#1868DB]" /><input type="text" value={insuranceNumber} onChange={e => setInsuranceNumber(e.target.value)} placeholder="Nomor Polis" className="w-full rounded-lg border border-[#E4EBF1] px-4 py-3 text-sm outline-none focus:border-[#1868DB]" /></div>}
          </div>
          {submitStatus === 'error' && <p className="flex items-center gap-2 text-sm font-medium text-[#C0392B]"><AlertCircle size={15} />{submitError}</p>}
          <button onClick={handleSubmit} disabled={!canSubmit || submitStatus === 'submitting'} className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1868DB] py-3 font-bold text-white hover:bg-[#0F4EA8] disabled:opacity-40 text-sm">
            {submitStatus === 'submitting' && <Loader2 size={16} className="animate-spin" />}
            {submitStatus === 'submitting' ? 'Menyimpan...' : 'Daftarkan Pasien'}
          </button>
        </div>
      </div>
    </div>
  );
}
