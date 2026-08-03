import { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { ACCENT, ACCENT_SOFT, BORDER, FONT_DISPLAY, INK, MUTED } from '../theme';

// Profil pasien — GET/PATCH /patients/me (modul Patients). SEMUA field bisa diedit pasien
// sendiri (fullName, dateOfBirth, gender, email, phone, bloodType, address, nikSelfReported),
// KECUALI `nik` yang tetap staff-verified-only (diisi staf lewat check-in KTP fisik) — field
// itu cuma ditampilkan read-only dengan badge kalau sudah ada. nikSelfReported SENGAJA terpisah
// dari `nik`, lihat komentar di apps/api/prisma/schema.prisma.

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const GENDERS = ['Laki-laki', 'Perempuan'];

interface ProfileResponse {
  fullName: string;
  dateOfBirth: string;
  gender: string | null;
  email: string | null;
  phone: string | null;
  nik: string | null;
  nikSelfReported: string | null;
  bloodType: string | null;
  address: string | null;
  patientNumber: string;
}

interface FormState {
  fullName: string;
  dateOfBirth: string;
  gender: string;
  email: string;
  phone: string;
  bloodType: string;
  address: string;
  nikSelfReported: string;
}

function toDateInputValue(iso: string) {
  return iso.slice(0, 10);
}

export default function ProfilPage() {
  const { accessToken } = useAuth();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [nik, setNik] = useState<string | null>(null);
  const [patientNumber, setPatientNumber] = useState<string | null>(null);

  const [form, setForm] = useState<FormState>({
    fullName: '',
    dateOfBirth: '',
    gender: '',
    email: '',
    phone: '',
    bloodType: '',
    address: '',
    nikSelfReported: '',
  });
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [submitError, setSubmitError] = useState('');

  async function loadProfile() {
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetch(`${API_URL}/patients/me`, { headers: { Authorization: `Bearer ${accessToken}` } });
      if (!res.ok) throw new Error('Gagal memuat profil');
      const data: ProfileResponse = await res.json();
      setNik(data.nik);
      setPatientNumber(data.patientNumber);
      setForm({
        fullName: data.fullName,
        dateOfBirth: toDateInputValue(data.dateOfBirth),
        gender: data.gender ?? '',
        email: data.email ?? '',
        phone: data.phone ?? '',
        bloodType: data.bloodType ?? '',
        address: data.address ?? '',
        nikSelfReported: data.nikSelfReported ?? '',
      });
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Gagal memuat profil');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitStatus('submitting');
    setSubmitError('');
    try {
      const res = await fetch(`${API_URL}/patients/me`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({
          fullName: form.fullName || undefined,
          dateOfBirth: form.dateOfBirth || undefined,
          gender: form.gender || undefined,
          email: form.email || undefined,
          phone: form.phone || undefined,
          bloodType: form.bloodType || undefined,
          address: form.address || undefined,
          nikSelfReported: form.nikSelfReported || undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const message = Array.isArray(data?.message) ? data.message.join(', ') : data?.message;
        throw new Error(message ?? 'Gagal menyimpan profil');
      }
      setSubmitStatus('success');
    } catch (err) {
      setSubmitStatus('error');
      setSubmitError(err instanceof Error ? err.message : 'Gagal menyimpan profil');
    }
  }

  if (loading) {
    return <p style={{ color: MUTED }}>Memuat profil…</p>;
  }

  if (loadError) {
    return <p style={{ color: '#C0392B' }}>{loadError}</p>;
  }

  return (
    <div style={{ maxWidth: 480 }}>
      <p style={eyebrowStyle}>Akun</p>
      <h1 style={{ fontFamily: FONT_DISPLAY, fontSize: '1.5rem', fontWeight: 700, color: INK, margin: '0 0 0.5rem' }}>
        Profil Saya
      </h1>
      {patientNumber && (
        <p style={{ fontSize: '0.875rem', color: MUTED, margin: '0 0 1.5rem' }}>
          No. Pasien: <strong style={{ color: INK, letterSpacing: '0.05em' }}>{patientNumber}</strong>
        </p>
      )}

      <form style={cardStyle} onSubmit={handleSubmit}>
        <label style={labelStyle}>
          Nama lengkap
          <input value={form.fullName} onChange={(e) => set('fullName', e.target.value)} style={inputStyle} />
        </label>

        <label style={labelStyle}>
          Tanggal lahir
          <input
            type="date"
            value={form.dateOfBirth}
            onChange={(e) => set('dateOfBirth', e.target.value)}
            style={inputStyle}
          />
        </label>

        <label style={labelStyle}>
          Jenis kelamin
          <select value={form.gender} onChange={(e) => set('gender', e.target.value)} style={inputStyle}>
            <option value="">Pilih jenis kelamin</option>
            {GENDERS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </label>

        <label style={labelStyle}>
          Email
          <input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} style={inputStyle} />
        </label>

        <label style={labelStyle}>
          No. HP
          <input value={form.phone} onChange={(e) => set('phone', e.target.value)} style={inputStyle} />
        </label>

        <label style={labelStyle}>
          NIK (dilaporkan sendiri)
          <input
            value={form.nikSelfReported}
            onChange={(e) => set('nikSelfReported', e.target.value)}
            maxLength={16}
            placeholder="16 digit angka"
            style={inputStyle}
          />
          <span style={helperTextStyle}>
            Belum diverifikasi — akan dicocokkan petugas saat kunjungan berikutnya.
          </span>
          {nik && (
            <span style={helperTextStyle}>
              NIK terverifikasi petugas: <strong style={{ color: INK }}>{nik}</strong>{' '}
              <span style={verifiedBadgeStyle}>Sudah diverifikasi</span>
            </span>
          )}
        </label>

        <label style={labelStyle}>
          Golongan darah
          <select value={form.bloodType} onChange={(e) => set('bloodType', e.target.value)} style={inputStyle}>
            <option value="">Pilih golongan darah</option>
            {BLOOD_TYPES.map((bt) => (
              <option key={bt} value={bt}>
                {bt}
              </option>
            ))}
          </select>
        </label>

        <label style={labelStyle}>
          Alamat
          <textarea
            value={form.address}
            onChange={(e) => set('address', e.target.value)}
            rows={3}
            style={{ ...inputStyle, resize: 'vertical', fontFamily: 'inherit' }}
          />
        </label>

        {submitStatus === 'error' && <p style={{ color: '#C0392B', fontSize: '0.875rem', margin: 0 }}>{submitError}</p>}
        {submitStatus === 'success' && <p style={{ color: ACCENT, fontSize: '0.875rem', margin: 0 }}>Perubahan tersimpan.</p>}

        <button type="submit" disabled={submitStatus === 'submitting'} style={buttonStyle}>
          {submitStatus === 'submitting' ? 'Menyimpan…' : 'Simpan Perubahan'}
        </button>
      </form>
    </div>
  );
}

const eyebrowStyle: React.CSSProperties = {
  fontSize: '0.75rem',
  letterSpacing: '0.15em',
  textTransform: 'uppercase',
  fontWeight: 600,
  color: MUTED,
  margin: '0 0 0.25rem',
};

const cardStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '1rem',
  background: '#fff',
  border: `1px solid ${BORDER}`,
  borderRadius: 16,
  padding: '1.5rem',
  marginBottom: '1.5rem',
};

const verifiedBadgeStyle: React.CSSProperties = {
  display: 'inline-block',
  marginLeft: '0.25rem',
  padding: '0.15rem 0.5rem',
  borderRadius: 999,
  background: ACCENT_SOFT,
  color: ACCENT,
  fontSize: '0.6875rem',
  fontWeight: 700,
};

const helperTextStyle: React.CSSProperties = {
  fontSize: '0.75rem',
  fontWeight: 400,
  color: MUTED,
};

const labelStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '0.4rem',
  fontSize: '0.875rem',
  fontWeight: 600,
  color: INK,
};

const inputStyle: React.CSSProperties = {
  padding: '0.65rem 0.75rem',
  border: `1px solid ${BORDER}`,
  borderRadius: 8,
  fontSize: '0.9375rem',
};

const buttonStyle: React.CSSProperties = {
  padding: '0.75rem',
  borderRadius: 8,
  border: 'none',
  background: ACCENT,
  color: '#fff',
  fontWeight: 600,
  fontSize: '0.9375rem',
  cursor: 'pointer',
  marginTop: '0.25rem',
};
