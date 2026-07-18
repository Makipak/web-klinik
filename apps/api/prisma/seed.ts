import { PrismaClient, StaffRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';

// Seed akun uji coba untuk login staff (clinic-console) — sampai ada UI provisioning
// staf oleh ClinicAdmin, akun ini yang dipakai buat coba login dokter/perawat/dst secara nyata.
// Idempotent: aman dijalankan berkali-kali (upsert by email / slug).

const prisma = new PrismaClient();
const PASSWORD_SALT_ROUNDS = 10;
const SEED_PASSWORD = 'password123';

async function upsertStaff(email: string, fullName: string, role: StaffRole, tenantId: string) {
  const passwordHash = await bcrypt.hash(SEED_PASSWORD, PASSWORD_SALT_ROUNDS);
  await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      passwordHash,
      userType: 'STAFF',
      staffProfile: { create: { tenantId, role, fullName } },
    },
  });
  console.log(`  - ${email} / ${SEED_PASSWORD} (${role}) — ${fullName}`);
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
  console.log('Akun staff:');
  await upsertStaff('admin@kliniksehatjaya.test', 'ClinicAdmin', StaffRole.CLINIC_ADMIN, clinic.id);
  await upsertStaff('dokter@kliniksehatjaya.test', 'Dokter', StaffRole.DOCTOR, clinic.id);
  await upsertStaff('perawat@kliniksehatjaya.test', 'Perawat', StaffRole.NURSE, clinic.id);
  await upsertStaff('admin.klinik@kliniksehatjaya.test', 'Administrasi', StaffRole.ADMIN, clinic.id);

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
