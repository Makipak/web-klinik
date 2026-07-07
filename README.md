# SIM-Klinik — Monorepo

Scaffold awal untuk SIM-Klinik (SaaS multi-tenant manajemen klinik). Detail arsitektur & keputusan desain ada di [`SIM-Klinik-Technical-Design.md`](./SIM-Klinik-Technical-Design.md), requirement bisnis di [`BRD_SIMKlinik.pdf`](./BRD_SIMKlinik.pdf).

## Struktur

```
clinic-saas/
├── apps/
│   ├── public-site/       # Next.js — direktori publik, SEO, entry point "poli-first"
│   ├── patient-portal/    # React SPA (Vite) — booking, riwayat, invoice pasien
│   ├── clinic-console/    # React SPA (Vite) — dashboard staff klinik
│   └── api/                # NestJS — backend tunggal + Prisma
├── packages/
│   └── shared-types/       # Enum & DTO dipakai lintas app
├── docker-compose.yml       # Postgres 16 + Redis untuk dev
└── turbo.json
```

Status: skeleton + Prisma schema (semua model dari technical design doc sudah ada di `apps/api/prisma/schema.prisma`). UI untuk aktor **Umum** & **Pasien** sudah ada (routing + mock data, belum wired ke API asli) — lihat bagian "Screen yang sudah dibuat" di bawah. UI untuk staff klinik (`clinic-console`) masih skeleton kosong.

## Screen yang sudah dibuat (Umum & Pasien)

Sesuai RBAC di tech design doc §5 — dua aktor ini yang sudah punya halaman:

**`apps/public-site`** (aktor "Umum", belum login):
- `/` — landing, search poli-first
- `/search?q=` — hasil pencarian, daftar klinik tersedia
- `/clinics/[slug]` — detail klinik: info, layanan & harga, daftar dokter
- `/login`, `/register`

**`apps/patient-portal`** (aktor "Pasien", route di-guard `RequireAuth` — redirect ke `/login` kalau belum "login"):
- `/login`
- `/dashboard` — ringkasan booking mendatang
- `/booking` — alur 3 step: pilih poli → klinik → dokter & jadwal
- `/riwayat` — riwayat kunjungan (ringkasan terbatas, bukan detail RME — lihat Open Question §8)
- `/invoice` — daftar invoice & status pembayaran
- `/profil` — data profil pasien

**Catatan penting:** semua halaman ini masih pakai **data dummy (mock array)** di dalam komponen, dan auth di `patient-portal` cuma `AuthContext` in-memory (state React biasa, `login()` belum panggil API apa pun — asal isi email/password langsung dianggap berhasil). Belum ada validasi, belum ada JWT beneran. Lihat komentar `TODO` di tiap file page untuk endpoint API yang perlu dibuat nanti (butuh Auth module + feature modules di `apps/api` dulu).

## Setup pertama kali

Prasyarat: Node.js >= 20, pnpm >= 9, Docker + Docker Compose.

> **Pop OS / Linux native Postgres:** kalau sebelumnya sudah install Postgres native, install Docker juga (`sudo apt install docker.io docker-compose-plugin`, lalu `sudo usermod -aG docker $USER` dan re-login) supaya versi Postgres & extension konsisten dengan mesin lain. Setelah Docker jalan, Postgres native lokal bisa di-stop biar nggak bentrok port 5432 (`sudo systemctl stop postgresql@<versi>-main` — cek nama service persis lewat `pg_lsclusters`, karena `postgresql.service` biasa cuma meta-unit), atau ganti port native-nya kalau mau tetap dipakai untuk keperluan lain.

> **Windows + Laragon:** Laragon sering paket PostgreSQL dan/atau Redis sebagai service yang auto-start bareng Laragon, dan itu bentrok port dengan Postgres/Redis Docker punya proyek ini (`5432` dan `6379`). Sebelum `docker compose up -d`: buka Laragon → klik kanan komponen **PostgreSQL**/**Redis** di service list → **Stop**, lalu di **Menu → Preferences → Services** matikan "Auto start" untuk keduanya supaya tidak nyala lagi tiap Laragon dibuka. Kalau setup-nya masih error `P1000: Authentication failed` padahal `.env` sudah benar, itu tandanya service Laragon ini masih jalan — cek dengan `netstat -ano | findstr :5432`, kalau ada 2 proses listening di port yang sama berarti bentrok.
>
> **Windows (tim frontend):** jalankan semua command di bawah lewat **PowerShell atau cmd biasa** — tidak perlu Git Bash/WSL, script `dev` sudah dibuat cross-platform (pakai `dotenv-cli`/`cross-env-shell`, bukan syntax bash `${VAR:-default}`). Yang tetap wajib:
> - **Docker Desktop** harus running (bukan Docker Engine CLI seperti di Linux) — nyalakan dulu sebelum `docker compose up -d`. Disarankan pakai WSL2 backend (default di instalasi baru) buat performa volume yang lebih baik.
> - Step 2 di bawah (`cp .env.example .env`) — di **cmd.exe** ganti jadi `copy .env.example .env`. Di **PowerShell**, `cp` sudah jadi alias `Copy-Item` bawaan jadi bisa dipakai langsung.
> - Line ending sudah dihandle otomatis lewat `.gitattributes` (LF di git, checkout sesuai OS) — nggak perlu ubah `core.autocrlf` manual.

> **Cara cepat (disarankan kalau setup manual sering error, mis. tim tanpa AI agent buat debug):** jalankan `pnpm setup` setelah `pnpm install` root pertama kali (`npm i -g pnpm` kalau pnpm belum ada). Script ini otomatis jalanin step 1-4 di bawah, dan kalau `db:migrate` gagal karena port bentrok (Laragon/Postgres native/dll), dia langsung nunjukkin proses mana yang pegang port 5432/6379 supaya tinggal di-stop tanpa perlu nebak-nebak.

```bash
# 1. Install dependencies
pnpm install

# 2. Copy env
cp .env.example .env

# 3. Jalankan Postgres + Redis
docker compose up -d

# 4. Generate Prisma client & jalankan migration pertama
pnpm db:generate
pnpm db:migrate
# akan diminta nama migration, misal: init

# 5. Jalankan semua app (parallel, via Turborepo)
pnpm dev
```

Setelah `pnpm dev` jalan:
- API (NestJS): http://localhost:3001/health
- Public site (Next.js): http://localhost:3000
- Patient portal: http://localhost:3002
- Clinic console: http://localhost:3003

## Perintah database yang sering dipakai

```bash
pnpm db:studio     # buka Prisma Studio, cek data visual
pnpm db:migrate    # bikin & apply migration baru setelah ubah schema.prisma
```

## Menambahkan RLS policy (multi-tenant)

Prisma tidak generate RLS otomatis. Setelah `pnpm db:migrate` pertama kali, edit file migration SQL yang dihasilkan di `apps/api/prisma/migrations/<timestamp>_init/migration.sql`, tambahkan di akhir file misalnya:

```sql
ALTER TABLE "Visit" ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "Visit"
  USING (tenant_id = current_setting('app.tenant_id', true)::text);
```

Ulangi untuk setiap tabel tenant-scoped. Lalu di kode NestJS, pastikan tiap request men-set `app.tenant_id` di awal transaction (lewat middleware/interceptor) sebelum query jalan.

## Belum dikerjakan (lihat juga technical design doc §9)

- [ ] Auth module (JWT + refresh token) di `apps/api`
- [ ] RLS policy SQL (baru kerangka schema, policy belum ditulis)
- [ ] Feature modules: Patients, Visits, Transactions, Pharmacy, Billing, Dashboard, Subscription
- [ ] UI booking flow di public-site & patient-portal
- [ ] UI dashboard staff (RME, kasir, farmasi) di clinic-console
- [ ] CI/CD pipeline
- [ ] Scheduling dokter (slot, konflik jadwal, cuti)
- [ ] WebSocket gateway antrean real-time
- [ ] Integrasi payment gateway (Midtrans/Xendit) & BPJS VClaim/SatuSehat

## Catatan verifikasi

Scaffold ini ditulis manual (belum sempat dijalankan `pnpm install` / `pnpm dev` di environment pembuatan karena sandbox eksekusi sedang tidak tersedia). Ada kemungkinan kecil versi dependency di `package.json` perlu disesuaikan (misal minor version bump) saat `pnpm install` pertama kali dijalankan — kalau ada error version mismatch, jalankan `pnpm install` lagi setelah pnpm menyesuaikan lockfile.
