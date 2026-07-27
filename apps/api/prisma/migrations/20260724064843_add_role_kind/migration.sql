-- CreateEnum
CREATE TYPE "RoleKind" AS ENUM ('CLINIC_ADMIN', 'DOCTOR', 'FARMASI_KASIR', 'ADMIN', 'CUSTOM');

-- AlterTable
-- Default CUSTOM aman buat semua baris existing (tidak perlu data-migration bertahap seperti
-- migration roleId dulu — di sini ada default yang valid buat semua baris tanpa terkecuali).
ALTER TABLE "Role" ADD COLUMN "kind" "RoleKind" NOT NULL DEFAULT 'CUSTOM';

-- Backfill best-effort untuk Role yang namanya kebetulan masih persis token migrasi StaffRole
-- lama (data seed demo + Role apa pun yang sudah dibuat sebelum migration ini dengan nama itu
-- persis). Role dengan nama lain (mis. "Doktor", "Kasir Depan") tetap CUSTOM — CLINIC_ADMIN
-- yang bersangkutan perlu pilih kind-nya manual lewat Master Role.
UPDATE "Role" SET "kind" = 'CLINIC_ADMIN' WHERE "name" = 'CLINIC_ADMIN';
UPDATE "Role" SET "kind" = 'DOCTOR' WHERE "name" = 'DOCTOR';
UPDATE "Role" SET "kind" = 'FARMASI_KASIR' WHERE "name" = 'NURSE';
UPDATE "Role" SET "kind" = 'ADMIN' WHERE "name" = 'ADMIN';
