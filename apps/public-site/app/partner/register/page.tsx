'use client';

import { useMemo, useState } from 'react';
import { IdCard, Loader2, CheckCircle2, Phone, MessageSquare, ShieldCheck, Building2, Wallet, User, MapPin, Cake, AlertCircle } from 'lucide-react';

const FONT_IMPORT = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Inter:wght@400;500;600&display=swap');
`;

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

type ParsedNIK = { valid: boolean; error?: string; gender?: 'Laki-laki' | 'Perempuan'; birthDate?: Date; age?: number; province?: string };

function parseNIK(nikRaw: string): ParsedNIK {
  const nik = nikRaw.trim();
  if (nik.length !== 16 || !/^\d{16}$/.test(nik)) return { valid: false, error: 'NIK harus terdiri dari 16 digit angka.' };
  const provinceCode = nik.slice(0, 2);
  let day = parseInt(nik.slice(6, 8), 10);
  const month = parseInt(nik.slice(8, 10), 10);
  const yy = parseInt(nik.slice(10, 12), 10);
  let gender: 'Laki-laki' | 'Perempuan' = 'Laki-laki';
  if (day > 40) { day -= 40; gender = 'Perempuan'; }
  if (month < 1 || month > 12 || day < 1 || day > 31) return { valid: false, error: 'Format tanggal lahir pada NIK tidak valid.' };
  const today = new Date();
  let year = 2000 + yy;
  let birthDate = new Date(year, month - 1, day);
  if (birthDate > today) { year = 1900 + yy; birthDate = new Date(year, month - 1, day); }
  let age = today.getFullYear() - birthDate.getFullYear();
  const hasHadBirthday = today.getMonth() > birthDate.getMonth() || (today.getMonth() === birthDate.getMonth() && today.getDate() >= birthDate.getDate());
  if (!hasHadBirthday) age -= 1;
  return { valid: true, gender, birthDate, age, province: PROVINCE_CODES[provinceCode] ?? 'Wilayah tidak dikenali' };
}

const MOCK_PATIENTS = [
  { nik: '3273010101950001', name: 'Siti Marwah', address: 'Jl. Merdeka No. 12, Bandung, Jawa Barat' },
  { nik: '3171050506880002', name: 'Bagas Aditya', address: 'Jl. Sudirman No. 45, Jakarta Pusat, DKI Jakarta' },
];

type PaymentMethod = 'bpjs' | 'asuransi' | 'umum';

export default function ClinicRegisterPage() {
  const [nik, setNik] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'found' | 'new' | 'error'>('idle');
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

  const canSubmit = useMemo(() => {
    if (status !== 'found' && status !== 'new') return false;
    if (!name.trim() || !whatsapp.trim() || !complaint.trim()) return false;
    if (payment === 'bpjs' && !bpjsNumber.trim()) return false;
    if (payment === 'asuransi' && (!insuranceName.trim() || !insuranceNumber.trim())) return false;
    return true;
  }, [status, name, whatsapp, complaint, payment, bpjsNumber, insuranceName, insuranceNumber]);

  const handleNikChange = (value: string) => {
    setNik(value.replace(/\D/g, '').slice(0, 16));
    setStatus('idle'); setParsed(null); setSubmitted(false);
  };

  const handleLookup = () => {
    const result = parseNIK(nik);
    if (!result.valid) { setStatus('error'); setErrorMsg(result.error ?? 'NIK tidak valid.'); return; }
    setStatus('loading'); setErrorMsg('');
    setTimeout(() => {
      const existing = MOCK_PATIENTS.find((p) => p.nik === nik);
      setParsed(result);
      if (existing) { setName(existing.name); setAddress(existing.address); setStatus('found'); }
      else { setName(''); setAddress(''); setStatus('new'); }
    }, 700);
  };

  const handleReset = () => {
    setNik(''); setStatus('idle'); setParsed(null); setName(''); setAddress('');
    setWhatsapp(''); setComplaint(''); setPayment('bpjs'); setBpjsNumber('');
    setInsuranceName(''); setInsuranceNumber(''); setSubmitted(false);
  };

  if (submitted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white px-6 font-[Inter]">
        <style>{FONT_IMPORT}</style>
        <div className="max-w-md text-center">
          <span className="mx-auto mb-6 grid h-16 w-16 place-items-center rounded-full bg-[#EAF7F1] text-[#0E9C93]"><CheckCircle2 size={32} /></span>
          <h1 className="mb-3 font-[Plus_Jakarta_Sans] text-2xl font-extrabold text-[#0B1F2E]">Pendaftaran berhasil</h1>
          <p className="mb-8 text-sm leading-relaxed text-[#5C6B7A]">Terima kasih, <span className="font-semibold text-[#0B1F2E]">{name}</span>. Data pendaftaran Anda sudah kami terima.</p>
          <button type="button" onClick={handleReset} className="rounded-lg bg-[#1868DB] px-6 py-3 font-[Plus_Jakarta_Sans] font-bold text-white hover:bg-[#0F4EA8]">Daftarkan Pasien Lain</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white font-[Inter] text-[#33424F]">
      <style>{FONT_IMPORT}</style>
      <section className="bg-gradient-to-b from-[#F3F8FB] to-white px-6 pt-16 pb-10 md:pt-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="mb-2 text-sm font-bold uppercase tracking-wide text-[#0E9C93]">Pendaftaran Pasien</p>
          <h1 className="mb-4 font-[Plus_Jakarta_Sans] text-3xl font-extrabold text-[#0B1F2E] md:text-4xl">Masukkan NIK untuk mulai mendaftar</h1>
          <p className="text-sm leading-relaxed text-[#5C6B7A]">Data diri akan terisi otomatis jika NIK sudah pernah terdaftar.</p>
        </div>
      </section>

      <section className="mx-auto max-w-2xl px-6 pb-20">
        <div className="rounded-2xl border border-[#E4EBF1] bg-white p-6 shadow-sm">
          <label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">Nomor Induk Kependudukan (NIK)</label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <IdCard size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8A9AAA]" />
              <input type="text" inputMode="numeric" value={nik} onChange={(e) => handleNikChange(e.target.value)} placeholder="Masukkan 16 digit NIK" maxLength={16} className="w-full rounded-lg border border-[#E4EBF1] bg-white py-3 pl-11 pr-4 text-sm tracking-wide text-[#33424F] outline-none focus:border-[#1868DB]" />
            </div>
            <button type="button" onClick={handleLookup} disabled={nik.length !== 16 || status === 'loading'} className="flex items-center justify-center gap-2 rounded-lg bg-[#1868DB] px-6 py-3 font-[Plus_Jakarta_Sans] text-sm font-bold text-white transition-colors hover:bg-[#0F4EA8] disabled:cursor-not-allowed disabled:opacity-40">
              {status === 'loading' ? <Loader2 size={16} className="animate-spin" /> : <IdCard size={16} />}
              {status === 'loading' ? 'Mencari...' : 'Cari Data'}
            </button>
          </div>
          {status === 'error' && <p className="mt-3 flex items-center gap-2 text-sm font-medium text-[#C0392B]"><AlertCircle size={15} />{errorMsg}</p>}
          {status === 'found' && parsed && <p className="mt-3 flex items-center gap-2 text-sm font-medium text-[#0E9C93]"><CheckCircle2 size={15} />Ditemukan pasien terdaftar — data diri terisi otomatis.</p>}
          {status === 'new' && parsed && <p className="mt-3 flex items-center gap-2 text-sm font-medium text-[#8A6D00]"><AlertCircle size={15} />NIK belum terdaftar. Data lahir terbaca dari NIK, silakan lengkapi nama & alamat.</p>}
        </div>

        {parsed && (status === 'found' || status === 'new') && (
          <div className="mt-6 rounded-2xl border border-[#E4EBF1] bg-[#FAFCFE] p-6">
            <p className="mb-4 text-xs font-bold uppercase tracking-wide text-[#8A9AAA]">Data terbaca dari NIK</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="flex items-start gap-2"><Cake size={16} className="mt-0.5 shrink-0 text-[#1868DB]" /><div><p className="text-xs text-[#8A9AAA]">Tanggal Lahir</p><p className="text-sm font-semibold text-[#0B1F2E]">{parsed.birthDate?.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}</p></div></div>
              <div className="flex items-start gap-2"><User size={16} className="mt-0.5 shrink-0 text-[#1868DB]" /><div><p className="text-xs text-[#8A9AAA]">Jenis Kelamin / Usia</p><p className="text-sm font-semibold text-[#0B1F2E]">{parsed.gender} · {parsed.age} tahun</p></div></div>
              <div className="flex items-start gap-2"><MapPin size={16} className="mt-0.5 shrink-0 text-[#1868DB]" /><div><p className="text-xs text-[#8A9AAA]">Provinsi</p><p className="text-sm font-semibold text-[#0B1F2E]">{parsed.province}</p></div></div>
            </div>
          </div>
        )}

        {parsed && (status === 'found' || status === 'new') && (
          <div className="mt-6 space-y-6 rounded-2xl border border-[#E4EBF1] bg-white p-6 shadow-sm">
            <div><label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">Nama Lengkap</label><input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama sesuai KTP" disabled={status === 'found'} className="w-full rounded-lg border border-[#E4EBF1] bg-white px-4 py-3 text-sm text-[#33424F] outline-none focus:border-[#1868DB] disabled:bg-[#F3F8FB] disabled:text-[#5C6B7A]" /></div>
            <div><label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">Alamat</label><input type="text" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Alamat domisili saat ini" disabled={status === 'found'} className="w-full rounded-lg border border-[#E4EBF1] bg-white px-4 py-3 text-sm text-[#33424F] outline-none focus:border-[#1868DB] disabled:bg-[#F3F8FB] disabled:text-[#5C6B7A]" /></div>
            <div><label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">Nomor WhatsApp</label><div className="relative"><Phone size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8A9AAA]" /><input type="tel" inputMode="numeric" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value.replace(/[^\d+]/g, ''))} placeholder="08xxxxxxxxxx" className="w-full rounded-lg border border-[#E4EBF1] bg-white py-3 pl-11 pr-4 text-sm text-[#33424F] outline-none focus:border-[#1868DB]" /></div></div>
            <div><label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">Keluhan</label><div className="relative"><MessageSquare size={16} className="pointer-events-none absolute left-4 top-3.5 text-[#8A9AAA]" /><textarea value={complaint} onChange={(e) => setComplaint(e.target.value)} placeholder="Ceritakan keluhan yang dirasakan..." rows={3} className="w-full resize-none rounded-lg border border-[#E4EBF1] bg-white py-3 pl-11 pr-4 text-sm text-[#33424F] outline-none focus:border-[#1868DB]" /></div></div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">Cara Pembayaran</label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[{ key: 'bpjs' as const, label: 'BPJS Kesehatan', icon: <ShieldCheck size={18} /> }, { key: 'asuransi' as const, label: 'Asuransi', icon: <Building2 size={18} /> }, { key: 'umum' as const, label: 'Umum / Pribadi', icon: <Wallet size={18} /> }].map((opt) => (
                  <button type="button" key={opt.key} onClick={() => setPayment(opt.key)} className={`flex items-center gap-2 rounded-lg border px-4 py-3 text-sm font-semibold transition-colors ${payment === opt.key ? 'border-[#1868DB] bg-[#EAF2FE] text-[#1868DB]' : 'border-[#E4EBF1] text-[#5C6B7A] hover:bg-[#F3F8FB]'}`}>{opt.icon}{opt.label}</button>
                ))}
              </div>
              {payment === 'bpjs' && <input type="text" value={bpjsNumber} onChange={(e) => setBpjsNumber(e.target.value)} placeholder="Nomor Kartu / Peserta BPJS" className="mt-3 w-full rounded-lg border border-[#E4EBF1] bg-white px-4 py-3 text-sm text-[#33424F] outline-none focus:border-[#1868DB]" />}
              {payment === 'asuransi' && <div className="mt-3 grid gap-3 sm:grid-cols-2"><input type="text" value={insuranceName} onChange={(e) => setInsuranceName(e.target.value)} placeholder="Nama Perusahaan Asuransi" className="w-full rounded-lg border border-[#E4EBF1] bg-white px-4 py-3 text-sm text-[#33424F] outline-none focus:border-[#1868DB]" /><input type="text" value={insuranceNumber} onChange={(e) => setInsuranceNumber(e.target.value)} placeholder="Nomor Polis / Kartu" className="w-full rounded-lg border border-[#E4EBF1] bg-white px-4 py-3 text-sm text-[#33424F] outline-none focus:border-[#1868DB]" /></div>}
              {payment === 'umum' && <p className="mt-3 text-xs text-[#8A9AAA]">Pembayaran dilakukan langsung di kasir setelah pemeriksaan.</p>}
            </div>
            <button type="button" onClick={() => setSubmitted(true)} disabled={!canSubmit} className="w-full rounded-lg bg-[#1868DB] py-3 font-[Plus_Jakarta_Sans] font-bold text-white transition-colors hover:bg-[#0F4EA8] disabled:cursor-not-allowed disabled:opacity-40">Daftar Sekarang</button>
          </div>
        )}
      </section>
    </div>
  );
}
