-- Sequence buat nomor pasien global 6-digit, mulai 100000 (lihat catatan di schema.prisma).
CREATE SEQUENCE IF NOT EXISTS "patient_number_seq" START WITH 100000;

-- Nullable dulu (ada baris existing) — pola sama seperti migration role->roleId, lihat
-- gotcha "Migration manual yang mengubah kolom enum NOT NULL jadi FK" di CLAUDE.md.
ALTER TABLE "PatientProfile" ADD COLUMN "patientNumber" TEXT;

-- Backfill pasien lama, masing-masing dapat nomor unik dari sequence yang sama.
UPDATE "PatientProfile" SET "patientNumber" = nextval('patient_number_seq')::text WHERE "patientNumber" IS NULL;

ALTER TABLE "PatientProfile" ALTER COLUMN "patientNumber" SET NOT NULL;
ALTER TABLE "PatientProfile" ALTER COLUMN "patientNumber" SET DEFAULT nextval('patient_number_seq')::text;

CREATE UNIQUE INDEX "PatientProfile_patientNumber_key" ON "PatientProfile"("patientNumber");
