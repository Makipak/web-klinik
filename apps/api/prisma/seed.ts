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
];

// Role default per tenant — hasil migrasi dari StaffRole enum lama (DOCTOR/NURSE/ADMIN/CLINIC_ADMIN,
// lihat prisma/migrations/20260718160000_.../migration.sql). Nama Role sengaja disamakan persis
// dengan token enum lama supaya konsisten dengan data yang sudah dimigrasikan & kompatibel dengan
// clinic-console (ROLE_LABEL map / STAFF_ROLE_TO_APP_ROLE) tanpa perlu ubah kode frontend.
// CLINIC_ADMIN dapat SEMUA permission di katalog (setara isSuperAdminTenant, lihat upsertStaff);
// role lain sengaja kosong dulu sampai ada kebutuhan nyata buat dikasih permission spesifik.
const DEFAULT_ROLE_PERMISSIONS: Record<string, string[]> = {
  CLINIC_ADMIN: PERMISSIONS.map((p) => p.name),
  DOCTOR: [],
  NURSE: [],
  ADMIN: [],
};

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
      update: {},
      create: { tenantId, name: roleName, description: `Role default (migrasi dari StaffRole.${roleName})` },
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
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
