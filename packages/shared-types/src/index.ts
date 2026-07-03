// Shared types dipakai lintas apps/api, apps/public-site, apps/patient-portal, apps/clinic-console.
// Sumber: SIM-Klinik-Technical-Design.md — HARUS tetap sinkron dengan enum di apps/api/prisma/schema.prisma.
// (Belum ada tooling auto-generate dari Prisma ke sini; kalau enum di schema.prisma berubah, update manual di sini juga.)

export enum UserType {
  PATIENT = 'PATIENT',
  STAFF = 'STAFF',
}

export enum StaffRole {
  DOCTOR = 'DOCTOR',
  NURSE = 'NURSE',
  ADMIN = 'ADMIN',
  CLINIC_ADMIN = 'CLINIC_ADMIN',
}

export enum ClinicStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  SUSPENDED = 'SUSPENDED',
}

export enum PaymentType {
  BPJS = 'BPJS',
  INSURANCE = 'INSURANCE',
  GENERAL = 'GENERAL',
}

export enum TransactionType {
  CONSULTATION = 'CONSULTATION',
  PROCEDURE = 'PROCEDURE',
}

export enum DispenseStatus {
  PENDING = 'PENDING',
  DISPENSED = 'DISPENSED',
  PARTIALLY_DISPENSED = 'PARTIALLY_DISPENSED',
}

export enum InvoiceStatus {
  UNPAID = 'UNPAID',
  PARTIALLY_PAID = 'PARTIALLY_PAID',
  PAID = 'PAID',
}

export enum ItemCategory {
  CONSULTATION = 'CONSULTATION',
  PROCEDURE = 'PROCEDURE',
  MEDICINE = 'MEDICINE',
}

export enum BillingCycle {
  MONTHS_3 = 'MONTHS_3',
  MONTHS_6 = 'MONTHS_6',
  MONTHS_12 = 'MONTHS_12',
  MONTHS_24 = 'MONTHS_24',
}

export enum SubscriptionStatus {
  TRIAL = 'TRIAL',
  ACTIVE = 'ACTIVE',
  EXPIRED = 'EXPIRED',
  CANCELLED = 'CANCELLED',
}

// --- DTO dasar, contoh starting point — tambah sesuai kebutuhan endpoint ---

export interface ClinicSummaryDto {
  id: string;
  name: string;
  slug: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  status: ClinicStatus;
}

export interface PoliSummaryDto {
  id: string;
  name: string;
  description: string | null;
}

export interface DashboardKpiDto {
  visitCountToday: number;
  visitCountThisMonth: number;
  revenueTodayIdr: number;
  revenueThisMonthIdr: number;
}
