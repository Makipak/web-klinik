import { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, AlertCircle, ChevronUp, Stethoscope, Plus, X, Megaphone } from 'lucide-react';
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
  queueNumber: number | null;
  paymentType: 'BPJS' | 'INSURANCE' | 'GENERAL';
  calledAt: string | null;
  patient: { fullName: string; nik: string | null; patientNumber: string };
}

interface Medicine {
  id: string;
  name: string;
  unitPrice: number;
}

interface ConsultationType {
  id: string;
  name: string;
  basePrice: number;
  isActive: boolean;
}

interface PrescriptionRow {
  medicineId: string;
  dosage: string;
  quantity: string;
}

interface Icd10Suggestion {
  code: string;
  name: string;
}

// Antrean konsultasi dokter (status "ongoing" milik dokter yang login) -> dokter isi keluhan/
// diagnosis/tanda vital + resep opsional -> POST /visits/:id/consultation bikin MedicalRecord,
// bikin Prescription kalau ada obat, dan tutup Visit jadi "completed" sekaligus. Resep (kalau
// ada) otomatis muncul di FarmasiPage buat di-dispense apoteker.
export default function KonsultasiPage() {
  const { accessToken } = useAuth();
  const authHeaders = useMemo(() => ({ Authorization: `Bearer ${accessToken}` }), [accessToken]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [consultationTypes, setConsultationTypes] = useState<ConsultationType[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [lastCompleted, setLastCompleted] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [queueRes, medicinesRes, consultationTypesRes] = await Promise.all([
        fetch(`${API_URL}/visits/doctor/queue`, { headers: authHeaders }),
        fetch(`${API_URL}/pharmacy/medicines`, { headers: authHeaders }),
        fetch(`${API_URL}/consultation-types`, { headers: authHeaders }),
      ]);
      const queueData = await queueRes.json().catch(() => null);
      const medicinesData = await medicinesRes.json().catch(() => null);
      const consultationTypesData = await consultationTypesRes.json().catch(() => null);
      if (!queueRes.ok) throw new Error(queueData?.message ?? 'Gagal memuat antrean konsultasi');
      if (!medicinesRes.ok) throw new Error(medicinesData?.message ?? 'Gagal memuat daftar obat');
      if (!consultationTypesRes.ok) throw new Error(consultationTypesData?.message ?? 'Gagal memuat jenis konsultasi');
      setQueue(queueData);
      setMedicines(medicinesData);
      setConsultationTypes(consultationTypesData);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Gagal memuat antrean konsultasi');
    } finally {
      setLoading(false);
    }
  };

  const handleCall = async (visitId: string) => {
    const res = await fetch(`${API_URL}/visits/${visitId}/call`, { method: 'PATCH', headers: authHeaders });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(data?.message ?? 'Gagal memanggil pasien');
    setQueue((prev) => prev.map((q) => (q.id === visitId ? { ...q, calledAt: data.calledAt } : q)));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }}>
      <p className="text-xs tracking-[0.15em] uppercase font-semibold mb-1" style={{ color: MUTED }}>Konsultasi & Tindakan</p>
      <h1 className="text-2xl font-bold mb-6" style={{ color: INK }}>Input Konsultasi</h1>

      {loadError && (
        <p className="flex items-center gap-2 text-sm font-medium text-[#C0392B] mb-4">
          <AlertCircle size={15} />
          {loadError}
        </p>
      )}

      {lastCompleted && (
        <div className="flex items-center justify-between gap-4 mb-4 px-5 py-3 rounded-xl max-w-3xl" style={{ background: ACCENT_SOFT }}>
          <span className="text-sm font-semibold" style={{ color: ACCENT }}>
            Konsultasi {lastCompleted} selesai disimpan.
          </span>
          <button onClick={() => setLastCompleted(null)} className="text-xs font-semibold" style={{ color: ACCENT }}>
            Tutup
          </button>
        </div>
      )}

      <div className="bg-white rounded-2xl border overflow-hidden max-w-3xl" style={{ borderColor: BORDER }}>
        <div className="px-6 py-4 border-b flex items-center justify-between" style={{ borderColor: BORDER }}>
          <span className="text-sm font-semibold" style={{ color: INK }}>Pasien Menunggu Konsultasi</span>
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
            Tidak ada pasien yang sedang menunggu konsultasi Anda saat ini.
          </p>
        ) : (
          <div className="divide-y" style={{ borderColor: BORDER }}>
            {queue.map((item) => (
              <KonsultasiRow
                key={item.id}
                item={item}
                medicines={medicines}
                consultationTypes={consultationTypes}
                expanded={expandedId === item.id}
                onToggle={() => setExpandedId((prev) => (prev === item.id ? null : item.id))}
                authHeaders={authHeaders}
                onCall={() => handleCall(item.id)}
                onDone={() => {
                  setExpandedId(null);
                  setLastCompleted(item.patient.fullName);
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

function KonsultasiRow({
  item,
  medicines,
  consultationTypes,
  expanded,
  onToggle,
  authHeaders,
  onCall,
  onDone,
}: {
  item: QueueItem;
  medicines: Medicine[];
  consultationTypes: ConsultationType[];
  expanded: boolean;
  onToggle: () => void;
  authHeaders: Record<string, string>;
  onCall: () => Promise<void>;
  onDone: () => void;
}) {
  const [calling, setCalling] = useState(false);
  const [callError, setCallError] = useState('');

  const handleCallClick = async () => {
    setCalling(true);
    setCallError('');
    try {
      await onCall();
    } catch (err) {
      setCallError(err instanceof Error ? err.message : 'Gagal memanggil pasien');
    } finally {
      setCalling(false);
    }
  };

  const activeConsultationTypes = consultationTypes.filter((c) => c.isActive);
  const [consultationTypeId, setConsultationTypeId] = useState(activeConsultationTypes[0]?.id ?? '');
  const [chiefComplaint, setChiefComplaint] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [icd10Code, setIcd10Code] = useState('');
  const [icd10AutoFilled, setIcd10AutoFilled] = useState(false);
  const [icd10Suggestions, setIcd10Suggestions] = useState<Icd10Suggestion[]>([]);
  const [icd10Open, setIcd10Open] = useState(false);
  const icd10Touched = useRef(false);
  const [temperatureCelsius, setTemperatureCelsius] = useState('');
  const [bloodPressure, setBloodPressure] = useState('');
  const [pulseBpm, setPulseBpm] = useState('');
  const [respiratoryRateBpm, setRespiratoryRateBpm] = useState('');
  const [items, setItems] = useState<PrescriptionRow[]>([]);
  const [status, setStatus] = useState<'idle' | 'saving' | 'error'>('idle');
  const [error, setError] = useState('');

  // Begitu dokter selesai ngetik Diagnosis, cari kode ICD-10 yang paling cocok dan isi otomatis
  // ke field Kode ICD-10 — tapi hanya kalau field itu belum pernah disentuh manual (icd10Touched),
  // supaya tidak menimpa pilihan dokter yang sudah eksplisit ganti/hapus.
  useEffect(() => {
    if (icd10Touched.current) return;
    const q = diagnosis.trim();
    if (q.length < 3) return;
    const handle = setTimeout(async () => {
      try {
        const res = await fetch(`${API_URL}/icd10?query=${encodeURIComponent(q)}`, { headers: authHeaders });
        if (!res.ok || icd10Touched.current) return;
        const data: Icd10Suggestion[] = await res.json();
        if (data.length > 0) {
          setIcd10Code(data[0].code);
          setIcd10AutoFilled(true);
        }
      } catch {
        // best-effort — biarkan dokter isi manual kalau pencarian gagal
      }
    }, 600);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [diagnosis]);

  // Autocomplete saat dokter ketik langsung di field Kode ICD-10 (search by code atau nama).
  useEffect(() => {
    if (!icd10Open) return;
    const q = icd10Code.trim();
    if (!q) {
      setIcd10Suggestions([]);
      return;
    }
    const handle = setTimeout(async () => {
      try {
        const res = await fetch(`${API_URL}/icd10?query=${encodeURIComponent(q)}`, { headers: authHeaders });
        if (res.ok) setIcd10Suggestions(await res.json());
      } catch {
        // best-effort
      }
    }, 300);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [icd10Code, icd10Open]);

  const selectIcd10 = (suggestion: Icd10Suggestion) => {
    icd10Touched.current = true;
    setIcd10Code(suggestion.code);
    setIcd10AutoFilled(false);
    setIcd10Open(false);
  };

  const addItemRow = () => setItems((prev) => [...prev, { medicineId: medicines[0]?.id ?? '', dosage: '', quantity: '' }]);
  const removeItemRow = (index: number) => setItems((prev) => prev.filter((_, i) => i !== index));
  const updateItemRow = (index: number, patch: Partial<PrescriptionRow>) =>
    setItems((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  const canSubmit = diagnosis.trim().length > 0;

  const handleSubmit = async () => {
    setStatus('saving');
    setError('');
    try {
      const vitalSigns: Record<string, number | string> = {};
      if (temperatureCelsius.trim()) vitalSigns.temperatureCelsius = Number(temperatureCelsius);
      if (bloodPressure.trim()) vitalSigns.bloodPressure = bloodPressure.trim();
      if (pulseBpm.trim()) vitalSigns.pulseBpm = Number(pulseBpm);
      if (respiratoryRateBpm.trim()) vitalSigns.respiratoryRateBpm = Number(respiratoryRateBpm);

      const validItems = items
        .filter((row) => row.medicineId && row.dosage.trim() && Number(row.quantity) > 0)
        .map((row) => ({ medicineId: row.medicineId, dosage: row.dosage.trim(), quantity: Number(row.quantity) }));

      const body = {
        consultationTypeId: consultationTypeId || undefined,
        chiefComplaint: chiefComplaint.trim() || undefined,
        diagnosis: diagnosis.trim(),
        icd10Code: icd10Code.trim() || undefined,
        vitalSigns: Object.keys(vitalSigns).length > 0 ? vitalSigns : undefined,
        items: validItems.length > 0 ? validItems : undefined,
      };

      const res = await fetch(`${API_URL}/visits/${item.id}/consultation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(Array.isArray(data?.message) ? data.message.join(', ') : (data?.message ?? 'Gagal menyimpan konsultasi'));
      onDone();
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : 'Gagal menyimpan konsultasi');
    }
  };

  return (
    <div className="px-6 py-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            {item.queueNumber !== null && (
              <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: ACCENT_SOFT, color: ACCENT }}>
                No. {item.queueNumber}
              </span>
            )}
            <p className="text-sm font-semibold" style={{ color: INK }}>{item.patient.fullName}</p>
            {item.calledAt && (
              <span className="flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full" style={{ background: '#FDF3E3', color: '#B8791A' }}>
                <Megaphone size={11} />
                Sudah Dipanggil
              </span>
            )}
          </div>
          <p className="text-xs mt-1" style={{ color: MUTED }}>
            No. Pasien {item.patient.patientNumber} · {item.patient.nik ? `NIK: ${item.patient.nik} · ` : ''}{PAYMENT_LABEL[item.paymentType]}
          </p>
          {callError && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-[#C0392B] mt-1">
              <AlertCircle size={12} />
              {callError}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleCallClick}
            disabled={calling}
            title={item.calledAt ? 'Panggil ulang' : 'Panggil pasien'}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors disabled:opacity-50"
            style={{ background: '#FDF3E3', color: '#B8791A' }}
          >
            {calling ? <Loader2 size={15} className="animate-spin" /> : <Megaphone size={15} />}
            {item.calledAt ? 'Panggil Lagi' : 'Panggil'}
          </button>
          <button
            onClick={onToggle}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
            style={expanded ? { background: '#F3F6F5', color: INK } : { background: ACCENT, color: '#fff' }}
          >
            {expanded ? <ChevronUp size={15} /> : <Stethoscope size={15} />}
            {expanded ? 'Tutup' : 'Mulai Konsultasi'}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-3 rounded-xl p-4 space-y-3" style={{ background: '#F8FAF9' }}>
          <div>
            <label className="mb-1 block text-xs font-semibold" style={{ color: INK }}>Jenis Konsultasi (opsional)</label>
            <select
              value={consultationTypeId}
              onChange={(e) => setConsultationTypeId(e.target.value)}
              className="w-full max-w-xs rounded-lg border px-3 py-2 text-sm outline-none bg-white"
              style={{ borderColor: BORDER }}
            >
              <option value="">Tidak ditagih biaya konsultasi</option>
              {activeConsultationTypes.map((c) => (
                <option key={c.id} value={c.id}>{c.name} — Rp {c.basePrice.toLocaleString('id-ID')}</option>
              ))}
            </select>
            {activeConsultationTypes.length === 0 && (
              <p className="mt-1 text-[11px]" style={{ color: MUTED }}>
                Belum ada tarif konsultasi — atur di menu Master Tarif.
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold" style={{ color: INK }}>Keluhan Utama</label>
            <textarea
              value={chiefComplaint}
              onChange={(e) => setChiefComplaint(e.target.value)}
              rows={2}
              placeholder="mis. Demam dan batuk 3 hari"
              className="w-full rounded-lg border px-3 py-2 text-sm outline-none bg-white"
              style={{ borderColor: BORDER }}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold" style={{ color: INK }}>Diagnosis</label>
            <textarea
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              rows={2}
              placeholder="Wajib diisi"
              className="w-full rounded-lg border px-3 py-2 text-sm outline-none bg-white"
              style={{ borderColor: BORDER }}
            />
          </div>

          <div className="relative max-w-xs">
            <label className="mb-1 block text-xs font-semibold" style={{ color: INK }}>Kode ICD-10 (opsional)</label>
            <input
              value={icd10Code}
              onChange={(e) => {
                icd10Touched.current = true;
                setIcd10AutoFilled(false);
                setIcd10Code(e.target.value);
                setIcd10Open(true);
              }}
              onFocus={() => setIcd10Open(true)}
              onBlur={() => setTimeout(() => setIcd10Open(false), 150)}
              placeholder="Cari nama diagnosis atau ketik kode, mis. J00"
              className="w-full rounded-lg border px-3 py-2 text-sm outline-none bg-white"
              style={{ borderColor: BORDER }}
            />
            {icd10AutoFilled && (
              <p className="mt-1 text-[11px]" style={{ color: MUTED }}>
                Disarankan otomatis dari diagnosis — ketik atau pilih ulang kalau tidak sesuai.
              </p>
            )}
            {icd10Open && icd10Suggestions.length > 0 && (
              <div
                className="absolute z-10 mt-1 w-full max-h-56 overflow-y-auto rounded-lg border bg-white shadow-lg"
                style={{ borderColor: BORDER }}
              >
                {icd10Suggestions.map((s) => (
                  <button
                    key={s.code}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => selectIcd10(s)}
                    className="block w-full px-3 py-2 text-left text-xs hover:bg-[#F3F6F5]"
                  >
                    <span className="font-semibold" style={{ color: INK }}>{s.code}</span>
                    {' — '}
                    <span style={{ color: MUTED }}>{s.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold" style={{ color: INK }}>Tanda Vital (opsional)</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <input
                value={temperatureCelsius}
                onChange={(e) => setTemperatureCelsius(e.target.value)}
                type="number"
                placeholder="Suhu (°C)"
                className="w-full rounded-lg border px-3 py-2 text-sm outline-none bg-white"
                style={{ borderColor: BORDER }}
              />
              <input
                value={bloodPressure}
                onChange={(e) => setBloodPressure(e.target.value)}
                placeholder="Tensi (120/80)"
                className="w-full rounded-lg border px-3 py-2 text-sm outline-none bg-white"
                style={{ borderColor: BORDER }}
              />
              <input
                value={pulseBpm}
                onChange={(e) => setPulseBpm(e.target.value)}
                type="number"
                placeholder="Nadi (bpm)"
                className="w-full rounded-lg border px-3 py-2 text-sm outline-none bg-white"
                style={{ borderColor: BORDER }}
              />
              <input
                value={respiratoryRateBpm}
                onChange={(e) => setRespiratoryRateBpm(e.target.value)}
                type="number"
                placeholder="Napas (bpm)"
                className="w-full rounded-lg border px-3 py-2 text-sm outline-none bg-white"
                style={{ borderColor: BORDER }}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold" style={{ color: INK }}>Resep (opsional)</label>
              <button onClick={addItemRow} className="flex items-center gap-1 text-xs font-semibold" style={{ color: ACCENT }}>
                <Plus size={13} />
                Tambah Obat
              </button>
            </div>
            {items.length === 0 ? (
              <p className="text-xs" style={{ color: MUTED }}>Belum ada obat ditambahkan.</p>
            ) : (
              <div className="space-y-2">
                {items.map((row, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <select
                      value={row.medicineId}
                      onChange={(e) => updateItemRow(index, { medicineId: e.target.value })}
                      className="flex-1 rounded-lg border px-3 py-2 text-sm outline-none bg-white"
                      style={{ borderColor: BORDER }}
                    >
                      {medicines.length === 0 && <option value="">Belum ada obat di stok</option>}
                      {medicines.map((m) => (
                        <option key={m.id} value={m.id}>{m.name} — Rp {m.unitPrice.toLocaleString('id-ID')}</option>
                      ))}
                    </select>
                    <input
                      value={row.dosage}
                      onChange={(e) => updateItemRow(index, { dosage: e.target.value })}
                      placeholder="Dosis, mis. 3x1"
                      className="w-40 rounded-lg border px-3 py-2 text-sm outline-none bg-white"
                      style={{ borderColor: BORDER }}
                    />
                    <input
                      value={row.quantity}
                      onChange={(e) => updateItemRow(index, { quantity: e.target.value })}
                      type="number"
                      min={1}
                      placeholder="Jumlah"
                      className="w-24 rounded-lg border px-3 py-2 text-sm outline-none bg-white"
                      style={{ borderColor: BORDER }}
                    />
                    <button onClick={() => removeItemRow(index)} style={{ color: MUTED }}>
                      <X size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {status === 'error' && (
            <p className="flex items-center gap-2 text-sm font-medium text-[#C0392B]">
              <AlertCircle size={14} />
              {error}
            </p>
          )}
          <button
            onClick={handleSubmit}
            disabled={!canSubmit || status === 'saving'}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-white disabled:opacity-50"
            style={{ background: ACCENT }}
          >
            {status === 'saving' && <Loader2 size={14} className="animate-spin" />}
            Simpan & Selesaikan Konsultasi
          </button>
        </div>
      )}
    </div>
  );
}
