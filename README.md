# SIM-Klinik — Monorepo

Scaffold awal untuk SIM-Klinik (SaaS multi-tenant manajemen klinik). Detail arsitektur & keputusan desain ada di [`SIM-Klinik-Technical-Design.md`](./SIM-Klinik-Technical-Design.md), requirement bisnis di [`BRD_SIMKlinik.pdf`](./BRD_SIMKlinik.pdf).

## Struktur

```
clinic-saas/
├── apps/
│   ├── public-site/       # Next.js — direktori publik, SEO, entry point "poli-first"
│   ├── patient-portal/    # React SPA (Vite) — booking, riwayat, invoice pasien
│   ├── clinic-console/    # React SPA (Vite) — dashboard staff klinik
│   ├── ops-console/       # React SPA (Vite) — Platform Admin, lintas tenant
│   └── api/                # NestJS — backend tunggal + Prisma
├── packages/
│   └── shared-types/       # Enum & DTO dipakai lintas app
├── docker-compose.yml       # Postgres 16 + Redis untuk dev
└── turbo.json
```

Status: bukan lagi skeleton — `apps/api` punya Prisma schema lengkap (~30 tabel) + auth module + 2 feature module nyata (`patients`, `clinics`). Beberapa alur pasien & registrasi klinik sudah wired end-to-end ke database sungguhan (bukan mock lagi); sisanya (booking/visit, rekam medis, transaksi, farmasi, billing, dashboard) masih UI dengan data dummy. Detail lengkap & paling up to date ada di `CLAUDE.md` bagian "Status saat ini" — ringkasan di bawah ini disinkronkan dari situ, kalau ada perbedaan anggap `CLAUDE.md` yang benar.

## Screen yang sudah dibuat

**`apps/public-site`** (aktor "Umum", belum login):
- `/`, `/search`, `/clinics/[slug]`, `/tentang` — landing, search poli-first, detail klinik
- `/register` — daftar akun pasien, manggil `POST /auth/register` beneran
- `/pasien` — alur 3-step cari dokter → jadwal → data diri. Data diri cukup nama+tanggal lahir+HP (**tidak ada field NIK** — NIK diminta staf saat check-in fisik, bukan online), submit manggil `POST /patients/guest` beneran. Booking/kunjungan-nya sendiri belum tersimpan (modul Visit belum ada), baru identitas pasiennya yang nyata
- `/partner`, `/partner/register` — marketing paket + form Daftar Klinik 3-step (data faskes → pilih paket → konfirmasi), sekarang termasuk field password. Submit manggil `POST /clinics/register` beneran (bikin Clinic + akun CLINIC_ADMIN), layar sukses kasih link login ke `clinic-console`
- Tidak ada halaman `/login` di sini — tombol "Masuk" arahkan ke `patient-portal`

**`apps/patient-portal`** (aktor "Pasien", route di-guard `RequireAuth`):
- `/login` — manggil `POST /auth/login` beneran, token disimpan di memory React (bukan localStorage, sengaja)
- `/dashboard`, `/booking`, `/riwayat`, `/invoice`, `/profil` — UI sudah jadi, **datanya masih dummy**, belum wired ke API

**`apps/clinic-console`** (aktor staf klinik, route di-guard `RequireAuth` terpisah dari `patient-portal`):
- `/login` — manggil `POST /auth/login` beneran
- **`/registrasi-walkin`** — wired ke `POST /patients/guest`
- **`/profil-klinik`** — wired ke `GET`/`PATCH /clinics/me`; lihat/edit data klinik, edit cuma untuk role `CLINIC_ADMIN` (ditegakkan di server, bukan cuma disembunyikan di UI)
- `/dashboard`, `/jadwal-antrean`, `/checkin`, `/rekam-medis`, `/konsultasi`, `/master-tarif`, `/farmasi`, `/kasir`, `/langganan` — UI sudah jadi, **datanya masih dummy**, belum wired ke API

**`apps/ops-console`** (aktor Platform Admin, tim internal SIM-Klinik — bukan staf klinik):
- `/login` — manggil `POST /auth/login` beneran, khusus akun `userType: PLATFORM_ADMIN`
- `/clinics` — satu-satunya halaman: tabel semua klinik lintas tenant (`GET /platform-admin/clinics`) + dropdown ubah status Aktif/Nonaktif/Suspended (`PATCH /platform-admin/clinics/:id/status`)

## Setup pertama kali

Prasyarat: Node.js >= 20, pnpm >= 9, Docker + Docker Compose.

> **Pop OS / Linux native Postgres:** kalau sebelumnya sudah install Postgres native, install Docker juga (`sudo apt install docker.io docker-compose-plugin`, lalu `sudo usermod -aG docker $USER` dan re-login) supaya versi Postgres & extension konsisten dengan mesin lain. Setelah Docker jalan, Postgres native lokal bisa di-stop biar nggak bentrok port 5432 (`sudo systemctl stop postgresql@<versi>-main` — cek nama service persis lewat `pg_lsclusters`, karena `postgresql.service` biasa cuma meta-unit), atau ganti port native-nya kalau mau tetap dipakai untuk keperluan lain.

> **Windows + Laragon:** Laragon sering paket PostgreSQL dan/atau Redis sebagai service yang auto-start bareng Laragon, dan itu bentrok port dengan Postgres/Redis Docker punya proyek ini (`5432` dan `6379`). Sebelum `docker compose up -d`: buka Laragon → klik kanan komponen **PostgreSQL**/**Redis** di service list → **Stop**, lalu di **Menu → Preferences → Services** matikan "Auto start" untuk keduanya supaya tidak nyala lagi tiap Laragon dibuka. Kalau setup-nya masih error `P1000: Authentication failed` padahal `.env` sudah benar, itu tandanya service Laragon ini masih jalan — cek dengan `netstat -ano | findstr :5432`, kalau ada 2 proses listening di port yang sama berarti bentrok.
>
> **Ada Postgres/Redis native yang WAJIB tetap jalan** (dipakai project lain, jadi tidak bisa di-stop/disable)? Jangan ubah `docker-compose.yml` (itu ke-share ke seluruh tim). Buat file `docker-compose.override.yml` di root (sudah di-`.gitignore`, jadi aman, lokal ke mesin kamu aja):
> ```yaml
> services:
>   postgres:
>     ports:
>       - "5433:5432"
> ```
> Docker Compose otomatis gabungin file ini kalau ada, tidak perlu flag tambahan. Terus update `.env` di mesin kamu, ganti `DATABASE_URL` jadi port `5433`. Kalau Redis-nya juga bentrok, tambahin blok `redis` serupa di override + ganti port di `REDIS_URL`.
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
# akan diminta nama migration cuma kalau ada perubahan schema.prisma yang
# belum ada migration-nya — untuk clone baru, migration yang sudah ada di
# repo langsung diterapkan tanpa prompt

# 5. (Opsional tapi disarankan) Seed data contoh — 1 klinik + akun staf & pasien
pnpm db:seed

# 6. Jalankan semua app (parallel, via Turborepo)
pnpm dev
```

Setelah `pnpm db:seed`, akun berikut bisa dipakai login langsung tanpa perlu daftar manual (password semuanya `password123`):

| Email | Role | App |
|---|---|---|
| `admin@kliniksehatjaya.test` | CLINIC_ADMIN | `clinic-console` |
| `dokter@kliniksehatjaya.test` | DOCTOR | `clinic-console` |
| `perawat@kliniksehatjaya.test` | NURSE | `clinic-console` |
| `admin.klinik@kliniksehatjaya.test` | ADMIN | `clinic-console` |
| `pasien@contoh.test` | — | `patient-portal` |
| `ops@simklinik.internal` | Platform Admin | `ops-console` |

Seed idempotent (aman dijalankan ulang kapan saja, tidak bikin duplikat).

Setelah `pnpm dev` jalan:
- API (NestJS): http://localhost:3001/health
- Public site (Next.js): http://localhost:3000
- Patient portal: http://localhost:3002
- Clinic console: http://localhost:3003
- Ops console: http://localhost:3004

## Perintah database yang sering dipakai

```bash
pnpm db:studio     # buka Prisma Studio, cek data visual
pnpm db:migrate    # bikin & apply migration baru setelah ubah schema.prisma
pnpm db:seed       # isi ulang data contoh (klinik + akun staf/pasien, idempotent)
```

> **Catatan buat yang jalanin migration lewat script/CI/agent (bukan terminal interaktif biasa):** `prisma migrate dev` (dipanggil `pnpm db:migrate`) butuh TTY interaktif, akan gagal dengan `environment is non-interactive` kalau tidak ada. Workaround: `prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --script` untuk hasilkan SQL-nya, taruh manual di folder migration baru, lalu `prisma migrate deploy` (aman non-interactive) untuk apply. Di terminal biasa sehari-hari, `pnpm db:migrate` normal tidak kena masalah ini.

## Menambahkan RLS policy (multi-tenant)

Prisma tidak generate RLS otomatis. Setelah `pnpm db:migrate` pertama kali, edit file migration SQL yang dihasilkan di `apps/api/prisma/migrations/<timestamp>_init/migration.sql`, tambahkan di akhir file misalnya:

```sql
ALTER TABLE "Visit" ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "Visit"
  USING (tenant_id = current_setting('app.tenant_id', true)::text);
```

Ulangi untuk setiap tabel tenant-scoped. Lalu di kode NestJS, pastikan tiap request men-set `app.tenant_id` di awal transaction (lewat middleware/interceptor) sebelum query jalan.

## Belum dikerjakan (lihat juga technical design doc §9, dan `CLAUDE.md` untuk detail & alasan tiap item)

- [ ] SSO / shared session lintas 3 app — termasuk auto-login setelah `/partner/register` sukses (sekarang arahkan manual ke halaman login `clinic-console`)
- [ ] Wire sisa halaman ke API asli: semua halaman `patient-portal`, dan 9 dari 11 halaman `clinic-console` (semua kecuali Registrasi Walk-In & Profil Klinik)
- [ ] `ClinicSubscription` sungguhan — belum ada seed `SubscriptionPlan`, step "Pilih Paket" di `/partner/register` masih kosmetik
- [ ] BPJS/asuransi & poli/dokter awal saat registrasi klinik — belum dikumpulkan form, belum dimodelkan di schema
- [ ] Modul Blog Klinik — desain ada di prototype, backend belum, perlu keputusan platform-level vs per-klinik dulu
- [ ] RLS policy SQL (baru kerangka schema, policy belum ditulis)
- [ ] Feature modules: Visits, Transactions, Pharmacy, Billing, Dashboard, Subscription (Patients & Clinics sudah mulai)
- [ ] Verifikasi kepemilikan nomor HP (OTP WhatsApp) untuk booking tanpa akun & klaim akun — provider belum dipilih
- [ ] Endpoint staf untuk mengisi/verifikasi NIK saat check-in
- [ ] CI/CD pipeline
- [ ] Scheduling dokter (slot, konflik jadwal, cuti)
- [ ] WebSocket gateway antrean real-time
- [ ] Integrasi payment gateway (Midtrans/Xendit) & BPJS VClaim/SatuSehat
