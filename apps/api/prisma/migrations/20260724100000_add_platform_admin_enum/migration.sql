-- Platform Super-Admin actor (ops-console) — lihat SIM-Klinik-Technical-Design.md §8 poin 7.
-- Nilai enum baru harus di-commit di migration terpisah dari migration yang memakainya
-- (Postgres menolak "unsafe use of new value" kalau dipakai di transaksi yang sama).
ALTER TYPE "UserType" ADD VALUE 'PLATFORM_ADMIN';
