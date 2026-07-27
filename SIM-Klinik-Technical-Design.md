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
| Lokasi halaman "Master Data" (Master Dokter, Master Obat, dst) | **Tenant-scoped** (Master Dokter/Obat/Pasien-klinik milik 1 klinik) tetap di `clinic-console`, **BUKAN** app terpisah — konsisten pola `MasterTarifPage` yang sudah ada, cukup dibedakan lewat `RolesGuard` per halaman, bukan lewat app/port beda | Audiencenya staff yang sama yang sudah login ke `clinic-console`; app terpisah cuma nambah auth ganda & ops overhead tanpa benefit (dikonfirmasi user, 18 Juli 2026) |
| Maintenance platform-wide (lintas klinik) | Butuh **app ke-5** terpisah (kerja sebutan sementara: `ops-console`), dipakai tim internal SIM-Klinik sendiri, BUKAN staff klinik | User (pemilik SaaS) konfirmasi mereka sendiri butuh akses maintenance lintas tenant (data dokter/klinik semua tenant) — beda actor dari `StaffProfile` yang selalu terikat 1 `tenantId`. Lihat Open Questions §8 poin 7 soal model data-nya |
| RBAC: enum tetap vs dinamis | **Migrasi ke RBAC dinamis** (`Role`/`Permission`/`RolePermission`, DB-driven) — mengganti `StaffRole` enum tetap | Dikonfirmasi user (18 Juli 2026), mengadopsi desain dari `SQLQuery_ManajemenUser&RBAC.sql` yang dikasih atasan. Trade-off: `RolesGuard` yang sudah jalan (enum, in-memory) harus di-rombak jadi permission-check berbasis DB (butuh caching). Detail di 3.10 |
| Scope Master Spesialis | **Tenant-scoped**, bukan taksonomi global | Dikonfirmasi user (18 Juli 2026): tiap klinik atur daftar spesialisasi sendiri, bukan daftar nasional yang di-share lintas tenant seperti `ServiceCategory`. Detail di 3.9 |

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

### 3.9 Dokter, Spesialisasi & Jadwal Praktik

Sumber: `Detail Struktur Tabel Klinik 1.0.docx` (dari atasan user, 18 Juli 2026) — diadaptasi ke konvensi Prisma & multi-tenant kita (semua tabel di dokumen asli **tidak** punya `tenant_id`; ditambahkan di sini karena skema aslinya sepertinya diasumsikan 1 klinik/1 DB, bukan SaaS multi-tenant).

```prisma
// TENANT-SCOPED (dikonfirmasi user, 18 Juli 2026 — beda dari ServiceCategory yang global)
model Specialization {
  id       String @id @default(uuid())
  tenantId String
  code     String // "SP-001"
  name     String // "Spesialis Penyakit Dalam"

  clinic       Clinic                @relation(fields: [tenantId], references: [id])
  doctors      DoctorProfile[]
  poliMappings SpecializationPoli[]

  @@unique([tenantId, code])
  @@index([tenantId])
}

// Tabel penghubung many-to-many — 1 spesialisasi bisa praktik di beberapa poli/unit,
// 1 poli bisa menerima beberapa spesialisasi (rel_spesialis_unit di dokumen asli;
// "unit_pelayanan" di dokumen = Poli yang sudah ada di 3.2, tidak dibuat model baru)
model SpecializationPoli {
  id               String  @id @default(uuid())
  specializationId String
  poliId           String
  isActive         Boolean @default(true)

  specialization Specialization @relation(fields: [specializationId], references: [id])
  poli           Poli           @relation(fields: [poliId], references: [id])

  @@unique([specializationId, poliId])
}

// Master Dokter — terpisah dari User/StaffProfile (sama pola dengan PatientProfile
// terpisah dari User, lihat 3.1): dokter bisa didaftarkan sebagai roster/master data
// duluan (NIK, SIP) sebelum tentu punya akun login sendiri.
model DoctorProfile {
  id               String  @id @default(uuid())
  tenantId         String
  specializationId String
  staffProfileId   String? @unique // diisi kalau dokter ini juga punya akun login (StaffProfile role DOCTOR)
  nik              String
  fullName         String  // termasuk gelar, misal "dr. Andi Wijaya, Sp.PD"
  licenseNumber    String  // no_izin_praktek (SIP)
  isActive         Boolean @default(true)

  clinic         Clinic          @relation(fields: [tenantId], references: [id])
  specialization Specialization  @relation(fields: [specializationId], references: [id])
  staffProfile   StaffProfile?   @relation(fields: [staffProfileId], references: [id])
  schedules      DoctorSchedule[]

  @@unique([tenantId, nik])
  @@index([tenantId])
}

model DoctorSchedule {
  id           String   @id @default(uuid())
  tenantId     String
  doctorId     String
  poliId       String
  dayOfWeek    Int      // 1=Senin ... 7=Minggu (dari "hari" di dokumen asli, dibikin Int biar gampang dicek konflik)
  startTime    String   // "08:00" — disimpan String (bukan DateTime) karena cuma jam-menit berulang tiap minggu, bukan tanggal spesifik
  endTime      String   // "12:00"
  patientQuota Int      // kuota_pasien

  clinic Clinic        @relation(fields: [tenantId], references: [id])
  doctor DoctorProfile @relation(fields: [doctorId], references: [id])
  poli   Poli          @relation(fields: [poliId], references: [id])
  exceptions DoctorScheduleException[]

  @@index([tenantId, doctorId])
  @@index([tenantId, poliId, dayOfWeek])
}

// TAMBAHAN dari rekomendasi kita — tidak ada di dokumen asli, tapi "cuti dokter" di
// Next Steps §9 butuh cara override jadwal mingguan di 1 tanggal spesifik.
model DoctorScheduleException {
  id               String   @id @default(uuid())
  tenantId         String
  doctorScheduleId String
  exceptionDate    DateTime // tanggal spesifik yang di-override
  isAvailable      Boolean  @default(false) // false = cuti/libur; true = buka di luar kuota normal
  reason           String?

  doctorSchedule DoctorSchedule @relation(fields: [doctorScheduleId], references: [id])

  @@unique([doctorScheduleId, exceptionDate])
  @@index([tenantId])
}
```

> **Kenapa `DoctorProfile` terpisah dari `StaffProfile`:** dokter itu master data medis (NIK, SIP) yang bisa didaftarkan admin klinik duluan (mis. saat onboarding dokter baru), sebelum dokter itu tentu dikasih akun login. `staffProfileId` nullable jadi jembatan opsional kalau dokter itu juga perlu login ke `clinic-console`. Ini pola yang sama seperti `PatientProfile` vs `User` di 3.1.

### 3.10 RBAC Dinamis — Role & Permission (menggantikan `StaffRole` enum tetap)

Sumber: `SQLQuery_ManajemenUser&RBAC.sql` (dari atasan user, 18 Juli 2026), dikonfirmasi user untuk diadopsi menggantikan `StaffRole` enum yang sudah jalan.

```prisma
// GLOBAL — katalog fitur/permission, dikelola developer platform, SAMA untuk semua tenant
model Permission {
  id        String @id @default(uuid())
  name      String @unique // "pasien:create", "kasir:pay", "stok:opname"
  menuGroup String // "Pendaftaran", "Kasir", "Farmasi" — buat grouping di UI Master Role
  description String?

  rolePermissions RolePermission[]
}

// TENANT-SCOPED — role bisa dikustom per klinik (bukan fixed enum lagi)
model Role {
  id          String  @id @default(uuid())
  tenantId    String
  name        String  // "Dokter", "Kasir", "Admin Gudang", atau nama custom klinik
  description String?

  clinic          Clinic           @relation(fields: [tenantId], references: [id])
  rolePermissions RolePermission[]
  staffProfiles   StaffProfile[]

  @@unique([tenantId, name])
}

model RolePermission {
  id           String @id @default(uuid())
  roleId       String
  permissionId String

  role       Role       @relation(fields: [roleId], references: [id], onDelete: Cascade)
  permission Permission @relation(fields: [permissionId], references: [id], onDelete: Cascade)

  @@unique([roleId, permissionId])
}
```

**Perubahan di `StaffProfile`** (field `role StaffRole` enum dihapus, diganti `roleId`):

```prisma
model StaffProfile {
  id                 String  @id @default(uuid())
  userId             String  @unique
  tenantId           String
  roleId             String
  fullName           String?
  isSuperAdminTenant Boolean @default(false) // akses mutlak ke semua menu DI TENANT INI SAJA

  user   User   @relation(fields: [userId], references: [id])
  clinic Clinic @relation(fields: [tenantId], references: [id])
  role   Role   @relation(fields: [roleId], references: [id])

  @@index([tenantId])
}
```

> **`isSuperAdminTenant` BUKAN "Platform Super-Admin".** Field ini di-scope ke 1 `tenantId` (bypass permission check di klinik itu saja) — fungsinya mirip `CLINIC_ADMIN` yang sudah ada, cuma lebih eksplisit. Ini **beda** dari "Platform Super-Admin" (`ops-console`, lintas semua tenant) yang dibahas di Open Questions §8 poin 7 — itu masih open, belum resolved oleh perubahan ini.

**Migrasi `RolesGuard` — dari enum in-memory ke permission DB-driven:**

`RolesGuard` yang sekarang (`apps/api/src/auth/guards/roles.guard.ts`) cuma bandingin `user.role` (klaim JWT, enum) dengan `@Roles(StaffRole.X)`. Setelah migrasi, JWT payload staff perlu bawa daftar `permission.name` (di-resolve saat login dari `Role → RolePermission → Permission`, di-cache di JWT supaya nggak query DB tiap request), dan guard baru (`PermissionsGuard`) cek keanggotaan permission, bukan role:

```typescript
// Ganti @Roles(StaffRole.CLINIC_ADMIN) → @RequirePermission('master-tarif:update')
@RequirePermission('master-tarif:update')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Put('master-data/procedure-types/:id')
updateProcedureType() { ... }
```

> **Trade-off:** permission di JWT berarti kalau admin ubah permission suatu role di tengah sesi, staff yang sudah login nggak langsung kena efeknya sampai token expired/refresh (max sesuai `JWT_EXPIRES_IN`). Ini trade-off yang wajar untuk kebanyakan SaaS (permission change bukan operasi darurat), tapi perlu didokumentasikan supaya nggak jadi bug report "kok belum keupdate".

**Seed data yang wajib ada** sebelum `RolesGuard` lama dimatikan: migrasi 4 role existing (`DOCTOR`, `NURSE`, `ADMIN`, `CLINIC_ADMIN`) jadi row `Role` per tenant + seed `Permission` sesuai daftar endpoint yang sudah ada, supaya staff yang sudah terdaftar nggak kehilangan akses pas migrasi jalan.

### 3.11 Audit Log

Sumber: `SQLQuery_ManajemenUser&RBAC.sql`. Belum ada di desain kita sebelumnya — direkomendasikan kuat mengingat BRD §5.1 soal keamanan data medis & kepatuhan Kemenkes.

```prisma
enum AuditActionType {
  INSERT
  UPDATE
  DELETE
  LOGIN
  LOGOUT
}

model AuditLog {
  id         String          @id @default(uuid())
  tenantId   String
  userId     String?         // nullable: aksi bisa gagal-login (user belum tentu valid)
  actionAt   DateTime        @default(now())
  tableName  String          // "PatientProfile", "VisitTransaction", dst
  actionType AuditActionType
  recordId   String?
  oldData    Json?
  newData    Json?
  ipAddress  String?
  userAgent  String?

  clinic Clinic @relation(fields: [tenantId], references: [id])
  user   User?  @relation(fields: [userId], references: [id], onDelete: SetNull)

  @@index([tenantId, actionAt])
  @@index([tenantId, tableName, recordId])
}
```

> **Cara isi tabel ini tanpa nulis manual di tiap service:** pertimbangkan Prisma [client extension](https://www.prisma.io/docs/orm/prisma-client/client-extensions) yang intercept semua `create`/`update`/`delete` query dan otomatis nulis row `AuditLog` — daripada manual panggil di 30+ service method dan pasti ada yang kelewat.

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
| **SuperAdmin** (belum diimplementasi) | `ops-console` (app baru): Master Dokter/Klinik/Pasien lintas tenant, katalog `SubscriptionPlan`, moderasi listing direktori | Actor platform-level, TIDAK terikat 1 `tenantId` — beda dari 4 aktor di atas. Lihat Open Questions §8 poin 7 |

**Pattern penting:** beberapa halaman **1 route, isi beda per role** (misal `/patients/:id`) — enforcement WAJIB di backend (guard), bukan cuma disembunyikan di frontend.

> **Update 18 Juli 2026:** contoh di bawah pakai `@Roles()` + enum (arsitektur lama). Sudah diputuskan migrasi ke RBAC dinamis (`@RequirePermission()`, lihat 3.10) — contoh ini dipertahankan sebagai referensi pola lama sampai migrasi selesai, jangan dipakai buat kode baru.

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
7. ~~**Model data untuk SuperAdmin (platform-wide)**~~ ✅ Resolved (24 Juli 2026): **opsi B** dipilih & diimplementasikan — model terpisah `PlatformAdmin` (bukan reuse `StaffProfile` dengan `tenantId` nullable), konsisten filosofi "eksplisit lebih aman daripada implisit" di keputusan RLS (#2). `PlatformAdmin` sama sekali tidak punya `tenantId`, guard terpisah (`PlatformAdminGuard`), tidak diintegrasikan ke sistem `Role`/`Permission` tenant-scoped. App `ops-console` (`apps/ops-console`) sudah di-scaffold dengan scope kecil (list semua klinik + ubah `ClinicStatus`), bukan admin panel penuh — lihat CLAUDE.md bullet "Platform Super-Admin (`ops-console`)" untuk detail implementasi.

   | Opsi | Kelebihan | Kekurangan |
   |---|---|---|
   | A. Reuse `StaffProfile`, `tenantId` dibikin nullable, tambah `StaffRole.SUPER_ADMIN` | Sedikit model baru, guard existing (`RolesGuard`) bisa dipakai lagi | Setiap query yang asumsi `tenantId` selalu ada harus di-audit ulang biar nggak ada bug null-check kelewat — sekali lolos, `SUPER_ADMIN` bisa kebaca query lintas tenant secara nggak sengaja |
   | **B. Model terpisah** (`PlatformAdmin`, bukan `StaffProfile`) — **dipilih** | Isolasi penuh dari kode tenant-scoped, RLS sama sekali nggak menyentuh actor ini secara eksplisit — sesuai semangat "defense-in-depth" di keputusan #2 | Perlu guard/strategy JWT terpisah (duplikasi kecil dari `JwtAuthGuard`/`RolesGuard`) |
8. ~~**Struktur tabel dari atasan**~~ ✅ Resolved sebagian (18 Juli 2026): sudah dapat detail lengkap `Detail Struktur Tabel Klinik 1.0.docx` (ERD Fasyankes: Master Spesialis, Master Unit Pelayanan, Master Dokter, Jadwal Dokter) dan `SQLQuery_ManajemenUser&RBAC.sql` (modul RBAC). Sudah dituangkan ke 3.9–3.11. **Dikonfirmasi:** semua tabel di dokumen asli sengaja tidak punya `tenant_id` (bukan kelalaian — kemungkinan ERD memang cuma digambar sederhana), sudah ditambahkan eksplisit di skema kita mengikuti keputusan RLS (#2). Belum ada `mst_tenant` (persis `Clinic` kita) yang dilihat langsung — direferensikan di SQL tapi tidak ditunjukkan strukturnya.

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
- [ ] Master data pages tenant-scoped di `clinic-console`: Master Dokter, Master Spesialisasi, Jadwal Dokter, Master Obat (perluasan dari `Medicine` yang sudah ada) — ikuti pola `MasterTarifPage` yang sudah ada (lihat 2, 3.9, 5)
- [x] Desain & scaffold `ops-console` (app ke-5, platform-wide/SuperAdmin) — keputusan model data opsi B (Open Questions §8 poin 7, resolved 24 Juli 2026), lihat CLAUDE.md
- [ ] **Implementasi schema Prisma** untuk 3.9 (`Specialization`, `SpecializationPoli`, `DoctorProfile`, `DoctorSchedule`, `DoctorScheduleException`), 3.10 (`Permission`, `Role`, `RolePermission`, ubah `StaffProfile.role` enum → `roleId`), 3.11 (`AuditLog`) — belum ditulis ke `schema.prisma` asli, baru di dokumen ini (lihat catatan proses di bawah)
- [ ] **Migrasi `RolesGuard` → `PermissionsGuard`** (3.10) — termasuk seed `Role`/`Permission` dari 4 role existing supaya staff lama tidak kehilangan akses
- [ ] Guard/decorator baru `@RequirePermission()` menggantikan `@Roles()` secara bertahap di semua controller yang sudah pakai `@Roles()` (lihat daftar existing usage: `PATCH /clinics/me`, dll)

> **Catatan proses (18 Juli 2026):** perubahan schema di atas (3.9–3.11) baru ditulis di dokumen ini, **belum diterapkan ke `apps/api/prisma/schema.prisma`** atau kode `RolesGuard`/`roles.decorator.ts` yang sebenarnya — sengaja tidak diedit langsung di sesi ini karena ada indikasi file `schema.prisma` yang terbaca tidak konsisten dengan versi yang sudah di-pull user (butuh verifikasi lingkungan lebih dulu). Terapkan lewat Claude Code di environment dev yang sudah terverifikasi (`pnpm db:migrate` bisa langsung dites di situ), bukan copy-paste manual.

---

*Dokumen ini adalah rangkuman diskusi teknis, bukan spesifikasi final. Update sesuai perkembangan requirement dari stakeholder.*
