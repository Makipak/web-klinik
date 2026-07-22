-- Ditulis manual (bukan hasil `prisma migrate dev`) karena environment ini non-interactive
-- (lihat gotcha "prisma migrate dev gagal ... non-interactive" di CLAUDE.md). DDL dihasilkan dari
-- `prisma migrate diff --from-schema-datasource --to-schema-datamodel`, lalu ditata ulang manual
-- supaya urutan operasi StaffProfile aman untuk data yang sudah ada (lihat blok "Data migration"
-- di bawah) — diff mentah Prisma menggabungkan DROP COLUMN "role" + ADD COLUMN "roleId" NOT NULL
-- dalam satu statement, yang gagal kalau tabel StaffProfile sudah berisi baris.

-- ============================================================
-- 9. RBAC Dinamis — Role & Permission (technical design doc §3.10)
-- ============================================================

-- CreateTable
CREATE TABLE "Permission" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "menuGroup" TEXT NOT NULL,
    "description" TEXT,

    CONSTRAINT "Permission_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Permission_name_key" ON "Permission"("name");

-- CreateTable
CREATE TABLE "Role" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,

    CONSTRAINT "Role_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Role_tenantId_name_key" ON "Role"("tenantId", "name");

-- AddForeignKey
ALTER TABLE "Role" ADD CONSTRAINT "Role_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Clinic"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "RolePermission" (
    "id" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "permissionId" TEXT NOT NULL,

    CONSTRAINT "RolePermission_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "RolePermission_roleId_permissionId_key" ON "RolePermission"("roleId", "permissionId");

-- AddForeignKey
ALTER TABLE "RolePermission" ADD CONSTRAINT "RolePermission_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RolePermission" ADD CONSTRAINT "RolePermission_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES "Permission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ============================================================
-- StaffProfile: role (StaffRole enum) -> roleId (FK ke Role) + isSuperAdminTenant
-- ============================================================

-- AlterTable (roleId nullable dulu — belum bisa NOT NULL sebelum di-backfill di bawah)
ALTER TABLE "StaffProfile" ADD COLUMN "roleId" TEXT;
ALTER TABLE "StaffProfile" ADD COLUMN "isSuperAdminTenant" BOOLEAN NOT NULL DEFAULT false;

-- Data migration: bikin 1 Role per (tenantId, role lama) yang benar-benar dipakai,
-- supaya staff existing tidak kehilangan akses saat kolom "role" enum di-drop.
-- Role.name sengaja disamakan persis dengan token enum lama (DOCTOR/NURSE/ADMIN/CLINIC_ADMIN)
-- supaya kompatibel dengan clinic-console (ROLE_LABEL map & STAFF_ROLE_TO_APP_ROLE) tanpa
-- perlu ubah kode frontend.
INSERT INTO "Role" ("id", "tenantId", "name", "description")
SELECT gen_random_uuid(), sp."tenantId", sp."role"::text,
       'Migrasi otomatis dari StaffRole enum lama (' || sp."role"::text || ')'
FROM (SELECT DISTINCT "tenantId", "role" FROM "StaffProfile") sp;

UPDATE "StaffProfile" sp
SET "roleId" = r."id"
FROM "Role" r
WHERE r."tenantId" = sp."tenantId" AND r."name" = sp."role"::text;

-- CLINIC_ADMIN lama diberi isSuperAdminTenant = true (bypass permission check di tenant-nya) —
-- ini eksplisit dimaksudkan sebagai pengganti CLINIC_ADMIN lama, lihat technical design doc §3.10.
UPDATE "StaffProfile" SET "isSuperAdminTenant" = true WHERE "role"::text = 'CLINIC_ADMIN';

-- Semua StaffProfile pasti kebagian roleId di atas (setiap tenantId+role kombinasi sudah
-- dibikinkan Role-nya persis di INSERT sebelumnya), jadi aman di-NOT NULL-kan sekarang.
ALTER TABLE "StaffProfile" ALTER COLUMN "roleId" SET NOT NULL;
ALTER TABLE "StaffProfile" DROP COLUMN "role";
DROP TYPE "StaffRole";

-- AddForeignKey
ALTER TABLE "StaffProfile" ADD CONSTRAINT "StaffProfile_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ============================================================
-- 8. Dokter, Spesialisasi & Jadwal Praktik (technical design doc §3.9)
-- ============================================================

-- CreateTable
CREATE TABLE "Specialization" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Specialization_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Specialization_tenantId_idx" ON "Specialization"("tenantId");
CREATE UNIQUE INDEX "Specialization_tenantId_code_key" ON "Specialization"("tenantId", "code");

-- AddForeignKey
ALTER TABLE "Specialization" ADD CONSTRAINT "Specialization_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Clinic"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "SpecializationPoli" (
    "id" TEXT NOT NULL,
    "specializationId" TEXT NOT NULL,
    "poliId" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "SpecializationPoli_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SpecializationPoli_specializationId_poliId_key" ON "SpecializationPoli"("specializationId", "poliId");

-- AddForeignKey
ALTER TABLE "SpecializationPoli" ADD CONSTRAINT "SpecializationPoli_specializationId_fkey" FOREIGN KEY ("specializationId") REFERENCES "Specialization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "SpecializationPoli" ADD CONSTRAINT "SpecializationPoli_poliId_fkey" FOREIGN KEY ("poliId") REFERENCES "Poli"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "DoctorProfile" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "specializationId" TEXT NOT NULL,
    "staffProfileId" TEXT,
    "nik" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "licenseNumber" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "DoctorProfile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DoctorProfile_staffProfileId_key" ON "DoctorProfile"("staffProfileId");
CREATE INDEX "DoctorProfile_tenantId_idx" ON "DoctorProfile"("tenantId");
CREATE UNIQUE INDEX "DoctorProfile_tenantId_nik_key" ON "DoctorProfile"("tenantId", "nik");

-- AddForeignKey
ALTER TABLE "DoctorProfile" ADD CONSTRAINT "DoctorProfile_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Clinic"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "DoctorProfile" ADD CONSTRAINT "DoctorProfile_specializationId_fkey" FOREIGN KEY ("specializationId") REFERENCES "Specialization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "DoctorProfile" ADD CONSTRAINT "DoctorProfile_staffProfileId_fkey" FOREIGN KEY ("staffProfileId") REFERENCES "StaffProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "DoctorSchedule" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "doctorId" TEXT NOT NULL,
    "poliId" TEXT NOT NULL,
    "dayOfWeek" INTEGER NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "patientQuota" INTEGER NOT NULL,

    CONSTRAINT "DoctorSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DoctorSchedule_tenantId_doctorId_idx" ON "DoctorSchedule"("tenantId", "doctorId");
CREATE INDEX "DoctorSchedule_tenantId_poliId_dayOfWeek_idx" ON "DoctorSchedule"("tenantId", "poliId", "dayOfWeek");

-- AddForeignKey
ALTER TABLE "DoctorSchedule" ADD CONSTRAINT "DoctorSchedule_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Clinic"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "DoctorSchedule" ADD CONSTRAINT "DoctorSchedule_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "DoctorProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "DoctorSchedule" ADD CONSTRAINT "DoctorSchedule_poliId_fkey" FOREIGN KEY ("poliId") REFERENCES "Poli"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "DoctorScheduleException" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "doctorScheduleId" TEXT NOT NULL,
    "exceptionDate" TIMESTAMP(3) NOT NULL,
    "isAvailable" BOOLEAN NOT NULL DEFAULT false,
    "reason" TEXT,

    CONSTRAINT "DoctorScheduleException_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DoctorScheduleException_tenantId_idx" ON "DoctorScheduleException"("tenantId");
CREATE UNIQUE INDEX "DoctorScheduleException_doctorScheduleId_exceptionDate_key" ON "DoctorScheduleException"("doctorScheduleId", "exceptionDate");

-- AddForeignKey
ALTER TABLE "DoctorScheduleException" ADD CONSTRAINT "DoctorScheduleException_doctorScheduleId_fkey" FOREIGN KEY ("doctorScheduleId") REFERENCES "DoctorSchedule"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ============================================================
-- 10. Audit Log (technical design doc §3.11)
-- ============================================================

-- CreateEnum
CREATE TYPE "AuditActionType" AS ENUM ('INSERT', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT');

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT,
    "actionAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tableName" TEXT NOT NULL,
    "actionType" "AuditActionType" NOT NULL,
    "recordId" TEXT,
    "oldData" JSONB,
    "newData" JSONB,
    "ipAddress" TEXT,
    "userAgent" TEXT,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AuditLog_tenantId_actionAt_idx" ON "AuditLog"("tenantId", "actionAt");
CREATE INDEX "AuditLog_tenantId_tableName_recordId_idx" ON "AuditLog"("tenantId", "tableName", "recordId");

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Clinic"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
