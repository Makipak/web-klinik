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

- Monorepo scaffold jadi: `apps/api` (NestJS + Prisma schema lengkap ~20 model, cuma `/health` endpoint), `apps/public-site`, `apps/patient-portal`, `apps/clinic-console`, `packages/shared-types`.
- **Sudah ada UI (mock data, belum wired ke API):**
  - `public-site`: `/`, `/search`, `/clinics/[slug]`, `/login`, `/register` (aktor "Umum")
  - `patient-portal`: `/login`, `/dashboard`, `/booking`, `/riwayat`, `/invoice`, `/profil`, di-guard `RequireAuth` (aktor "Pasien"). Auth cuma `AuthContext` in-memory, belum ada JWT beneran.
  - `clinic-console`: masih skeleton kosong (belum ada screen staff).
- Dev environment: `docker-compose.yml` (Postgres 16 + Redis), `.env.example` di root.

## Gotcha yang sudah ditemukan (jangan ulangi)

- **Prisma CLI tidak baca `.env` di root monorepo** kalau command dijalankan dengan cwd di `apps/api` (misal via `pnpm --filter api ...`). Sudah di-fix: script `prisma:*` di `apps/api/package.json` di-wrap `dotenv-cli` (`dotenv -e ../../.env -- prisma ...`), dan `ConfigModule.forRoot` di `app.module.ts` pakai `envFilePath: ['../../.env', '.env']`. Kalau nambah script baru yang butuh env, ikuti pola yang sama.
- User dev di 2 mesin (PC Windows + laptop Pop OS). Keputusan: **selalu pakai Postgres via Docker, bukan native**, di kedua mesin, supaya port 5432 dan `.env` konsisten (lihat `docker-compose.yml`). Kalau ada Postgres native yang auto-start bentrok port 5432:
  - Pop OS: `sudo systemctl disable --now postgresql`
  - Windows: kalau ada instalasi native (mis. service `postgresql-x64-18` dari installer EnterpriseDB) — `Set-Service -Name "postgresql-x64-18" -StartupType Manual` lalu `Stop-Service -Name "postgresql-x64-18" -Force` (PowerShell as Administrator). Sudah dilakukan di PC ini 2026-07-07.
  - Gejala kalau ini kejadian lagi: `pnpm db:migrate`/`db:generate` gagal dengan `P1000: Authentication failed` walau kredensial di `.env` sudah benar — cek `netstat -ano | findstr :5432` (Windows) atau `sudo lsof -i :5432` (Linux); kalau ada 2 proses listening di port yang sama, itu tandanya bentrok native vs Docker.

## Belum dikerjakan (prioritas berikutnya)

- [ ] Auth module NestJS (JWT + refresh token) — prasyarat sebelum UI yang sudah ada bisa di-wire ke API asli
- [ ] RLS policy SQL (schema ada, policy belum ditulis — lihat catatan di `schema.prisma`)
- [ ] Feature modules: Patients, Visits, Transactions, Pharmacy, Billing, Dashboard, Subscription
- [ ] Screen staff di `clinic-console` (jadwal & antrean, RME, farmasi, kasir, master tarif, dashboard BRD §4.6)
- [ ] Scheduling dokter (slot, konflik jadwal, cuti)
- [ ] WebSocket gateway antrean real-time
- [ ] Integrasi payment gateway (Midtrans/Xendit) & BPJS VClaim/SatuSehat

## Open questions ke stakeholder (belum ada jawaban)

Lihat technical design doc §8 — termasuk soal "tabel dinamis", pemisahan role ClinicAdmin vs Administrasi, batas akses data klinis untuk pasien, grace period subscription expired.

## Cara jalanin dev environment

Lihat `README.md` — ringkas: `pnpm install` → `cp .env.example .env` → `docker compose up -d` → `pnpm db:generate && pnpm db:migrate` → `pnpm dev`.
