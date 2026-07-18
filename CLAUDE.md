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

- Monorepo scaffold jadi: `apps/api` (NestJS + Prisma schema lengkap ~30 model), `apps/public-site`, `apps/patient-portal`, `apps/clinic-console`, `packages/shared-types`.
- **Auth module NestJS sudah jadi** (`apps/api/src/auth`) — bukan lagi TODO:
  - `POST /auth/register` (pasien saja, `userType: PATIENT`) sekarang berperilaku **account-claim, bukan selalu create baru**: cari `User` by `phone` dulu — kalau belum ada, bikin `User`+`PatientProfile` seperti sebelumnya; kalau sudah ada dan belum punya `passwordHash` (artinya dia guest/walk-in dari `POST /patients/guest`), isi `email`+`passwordHash` ke `User` yang sama (klaim akun) TANPA menimpa `fullName`/`dateOfBirth` yang sudah ada; kalau sudah ada dan sudah punya password → `ConflictException`. `POST /auth/login`, `POST /auth/refresh`, `GET /auth/me` tidak berubah.
  - Access & refresh token JWT dipisah lewat klaim `type` (`access`/`refresh`) — tidak saling bisa dipertukarkan. Refresh token dikirim eksplisit di body (`RefreshTokenDto`), **bukan cookie**.
  - `RolesGuard` + `@Roles()` sudah ada untuk RBAC staff — sekarang sudah dipakai (lihat `PATCH /clinics/me` di bawah), bukan lagi sekadar didefinisikan.
  - Password di-hash bcrypt. Password hash tidak pernah ikut ke response manapun.
- **`User.email`/`User.passwordHash` sekarang nullable** (migration `20260716044703_nullable_user_credentials`) — pasien boleh ada tanpa akun sama sekali (guest booking / walk-in), identitasnya cukup `phone`. Staff tetap WAJIB email+password, ditegakkan lewat CHECK constraint `staff_must_have_credentials` yang ditambahkan manual di migration.sql (Prisma schema sendiri tidak bisa menyatakan constraint kondisional begini — kalau nanti generate migration baru dari `schema.prisma`, constraint ini tidak otomatis ikut, harus ditambah manual lagi tiap kali `User` di-`ALTER` lewat migration baru yang menyentuh tabel ini).
- **`POST /patients/guest` baru** (`apps/api/src/patients`, sebelumnya file stub 0-byte) — publik, tanpa password, tanpa NIK. Body: `fullName`, `phone`, `dateOfBirth`, `gender?`. Find-or-create by `phone`: kalau nomor itu sudah ada, kembalikan identitas yang ada apa adanya (tidak diubah — mencegah orang lain menimpa data pasien lama hanya bermodal tahu nomornya); kalau belum, bikin `User` (`email`/`passwordHash` null) + `PatientProfile` baru. Sudah dipanggil dari `public-site` `/pasien` (lihat di bawah); `clinic-console` `RegistrasiWalkInPage` juga sudah wired ke endpoint yang sama.
- **Modul `clinics` baru** (`apps/api/src/clinics`, sebelumnya 5 file stub 0-byte) — B2B onboarding klinik:
  - `POST /clinics/register` — publik, tanpa auth. Bikin `Clinic` + `User`(email/phone/passwordHash) + `StaffProfile`(role `CLINIC_ADMIN`, `fullName`) dalam satu nested-create Prisma (atomic). Cek konflik email/phone dulu sebelum nulis, slug di-generate dari nama klinik + suffix random. **Sengaja belum bikin `ClinicSubscription`** (belum ada seed `SubscriptionPlan`, step "Pilih Paket" di form masih kosmetik) dan belum ada BPJS/poli/dokter awal (form tidak mengumpulkan itu).
  - `GET /clinics/me` (staf manapun, `tenantId` dari JWT) & `PATCH /clinics/me` (khusus `CLINIC_ADMIN` — **pemakaian pertama `RolesGuard`/`@Roles()` di codebase ini**, sebelumnya cuma didefinisikan tapi tidak dipakai).
  - `StaffProfile.fullName` (nullable) ditambahkan lewat migration `20260716131447_staff_fullname` — sebelumnya staff tidak punya field nama sama sekali (`clinic-console` cuma pakai potongan email sebagai display name).
- **Frontend sudah wired ke API asli (bukan mock lagi) untuk alur pasien & registrasi klinik:**
  - `public-site`: `/`, `/search`, `/clinics/[slug]`, `/register` (aktor "Umum"), `/tentang`, `/pasien` (alur 3-step: cari dokter → jadwal → data diri — **NIK sudah dihapus dari step data diri**, cukup nama+tanggal lahir+HP, submit manggil `POST /patients/guest` beneran; NIK baru diminta staf saat check-in, lihat kebijakan di `SIM-Klinik-Technical-Design.md` §3.1), `/partner` (marketing + harga), `/partner/register` (form Daftar Klinik 3-step: data faskes → pilih paket → konfirmasi — step 1 sekarang juga minta password, submit manggil `POST /clinics/register` beneran, layar sukses kasih link login ke `clinic-console`). `/register` & `/pasien` & `/partner/register` semua sudah panggil API sungguhan. **Tidak ada halaman `/login` di public-site** — tombol "Masuk" di Navbar/Footer/CTA semua langsung `<a href>` eksternal ke `patient-portal` (`${NEXT_PUBLIC_PATIENT_PORTAL_URL}/login`), supaya user cuma isi kredensial sekali di app yang benar-benar simpan sesinya (lihat `apps/public-site/lib/api.ts` untuk helper fetch + parsing error, dipakai juga oleh `/pasien` & `/partner/register`).
  - `patient-portal`: `/login` sudah panggil `POST /auth/login` beneran lewat `AuthContext` (`apps/patient-portal/src/auth/AuthContext.tsx`). Access token **disimpan di memory React saja** (bukan localStorage, sengaja — hindari XSS), jadi refresh browser = logout, belum ada silent-refresh pakai refresh token. `/dashboard`, `/booking`, `/riwayat`, `/invoice`, `/profil` sudah di-restyle sesuai desain (kartu, badge status, token warna dari `theme.ts`) tapi datanya masih dummy/belum wired ke API, di-guard `RequireAuth`. App ini **tidak pakai Tailwind** (beda dari `public-site`/`clinic-console`) — semua styling inline `style={{...}}` pakai token dari `apps/patient-portal/src/theme.ts` (`INK`/`ACCENT`/`ACCENT_SOFT`/`MUTED`/`BORDER`/`FONT_DISPLAY`/`FONT_BODY`), ikuti pola ini kalau nambah halaman baru di app ini, jangan tiba-tiba pakai className Tailwind (gak akan ke-style).
  - Styling `patient-portal` (Navbar di `Layout.tsx`, `LoginPage.tsx`) sudah disamakan brand-nya dengan `public-site` lewat `apps/patient-portal/src/theme.ts`.
  - `clinic-console`: Layout+Sidebar staff dan 11 halaman (Dashboard, Registrasi Walk-In, Check-In, Jadwal & Antrean, Rekam Medis, Konsultasi, Master Tarif, Farmasi, Kasir, Langganan, **Profil Klinik**). Yang sudah wired ke API asli: **Registrasi Walk-In** (`POST /patients/guest`) dan **Profil Klinik** (`GET`/`PATCH /clinics/me` — halaman baru, tombol Edit cuma muncul buat role `CLINIC_ADMIN`, ditegakkan juga di server lewat `RolesGuard`). Sisanya (9 halaman) masih data dummy + komentar `TODO: wire ke <endpoint>`. Auth staff (`AuthContext`/`RequireAuth`) sudah ada, terpisah dari `patient-portal`.
- **Belum ada SSO/shared session lintas 3 app** — tiap app auth independen. Ini bukan bug, tapi keputusan sementara karena detail auth flow lintas-app memang belum final (lihat technical design doc §8). Opsi yang sudah didiskusikan tapi belum diimplementasikan: (a) shared cookie session — di localhost cookie otomatis lintas port karena cookie tidak dibatasi port, cuma di production butuh domain sama (`*.simklinik.id`); (b) token hand-off lewat one-time code di redirect URL. Contoh nyata keputusan (b) yang BELUM diambil: setelah `/partner/register` sukses, user diarahkan manual ke `clinic-console/login` (bukan auto-login lintas app).
- Dev environment: `docker-compose.yml` (Postgres 16 + Redis), `.env.example` + `.env` di root — sekarang juga berisi `NEXT_PUBLIC_API_URL`, `VITE_API_URL`, `NEXT_PUBLIC_PATIENT_PORTAL_URL`, `NEXT_PUBLIC_CLINIC_CONSOLE_URL` buat frontend manggil backend & saling redirect antar app. `pnpm db:seed` (`apps/api/prisma/seed.ts`) bikin 1 klinik contoh + 4 akun staff (CLINIC_ADMIN/DOCTOR/NURSE/ADMIN) + 1 akun pasien, semua password `password123` — idempotent, aman dijalankan berkali-kali.

## Gotcha yang sudah ditemukan (jangan ulangi)

- **Prisma CLI tidak baca `.env` di root monorepo** kalau command dijalankan dengan cwd di `apps/api` (misal via `pnpm --filter api ...`). Sudah di-fix: script `prisma:*` di `apps/api/package.json` di-wrap `dotenv-cli` (`dotenv -e ../../.env -- prisma ...`), dan `ConfigModule.forRoot` di `app.module.ts` pakai `envFilePath: ['../../.env', '.env']`. Kalau nambah script baru yang butuh env, ikuti pola yang sama.
- User dev di 2 mesin (PC Windows + laptop Pop OS). Keputusan: **selalu pakai Postgres via Docker, bukan native**, di kedua mesin, supaya port 5432 dan `.env` konsisten (lihat `docker-compose.yml`). Kalau ada Postgres native yang auto-start bentrok port 5432:
  - Pop OS: `sudo systemctl disable --now postgresql`
  - Windows: kalau ada instalasi native (mis. service `postgresql-x64-18` dari installer EnterpriseDB) — `Set-Service -Name "postgresql-x64-18" -StartupType Manual` lalu `Stop-Service -Name "postgresql-x64-18" -Force` (PowerShell as Administrator). Sudah dilakukan di PC ini 2026-07-07.
  - Gejala kalau ini kejadian lagi: `pnpm db:migrate`/`db:generate` gagal dengan `P1000: Authentication failed` walau kredensial di `.env` sudah benar — cek `netstat -ano | findstr :5432` (Windows) atau `sudo lsof -i :5432` (Linux); kalau ada 2 proses listening di port yang sama, itu tandanya bentrok native vs Docker.
  - **Sudah kejadian lagi di Pop OS 2026-07-07** — `postgresql@18-main.service` auto-start lagi (kemungkinan abis reboot) dan grab port 5432 sebelum Docker, jadi container `clinic-saas-postgres` tetap "Up" tapi port-nya nggak ke-bind ke host (`docker port` kosong). Fix: `sudo systemctl disable --now postgresql` lalu `docker compose restart postgres` (container perlu di-restart manual biar re-bind port, gak otomatis).
- **`clinic-console` gagal start (`pnpm dev`) — `"@tailwindcss/vite" resolved to an ESM file. ESM file cannot be loaded by require`.** Sebabnya: Tailwind v4 (`@tailwindcss/vite`) ESM-only, tapi Vite 5 default load `vite.config.ts` lewat CJS `require()`. Fix: rename config jadi `vite.config.mts` (paksa native ESM) + update `tsconfig.node.json` `include` ikut ganti ke `.mts`. App lain (`patient-portal`) gak kena karena gak pakai `@tailwindcss/vite`.
- **Jangan hapus folder `.next` (atau cache build app manapun) sementara dev server app itu masih jalan** — bikin proses yang lagi jalan corrupt state-nya (`TypeError: Cannot read properties of undefined (reading 'clientModules')`, root route jadi 500). Kalau perlu clear cache, matikan dulu proses dev-nya, baru hapus, baru start ulang.
- **`prisma migrate dev` gagal dengan `Error: ... environment is non-interactive` di shell tanpa TTY** (misal dijalankan lewat agent/CI, bukan terminal interaktif biasa) — `migrate dev` memang didesain wajib interaktif, `--name`/`--create-only` tidak menghindarkan itu. Workaround: generate SQL diff dulu (`prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --script`), bikin manual folder `prisma/migrations/<timestamp>_<nama>/migration.sql` isi SQL itu, lalu apply dengan `prisma migrate deploy` (non-interactive-safe). Di terminal interaktif biasa (dev sehari-hari di Pop OS/Windows), `pnpm db:migrate` tetap jalan normal tanpa masalah ini.
- **Lupa hentikan dev server (`nest start --watch`/`next dev`/`vite`) di akhir sesi bikin proses menumpuk** dan port berikutnya EADDRINUSE atau nyasar ke port fallback (`next`/`vite` auto pindah port kalau yang default kepakai, jadi kelihatan "jalan" tapi sebenarnya server lama yang stale, bukan kode terbaru). Kalau curiga begini: `lsof -i :<port> -sTCP:LISTEN`, cocokkan PID-nya masih proses lama atau bukan, matikan dengan `kill -TERM <pid>` (bukan cuma `pkill -f "next dev"` — pola itu kadang tidak match semua child process).

## Belum dikerjakan (prioritas berikutnya)

- [ ] SSO / shared session lintas 3 app (lihat opsi di bagian Status di atas) — biar user gak berasa "loncat app" walau tetap login sekali. Termasuk auto-login setelah `/partner/register` sukses (sekarang masih arahkan manual ke halaman login `clinic-console`)
- [ ] Wire sisa halaman ke API asli: `patient-portal` (`/booking`, `/riwayat`, `/invoice`, `/profil`), `clinic-console` (9 dari 11 halaman staff — semua kecuali `RegistrasiWalkInPage` & `Profil Klinik` yang sudah wired) — semuanya sudah punya UI lengkap, tinggal sambung ke endpoint backend yang belum ada (butuh modul Visit dkk di bawah lebih dulu untuk sebagian besar)
- [ ] `ClinicSubscription` sungguhan — `POST /clinics/register` sekarang cuma bikin `Clinic`+`User`+`StaffProfile`, belum ada row `ClinicSubscription`. Perlu seed `SubscriptionPlan`/`PlanPricing` dulu (belum ada sama sekali) + alur billing, baru step "Pilih Paket" di `/partner/register` bisa jadi nyata (sekarang kosmetik)
- [ ] BPJS/asuransi & poli/dokter awal saat registrasi klinik — form `/partner/register` tidak mengumpulkan ini, `Clinic` juga belum ada field/model buat itu (`ClinicInsuranceProvider` yang disebut di technical design doc belum diimplementasikan)
- [ ] Modul Blog Klinik — ada desain lengkap di prototype (`klinik/src/routes/klinik/BlogClinic.tsx`, CRUD admin blog) tapi belum diimplementasikan sama sekali karena backend-nya (`/blog-posts`, `/blog-categories`) belum ada. Perlu keputusan dulu: blog itu konten per-klinik atau platform-level, dan siapa yang boleh kelola (`ClinicAdmin` per klinik, atau admin SIM-Klinik saja)
- [ ] RLS policy SQL (schema ada, policy belum ditulis — lihat catatan di `schema.prisma`)
- [ ] Feature modules: Visits, Transactions, Pharmacy, Billing, Dashboard, Subscription (Patients & Clinics sudah mulai — lihat Status di atas — tapi Patients belum ada endpoint update/read profile pasien)
- [ ] Verifikasi kepemilikan nomor HP (OTP WhatsApp) untuk `POST /patients/guest` & klaim akun — provider belum dipilih (Twilio/Fonnte/dll, keputusan biaya & vendor). Sampai ini ada, siapa pun yang tahu nomor HP orang lain bisa "menjadi" pasien itu di `/patients/guest` (walau tidak bisa mengubah data yang sudah ada) atau meng-klaim akunnya lewat `/auth/register` — celah yang disengaja untuk MVP, sama semangatnya dengan verifikasi BPJS manual yang belum otomatis
- [ ] Endpoint staf untuk mengisi/verifikasi NIK saat check-in (bergantung pada modul Visit di atas)
- [ ] Scheduling dokter (slot, konflik jadwal, cuti)
- [ ] WebSocket gateway antrean real-time
- [ ] Integrasi payment gateway (Midtrans/Xendit) & BPJS VClaim/SatuSehat

## Open questions ke stakeholder (belum ada jawaban)

Lihat technical design doc §8 — termasuk soal "tabel dinamis", pemisahan role ClinicAdmin vs Administrasi, batas akses data klinis untuk pasien, grace period subscription expired.

## Cara jalanin dev environment

Lihat `README.md` — ringkas: `pnpm install` → `cp .env.example .env` → `docker compose up -d` → `pnpm db:generate && pnpm db:migrate` → `pnpm db:seed` (opsional, biar ada akun staf/pasien buat coba login) → `pnpm dev`.
