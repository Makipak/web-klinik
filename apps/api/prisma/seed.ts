import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

// Seed akun uji coba untuk login staff (clinic-console) — sampai ada UI provisioning
// staf oleh ClinicAdmin, akun ini yang dipakai buat coba login dokter/perawat/dst secara nyata.
// Idempotent: aman dijalankan berkali-kali (upsert by email / slug / nama Role / nama Permission).

const prisma = new PrismaClient();
const PASSWORD_SALT_ROUNDS = 10;
const SEED_PASSWORD = 'password123';

// Katalog Permission — cuma untuk endpoint yang sudah benar-benar di-gate lewat
// @RequirePermission(). Tambah baris di sini kalau ada endpoint baru yang dikasih itu.
const PERMISSIONS: { name: string; menuGroup: string; description: string }[] = [
  { name: 'clinics:update', menuGroup: 'Profil Klinik', description: 'Ubah data profil klinik (PATCH /clinics/me)' },
  {
    name: 'doctors:manage',
    menuGroup: 'Dokter & Jadwal',
    description: 'Kelola spesialisasi, roster dokter, dan jadwal praktik',
  },
  { name: 'roles:manage', menuGroup: 'Manajemen Akses', description: 'Kelola Role & Permission (Master Role)' },
  {
    name: 'staff:manage',
    menuGroup: 'Kelola Staff',
    description: 'Tambah & lihat daftar staf klinik (buat akun dokter, farmasi/kasir, admin baru)',
  },
  {
    name: 'tariffs:manage',
    menuGroup: 'Master Tarif',
    description: 'Kelola tarif konsultasi (ConsultationType) yang dipakai dokter saat submit konsultasi',
  },
];

// Role default per tenant — hasil migrasi dari StaffRole enum lama (DOCTOR/NURSE/ADMIN/CLINIC_ADMIN,
// lihat prisma/migrations/20260718160000_.../migration.sql). Nama Role di sini cuma kebiasaan
// (buat gampang dikenali di data seed) — dashboard/sidebar clinic-console TIDAK LAGI baca nama
// ini secara string-match (lihat gotcha di CLAUDE.md: klinik yang daftar sendiri bisa kasih nama
// Role apa saja), melainkan baca `Role.kind` (RoleKind enum) di bawah.
// CLINIC_ADMIN dapat SEMUA permission di katalog (setara isSuperAdminTenant, lihat upsertStaff);
// role lain sengaja kosong dulu sampai ada kebutuhan nyata buat dikasih permission spesifik.
const DEFAULT_ROLE_PERMISSIONS: Record<string, string[]> = {
  CLINIC_ADMIN: PERMISSIONS.map((p) => p.name),
  DOCTOR: [],
  NURSE: [],
  ADMIN: [],
};

const DEFAULT_ROLE_KIND: Record<string, 'CLINIC_ADMIN' | 'DOCTOR' | 'FARMASI_KASIR' | 'ADMIN'> = {
  CLINIC_ADMIN: 'CLINIC_ADMIN',
  DOCTOR: 'DOCTOR',
  NURSE: 'FARMASI_KASIR',
  ADMIN: 'ADMIN',
};

// GLOBAL — katalog kode ICD-10 buat autocomplete di form Konsultasi (lihat Icd10Controller).
// Bukan daftar resmi WHO lengkap (14.000+ kode) — cuma subset diagnosis yang paling sering
// dipakai di klinik umum/gigi/anak (cocok dengan Poli seed di seedSampleClinicalData), supaya
// dropdown autocomplete tetap relevan. Dokter tetap bebas isi MedicalRecord.icd10Code manual
// dengan kode di luar daftar ini kalau perlu.
const ICD10_CODES: { code: string; name: string }[] = [
  // Saluran napas
  { code: 'J00', name: 'Nasofaringitis akut (common cold)' },
  { code: 'J02.9', name: 'Faringitis akut, tidak spesifik' },
  { code: 'J03.9', name: 'Tonsilitis akut, tidak spesifik' },
  { code: 'J01.9', name: 'Sinusitis akut, tidak spesifik' },
  { code: 'J06.9', name: 'Infeksi saluran napas atas akut, tidak spesifik' },
  { code: 'J20.9', name: 'Bronkitis akut, tidak spesifik' },
  { code: 'J21.9', name: 'Bronkiolitis akut, tidak spesifik' },
  { code: 'J18.9', name: 'Pneumonia, tidak spesifik' },
  { code: 'J45.9', name: 'Asma, tidak spesifik' },
  { code: 'J44.9', name: 'Penyakit paru obstruktif kronik, tidak spesifik' },
  { code: 'R05', name: 'Batuk' },
  { code: 'R06.0', name: 'Sesak napas' },
  // Saluran cerna
  { code: 'K29.7', name: 'Gastritis, tidak spesifik' },
  { code: 'K30', name: 'Dispepsia' },
  { code: 'K21.9', name: 'Penyakit refluks gastroesofagus tanpa esofagitis' },
  { code: 'K25.9', name: 'Ulkus lambung, tidak spesifik' },
  { code: 'K52.9', name: 'Gastroenteritis dan kolitis non-infeksi, tidak spesifik' },
  { code: 'A09', name: 'Diare dan gastroenteritis diduga infeksi' },
  { code: 'K59.0', name: 'Konstipasi' },
  { code: 'R10.4', name: 'Nyeri perut lainnya dan tidak spesifik' },
  { code: 'R11', name: 'Mual dan muntah' },
  // Infeksi umum
  { code: 'A90', name: 'Demam dengue' },
  { code: 'A91', name: 'Demam berdarah dengue' },
  { code: 'A00', name: 'Kolera' },
  { code: 'A01.0', name: 'Demam tifoid' },
  { code: 'B34.9', name: 'Infeksi virus, tidak spesifik' },
  { code: 'B01.9', name: 'Varisela tanpa komplikasi' },
  { code: 'B05.9', name: 'Campak tanpa komplikasi' },
  { code: 'A37.9', name: 'Pertusis, tidak spesifik' },
  { code: 'R50.9', name: 'Demam, tidak spesifik' },
  // Kardiovaskular & metabolik
  { code: 'I10', name: 'Hipertensi esensial (primer)' },
  { code: 'E11.9', name: 'Diabetes melitus tipe 2 tanpa komplikasi' },
  { code: 'E10.9', name: 'Diabetes melitus tipe 1 tanpa komplikasi' },
  { code: 'E78.5', name: 'Hiperlipidemia, tidak spesifik' },
  { code: 'E66.9', name: 'Obesitas, tidak spesifik' },
  { code: 'E04.9', name: 'Goiter non-toksik, tidak spesifik' },
  // Kulit
  { code: 'L23.9', name: 'Dermatitis kontak alergi, penyebab tidak spesifik' },
  { code: 'L30.9', name: 'Dermatitis, tidak spesifik' },
  { code: 'L20.9', name: 'Dermatitis atopik, tidak spesifik' },
  { code: 'B35.9', name: 'Dermatofitosis, tidak spesifik' },
  { code: 'L08.9', name: 'Infeksi lokal kulit dan jaringan subkutan, tidak spesifik' },
  { code: 'L50.9', name: 'Urtikaria, tidak spesifik' },
  { code: 'L70.9', name: 'Akne, tidak spesifik' },
  // Muskuloskeletal
  { code: 'M54.5', name: 'Nyeri punggung bawah' },
  { code: 'M25.5', name: 'Nyeri sendi' },
  { code: 'M79.1', name: 'Mialgia' },
  { code: 'M06.9', name: 'Artritis reumatoid, tidak spesifik' },
  { code: 'M10.9', name: 'Gout, tidak spesifik' },
  { code: 'M79.3', name: 'Panniculitis, tidak spesifik' },
  // THT & mata
  { code: 'H66.9', name: 'Otitis media, tidak spesifik' },
  { code: 'H10.9', name: 'Konjungtivitis, tidak spesifik' },
  { code: 'H61.2', name: 'Serumen (kotoran telinga)' },
  // Gigi & mulut (Poli Gigi)
  { code: 'K02.9', name: 'Karies gigi, tidak spesifik' },
  { code: 'K04.0', name: 'Pulpitis' },
  { code: 'K04.7', name: 'Abses periapikal tanpa fistula' },
  { code: 'K05.0', name: 'Gingivitis akut' },
  { code: 'K05.1', name: 'Gingivitis kronis' },
  { code: 'K05.3', name: 'Periodontitis kronis' },
  { code: 'K08.1', name: 'Kehilangan gigi karena kecelakaan/pencabutan/penyakit periodontal lokal' },
  { code: 'K08.8', name: 'Gangguan gigi dan jaringan penyangga lainnya' },
  { code: 'K13.7', name: 'Lesi mukosa mulut lainnya, tidak spesifik' },
  { code: 'K12.0', name: 'Stomatitis aftosa berulang' },
  // Anak (Poli Anak)
  { code: 'P59.9', name: 'Ikterus neonatal, tidak spesifik' },
  { code: 'P07.3', name: 'Bayi prematur lainnya' },
  { code: 'R62.0', name: 'Keterlambatan tahap perkembangan' },
  { code: 'Z00.1', name: 'Pemeriksaan kesehatan rutin anak' },
  // Neuro & psikiatri
  { code: 'G43.9', name: 'Migrain, tidak spesifik' },
  { code: 'R51', name: 'Nyeri kepala' },
  { code: 'G47.0', name: 'Insomnia' },
  { code: 'F41.9', name: 'Gangguan cemas, tidak spesifik' },
  { code: 'F32.9', name: 'Episode depresif, tidak spesifik' },
  { code: 'R42', name: 'Pusing/vertigo' },
  // Saluran kemih & kelamin
  { code: 'N39.0', name: 'Infeksi saluran kemih, lokasi tidak spesifik' },
  { code: 'N30.9', name: 'Sistitis, tidak spesifik' },
  // Umum/lainnya
  { code: 'R53', name: 'Malaise dan kelelahan' },
  { code: 'R52.9', name: 'Nyeri, tidak spesifik' },
  { code: 'T14.9', name: 'Cedera, tidak spesifik' },
  { code: 'S00.9', name: 'Cedera superfisial kepala, tidak spesifik' },
  { code: 'Z00.0', name: 'Pemeriksaan kesehatan umum' },
];

async function seedIcd10Codes() {
  await prisma.icd10Code.createMany({ data: ICD10_CODES, skipDuplicates: true });
}

async function seedPermissions() {
  for (const permission of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { name: permission.name },
      update: { menuGroup: permission.menuGroup, description: permission.description },
      create: permission,
    });
  }
}

async function seedRolesForTenant(tenantId: string): Promise<Record<string, string>> {
  const roleIdByName: Record<string, string> = {};

  for (const roleName of Object.keys(DEFAULT_ROLE_PERMISSIONS)) {
    const role = await prisma.role.upsert({
      where: { tenantId_name: { tenantId, name: roleName } },
      update: { kind: DEFAULT_ROLE_KIND[roleName] },
      create: {
        tenantId,
        name: roleName,
        description: `Role default (migrasi dari StaffRole.${roleName})`,
        kind: DEFAULT_ROLE_KIND[roleName],
      },
    });
    roleIdByName[roleName] = role.id;

    for (const permissionName of DEFAULT_ROLE_PERMISSIONS[roleName]) {
      const permission = await prisma.permission.findUniqueOrThrow({ where: { name: permissionName } });
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: permission.id } },
        update: {},
        create: { roleId: role.id, permissionId: permission.id },
      });
    }
  }

  return roleIdByName;
}

async function upsertStaff(email: string, fullName: string, roleName: string, roleId: string, tenantId: string) {
  const passwordHash = await bcrypt.hash(SEED_PASSWORD, PASSWORD_SALT_ROUNDS);
  await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      passwordHash,
      userType: 'STAFF',
      staffProfile: {
        create: {
          tenantId,
          roleId,
          fullName,
          isSuperAdminTenant: roleName === 'CLINIC_ADMIN',
        },
      },
    },
  });
  console.log(`  - ${email} / ${SEED_PASSWORD} (${roleName}) — ${fullName}`);
}

// Akun Platform Admin (tim internal SIM-Klinik, ops-console) — model terpisah dari
// StaffProfile, TIDAK terikat tenantId. Lihat technical design doc §8 poin 7.
async function upsertPlatformAdmin(email: string, fullName: string) {
  const passwordHash = await bcrypt.hash(SEED_PASSWORD, PASSWORD_SALT_ROUNDS);
  await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      passwordHash,
      userType: 'PLATFORM_ADMIN',
      platformAdmin: { create: { fullName } },
    },
  });
  console.log(`  - ${email} / ${SEED_PASSWORD} (Platform Admin) — ${fullName}`);
}

// Data contoh buat Dokter/Spesialisasi/Jadwal Praktik (technical design doc §3.9) — supaya
// halaman "Dokter & Jadwal" di clinic-console tidak kosong melompong saat dicoba pertama kali.
// Dokter contoh ini sengaja di-link ke staffProfileId akun "dokter@kliniksehatjaya.test" yang
// sudah ada (pola staffProfileId opsional — lihat catatan DoctorProfile di schema.prisma).
async function seedSampleClinicalData(tenantId: string) {
  const poliNames = ['Poli Umum', 'Poli Gigi', 'Poli Anak'];
  const poliIdByName: Record<string, string> = {};
  for (const name of poliNames) {
    const poli = await prisma.poli.upsert({
      where: { tenantId_name: { tenantId, name } },
      update: {},
      create: { tenantId, name },
    });
    poliIdByName[name] = poli.id;
  }

  const specialization = await prisma.specialization.upsert({
    where: { tenantId_code: { tenantId, code: 'SP-001' } },
    update: {},
    create: { tenantId, code: 'SP-001', name: 'Dokter Umum' },
  });

  const dokterUser = await prisma.user.findUnique({
    where: { email: 'dokter@kliniksehatjaya.test' },
    include: { staffProfile: true },
  });

  const doctor = await prisma.doctorProfile.upsert({
    where: { tenantId_nik: { tenantId, nik: '3200000000000001' } },
    update: {},
    create: {
      tenantId,
      specializationId: specialization.id,
      staffProfileId: dokterUser?.staffProfile?.id,
      nik: '3200000000000001',
      fullName: 'dr. Dokter Contoh',
      licenseNumber: 'SIP-0001/2026',
    },
  });

  const existingSchedule = await prisma.doctorSchedule.findFirst({
    where: { doctorId: doctor.id, poliId: poliIdByName['Poli Umum'], dayOfWeek: 1 },
  });
  if (!existingSchedule) {
    await prisma.doctorSchedule.create({
      data: {
        tenantId,
        doctorId: doctor.id,
        poliId: poliIdByName['Poli Umum'],
        dayOfWeek: 1,
        startTime: '08:00',
        endTime: '12:00',
        patientQuota: 20,
      },
    });
  }

  // Master Tarif contoh — ConsultationType gak punya unique constraint selain id, jadi idempotent
  // lewat findFirst+create (pola sama seperti existingSchedule di atas), bukan upsert.
  const existingConsultationType = await prisma.consultationType.findFirst({
    where: { tenantId, name: 'Konsultasi Dokter Umum' },
  });
  if (!existingConsultationType) {
    await prisma.consultationType.create({
      data: { tenantId, name: 'Konsultasi Dokter Umum', basePrice: 50000 },
    });
  }
}

// Klinik contoh tambahan (technical design doc §4.1 — booking poli-first butuh lebih dari 1
// klinik/dokter buat kelihatan gunanya) — dipakai buat isi pencarian & filter klinik di
// public-site `/pasien` (dan `GET /public/doctors` pada umumnya) supaya tidak cuma 1 klinik
// 1 dokter. Sengaja TIDAK dikasih StaffProfile/Role (DoctorProfile.staffProfileId nullable,
// lihat schema.prisma) — dokter di sini murni master data buat demo pencarian publik, bukan
// akun staff yang bisa login ke clinic-console.
type DoctorScheduleSeed = { poliName: string; dayOfWeek: number; startTime: string; endTime: string; patientQuota: number };
type DoctorSeed = { nik: string; fullName: string; licenseNumber: string; specializationCode: string; schedules: DoctorScheduleSeed[] };
type ClinicSeed = {
  slug: string;
  name: string;
  address: string;
  poliNames: string[];
  specializations: { code: string; name: string }[];
  doctors: DoctorSeed[];
};

const EXTRA_CLINICS: ClinicSeed[] = [
  {
    slug: 'klinik-armedika-kelapa-gading',
    name: 'Klinik Armedika Kelapa Gading',
    address: 'Komp. Ruko Gading Bukit Indah, Jl. Gading Kirana I No.10, Kelapa Gading Barat, Jakarta Utara 14240',
    poliNames: ['Poli Umum', 'Poli Gigi'],
    specializations: [
      { code: 'SP-101', name: 'Dokter Umum' },
      { code: 'SP-102', name: 'Dokter Gigi' },
    ],
    doctors: [
      {
        nik: '3200000000000101',
        fullName: 'dr. Rizki Ramadhan',
        licenseNumber: 'SIP-0101/2026',
        specializationCode: 'SP-101',
        schedules: [
          { poliName: 'Poli Umum', dayOfWeek: 1, startTime: '08:00', endTime: '12:00', patientQuota: 20 },
          { poliName: 'Poli Umum', dayOfWeek: 3, startTime: '08:00', endTime: '12:00', patientQuota: 20 },
          { poliName: 'Poli Umum', dayOfWeek: 5, startTime: '13:00', endTime: '17:00', patientQuota: 20 },
        ],
      },
      {
        nik: '3200000000000102',
        fullName: 'drg. Bagus Wicaksono',
        licenseNumber: 'SIP-0102/2026',
        specializationCode: 'SP-102',
        schedules: [
          { poliName: 'Poli Gigi', dayOfWeek: 1, startTime: '13:00', endTime: '17:00', patientQuota: 15 },
          { poliName: 'Poli Gigi', dayOfWeek: 6, startTime: '09:00', endTime: '13:00', patientQuota: 15 },
        ],
      },
    ],
  },
  {
    slug: 'klinik-muslimedika-tebet',
    name: 'Klinik Muslimedika Tebet',
    address: 'Jl. Tebet Barat I No.10, RT.4/RW.2, Tebet Bar., Kec. Tebet, Kota Jakarta Selatan',
    poliNames: ['Poli Umum', 'Poli Anak'],
    specializations: [
      { code: 'SP-201', name: 'Dokter Umum' },
      { code: 'SP-202', name: 'Spesialis Anak' },
    ],
    doctors: [
      {
        nik: '3200000000000201',
        fullName: 'dr. Intan Permatasari',
        licenseNumber: 'SIP-0201/2026',
        specializationCode: 'SP-201',
        schedules: [
          { poliName: 'Poli Umum', dayOfWeek: 7, startTime: '09:00', endTime: '12:00', patientQuota: 20 },
          { poliName: 'Poli Umum', dayOfWeek: 2, startTime: '08:00', endTime: '12:00', patientQuota: 20 },
        ],
      },
      {
        nik: '3200000000000202',
        fullName: 'dr. Amelia Putri, Sp.A',
        licenseNumber: 'SIP-0202/2026',
        specializationCode: 'SP-202',
        schedules: [
          { poliName: 'Poli Anak', dayOfWeek: 2, startTime: '09:00', endTime: '13:00', patientQuota: 15 },
          { poliName: 'Poli Anak', dayOfWeek: 4, startTime: '09:00', endTime: '13:00', patientQuota: 15 },
        ],
      },
    ],
  },
  {
    slug: 'klinik-pintar-dermaga-raya',
    name: 'Klinik Pintar Dermaga Raya',
    address: 'Jl. Dermaga Raya No.79, RT.4/RW.8, Klender, Kec. Duren Sawit, Jakarta Timur 13470',
    poliNames: ['Poli Umum', 'Poli Gigi', 'Poli Kulit'],
    specializations: [
      { code: 'SP-301', name: 'Dokter Umum' },
      { code: 'SP-302', name: 'Spesialis Kulit & Kelamin' },
      { code: 'SP-303', name: 'Dokter Gigi' },
    ],
    doctors: [
      {
        nik: '3200000000000301',
        fullName: 'dr. Yusuf Maulana',
        licenseNumber: 'SIP-0301/2026',
        specializationCode: 'SP-301',
        schedules: [
          { poliName: 'Poli Umum', dayOfWeek: 1, startTime: '09:00', endTime: '13:00', patientQuota: 20 },
          { poliName: 'Poli Umum', dayOfWeek: 6, startTime: '13:00', endTime: '16:00', patientQuota: 20 },
        ],
      },
      {
        nik: '3200000000000302',
        fullName: 'dr. Salsabila Hidayat, Sp.KK',
        licenseNumber: 'SIP-0302/2026',
        specializationCode: 'SP-302',
        schedules: [
          { poliName: 'Poli Kulit', dayOfWeek: 3, startTime: '13:00', endTime: '17:00', patientQuota: 15 },
          { poliName: 'Poli Kulit', dayOfWeek: 5, startTime: '08:00', endTime: '12:00', patientQuota: 15 },
        ],
      },
      {
        nik: '3200000000000303',
        fullName: 'drg. Wulan Anindya',
        licenseNumber: 'SIP-0303/2026',
        specializationCode: 'SP-303',
        schedules: [
          { poliName: 'Poli Gigi', dayOfWeek: 4, startTime: '08:00', endTime: '12:00', patientQuota: 15 },
        ],
      },
    ],
  },
];

async function seedClinicDoctors(tenantId: string, seed: ClinicSeed) {
  const poliIdByName: Record<string, string> = {};
  for (const name of seed.poliNames) {
    const poli = await prisma.poli.upsert({
      where: { tenantId_name: { tenantId, name } },
      update: {},
      create: { tenantId, name },
    });
    poliIdByName[name] = poli.id;
  }

  const specializationIdByCode: Record<string, string> = {};
  for (const spec of seed.specializations) {
    const specialization = await prisma.specialization.upsert({
      where: { tenantId_code: { tenantId, code: spec.code } },
      update: {},
      create: { tenantId, code: spec.code, name: spec.name },
    });
    specializationIdByCode[spec.code] = specialization.id;
  }

  for (const doc of seed.doctors) {
    const doctor = await prisma.doctorProfile.upsert({
      where: { tenantId_nik: { tenantId, nik: doc.nik } },
      update: {},
      create: {
        tenantId,
        specializationId: specializationIdByCode[doc.specializationCode],
        nik: doc.nik,
        fullName: doc.fullName,
        licenseNumber: doc.licenseNumber,
      },
    });

    for (const sched of doc.schedules) {
      const existingSchedule = await prisma.doctorSchedule.findFirst({
        where: { doctorId: doctor.id, poliId: poliIdByName[sched.poliName], dayOfWeek: sched.dayOfWeek, startTime: sched.startTime },
      });
      if (!existingSchedule) {
        await prisma.doctorSchedule.create({
          data: {
            tenantId,
            doctorId: doctor.id,
            poliId: poliIdByName[sched.poliName],
            dayOfWeek: sched.dayOfWeek,
            startTime: sched.startTime,
            endTime: sched.endTime,
            patientQuota: sched.patientQuota,
          },
        });
      }
    }
  }
}

async function main() {
  const clinic = await prisma.clinic.upsert({
    where: { slug: 'klinik-sehat-jaya' },
    update: {},
    create: {
      name: 'Klinik Sehat Jaya',
      slug: 'klinik-sehat-jaya',
      address: 'Jl. Merdeka No. 12, Bandung',
      status: 'ACTIVE',
    },
  });
  console.log(`Klinik: ${clinic.name} (${clinic.id})`);

  console.log('Katalog kode ICD-10 (subset klinik umum/gigi/anak)...');
  await seedIcd10Codes();

  console.log('RBAC (Permission & Role default)...');
  await seedPermissions();
  const roleIdByName = await seedRolesForTenant(clinic.id);

  console.log('Akun staff:');
  await upsertStaff('admin@kliniksehatjaya.test', 'ClinicAdmin', 'CLINIC_ADMIN', roleIdByName.CLINIC_ADMIN, clinic.id);
  await upsertStaff('dokter@kliniksehatjaya.test', 'Dokter', 'DOCTOR', roleIdByName.DOCTOR, clinic.id);
  await upsertStaff('perawat@kliniksehatjaya.test', 'Perawat', 'NURSE', roleIdByName.NURSE, clinic.id);
  await upsertStaff('admin.klinik@kliniksehatjaya.test', 'Administrasi', 'ADMIN', roleIdByName.ADMIN, clinic.id);

  console.log('Data contoh Poli/Spesialisasi/Dokter/Jadwal...');
  await seedSampleClinicalData(clinic.id);

  console.log('Klinik contoh tambahan (buat pencarian & filter klinik di /pasien)...');
  for (const extraClinic of EXTRA_CLINICS) {
    const clinicRecord = await prisma.clinic.upsert({
      where: { slug: extraClinic.slug },
      update: {},
      create: { name: extraClinic.name, slug: extraClinic.slug, address: extraClinic.address, status: 'ACTIVE' },
    });
    console.log(`  - ${clinicRecord.name} (${clinicRecord.id})`);
    await seedClinicDoctors(clinicRecord.id, extraClinic);
  }

  // Satu akun pasien juga, buat coba login di patient-portal tanpa perlu isi form register dulu.
  const patientPasswordHash = await bcrypt.hash(SEED_PASSWORD, PASSWORD_SALT_ROUNDS);
  await prisma.user.upsert({
    where: { email: 'pasien@contoh.test' },
    update: {},
    create: {
      email: 'pasien@contoh.test',
      phone: '081200000000',
      passwordHash: patientPasswordHash,
      userType: 'PATIENT',
      patientProfile: { create: { fullName: 'Pasien Contoh', dateOfBirth: new Date('1995-01-01') } },
    },
  });
  console.log('Akun pasien:');
  console.log(`  - pasien@contoh.test / ${SEED_PASSWORD}`);

  console.log('Akun Platform Admin (ops-console):');
  await upsertPlatformAdmin('ops@simklinik.internal', 'Ops Admin');
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
