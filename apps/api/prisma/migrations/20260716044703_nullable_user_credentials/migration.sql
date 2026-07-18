-- AlterTable
ALTER TABLE "User" ALTER COLUMN "email" DROP NOT NULL,
ALTER COLUMN "passwordHash" DROP NOT NULL;

-- Staff WAJIB email+passwordHash; pasien (guest/walk-in) boleh tanpa keduanya.
-- Tidak bisa dinyatakan lewat Prisma schema (butuh conditional CHECK), jadi ditambahkan manual di sini.
ALTER TABLE "User" ADD CONSTRAINT "staff_must_have_credentials"
  CHECK ("userType" <> 'STAFF' OR ("email" IS NOT NULL AND "passwordHash" IS NOT NULL));
