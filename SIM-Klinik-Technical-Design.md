# SIM-Klinik — Technical Design Document

> Rangkuman diskusi arsitektur untuk **Sistem Informasi Manajemen Klinik (SIM-Klinik)** — web application SaaS multi-tenant untuk klinik, mirip model bisnis Klinik Pintar.
>
> Status: Draft — hasil diskusi teknis, belum final sampai dikonfirmasi ke stakeholder.

---

## 1. Ringkasan Proyek

| | |
|---|---|
| **Nama proyek** | SIM-Klinik |
| **Model bisnis** | B2B2C — SaaS untuk klinik (B2B) + direktori/marketplace publik untuk pasien (B2C) |
| **Referensi** | [klinikpintar.id](https://klinikpintar.id) |
| **Target skala** | Multi-tenant dari awal, skala belum ditentukan (bisa puluhan hingga ribuan klinik) |
| **Sumber requirement** | Diskusi awal + BRD SIM-Klinik v1.0 (2 Juli 2026) |

### Tech Stack

- **Frontend:** React (+ Next.js untuk direktori publik)
- **Backend:** NestJS
- **Database:** PostgreSQL
- **ORM:** Prisma
- **Realtime:** WebSocket (Socket.io via `@nestjs/websockets`) — untuk antrean
- **Background job:** BullMQ + Redis — untuk kirim WA/Email, proses async lainnya
- **Payment gateway:** Midtrans / Xendit (kandidat, belum final) — untuk QRIS, debit/kredit

---

## 2. Keputusan Arsitektur Utama

| Keputusan | Pilihan | Alasan |
|---|---|---|
| Multi-tenancy | **Row-level tenancy + PostgreSQL RLS** | Scale belum pasti, RLS jadi defense-in-depth kalau ada bug lupa filter tenant di kode aplikasi |
| Tenant resolution | **Eksplisit via parameter/context**, bukan subdomain | Pasien mulai dari direktori pusat, baru masuk konteks klinik tertentu — tervalidasi dari pola `pasien.klinikpintar.id/clinic/{id}/reservation` |
| Struktur frontend | **3 aplikasi terpisah** (direktori publik, portal pasien, console klinik), 1 backend, dalam **monorepo** | Direktori butuh SEO (Next.js SSR), portal & console cukup SPA di balik login. Monorepo untuk share types antar app |
| Identitas pasien | **Global** (1 akun lintas klinik) | Pasien bisa booking ke klinik manapun di platform |
| Data medis | **Tenant-scoped**, terhubung ke identitas global lewat relasi | Rekam medis tetap privat & terpisah per klinik walau identitas pasien sama |
| Nomor RM | **Per klinik**, bukan global | Tiap klinik atur sistem penomoran RM sendiri (dikonfirmasi user) |
| Multi-tenant vs pilot | **Full multi-tenant sejak awal** (dikonfirmasi user), bukan bangun 1 klinik dulu | — |
| Entry point booking pasien | **Poli/spesialisasi dulu**, baru klinik yang tersedia | Mengikuti mental model pasien ("saya butuh apa" bukan "saya mau ke klinik mana"), tervalidasi dari pola Klinik Pintar & UX reasoning |

---

## 3. Domain Model (Prisma Schema)

### 3.1 Identitas & Tenant

```prisma
// Identitas global — dipakai lintas klinik
// email & passwordHash nullable: pasien boleh ada tanpa akun (guest booking /
// walk-in) — lihat catatan "2 tingkat identitas pasien" di bawah. Staff WAJIB
// keduanya, ditegakkan lewat CHECK constraint di migration (bukan di Prisma schema).
model User {
  id           String   @id @default(uuid())
  email        String?  @unique
  phone        String?  @unique
  passwordHash String?
  userType     UserType // PATIENT, STAFF
  createdAt    DateTime @default(now())
}

model PatientProfile {
  id          String   @id @default(uuid())
  userId      String   @unique
  fullName    String
  dateOfBirth DateTime
  nik         String?  @unique // diisi STAF saat check-in (verifikasi KTP fisik), bukan dari input pasien sendiri

  user        User     @relation(fields: [userId], references: [id])
  clinicRecords PatientClinicRecord[]
}

// Staff TETAP tenant-scoped — dokter/perawat/admin kerja di 1 klinik
model StaffProfile {
  id       String    @id @default(uuid())
  userId   String    @unique
  tenantId String
  role     StaffRole // DOCTOR, NURSE, ADMIN, CLINIC_ADMIN

  user     User      @relation(fields: [userId], references: [id])
}

model Clinic {
  id        String   @id @default(uuid())
  name      String
  slug      String   @unique
  address   String
  latitude  Float?
  longitude Float?
  status    ClinicStatus // ACTIVE, INACTIVE, SUSPENDED
  acceptsBpjs Boolean @default(false) // dideklarasikan klinik saat daftar jadi tenant

  insuranceProviders ClinicInsuranceProvider[]
}

// Asuransi perusahaan yang diterima klinik ini — diisi klinik saat registrasi (B2B onboarding)
model ClinicInsuranceProvider {
  id                String  @id @default(uuid())
  tenantId          String
  insuranceProvider String
  isActive          Boolean @default(true)

  @@unique([tenantId, insuranceProvider])
}

// No. RM per klinik, terhubung ke identitas global pasien
model PatientClinicRecord {
  id                  String @id @default(uuid())
  tenantId            String
  patientProfileId    String
  medicalRecordNumber String // format bebas per klinik

  patientProfile PatientProfile @relation(fields: [patientProfileId], references: [id])

  @@unique([tenantId, medicalRecordNumber])
}
```

> **2 tingkat identitas pasien (guest vs akun):** Pasien tidak wajib punya akun untuk berobat. Identitas minimal saat booking/walk-in cukup `fullName` + `dateOfBirth` + `phone` (lewat `POST /patients/guest`, publik, tanpa password) — ini sudah cukup untuk EMR & `Visit` jalan normal, sama seperti pasien walk-in yang didaftarkan staf. Akun (`email` + `passwordHash`) adalah **upgrade opsional** yang menyusul lewat `POST /auth/register`: kalau nomor HP itu sudah pernah jadi guest, register menjadi **klaim akun** (isi email+password ke `User` yang sama), bukan bikin `User` baru — data `PatientProfile` yang sudah ada tidak ditimpa. Akun cuma diperlukan untuk *membaca* data lama sendiri (`/riwayat`, `/invoice`, `/profil` di `patient-portal`), bukan untuk dilayani di klinik.
>
> **Kebijakan NIK:** NIK **tidak** diminta di form booking publik — nilai yang diketik sendiri oleh pasien tidak bisa diverifikasi (belum ada integrasi Dukcapil), jadi memaksanya cuma menambah friction tanpa jaminan validitas. NIK baru diisi oleh staf administrasi saat pasien check-in fisik di klinik, sambil mencocokkan KTP asli — konsisten dengan pola verifikasi BPJS/asuransi yang juga manual saat check-in (lihat §4.2).
>
> **Kenapa bukan tabel `GuestBooking` terpisah:** guest dan akun sama-sama `User`+`PatientProfile`, cuma beda apakah `email`/`passwordHash` terisi. Kalau guest dipisah jadi tabel sendiri, "klaim akun" jadi butuh migrasi/rekonsiliasi data antar tabel — sumber duplikat rekam medis. Satu model, dua tingkat kelengkapan kredensial, jauh lebih aman terhadap identitas ganda.

### 3.2 Struktur Klinik — Poli & Layanan

```prisma
// GLOBAL — taxonomy platform, sama untuk semua klinik (dipakai search lintas tenant)
model ServiceCategory {
  id   String @id @default(uuid())
  name String @unique // "Kesehatan Saraf", "Gigi & Mulut", "Vaksinasi"
  slug String @unique
}

// TENANT-SCOPED — tiap klinik daftarin layanan versi mereka sendiri
model ClinicService {
  id                String @id @default(uuid())
  tenantId          String
  serviceCategoryId String
  poliId            String?
  name              String
  price             Decimal
  isActive          Boolean @default(true)

  serviceCategory ServiceCategory @relation(fields: [serviceCategoryId], references: [id])
}

model Poli {
  id          String @id @default(uuid())
  tenantId    String
  name        String // "Poli Umum", "Poli Gigi", "Poli Anak"
  description String?

  doctors     DoctorPoli[]

  @@unique([tenantId, name])
}

model DoctorPoli {
  id       String @id @default(uuid())
  doctorId String
  poliId   String

  @@unique([doctorId, poliId])
}
```

### 3.3 Visit & Rekam Medis (EMR)

```prisma
model Visit {
  id          String   @id @default(uuid())
  tenantId    String
  patientProfileId String
  doctorId    String
  paymentType PaymentType // BPJS, INSURANCE, GENERAL
  visitDate   DateTime
  status      String   // scheduled, ongoing, completed, cancelled
}

// Field field-definition untuk dynamic form (kalau ternyata dibutuhkan —
// lihat catatan di bagian Open Questions soal "tabel dinamis")
model FieldDefinition {
  id          String   @id @default(uuid())
  tenantId    String
  entityType  String   // "medical_record", dll
  fieldKey    String
  label       String
  fieldType   String   // text, number, select, date
  options     Json?
  isRequired  Boolean  @default(false)
  order       Int      @default(0)

  @@unique([tenantId, entityType, fieldKey])
}

model MedicalRecord {
  id             String   @id @default(uuid())
  tenantId       String
  visitId        String
  patientProfileId String
  doctorId       String

  // Fixed fields — universal, dibutuhkan untuk compliance & BPJS
  chiefComplaint String?
  diagnosis      String?
  icd10Code      String?
  vitalSigns     Json?

  // Dynamic extension — field spesifik per klinik (hybrid approach)
  customFields   Json?    @db.JsonB

  createdAt      DateTime @default(now())

  @@index([tenantId, patientProfileId])
}
```

> **Kenapa hybrid (fixed + JSONB) dan bukan full EAV atau schema-per-klinik:**
> | Pendekatan | Kelebihan | Kekurangan |
> |---|---|---|
> | **Hybrid (fixed + JSONB)** ✅ | Query cepat, fleksibel, native Postgres GIN index | Field dinamis tidak punya validasi type ketat di DB |
> | Full EAV | Paling fleksibel | Banyak JOIN, performa turun, reporting kompleks |
> | Schema-per-klinik | Type-safety penuh | Tidak scalable untuk SaaS multi-tenant |

### 3.4 Modul Transaksi (Tindakan & Konsultasi) — dengan Freeze Mechanism

```prisma
model ConsultationType {
  id        String  @id @default(uuid())
  tenantId  String
  name      String  // "Konsultasi Dokter Umum", "Konsultasi Dokter Spesialis", "Konsultasi Psikolog"
  basePrice Decimal
  isActive  Boolean @default(true)
}

model DoctorTariff {
  id                 String  @id @default(uuid())
  tenantId           String
  doctorId           String
  consultationTypeId String
  price              Decimal // override basePrice kalau tarif dokter ini beda

  @@unique([doctorId, consultationTypeId])
}

model ProcedureType {
  id        String  @id @default(uuid())
  tenantId  String
  name      String  // "Jahit Luka", "Nebulizer", "Ganti Perban", "Suntik Vitamin"
  basePrice Decimal
  isActive  Boolean @default(true)
}

// KUNCI: snapshot/freeze, BUKAN referensi live ke master data
model VisitTransaction {
  id          String          @id @default(uuid())
  tenantId    String
  visitId     String
  type        TransactionType // CONSULTATION, PROCEDURE
  refId       String          // consultationTypeId / procedureTypeId, untuk traceability
  description String          // snapshot nama saat itu
  price       Decimal         // snapshot harga saat itu — DI-FREEZE
  performedBy String          // doctorId / staffId
  createdAt   DateTime        @default(now())

  visit       Visit @relation(fields: [visitId], references: [id])
}
```

> **Kenapa snapshot wajib:** kalau harga cuma direferensi live dari `ConsultationType.basePrice`, perubahan tarif di masa depan akan ikut mengubah transaksi lama — melanggar acceptance criteria BRD ("data tindakan yang diinput di ruang periksa harus muncul akurat di kasir tanpa selisih harga").

### 3.5 Farmasi

```prisma
model Prescription {
  id        String              @id @default(uuid())
  visitId   String              @unique
  doctorId  String
  items     PrescriptionItem[]
}

model PrescriptionItem {
  id             String         @id @default(uuid())
  prescriptionId String
  medicineId     String
  dosage         String
  quantity       Int
  status         DispenseStatus // PENDING, DISPENSED, PARTIALLY_DISPENSED

  prescription Prescription @relation(fields: [prescriptionId], references: [id])
  medicine     Medicine     @relation(fields: [medicineId], references: [id])
}

model Medicine {
  id                 String  @id @default(uuid())
  tenantId           String
  name               String
  stock              Int
  unitPrice          Decimal
  isBpjsCovered      Boolean @default(false) // masuk formularium nasional
  isInsuranceCovered Boolean @default(false) // simplifikasi MVP, lihat catatan
}
```

> **Catatan asuransi korporat:** flag `isInsuranceCovered: Boolean` itu simplifikasi untuk MVP. Kalau nanti ada banyak provider asuransi dengan aturan coverage berbeda-beda, pertimbangkan tabel terpisah `InsuranceCoverageRule` (per provider, per obat, per persentase coverage).

### 3.6 Billing & Payment

```prisma
model Invoice {
  id          String        @id @default(uuid())
  tenantId    String
  visitId     String        @unique
  invoiceCode String        // format: INV-{TENANT}-{YYYYMMDD}-{seq}
  totalAmount Decimal
  status      InvoiceStatus // UNPAID, PARTIALLY_PAID, PAID

  items    InvoiceItem[]
  payments Payment[]

  @@unique([tenantId, invoiceCode])
}

model InvoiceItem {
  id          String       @id @default(uuid())
  invoiceId   String
  category    ItemCategory // CONSULTATION, PROCEDURE, MEDICINE
  description String
  quantity    Int          @default(1)
  unitPrice   Decimal
  subtotal    Decimal
  coveredBy   PaymentType? // null = tanggungan pasien sendiri; BPJS/INSURANCE = di-cover

  invoice Invoice @relation(fields: [invoiceId], references: [id])
}

model Payment {
  id        String      @id @default(uuid())
  invoiceId String
  payerType PaymentType
  amount    Decimal
  status    String      // PENDING, SUCCESS, FAILED
  paidAt    DateTime?

  invoice Invoice @relation(fields: [invoiceId], references: [id])
}

model BpjsClaim {
  id             String @id @default(uuid())
  visitId        String @unique
  bpjsCardNumber String
  sepNumber      String? // input manual, BELUM integrasi API VClaim di fase ini
  referralNumber String?
}

model InsuranceClaim {
  id                String  @id @default(uuid())
  visitId           String  @unique
  insuranceProvider String
  policyNumber      String
  coverageLimit     Decimal?
}
```

**Kode invoice — generate atomic, aman dari race condition:**

```typescript
async generateInvoiceCode(tenantId: string, tx: Prisma.TransactionClient): Promise<string> {
  const today = format(new Date(), 'yyyyMMdd');

  const result = await tx.$queryRaw<{ last_number: number }[]>`
    INSERT INTO invoice_counters (tenant_id, date_key, last_number)
    VALUES (${tenantId}, ${today}, 1)
    ON CONFLICT (tenant_id, date_key)
    DO UPDATE SET last_number = invoice_counters.last_number + 1
    RETURNING last_number
  `;

  const sequence = String(result[0].last_number).padStart(4, '0');
  return `INV-${tenantId.slice(0, 4).toUpperCase()}-${today}-${sequence}`;
}
```

**Guard farmasi — cek pembayaran per item, bukan per payment type:**

```typescript
async canDispensePrescription(visitId: string, tx: Prisma.TransactionClient) {
  const unpaidUncoveredItems = await tx.invoiceItem.findMany({
    where: {
      invoice: { visitId, status: { not: 'PAID' } },
      coveredBy: null, // tanggungan pasien sendiri, termasuk obat di luar formularium BPJS
    },
  });

  if (unpaidUncoveredItems.length > 0) {
    return { allowed: false, reason: `${unpaidUncoveredItems.length} item belum dibayar` };
  }
  return { allowed: true };
}
```

### 3.7 Subscription & Entitlement

```prisma
// GLOBAL — katalog paket, dikelola SuperAdmin, TIDAK pakai RLS
model SubscriptionPlan {
  id          String @id @default(uuid())
  name        String @unique // "mandiri", "siap", "tumbuh_jaringan", "tumbuh_ranap"
  displayName String

  features PlanFeature[]
  limits   PlanLimit[]
  pricing  PlanPricing[]
}

model PlanFeature {
  id         String  @id @default(uuid())
  planId     String
  featureKey String  // "bpjs_integration", "inventory_module", "cross_branch", dst
  enabled    Boolean @default(true)

  @@unique([planId, featureKey])
}

model PlanLimit {
  id       String @id @default(uuid())
  planId   String
  limitKey String // "poliklinik", "akun_staff", "tenaga_kesehatan"
  maxValue Int?   // null = tanpa batas

  @@unique([planId, limitKey])
}

model PlanPricing {
  id            String       @id @default(uuid())
  planId        String
  billingCycle  BillingCycle // MONTHS_3, MONTHS_6, MONTHS_12, MONTHS_24
  pricePerMonth Decimal
}

// TENANT-SCOPED — subscription aktif tiap klinik
model ClinicSubscription {
  id           String             @id @default(uuid())
  tenantId     String             @unique
  planId       String
  billingCycle BillingCycle
  status       SubscriptionStatus // TRIAL, ACTIVE, EXPIRED, CANCELLED
  startDate    DateTime
  endDate      DateTime
  autoRenew    Boolean            @default(true)
}
```

**Feature guard:**

```typescript
@Injectable()
export class FeatureGuard implements CanActivate {
  constructor(private reflector: Reflector, private subscriptionService: SubscriptionService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredFeature = this.reflector.get<string>('requiredFeature', context.getHandler());
    if (!requiredFeature) return true;

    const req = context.switchToHttp().getRequest();
    const subscription = await this.subscriptionService.getActiveSubscription(req.tenantId);

    if (!subscription || subscription.status !== 'ACTIVE') {
      throw new ForbiddenException('Langganan tidak aktif');
    }
    const hasFeature = subscription.plan.features.some(
      (f) => f.featureKey === requiredFeature && f.enabled,
    );
    if (!hasFeature) {
      throw new ForbiddenException(`Fitur tidak tersedia di paket ${subscription.plan.displayName}`);
    }
    return true;
  }
}
```

**Subscription lifecycle & grace period (resolved — lihat bagian 8, poin 4):**

- **H- sebelum `endDate`:** kalau tenant masih punya booking aktif (`Visit.status = scheduled/ongoing`) ke depan, kirim email peringatan (background job BullMQ, cek harian) supaya klinik sempat perpanjang.
- **Begitu `endDate` lewat & `autoRenew` gagal / tidak diperpanjang** → status jadi `EXPIRED`:
  - Klinik **hilang dari direktori publik** (query pencarian poli/klinik WAJIB filter `ClinicSubscription.status = 'ACTIVE'`, terpisah dari `FeatureGuard` di atas yang cuma soal fitur per-paket).
  - **Booking baru diblokir** (guard terpisah, bukan `FeatureGuard`, karena ini soal eksistensi subscription bukan fitur spesifik).
  - **Booking yang sudah dibuat sebelum `endDate` tetap boleh jalan sampai selesai** — pasien yang sudah janjian tidak dirugikan.

```typescript
// Guard terpisah dari FeatureGuard — soal eksistensi subscription, bukan fitur
async canAcceptNewBooking(tenantId: string): Promise<boolean> {
  const subscription = await this.subscriptionService.getActiveSubscription(tenantId);
  return subscription?.status === 'ACTIVE' || subscription?.status === 'TRIAL';
}
```

### 3.8 Dashboard — Kunjungan & Pendapatan (dari BRD §4.6)

Detail requirement (BRD v1.0, 2 Juli 2026):

- **KPI cards:** total kunjungan (hari ini vs bulan ini), total revenue kotor (hari ini vs bulan ini)
- **Grafik kunjungan:** tren harian/mingguan/bulanan, pie chart segmentasi pembayaran (Umum/BPJS/Asuransi), demografi usia & gender
- **Grafik pendapatan:** line chart tren revenue berkala, breakdown per sumber (Konsultasi / Tindakan Medis / Obat)
- **Filter:** rentang tanggal, dokter spesifik
- **Export:** PDF & Excel

**Pendekatan query — MVP vs scale:**

```typescript
// MVP: agregasi langsung dari tabel operasional, di-scope tenantId + date range
async getDashboardSummary(tenantId: string, dateRange: DateRange) {
  const [visitCount, revenue] = await Promise.all([
    prisma.visit.count({
      where: { tenantId, visitDate: { gte: dateRange.start, lte: dateRange.end } },
    }),
    prisma.invoiceItem.groupBy({
      by: ['category'],
      where: { invoice: { tenantId, status: 'PAID' }, createdAt: { gte: dateRange.start, lte: dateRange.end } },
      _sum: { subtotal: true },
    }),
  ]);
  return { visitCount, revenueByCategory: revenue };
}
```

> **Trade-off:** query langsung ke tabel operasional cukup untuk MVP (data per-klinik masih relatif kecil). Kalau kunjungan sudah puluhan ribu/bulan per klinik dan dashboard mulai lambat (>2 detik, melanggar NFR 5.2), pertimbangkan **materialized view** (`visit_daily_summary`, di-refresh via cron/BullMQ tiap malam) — trade-off-nya data dashboard jadi "as of last refresh", bukan real-time murni.

Export PDF/Excel dijalankan sebagai **background job** (BullMQ) kalau rentang data besar, supaya tidak blocking request — konsisten dengan pola job async lain di sistem ini (kuitansi WA/Email).

---

## 4. Alur Bisnis Utama

### 4.1 Alur pasien — poli-first

```
Cari poli/spesialisasi (entry point utama, lintas tenant)
        ↓
Klinik tersedia ditampilkan (difilter & diurutkan, misal jarak terdekat)
        ↓
Pilih klinik (tenant context mulai terikat)
        ↓
Pilih dokter & jadwal (dalam poli tersebut)
        ↓
Booking dibuat (tenant-scoped)
```

**Tidak wajib akun untuk booking:** langkah "data diri" di alur ini cukup diisi nama + tanggal lahir + no HP (`POST /patients/guest`, lihat §3.1), tanpa email/password. Setelah kunjungan selesai, pasien baru ditawari bikin akun (klaim lewat `POST /auth/register` pakai nomor HP yang sama) kalau mau bisa login melihat riwayat/invoice di `patient-portal` — akun bukan syarat untuk dilayani.

### 4.2 Alur kunjungan — booking hingga farmasi

```
Booking appointment → Konsultasi & diagnosis → Invoice dibuat (kode unik)
        → Pembayaran (BPJS / Asuransi / Umum) → Farmasi & pengambilan obat
```

**Business rule pembayaran-farmasi (final):**
- Item dengan `coveredBy` terisi (BPJS/Asuransi) → boleh langsung diambil tanpa nunggu bayar
- Item dengan `coveredBy = null` (pasien umum, ATAU obat di luar formularium BPJS) → **wajib lunas dulu**
- Logic granular per-item, bukan percabangan berdasarkan `paymentType` pasien secara blanket
- **Verifikasi keabsahan BPJS/asuransi (resolved):** dicek **manual oleh staf administrasi saat pasien check-in** di klinik (nomor BPJS/polis diinput ke `BpjsClaim`/`InsuranceClaim`, lihat 3.6) — bukan validasi otomatis. Integrasi VClaim/SatuSehat untuk verifikasi eligibilitas real-time tetap di luar scope MVP (lihat 6 & 9).

### 4.3 Alur Modul Transaksi — freeze tarif ke kasir

```
Input konsultasi/tindakan (dokter/perawat) → Harga di-snapshot & dikunci
        → Terkirim otomatis ke kasir (tanpa input ulang) → Invoice dibuat (akurat, tanpa selisih)
```

### 4.4 Alur onboarding klinik baru — B2B self-service

```
Klinik baru buka halaman "Daftarkan Klinik" (public-site)
        ↓
Lihat & bandingkan paket subscription (plus-minus tiap tier, dari SubscriptionPlan/PlanFeature/PlanLimit/PlanPricing)
        ↓
Pilih paket + billing cycle (bulanan / tahunan)
        ↓
Isi profil klinik (nama, alamat, poli awal, dokter) + BPJS & asuransi perusahaan yang diterima
        (→ Clinic.acceptsBpjs, ClinicInsuranceProvider — lihat 3.1)
        ↓
ClinicSubscription dibuat (status TRIAL/ACTIVE tergantung alur pembayaran)
        ↓
Klinik tampil di direktori publik (poli-first search) selama subscription ACTIVE
```

Ini terpisah dari alur booking pasien (4.1) — flow ini B2B (klinik → platform), bukan B2C (pasien → klinik). Lihat 3.7 untuk detail lifecycle subscription & grace period.

### 4.5 Struktur frontend — 3 aplikasi, 1 backend

```
Direktori publik (Next.js, SEO)  ─┐
Portal pasien (React SPA)         ├──→  NestJS API (tenant context per request)  ──→  PostgreSQL (RLS per tenant)
Console klinik (React SPA)        ─┘
```

Monorepo yang disarankan:

```
clinic-saas/
├── apps/
│   ├── public-site/       # Next.js — direktori, SEO
│   ├── patient-portal/    # React SPA — booking, riwayat, invoice
│   ├── clinic-console/    # React SPA — dashboard staff
│   └── api/                # NestJS — backend tunggal
├── packages/
│   ├── shared-types/       # DTO/interface bersama
│   └── ui-components/      # (opsional) komponen UI lintas app
```

---

## 5. RBAC — Role & Halaman

| Aktor | Halaman utama | Catatan akses |
|---|---|---|
| **Umum** (belum login) | Landing, direktori, info klinik & harga, login/register | — |
| **Pasien** | Dashboard, booking, riwayat kunjungan (terbatas), invoice, profil | Akses `PatientProfile` sendiri saja |
| **Dokter** | Jadwal & antrean, halaman konsultasi, RME lengkap per pasien | Full access rekam medis |
| **Perawat** | Vital signs, modul farmasi (dispense, stok) | Boleh input tindakan atas instruksi dokter, **tidak boleh** ubah master tarif (BRD 5.1) |
| **Administrasi** | Registrasi walk-in, booking manual, kasir | Lihat data billing, **tanpa** akses data klinis |

**Pattern penting:** beberapa halaman **1 route, isi beda per role** (misal `/patients/:id`) — enforcement WAJIB di backend (guard), bukan cuma disembunyikan di frontend.

```typescript
@Roles(Role.Doctor, Role.Nurse)
@UseGuards(JwtAuthGuard, RolesGuard)
@Post('visits/:id/transactions')
recordTransaction() { ... } // dokter & perawat boleh

@Roles(Role.ClinicAdmin)
@UseGuards(JwtAuthGuard, RolesGuard)
@Put('master-data/procedure-types/:id')
updateProcedureType() { ... } // HANYA admin — sesuai requirement BRD
```

---

## 6. Non-Functional Requirements (dari BRD)

| Requirement | Pendekatan teknis |
|---|---|
| RBAC | Role-based guard di NestJS (`@Roles()` + `RolesGuard`), pertimbangkan CASL kalau aturan makin granular |
| Enkripsi data medis at-rest | Disk-level encryption (managed Postgres provider) untuk compliance dasar; app-level encryption (`pgcrypto`) hanya untuk field super sensitif — **trade-off:** field terenkripsi app-level sulit di-index/search |
| Uptime 99.9%, response <2 detik | Index tenant-scoped query dengan benar (`tenantId` + kolom filter umum), pertimbangkan Redis caching untuk data yang jarang berubah |
| Antrean real-time | WebSocket (`@nestjs/websockets`, Socket.io) — broadcast per `tenantId`, termasuk ke layar TV display (read-only, tanpa login) |
| Kuitansi via WhatsApp/Email | Background job (BullMQ + Redis), tidak boleh blocking response pembayaran |
| Payment QRIS/debit/kredit | Integrasi payment gateway (Midtrans/Xendit), webhook untuk konfirmasi status |
| Kepatuhan Kemenkes/SatuSehat | Belum diimplementasi di fase ini — dicatat sebagai future integration |
| Dashboard & pelaporan | Query langsung ke tabel operasional untuk MVP; pertimbangkan materialized view/summary table kalau data sudah besar |

---

## 7. Cross-check dengan BRD SIM-Klinik v1.0

| Modul BRD | Status desain |
|---|---|
| 4.1 Pendaftaran & Penjadwalan | ✅ `PatientClinicRecord`, `Visit`, booking flow |
| 4.2 Dokter & RME (E-Prescribing) | ✅ `MedicalRecord`, `Prescription`, ICD-10 di `diagnosis`/`icd10Code` |
| 4.3 Modul Transaksi (Tindakan & Konsultasi) | ✅ `ConsultationType`, `ProcedureType`, `VisitTransaction` (freeze mechanism) |
| 4.4 Farmasi & Inventaris | ✅ `Medicine`, `PrescriptionItem`, decrement stock dalam 1 transaction |
| 4.5 Kasir & Billing | ✅ `Invoice`, `InvoiceItem`, `Payment`, payment gateway (belum final provider) |
| 4.6 Dashboard | ✅ Detail lengkap dari BRD v1.0 §4.6 — lihat 3.8 |
| 5.1 RBAC & Enkripsi | ✅ Ditangani, lihat bagian 5 & 6 |
| 5.3 SatuSehat | ⏳ Di luar scope MVP, dicatat sebagai future work |

---

## 8. Open Questions — Perlu Klarifikasi ke Stakeholder

1. **"Tabel dinamis"** — kemungkinan besar merujuk ke Master Tarif (BRD 4.3), bukan dynamic EMR field per klinik. Perlu konfirmasi final.
2. **`ClinicAdmin` vs `Administrasi`** — apakah role manajemen klinik dan staff front-desk itu sama atau terpisah dengan halaman berbeda?
3. **Batas akses data klinis untuk pasien** — seberapa detail catatan dokter yang boleh dilihat pasien sendiri lewat portal?
4. ~~**Grace period subscription expired** — langsung diblokir total atau ada masa tenggang sebelum dikunci?~~ ✅ Resolved (dikonfirmasi user, 6 Juli 2026): email peringatan dikirim sebelum `endDate` kalau masih ada booking aktif; begitu benar-benar expired → klinik hilang dari direktori & tidak bisa terima booking baru, **tapi booking yang sudah dibuat sebelumnya tetap boleh jalan sampai selesai**. Detail di 3.7.
5. ~~**Dashboard** — perlu breakdown lebih detail soal source data & refresh interval untuk tiap chart (real-time vs cached).~~ ✅ Resolved: BRD v1.0 §4.6 sudah kasih detail lengkap, lihat bagian 3.8.
6. **Scope multi-tenant vs BRD** — BRD v1.0 fokus ke kebutuhan fungsional operasional per-klinik, tidak menyebut SaaS/direktori publik/subscription. Dikonfirmasi user (3 Juli 2026): arsitektur **tetap B2B2C multi-tenant SaaS** sesuai keputusan di bagian 2 — BRD memang scope-nya di level operasional, bukan level bisnis SaaS.

---

## 9. Belum Dibahas / Next Steps

- [ ] Desain detail scheduling dokter (slot, konflik jadwal, cuti dokter)
- [ ] Desain sistem antrean real-time (WebSocket gateway detail)
- [ ] Full ERD diagram (semua entity dalam 1 gambar)
- [ ] Setup awal repo (monorepo scaffold, CI/CD)
- [ ] Integrasi SATUSEHAT & BPJS VClaim (fase lanjutan)
- [ ] Detail auth flow (refresh token, session management)
- [ ] Halaman B2B onboarding klinik baru (public-site) — perbandingan paket, form profil klinik, input BPJS/asuransi diterima (lihat 4.4)
- [ ] Background job (BullMQ) — email peringatan H- sebelum `endDate` subscription kalau ada booking aktif (lihat 3.7)
- [ ] Enforcement subscription expired — filter direktori & guard booking baru terpisah dari `FeatureGuard` (lihat 3.7)
- [ ] Screen check-in di clinic-console untuk staf verifikasi manual BPJS/asuransi (lihat 4.2)

---

*Dokumen ini adalah rangkuman diskusi teknis, bukan spesifikasi final. Update sesuai perkembangan requirement dari stakeholder.*
