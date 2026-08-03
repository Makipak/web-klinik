import { useEffect, useMemo, useState } from 'react';
import { Loader2, AlertCircle, ShieldCheck, ChevronUp, UserCheck, UserPlus, History, IdCard } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

const INK = '#16302B';
const MUTED = '#6B7873';
const BORDER = '#E5E9E7';
const ACCENT = '#2F6F62';
const ACCENT_SOFT = '#EAF1EE';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

const PAYMENT_LABEL: Record<QueueItem['paymentType'], string> = {
  BPJS: 'BPJS',
  INSURANCE: 'Asuransi',
  GENERAL: 'Umum',
};

interface QueueItem {
  id: string;
  visitDate: string;
  paymentType: 'BPJS' | 'INSURANCE' | 'GENERAL';
  // Sudah diisi pasien sendiri pas booking online (kalau ada) — beda dari
  // patient.lastBpjsCardNumber/lastInsurance di bawah (itu dari kunjungan LAIN sebelumnya).
  submittedOnline: {
    bpjsCardNumber: string | null;
    insurance: { provider: string; policyNumber: string } | null;
  };
  patient: {
    fullName: string;
    patientNumber: string;
    phone: string | null;
    hasAccount: boolean;
    hasMedicalHistory: boolean;
    nik: string | null;
    lastBpjsCardNumber: string | null;
    lastInsurance: { provider: string; policyNumber: string } | null;
  };
  doctor: { id: string; fullName: string } | null;
}

function formatJam(iso: string) {
  const d = new Date(iso);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

// Verifikasi BPJS/asuransi + NIK di sini murni manual (input dari fisik KTP/kartu yang
// dibawa pasien) — BELUM ada integrasi VClaim/SatuSehat/Dukcapil buat cek otomatis, lihat
// catatan gap di CLAUDE.md. PATCH /visits/:id/checkin nyimpen ke BpjsClaim/InsuranceClaim +
// PatientProfile.nik + ubah status Visit scheduled -> ongoing + assign nomor antrian.
export default function CheckInPage() {
  const { accessToken } = useAuth();
  const authHeaders = useMemo(() => ({ Authorization: `Bearer ${accessToken}` }), [accessToken]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [lastCheckedIn, setLastCheckedIn] = useState<{ name: string; queueNumber: number | null } | null>(null);

  const load = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetch(`${API_URL}/visits/checkin-queue`, { headers: authHeaders });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message ?? 'Gagal memuat antrean check-in');
      setQueue(data);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Gagal memuat antrean check-in');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }}>
      <p className="text-xs tracking-[0.15em] uppercase font-semibold mb-1" style={{ color: MUTED }}>Daftar Periksa</p>
      <h1 className="text-2xl font-bold mb-6" style={{ color: INK }}>Check-In Pasien</h1>

      {loadError && (
        <p className="flex items-center gap-2 text-sm font-medium text-[#C0392B] mb-4">
          <AlertCircle size={15} />
          {loadError}
        </p>
      )}

      {lastCheckedIn && (
        <div className="flex items-center justify-between gap-4 mb-4 px-5 py-3 rounded-xl max-w-3xl" style={{ background: ACCENT_SOFT }}>
          <span className="text-sm font-semibold" style={{ color: ACCENT }}>
            {lastCheckedIn.name} berhasil check-in
            {lastCheckedIn.queueNumber !== null && ` — Nomor Antrian ${lastCheckedIn.queueNumber}`}
          </span>
          <button onClick={() => setLastCheckedIn(null)} className="text-xs font-semibold" style={{ color: ACCENT }}>
            Tutup
          </button>
        </div>
      )}

      <div className="bg-white rounded-2xl border overflow-hidden max-w-3xl" style={{ borderColor: BORDER }}>
        <div className="px-6 py-4 border-b flex items-center justify-between" style={{ borderColor: BORDER }}>
          <span className="text-sm font-semibold" style={{ color: INK }}>Booking Hari Ini — Verifikasi NIK / BPJS / Asuransi</span>
          {!loading && (
            <span className="text-xs px-3 py-1 rounded-full font-semibold" style={{ background: ACCENT_SOFT, color: ACCENT }}>
              {queue.length} menunggu
            </span>
          )}
        </div>

        {loading ? (
          <div className="flex items-center gap-2 text-sm px-6 py-5" style={{ color: MUTED }}>
            <Loader2 size={16} className="animate-spin" />
            Memuat...
          </div>
        ) : queue.length === 0 ? (
          <p className="px-6 py-5 text-sm" style={{ color: MUTED }}>
            Tidak ada booking yang menunggu check-in hari ini.
          </p>
        ) : (
          <div className="divide-y" style={{ borderColor: BORDER }}>
            {queue.map((item) => (
              <CheckInRow
                key={item.id}
                item={item}
                expanded={expandedId === item.id}
                onToggle={() => setExpandedId((prev) => (prev === item.id ? null : item.id))}
                authHeaders={authHeaders}
                onDone={(queueNumber) => {
                  setExpandedId(null);
                  setLastCheckedIn({ name: item.patient.fullName, queueNumber });
                  load();
                }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function CheckInRow({
  item,
  expanded,
  onToggle,
  authHeaders,
  onDone,
}: {
  item: QueueItem;
  expanded: boolean;
  onToggle: () => void;
  authHeaders: Record<string, string>;
  onDone: (queueNumber: number | null) => void;
}) {
  // Prioritas pre-fill: (1) sudah diisi pasien sendiri saat booking online UNTUK KUNJUNGAN INI
  // — paling relevan, staf tinggal konfirmasi; (2) kalau tidak ada, baru fallback ke data
  // kunjungan SEBELUMNYA punya pasien ini (atribut pasien, bukan per-kunjungan). Staf tetap
  // wajib klik simpan (bukan auto check-in) supaya sempat cocokkan ke dokumen fisik dulu.
  const onlineBpjs = item.submittedOnline.bpjsCardNumber;
  const onlineInsurance = item.submittedOnline.insurance;
  const [nik, setNik] = useState(item.patient.nik ?? '');
  const [bpjsCardNumber, setBpjsCardNumber] = useState(onlineBpjs ?? item.patient.lastBpjsCardNumber ?? '');
  const [sepNumber, setSepNumber] = useState('');
  const [referralNumber, setReferralNumber] = useState('');
  const [insuranceProvider, setInsuranceProvider] = useState(onlineInsurance?.provider ?? item.patient.lastInsurance?.provider ?? '');
  const [policyNumber, setPolicyNumber] = useState(onlineInsurance?.policyNumber ?? item.patient.lastInsurance?.policyNumber ?? '');
  const [status, setStatus] = useState<'idle' | 'saving' | 'error'>('idle');
  const [error, setError] = useState('');

  const isPrefilledNik = Boolean(item.patient.nik);
  const bpjsPrefillSource = onlineBpjs ? 'online' : item.patient.lastBpjsCardNumber ? 'history' : null;
  const insurancePrefillSource = onlineInsurance ? 'online' : item.patient.lastInsurance ? 'history' : null;

  const canSubmit =
    item.paymentType === 'GENERAL' ||
    (item.paymentType === 'BPJS' && bpjsCardNumber.trim().length >= 5) ||
    (item.paymentType === 'INSURANCE' && insuranceProvider.trim() !== '' && policyNumber.trim() !== '');

  const handleCheckIn = async () => {
    setStatus('saving');
    setError('');
    try {
      const body: Record<string, string> = {};
      if (nik.trim()) body.nik = nik.trim();
      if (item.paymentType === 'BPJS') {
        body.bpjsCardNumber = bpjsCardNumber.trim();
        if (sepNumber.trim()) body.sepNumber = sepNumber.trim();
        if (referralNumber.trim()) body.referralNumber = referralNumber.trim();
      } else if (item.paymentType === 'INSURANCE') {
        body.insuranceProvider = insuranceProvider.trim();
        body.policyNumber = policyNumber.trim();
      }
      const res = await fetch(`${API_URL}/visits/${item.id}/checkin`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(Array.isArray(data?.message) ? data.message.join(', ') : (data?.message ?? 'Gagal memproses check-in'));
      onDone(data?.queueNumber ?? null);
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : 'Gagal memproses check-in');
    }
  };

  return (
    <div className="px-6 py-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-semibold" style={{ color: INK }}>{item.patient.fullName}</p>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full" style={{ background: '#F3F6F5', color: MUTED }}>
              No. Pasien {item.patient.patientNumber}
            </span>
            {item.patient.hasMedicalHistory && (
              <span
                className="flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full"
                style={{ background: '#E9F2FB', color: '#2E6DA6' }}
                title="Pernah punya rekam medis di klinik ini"
              >
                <History size={11} />
                Pasien Lama
              </span>
            )}
            <span
              className="flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full"
              style={item.patient.hasAccount ? { background: ACCENT_SOFT, color: ACCENT } : { background: '#F3F6F5', color: MUTED }}
              title={item.patient.hasAccount ? 'Sudah punya akun Portal Pasien' : 'Belum punya akun (guest)'}
            >
              {item.patient.hasAccount ? <UserCheck size={11} /> : <UserPlus size={11} />}
              {item.patient.hasAccount ? 'Punya Akun' : 'Guest'}
            </span>
          </div>
          <p className="text-xs mt-1" style={{ color: MUTED }}>
            {item.doctor?.fullName ?? 'Dokter tidak diketahui'} · {formatJam(item.visitDate)} · {PAYMENT_LABEL[item.paymentType]}
          </p>
          {item.patient.phone && <p className="text-xs" style={{ color: MUTED }}>{item.patient.phone}</p>}
        </div>

        <button
          onClick={onToggle}
          className="flex items-center gap-2 shrink-0 px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
          style={expanded ? { background: '#F3F6F5', color: INK } : { background: ACCENT_SOFT, color: ACCENT }}
        >
          {expanded ? <ChevronUp size={15} /> : <ShieldCheck size={15} />}
          {expanded ? 'Tutup' : 'Verifikasi & Check-In'}
        </button>
      </div>

      {expanded && (
        <div className="mt-3 rounded-xl p-4 space-y-3" style={{ background: '#F8FAF9' }}>
          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold" style={{ color: INK }}>
              NIK (opsional)
              {isPrefilledNik && (
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded" style={{ background: ACCENT_SOFT, color: ACCENT }}>
                  terisi dari kunjungan sebelumnya
                </span>
              )}
            </label>
            <div className="relative">
              <IdCard size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" style={{ color: MUTED }} />
              <input
                value={nik}
                onChange={(e) => setNik(e.target.value.replace(/\D/g, '').slice(0, 16))}
                placeholder="16 digit sesuai KTP"
                className="w-full rounded-lg border pl-9 pr-3 py-2 text-sm outline-none bg-white"
                style={{ borderColor: BORDER }}
              />
            </div>
            <p className="mt-1 text-xs" style={{ color: MUTED }}>
              Cocokkan dengan KTP fisik. Boleh dikosongkan kalau pasien kebetulan tidak bawa KTP.
            </p>
          </div>

          {item.paymentType === 'BPJS' && (
            <>
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold" style={{ color: INK }}>
                  Nomor Kartu BPJS
                  {bpjsPrefillSource === 'online' && (
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded" style={{ background: '#E9F2FB', color: '#2E6DA6' }}>
                      diisi pasien saat booking online
                    </span>
                  )}
                  {bpjsPrefillSource === 'history' && (
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded" style={{ background: ACCENT_SOFT, color: ACCENT }}>
                      terisi dari kunjungan sebelumnya
                    </span>
                  )}
                </label>
                <input
                  value={bpjsCardNumber}
                  onChange={(e) => setBpjsCardNumber(e.target.value)}
                  placeholder="mis. 0001234567890"
                  className="w-full rounded-lg border px-3 py-2 text-sm outline-none bg-white"
                  style={{ borderColor: BORDER }}
                />
                {bpjsPrefillSource && (
                  <p className="mt-1 text-xs" style={{ color: MUTED }}>Cek lagi kecocokan sama kartu fisik pasien sebelum simpan.</p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold" style={{ color: INK }}>No. SEP (opsional)</label>
                  <input
                    value={sepNumber}
                    onChange={(e) => setSepNumber(e.target.value)}
                    className="w-full rounded-lg border px-3 py-2 text-sm outline-none bg-white"
                    style={{ borderColor: BORDER }}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold" style={{ color: INK }}>No. Rujukan (opsional)</label>
                  <input
                    value={referralNumber}
                    onChange={(e) => setReferralNumber(e.target.value)}
                    className="w-full rounded-lg border px-3 py-2 text-sm outline-none bg-white"
                    style={{ borderColor: BORDER }}
                  />
                </div>
              </div>
            </>
          )}

          {item.paymentType === 'INSURANCE' && (
            <>
              {insurancePrefillSource === 'online' && (
                <span className="inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded" style={{ background: '#E9F2FB', color: '#2E6DA6' }}>
                  diisi pasien saat booking online — cek lagi kecocokan sama kartu fisik
                </span>
              )}
              {insurancePrefillSource === 'history' && (
                <span className="inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded" style={{ background: ACCENT_SOFT, color: ACCENT }}>
                  terisi dari kunjungan sebelumnya — cek lagi kecocokan sama kartu fisik
                </span>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold" style={{ color: INK }}>Penyedia Asuransi</label>
                  <input
                    value={insuranceProvider}
                    onChange={(e) => setInsuranceProvider(e.target.value)}
                    placeholder="mis. Allianz"
                    className="w-full rounded-lg border px-3 py-2 text-sm outline-none bg-white"
                    style={{ borderColor: BORDER }}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold" style={{ color: INK }}>Nomor Polis</label>
                  <input
                    value={policyNumber}
                    onChange={(e) => setPolicyNumber(e.target.value)}
                    placeholder="mis. POL-9988"
                    className="w-full rounded-lg border px-3 py-2 text-sm outline-none bg-white"
                    style={{ borderColor: BORDER }}
                  />
                </div>
              </div>
            </>
          )}

          {status === 'error' && (
            <p className="flex items-center gap-2 text-sm font-medium text-[#C0392B]">
              <AlertCircle size={14} />
              {error}
            </p>
          )}
          <button
            onClick={handleCheckIn}
            disabled={!canSubmit || status === 'saving'}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-white disabled:opacity-50"
            style={{ background: ACCENT }}
          >
            {status === 'saving' && <Loader2 size={14} className="animate-spin" />}
            Simpan & Check-In
          </button>
        </div>
      )}
    </div>
  );
}
