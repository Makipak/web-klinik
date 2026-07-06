# Panduan Integrasi Frontend — SIM-Klinik

> Dokumen ini untuk tim/kontributor yang sudah punya kode frontend jadi (dari luar repo ini atau dikerjakan terpisah) dan perlu menyesuaikannya ke struktur monorepo SIM-Klinik yang sudah berjalan. Baca juga `CLAUDE.md` (context proyek) dan `SIM-Klinik-Technical-Design.md` (arsitektur & domain model) sebelum mulai.

---

## 1. Kamu kerja di app yang mana?

Monorepo ini punya **3 frontend app terpisah, 1 backend**, semua tenant-scoped lewat NestJS API. Sebelum nyocokin kode, pastikan dulu kode kamu itu masuk ke app yang mana — jangan bikin app/folder baru sendiri.

| App | Path | Tech | Port dev | Aktor/role |
|---|---|---|---|---|
| **public-site** | `apps/public-site` | Next.js 14 (App Router, SSR) | 3000 | Umum (belum login) — direktori klinik, search, onboarding klinik B2B |
| **patient-portal** | `apps/patient-portal` | React SPA (Vite + react-router-dom) | 3002 | Pasien (sudah login) |
| **clinic-console** | `apps/clinic-console` | React SPA (Vite + react-router-dom) | 3003 | Staff klinik: Dokter, Perawat, Administrasi, ClinicAdmin |

Backend: `apps/api` (NestJS, port 3001). Kode frontend **tidak boleh** akses database langsung — semua lewat REST API NestJS.

Kalau kode kamu ternyata "campuran" beberapa role/halaman, pecah dulu sesuai tabel RBAC di `SIM-Klinik-Technical-Design.md` §5 — 1 aktor = 1 app, jangan digabung.

---

## 2. Jangan bikin struktur folder baru — isi yang sudah di-scaffold

Repo ini sudah punya file kosong (0 byte) sebagai placeholder untuk halaman yang belum diimplementasi. **Cari nama file yang paling cocok dulu sebelum bikin file baru.**

### `apps/clinic-console/src/` (paling banyak placeholder-nya, karena sebelumnya skeleton kosong)

```
auth/AuthContext.tsx        # context auth, ikuti pola patient-portal (lihat §3)
auth/RequireAuth.tsx        # guard route
components/Layout.tsx       # shell/nav untuk halaman staff
pages/LoginPage.tsx
pages/DashboardPage.tsx        # BRD §4.6 — KPI, grafik kunjungan/revenue
pages/JadwalAntreanPage.tsx    # Dokter — jadwal & antrean realtime
pages/KonsultasiPage.tsx       # Dokter — input diagnosis, lihat EMR pasien
pages/RekamMedisPage.tsx       # Dokter — RME lengkap per pasien
pages/FarmasiPage.tsx          # Perawat — dispense resep & stok obat
pages/RegistrasiWalkInPage.tsx # Administrasi — registrasi walk-in, booking manual
pages/CheckInPage.tsx          # Administrasi — verifikasi manual BPJS/asuransi saat check-in
pages/KasirPage.tsx            # Administrasi — kasir/billing
pages/MasterTarifPage.tsx      # ClinicAdmin — master tarif konsultasi/tindakan
pages/LanggananPage.tsx        # ClinicAdmin — kelola subscription klinik (paket, billing cycle)
```

### `apps/public-site/`

```
app/partner/page.tsx           # halaman perbandingan paket subscription (B2B onboarding)
app/partner/register/page.tsx  # form daftar klinik baru (profil klinik + BPJS/asuransi diterima)
components/PricingCard.tsx
```

Halaman yang **sudah ada isinya** (jangan ditimpa tanpa koordinasi): `app/page.tsx`, `app/search/page.tsx`, `app/clinics/[slug]/page.tsx`, `app/login/page.tsx`, `app/register/page.tsx`.

### `apps/patient-portal/`

Semua halaman sudah ada (`LoginPage`, `DashboardPage`, `BookingPage`, `RiwayatPage`, `InvoicePage`, `ProfilPage`) — masih **mock data**, belum wired ke API asli. Kalau kerjaan kamu soal wiring API di app ini, edit file yang sudah ada, jangan duplikat.

Kalau nemu kebutuhan halaman yang belum ke-cover di daftar atas, cek dulu ke tim sebelum nambah file/folder baru di luar pola ini.

---

## 3. Konvensi teknis yang harus diikuti

### Auth pattern (SPA apps — patient-portal & clinic-console)

Pola yang sudah dipakai di `apps/patient-portal/src/auth/`:

- `AuthContext.tsx` — React Context + `useAuth()` hook, expose `isAuthenticated`, `login()`, `logout()`
- `RequireAuth.tsx` — wrapper route, redirect ke `/login` kalau belum auth (`react-router-dom` `<Navigate>`)
- `App.tsx` — route publik (`/login`) di luar `RequireAuth`, route lain dibungkus `<RequireAuth><Layout /></RequireAuth>`

**PENTING:** implementasi saat ini di `patient-portal` masih **placeholder in-memory**, belum panggil API asli (ada komentar `TODO` di kode). Kalau kode kamu sudah punya auth beneran (JWT), **jangan simpan access token di `localStorage`** (rawan XSS) — simpan di memory (React state/context), refresh token di httpOnly cookie. Endpoint auth ada di `apps/api/src/auth/` (masih file kosong, belum diimplementasi — koordinasi sama yang pegang backend soal kontrak request/response-nya).

`clinic-console` harus ikut pola yang sama persis (Context + Guard), bukan pola lain (Redux/Zustand/dll) kecuali sudah disepakati tim.

### Panggil API ke backend

- Base URL API **belum ada env var standar** di `.env.example` — kalau butuh, tambahkan sendiri mengikuti pola port yang sudah ada, misal `VITE_API_URL` (untuk Vite apps) / `NEXT_PUBLIC_API_URL` (untuk Next.js), default `http://localhost:3001`.
- Jangan hardcode URL API di komponen.
- Sertakan JWT di header `Authorization: Bearer <token>` begitu auth module backend selesai (`apps/api/src/auth/`).

### Shared types

- Semua app depend ke `@clinic-saas/shared-types` (workspace package, `packages/shared-types/src/index.ts`) — pakai enum/DTO dari situ (`PaymentType`, `ClinicStatus`, `DispenseStatus`, dst), **jangan redefine enum yang sama di app masing-masing**.
- Package ini **manual sync** dengan `apps/api/prisma/schema.prisma` (belum ada codegen). Kalau kode kamu butuh DTO baru yang belum ada di sana, tambahkan ke `packages/shared-types/src/index.ts`, jangan bikin type lokal duplikat kalau bakal dipakai lintas app.

### Routing

- `patient-portal` & `clinic-console`: `react-router-dom` v6, route didefinisikan di `App.tsx` masing-masing.
- `public-site`: Next.js App Router (`app/**/page.tsx`), bukan Pages Router.

### Styling

Belum ada design system/CSS framework yang dipilih tim (halaman existing pakai inline style seadanya). Kalau kode kamu bawa Tailwind/styled-components/dll, **konfirmasi dulu ke tim** sebelum instal — biar nggak ada 3 pendekatan styling berbeda di 3 app.

### Naming

- Komponen & halaman: PascalCase (`BookingPage.tsx`, `Layout.tsx`).
- Folder fitur: lowercase (`auth/`, `pages/`, `components/`).
- Ikuti pola nama file yang sudah di-scaffold di §2 — jangan improvisasi nama baru untuk halaman yang sudah punya placeholder-nya.

---

## 4. Checklist sebelum kirim kode buat direview

- [ ] Kode ditaruh di app yang benar (§1), sesuai role/aktor yang dilayani.
- [ ] Nama file/folder cocok dengan placeholder yang sudah di-scaffold (§2), bukan bikin struktur baru.
- [ ] Auth pakai pola `AuthContext` + `RequireAuth` yang sudah ada (§3), bukan library state management lain.
- [ ] Tidak ada token disimpan di `localStorage`.
- [ ] Tidak ada URL API yang di-hardcode.
- [ ] Enum/DTO dari `@clinic-saas/shared-types`, bukan didefinisikan ulang.
- [ ] Kalau bawa dependency baru (styling lib, state management, dll) — sudah dikonfirmasi ke tim dulu.
- [ ] Route/halaman sudah dicek terhadap tabel RBAC di `SIM-Klinik-Technical-Design.md` §5 (siapa yang boleh akses apa).

---

*Dokumen ini tentang integrasi/struktur, bukan tentang requirement bisnis — untuk itu baca BRD & technical design doc.*
