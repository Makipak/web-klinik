# SIM-Klinik — Project Context untuk Claude Code

## Apa proyek ini

SIM-Klinik: SaaS multi-tenant manajemen klinik (B2B2C — SaaS untuk klinik + direktori/marketplace publik untuk pasien, model bisnis mirip klinikpintar.id). Dokumen lengkap:

- `SIM-Klinik-Technical-Design.md` — arsitektur, keputusan desain, domain model, RBAC, trade-off. **Baca ini dulu sebelum kerja apa pun.**
- `BRD_SIMKlinik.pdf` — requirement bisnis asli (v1.0, 2 Juli 2026)

## Tech stack

- Frontend: Next.js (`apps/public-site`, SSR/SEO), React SPA + Vite (`apps/patient-portal`, `apps/clinic-console`)
- Backend: NestJS (`apps/api`)
- DB: PostgreSQL + Prisma, RLS untuk tenant isolation
- Realtime: Socket.io (antrean)
- Background job: BullMQ + Redis
- Monorepo: pnpm workspace + Turborepo

## Keputusan arsitektur penting (jangan diubah tanpa alasan kuat)

1. **Multi-tenant sejak awal**, bukan pilot 1 klinik — dikonfirmasi user meski BRD sendiri tidak eksplisit menyebut SaaS (BRD fokus di level operasional per-klinik, keputusan SaaS ada di level bisnis terpisah).
2. **Row-level tenancy + PostgreSQL RLS** sebagai defense-in-depth — kode aplikasi tetap WAJIB filter `tenantId` eksplisit di setiap query, RLS bukan pengganti itu.
3. **Identitas pasien global** (1 akun lintas klinik), tapi **staff & rekam medis tetap tenant-scoped**. Nomor RM per klinik, bukan global.
4. **Booking poli-first**: pasien pilih poli/spesialisasi dulu, baru klinik yang tersedia.
5. **Harga di modul transaksi WAJIB di-snapshot/freeze** ke `VisitTransaction.price` saat input, bukan referensi live ke `ConsultationType`/`ProcedureType` — supaya perubahan tarif nanti nggak mengubah transaksi lama (acceptance criteria BRD).
6. **3 frontend app terpisah, 1 backend**, dalam monorepo agar shared-types (`packages/shared-types`) selalu sinkron tanpa publish step.

## Status saat ini

- Monorepo scaffold jadi: `apps/api` (NestJS + Prisma schema lengkap ~20 model), `apps/public-site`, `apps/patient-portal`, `apps/clinic-console`, `packages/shared-types`.
- **Auth module NestJS sudah jadi** (`apps/api/src/auth`) — bukan lagi TODO:
  - `POST /auth/register` (pasien saja, `userType: PATIENT`, bikin `User` + `PatientProfile` sekaligus), `POST /auth/login`, `POST /auth/refresh`, `GET /auth/me`.
  - Access & refresh token JWT dipisah lewat klaim `type` (`access`/`refresh`) — tidak saling bisa dipertukarkan. Refresh token dikirim eksplisit di body (`RefreshTokenDto`), **bukan cookie**.
  - `RolesGuard` + `@Roles()` sudah ada untuk RBAC staff (dipakai nanti di modul lain), belum ada endpoint yang pakai karena belum ada flow staff.
  - Password di-hash bcrypt. Password hash tidak pernah ikut ke response manapun.
- **Frontend sudah wired ke API asli (bukan mock lagi) untuk alur pasien:**
  - `public-site`: `/`, `/search`, `/clinics/[slug]`, `/register` (aktor "Umum"), `/tentang`, `/pasien` (alur pendaftaran pasien 4-step: poli → klinik → jadwal → data diri, termasuk parsing NIK), `/pasien/cari-dokter` (cari dokter by nama/jadwal, hand-off ke `/pasien` lewat query param — Next App Router tidak punya padanan `router state` React Router), `/partner` (marketing + harga), `/partner/register` (form Daftar Klinik 3-step: data faskes → pilih paket → konfirmasi). `/register` sudah panggil `POST /auth/register` beneran; sisanya (pendaftaran pasien, daftar klinik) masih UI-only dengan `TODO: kirim ke API` (belum ada endpoint publik untuk itu). **Tidak ada halaman `/login` di public-site** — tombol "Masuk" di Navbar/Footer/CTA semua langsung `<a href>` eksternal ke `patient-portal` (`${NEXT_PUBLIC_PATIENT_PORTAL_URL}/login`), supaya user cuma isi kredensial sekali di app yang benar-benar simpan sesinya (lihat `apps/public-site/lib/api.ts` untuk helper fetch + parsing error).
  - `patient-portal`: `/login` sudah panggil `POST /auth/login` beneran lewat `AuthContext` (`apps/patient-portal/src/auth/AuthContext.tsx`). Access token **disimpan di memory React saja** (bukan localStorage, sengaja — hindari XSS), jadi refresh browser = logout, belum ada silent-refresh pakai refresh token. `/dashboard`, `/booking`, `/riwayat`, `/invoice`, `/profil` sudah di-restyle sesuai desain (kartu, badge status, token warna dari `theme.ts`) tapi datanya masih dummy/belum wired ke API, di-guard `RequireAuth`. App ini **tidak pakai Tailwind** (beda dari `public-site`/`clinic-console`) — semua styling inline `style={{...}}` pakai token dari `apps/patient-portal/src/theme.ts` (`INK`/`ACCENT`/`ACCENT_SOFT`/`MUTED`/`BORDER`/`FONT_DISPLAY`/`FONT_BODY`), ikuti pola ini kalau nambah halaman baru di app ini, jangan tiba-tiba pakai className Tailwind (gak akan ke-style).
  - Styling `patient-portal` (Navbar di `Layout.tsx`, `LoginPage.tsx`) sudah disamakan brand-nya dengan `public-site` lewat `apps/patient-portal/src/theme.ts`.
  - `clinic-console`: sudah ada Layout+Sidebar staff dan 10 halaman (Dashboard, Registrasi Walk-In, Check-In, Jadwal & Antrean, Rekam Medis, Konsultasi, Master Tarif, Farmasi, Kasir, Langganan) dengan data dummy + komentar `TODO: wire ke <endpoint>` di tiap halaman — dikerjakan tim frontend (commit `616614b`). Auth staff (`AuthContext`/`RequireAuth`) juga sudah ada di app ini, terpisah dari `patient-portal`. Belum wired ke API asli manapun.
- **Belum ada SSO/shared session lintas 3 app** — tiap app auth independen. Ini bukan bug, tapi keputusan sementara karena detail auth flow lintas-app memang belum final (lihat technical design doc §8). Opsi yang sudah didiskusikan tapi belum diimplementasikan: (a) shared cookie session — di localhost cookie otomatis lintas port karena cookie tidak dibatasi port, cuma di production butuh domain sama (`*.simklinik.id`); (b) token hand-off lewat one-time code di redirect URL.
- Dev environment: `docker-compose.yml` (Postgres 16 + Redis), `.env.example` + `.env` di root — sekarang juga berisi `NEXT_PUBLIC_API_URL`, `VITE_API_URL`, `NEXT_PUBLIC_PATIENT_PORTAL_URL` buat frontend manggil backend & saling redirect antar app.

## Gotcha yang sudah ditemukan (jangan ulangi)

- **Prisma CLI tidak baca `.env` di root monorepo** kalau command dijalankan dengan cwd di `apps/api` (misal via `pnpm --filter api ...`). Sudah di-fix: script `prisma:*` di `apps/api/package.json` di-wrap `dotenv-cli` (`dotenv -e ../../.env -- prisma ...`), dan `ConfigModule.forRoot` di `app.module.ts` pakai `envFilePath: ['../../.env', '.env']`. Kalau nambah script baru yang butuh env, ikuti pola yang sama.
- User dev di 2 mesin (PC Windows + laptop Pop OS). Keputusan: **selalu pakai Postgres via Docker, bukan native**, di kedua mesin, supaya port 5432 dan `.env` konsisten (lihat `docker-compose.yml`). Kalau ada Postgres native yang auto-start bentrok port 5432:
  - Pop OS: `sudo systemctl disable --now postgresql`
  - Windows: kalau ada instalasi native (mis. service `postgresql-x64-18` dari installer EnterpriseDB) — `Set-Service -Name "postgresql-x64-18" -StartupType Manual` lalu `Stop-Service -Name "postgresql-x64-18" -Force` (PowerShell as Administrator). Sudah dilakukan di PC ini 2026-07-07.
  - Gejala kalau ini kejadian lagi: `pnpm db:migrate`/`db:generate` gagal dengan `P1000: Authentication failed` walau kredensial di `.env` sudah benar — cek `netstat -ano | findstr :5432` (Windows) atau `sudo lsof -i :5432` (Linux); kalau ada 2 proses listening di port yang sama, itu tandanya bentrok native vs Docker.
  - **Sudah kejadian lagi di Pop OS 2026-07-07** — `postgresql@18-main.service` auto-start lagi (kemungkinan abis reboot) dan grab port 5432 sebelum Docker, jadi container `clinic-saas-postgres` tetap "Up" tapi port-nya nggak ke-bind ke host (`docker port` kosong). Fix: `sudo systemctl disable --now postgresql` lalu `docker compose restart postgres` (container perlu di-restart manual biar re-bind port, gak otomatis).
- **`clinic-console` gagal start (`pnpm dev`) — `"@tailwindcss/vite" resolved to an ESM file. ESM file cannot be loaded by require`.** Sebabnya: Tailwind v4 (`@tailwindcss/vite`) ESM-only, tapi Vite 5 default load `vite.config.ts` lewat CJS `require()`. Fix: rename config jadi `vite.config.mts` (paksa native ESM) + update `tsconfig.node.json` `include` ikut ganti ke `.mts`. App lain (`patient-portal`) gak kena karena gak pakai `@tailwindcss/vite`.
- **Jangan hapus folder `.next` (atau cache build app manapun) sementara dev server app itu masih jalan** — bikin proses yang lagi jalan corrupt state-nya (`TypeError: Cannot read properties of undefined (reading 'clientModules')`, root route jadi 500). Kalau perlu clear cache, matikan dulu proses dev-nya, baru hapus, baru start ulang.

## Belum dikerjakan (prioritas berikutnya)

- [ ] SSO / shared session lintas 3 app (lihat opsi di bagian Status di atas) — biar user gak berasa "loncat app" walau tetap login sekali
- [ ] Wire sisa halaman ke API asli: `patient-portal` (`/booking`, `/riwayat`, `/invoice`, `/profil`), `clinic-console` (semua 10 halaman staff), `public-site` (`/pasien`, `/partner/register`) — semuanya sudah punya UI lengkap, tinggal sambung ke endpoint backend yang belum ada
- [ ] Modul Blog Klinik — ada desain lengkap di prototype (`klinik/src/routes/klinik/BlogClinic.tsx`, CRUD admin blog) tapi belum diimplementasikan sama sekali karena backend-nya (`/blog-posts`, `/blog-categories`) belum ada. Perlu keputusan dulu: blog itu konten per-klinik atau platform-level, dan siapa yang boleh kelola (`ClinicAdmin` per klinik, atau admin SIM-Klinik saja)
- [ ] RLS policy SQL (schema ada, policy belum ditulis — lihat catatan di `schema.prisma`)
- [ ] Feature modules: Patients, Visits, Transactions, Pharmacy, Billing, Dashboard, Subscription
- [ ] Scheduling dokter (slot, konflik jadwal, cuti)
- [ ] WebSocket gateway antrean real-time
- [ ] Integrasi payment gateway (Midtrans/Xendit) & BPJS VClaim/SatuSehat

## Open questions ke stakeholder (belum ada jawaban)

Lihat technical design doc §8 — termasuk soal "tabel dinamis", pemisahan role ClinicAdmin vs Administrasi, batas akses data klinis untuk pasien, grace period subscription expired.

## Cara jalanin dev environment

Lihat `README.md` — ringkas: `pnpm install` → `cp .env.example .env` → `docker compose up -d` → `pnpm db:generate && pnpm db:migrate` → `pnpm dev`.
