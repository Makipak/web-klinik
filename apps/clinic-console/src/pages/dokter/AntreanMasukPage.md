# Brief: Halaman "Antrean Masuk" (tampilan Dokter)

Dokumen ini bisa langsung di-paste ke Claude (atau AI lain) sebagai prompt untuk membuat desain
halaman ini, karena semua konteks yang dibutuhkan sudah disertakan di bawah — tidak perlu akses
ke repo aslinya.

## Tugas

Buat komponen React `AntreanMasukPage.tsx` untuk **SIM Klinik**, sebuah SaaS manajemen klinik.
Halaman ini dipakai oleh **dokter** di aplikasi staf klinik (`clinic-console`) untuk melihat
pasien yang baru saja mendaftar/booking dan sedang menunggu antrean — lengkap dengan nomor
antrian, supaya dokter tahu siapa berikutnya dan bisa mulai memeriksa.

File akan ditempatkan di `apps/clinic-console/src/pages/dokter/AntreanMasukPage.tsx`, jadi
komponennya harus jadi **default export** satu file (boleh pecah sub-komponen di file yang sama).

## Stack & batasan teknis

- React 18 + TypeScript + Vite. **Bukan Next.js.**
- Styling: **Tailwind CSS v4**, className langsung (bukan CSS module / styled-components).
- Ikon: `lucide-react`.
- Routing: `react-router-dom` v6 (tapi halaman ini **belum perlu** kamu wire ke route/sidebar —
  cukup buat komponennya saja, biar diintegrasikan belakangan).
- **Tidak ada backend/API untuk fitur ini.** Modul "Visits" belum dibuat di server. Jadi **pakai
  data mock/dummy** di dalam komponen (array of objects di top-level file), persis seperti pola
  di halaman lain yang sudah ada (lihat contoh di bawah). Jangan bikin fetch/axios call.
- **Belum ada WebSocket/realtime.** Jangan bikin asumsi data live-update — anggap statis
  (mock array), boleh kasih komentar `// TODO: wire ke WebSocket antrean realtime` kalau relevan.
- Bahasa UI: **Bahasa Indonesia**, sama seperti seluruh aplikasi ini.

## Design tokens (WAJIB dipakai, jangan improvisasi warna baru)

```
INK          = '#16302B'   // teks utama/judul
ACCENT       = '#2F6F62'   // warna brand (hijau tua), tombol utama, badge aktif
ACCENT_SOFT  = '#EAF1EE'   // background badge/soft-state dari ACCENT
MUTED        = '#6B7873'   // teks sekunder/label
BORDER       = '#E5E9E7'   // border kartu/tabel
font utama   = "'Poppins', sans-serif"
```

Warna status tambahan yang sudah dipakai di halaman lain (boleh dipakai ulang):
- Kuning/oranye "menunggu": `#B8791A`
- Biru "info/selesai": `#2E6DA6`
- Merah "kritis/urgent": `#C0392B`

## Bahasa desain — contoh komponen yang SUDAH ADA di aplikasi ini

Halaman baru harus terasa satu keluarga dengan dua contoh berikut. Ambil pola kartu putih
`rounded-2xl border`, header section dengan label kecil uppercase + judul besar, dan badge status
pill dari kedua contoh ini.

### Contoh 1 — `JadwalAntreanPage.tsx` (tabel antrean, sudut pandang staf pendaftaran)

```tsx
const INK = '#16302B';
const ACCENT = '#2F6F62';
const ACCENT_SOFT = '#EAF1EE';
const MUTED = '#6B7873';
const BORDER = '#E5E9E7';

const mockAntrean = [
  { no: 1, nama: 'Siti Aminah', poli: 'Poli Umum', jam: '08:00', status: 'Sedang Diperiksa' },
  { no: 2, nama: 'Bagas Aditya', poli: 'Poli Umum', jam: '08:30', status: 'Menunggu' },
];

const statusColor: Record<string, string> = {
  'Sedang Diperiksa': ACCENT,
  'Menunggu': '#B8791A',
  'Selesai': '#2E6DA6',
};

export default function JadwalAntreanPage() {
  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }}>
      <p className="text-xs tracking-[0.15em] uppercase font-semibold mb-1" style={{ color: MUTED }}>Daftar Periksa</p>
      <h1 className="text-2xl font-bold mb-6" style={{ color: INK }}>Jadwal & Antrean</h1>

      <div className="bg-white rounded-2xl border overflow-hidden" style={{ borderColor: BORDER }}>
        <div className="px-6 py-4 border-b flex items-center justify-between" style={{ borderColor: BORDER }}>
          <span className="text-sm font-semibold" style={{ color: INK }}>Antrean Hari Ini</span>
          <span className="text-xs px-3 py-1 rounded-full font-semibold" style={{ background: ACCENT_SOFT, color: ACCENT }}>
            {mockAntrean.filter(a => a.status !== 'Selesai').length} aktif
          </span>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr style={{ background: '#F8FAF9' }}>
              {['No', 'Nama Pasien', 'Poli', 'Jam', 'Status'].map(h => (
                <th key={h} className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide" style={{ color: MUTED }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {mockAntrean.map((row, i) => (
              <tr key={i} style={{ borderTop: `1px solid ${BORDER}` }}>
                <td className="px-6 py-4 font-semibold" style={{ color: INK }}>{row.no}</td>
                <td className="px-6 py-4" style={{ color: INK }}>{row.nama}</td>
                <td className="px-6 py-4" style={{ color: MUTED }}>{row.poli}</td>
                <td className="px-6 py-4" style={{ color: MUTED }}>{row.jam}</td>
                <td className="px-6 py-4">
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ color: statusColor[row.status], background: `${statusColor[row.status]}14` }}>
                    {row.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
```

### Contoh 2 — `KonsultasiPage.tsx` (list kartu, sudut pandang dokter)

```tsx
const INK = '#16302B';
const MUTED = '#6B7873';
const BORDER = '#E5E9E7';
const ACCENT = '#2F6F62';

const mockPasien = [
  { id: 1, nama: 'Siti Aminah', nik: '3273010101950001', keluhan: 'Demam dan batuk 3 hari', poli: 'Poli Umum' },
  { id: 2, nama: 'Bagas Aditya', nik: '3171050506880002', keluhan: 'Sakit kepala berulang', poli: 'Poli Umum' },
];

export default function KonsultasiPage() {
  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }}>
      <p className="text-xs tracking-[0.15em] uppercase font-semibold mb-1" style={{ color: MUTED }}>Konsultasi & Tindakan</p>
      <h1 className="text-2xl font-bold mb-6" style={{ color: INK }}>Input Konsultasi</h1>

      <div className="bg-white rounded-2xl border overflow-hidden" style={{ borderColor: BORDER }}>
        <div className="px-6 py-4 border-b" style={{ borderColor: BORDER }}>
          <span className="text-sm font-semibold" style={{ color: INK }}>Pasien Menunggu Konsultasi</span>
        </div>
        <div className="divide-y" style={{ borderColor: BORDER }}>
          {mockPasien.map((p) => (
            <div key={p.id} className="px-6 py-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold" style={{ color: INK }}>{p.nama}</p>
                <p className="text-xs mt-0.5" style={{ color: MUTED }}>NIK: {p.nik} · {p.poli}</p>
                <p className="text-xs mt-1" style={{ color: MUTED }}>Keluhan: {p.keluhan}</p>
              </div>
              <button className="shrink-0 px-4 py-2 rounded-lg text-sm font-semibold text-white" style={{ background: ACCENT }}>
                Mulai Konsultasi
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
```

**Penting:** halaman baru ini **bukan pengganti** kedua contoh di atas — keduanya tetap ada di
aplikasi. "Antrean Masuk" harus terasa beda fungsinya: lebih ke *notifikasi pasien yang baru saja
mendaftar/booking*, bukan tabel antrean umum (`JadwalAntreanPage`) ataupun daftar kerja konsultasi
dokter (`KonsultasiPage`). Kalau desainnya ternyata jadi terlalu mirip salah satu di atas, itu
sinyal untuk menyederhanakan/menonjolkan bedanya (misal: tampilan kartu besar "pasien baru masuk"
dengan animasi/highlight, bukan tabel biasa).

## Data yang perlu ditampilkan

Pasien bisa daftar lewat 2 alur berbeda di app lain dalam sistem ini (untuk konteks saja, kamu
tidak perlu integrasi ke situ — cukup bikin mock data dengan bentuk serupa):

1. Alur publik (pengunjung belum login): pilih poli → pilih klinik → pilih jadwal → isi data diri
   + NIK.
2. Alur pasien yang sudah login: pilih poli → klinik → dokter & jadwal spesifik.

Bentuk data yang masuk akal untuk satu antrean/pendaftaran (silakan sesuaikan/lengkapi sesuai
kebutuhan desain):

```ts
type AntreanMasuk = {
  id: string;
  nomorAntrian: number;
  namaPasien: string;
  poli: string;           // "Poli Umum" | "Poli Gigi" | dst.
  dokterTujuan: string;   // nama dokter, bisa "-" kalau belum ditentukan
  jamJadwal: string;      // "08:00" atau rentang "08:00 - 08:30"
  keluhan: string;
  waktuDaftar: string;    // ISO datetime, kapan form disubmit
  status: 'baru' | 'menunggu' | 'dipanggil' | 'sedang-diperiksa' | 'selesai';
};
```

Buat 5-8 baris mock data yang realistis (nama Indonesia, keluhan umum, jam pagi-siang).

## Yang diharapkan dari desainnya

- Nomor antrian harus **menonjol secara visual** (ini poin utama permintaan) — bukan cuma angka
  kecil di kolom tabel.
- Ada indikasi jelas mana pendaftaran yang **baru masuk** vs yang sudah lama menunggu (misal
  badge "Baru", urutan terbaru di atas, atau highlight warna beda).
- Aksi yang masuk akal untuk dokter dari sini: minimal tombol untuk "Panggil" atau "Mulai
  Periksa" pada antrean yang statusnya masih menunggu.
- Responsive dasar (tetap enak dilihat di layar sempit), tapi prioritas utama desktop karena ini
  aplikasi staf klinik.
- Boleh pakai `useState` untuk interaksi lokal (misal filter status, atau menandai "sudah
  dipanggil"), tapi jangan bikin state management/library tambahan.

## Output yang diharapkan

Satu file lengkap `AntreanMasukPage.tsx` (`export default function AntreanMasukPage()`), siap
ditempel langsung menggantikan isi file placeholder yang sekarang cuma `return null`.
