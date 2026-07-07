// TODO: wire ke POST /visits (BRD §4.5 — Administrasi: registrasi walk-in)

import { useMemo, useState } from 'react';
import { IdCard, Loader2, CheckCircle2, Phone, MessageSquare, ShieldCheck, Building2, Wallet, User, MapPin, Cake, AlertCircle } from 'lucide-react';

const INK = '#16302B';
const MUTED = '#6B7873';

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

export default function RegistrasiWalkInPage() {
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
      const existing = MOCK_PATIENTS.find(p => p.nik === nik);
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
        <div className="rounded-2xl border border-[#E4EBF1] bg-white p-6 shadow-sm">
          <label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">Nomor Induk Kependudukan (NIK)</label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <IdCard size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8A9AAA]" />
              <input type="text" inputMode="numeric" value={nik} onChange={e => handleNikChange(e.target.value)} placeholder="Masukkan 16 digit NIK" maxLength={16} className="w-full rounded-lg border border-[#E4EBF1] bg-white py-3 pl-11 pr-4 text-sm tracking-wide outline-none focus:border-[#1868DB]" />
            </div>
            <button onClick={handleLookup} disabled={nik.length !== 16 || status === 'loading'} className="flex items-center justify-center gap-2 rounded-lg bg-[#1868DB] px-6 py-3 text-sm font-bold text-white hover:bg-[#0F4EA8] disabled:opacity-40">
              {status === 'loading' ? <Loader2 size={16} className="animate-spin" /> : <IdCard size={16} />}
              {status === 'loading' ? 'Mencari...' : 'Cari Data'}
            </button>
          </div>
          {status === 'error' && <p className="mt-3 flex items-center gap-2 text-sm font-medium text-[#C0392B]"><AlertCircle size={15} />{errorMsg}</p>}
          {status === 'found' && parsed && <p className="mt-3 flex items-center gap-2 text-sm font-medium text-[#0E9C93]"><CheckCircle2 size={15} />Pasien terdaftar — data terisi otomatis.</p>}
          {status === 'new' && parsed && <p className="mt-3 flex items-center gap-2 text-sm font-medium text-[#8A6D00]"><AlertCircle size={15} />Pasien baru. Lengkapi nama & alamat.</p>}
        </div>

        {parsed && (status === 'found' || status === 'new') && (
          <div className="rounded-2xl border border-[#E4EBF1] bg-[#FAFCFE] p-6">
            <p className="mb-4 text-xs font-bold uppercase tracking-wide text-[#8A9AAA]">Data terbaca dari NIK</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="flex items-start gap-2"><Cake size={16} className="mt-0.5 shrink-0 text-[#1868DB]" /><div><p className="text-xs text-[#8A9AAA]">Tanggal Lahir</p><p className="text-sm font-semibold text-[#0B1F2E]">{parsed.birthDate?.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}</p></div></div>
              <div className="flex items-start gap-2"><User size={16} className="mt-0.5 shrink-0 text-[#1868DB]" /><div><p className="text-xs text-[#8A9AAA]">Jenis Kelamin / Usia</p><p className="text-sm font-semibold text-[#0B1F2E]">{parsed.gender} · {parsed.age} tahun</p></div></div>
              <div className="flex items-start gap-2"><MapPin size={16} className="mt-0.5 shrink-0 text-[#1868DB]" /><div><p className="text-xs text-[#8A9AAA]">Provinsi</p><p className="text-sm font-semibold text-[#0B1F2E]">{parsed.province}</p></div></div>
            </div>
          </div>
        )}

        {parsed && (status === 'found' || status === 'new') && (
          <div className="space-y-5 rounded-2xl border border-[#E4EBF1] bg-white p-6 shadow-sm">
            <div><label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">Nama Lengkap</label><input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Nama sesuai KTP" disabled={status === 'found'} className="w-full rounded-lg border border-[#E4EBF1] px-4 py-3 text-sm outline-none focus:border-[#1868DB] disabled:bg-[#F3F8FB]" /></div>
            <div><label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">Alamat</label><input type="text" value={address} onChange={e => setAddress(e.target.value)} placeholder="Alamat domisili" disabled={status === 'found'} className="w-full rounded-lg border border-[#E4EBF1] px-4 py-3 text-sm outline-none focus:border-[#1868DB] disabled:bg-[#F3F8FB]" /></div>
            <div><label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">Nomor WhatsApp</label><div className="relative"><Phone size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8A9AAA]" /><input type="tel" value={whatsapp} onChange={e => setWhatsapp(e.target.value.replace(/[^\d+]/g, ''))} placeholder="08xxxxxxxxxx" className="w-full rounded-lg border border-[#E4EBF1] py-3 pl-11 pr-4 text-sm outline-none focus:border-[#1868DB]" /></div></div>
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
            <button onClick={() => setSubmitted(true)} disabled={!canSubmit} className="w-full rounded-lg bg-[#1868DB] py-3 font-bold text-white hover:bg-[#0F4EA8] disabled:opacity-40 text-sm">Daftarkan Pasien</button>
          </div>
        )}
      </div>
    </div>
  );
}
