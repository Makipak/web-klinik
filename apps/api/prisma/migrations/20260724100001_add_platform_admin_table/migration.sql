-- Model terpisah dari StaffProfile (opsi B, §8 poin 7 technical design doc): isolasi
-- penuh dari kode tenant-scoped, bukan reuse StaffProfile dengan tenantId nullable.

-- CreateTable
CREATE TABLE "PlatformAdmin" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlatformAdmin_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PlatformAdmin_userId_key" ON "PlatformAdmin"("userId");

-- AddForeignKey
ALTER TABLE "PlatformAdmin" ADD CONSTRAINT "PlatformAdmin_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Staff WAJIB email+passwordHash (lihat migration 20260716044703) — sekarang Platform Admin
-- juga wajib, karena keduanya login lewat email+password (POST /auth/login), beda dari
-- pasien yang boleh guest tanpa akun sama sekali.
ALTER TABLE "User" DROP CONSTRAINT "staff_must_have_credentials";
ALTER TABLE "User" ADD CONSTRAINT "staff_must_have_credentials"
  CHECK ("userType" NOT IN ('STAFF', 'PLATFORM_ADMIN') OR ("email" IS NOT NULL AND "passwordHash" IS NOT NULL));
