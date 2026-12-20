-- =============================================================================
-- Migración Inicial Multi-Tenant + Control Anti-Doble Reserva (PostgreSQL)
-- Tickets: PGT-1, PGT-7, PGT-15, PGT-16
-- =============================================================================

-- CreateEnum
CREATE TYPE "SportType" AS ENUM ('PADEL', 'FUTBOL', 'TENIS', 'BASQUET', 'OTRO');

-- CreateEnum
CREATE TYPE "PlanTier" AS ENUM ('SINGLE_SPORT', 'MULTI_SPORT', 'ENTERPRISE');

-- CreateEnum
CREATE TYPE "SubscriptionStatus" AS ENUM ('TRIALING', 'ACTIVE', 'PAST_DUE', 'CANCELED');

-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('PENDING_PAYMENT', 'DEPOSIT_PAID', 'CONFIRMED', 'CANCELED', 'EXPIRED', 'NO_SHOW');

-- CreateEnum
CREATE TYPE "BookingSource" AS ENUM ('ONLINE_MP', 'ONLINE_STRIPE', 'MANUAL_WA', 'MANUAL_COUNTER');

-- CreateEnum
CREATE TYPE "PaymentProvider" AS ENUM ('MERCADOPAGO', 'STRIPE');

-- CreateTable
CREATE TABLE "Organization" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "address" TEXT,
    "contactPhone" TEXT,
    "timezone" TEXT NOT NULL DEFAULT 'America/Argentina/Buenos_Aires',
    "enabledSports" "SportType"[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Organization_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Court" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sportType" "SportType" NOT NULL,
    "surface" TEXT,
    "isIndoor" BOOLEAN NOT NULL DEFAULT false,
    "hasLighting" BOOLEAN NOT NULL DEFAULT true,
    "hourlyRateCents" INTEGER NOT NULL,
    "nightRateCents" INTEGER,
    "nightStartHour" INTEGER,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "parentCourtId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Court_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SportRule" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "sportType" "SportType" NOT NULL,
    "slotDurationsMin" INTEGER[],
    "lightingSurchargeCents" INTEGER NOT NULL DEFAULT 0,
    "requiresDeposit" BOOLEAN NOT NULL DEFAULT true,
    "depositPercentage" INTEGER NOT NULL DEFAULT 30,
    "allowEquipmentRental" BOOLEAN NOT NULL DEFAULT false,
    "rulesConfig" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SportRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Booking" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "courtId" TEXT NOT NULL,
    "startTimeUtc" TIMESTAMP(3) NOT NULL,
    "endTimeUtc" TIMESTAMP(3) NOT NULL,
    "status" "BookingStatus" NOT NULL DEFAULT 'PENDING_PAYMENT',
    "source" "BookingSource" NOT NULL DEFAULT 'ONLINE_MP',
    "expiresAt" TIMESTAMP(3),
    "reminderSentAtUtc" TIMESTAMP(3),
    "totalAmountCents" INTEGER NOT NULL,
    "depositAmountCents" INTEGER NOT NULL DEFAULT 0,
    "customerName" TEXT NOT NULL,
    "customerEmail" TEXT NOT NULL,
    "customerPhone" TEXT,
    "notes" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Booking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Subscription" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "planTier" "PlanTier" NOT NULL,
    "includedSports" "SportType"[],
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'TRIALING',
    "provider" "PaymentProvider" NOT NULL,
    "externalCustomerId" TEXT,
    "externalSubscriptionId" TEXT,
    "currentPeriodStartUtc" TIMESTAMP(3),
    "currentPeriodEndUtc" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Subscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProcessedWebhookEvent" (
    "id" TEXT NOT NULL,
    "provider" "PaymentProvider" NOT NULL,
    "externalEventId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "processedAtUtc" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProcessedWebhookEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Organization_slug_key" ON "Organization"("slug");

-- CreateIndex
CREATE INDEX "Court_organizationId_idx" ON "Court"("organizationId");

-- CreateIndex
CREATE INDEX "Court_organizationId_sportType_idx" ON "Court"("organizationId", "sportType");

-- CreateIndex
CREATE INDEX "Court_parentCourtId_idx" ON "Court"("parentCourtId");

-- CreateIndex
CREATE INDEX "SportRule_organizationId_idx" ON "SportRule"("organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "SportRule_organizationId_sportType_key" ON "SportRule"("organizationId", "sportType");

-- CreateIndex
CREATE INDEX "Booking_organizationId_startTimeUtc_idx" ON "Booking"("organizationId", "startTimeUtc");

-- CreateIndex
CREATE INDEX "Booking_organizationId_status_idx" ON "Booking"("organizationId", "status");

-- CreateIndex
CREATE INDEX "Booking_courtId_startTimeUtc_status_idx" ON "Booking"("courtId", "startTimeUtc", "status");

-- CreateIndex
CREATE INDEX "Booking_status_expiresAt_idx" ON "Booking"("status", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "Subscription_organizationId_key" ON "Subscription"("organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "Subscription_externalSubscriptionId_key" ON "Subscription"("externalSubscriptionId");

-- CreateIndex
CREATE INDEX "Subscription_status_idx" ON "Subscription"("status");

-- CreateIndex
CREATE UNIQUE INDEX "ProcessedWebhookEvent_provider_externalEventId_key" ON "ProcessedWebhookEvent"("provider", "externalEventId");

-- AddForeignKey
ALTER TABLE "Court" ADD CONSTRAINT "Court_parentCourtId_fkey" FOREIGN KEY ("parentCourtId") REFERENCES "Court"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Court" ADD CONSTRAINT "Court_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SportRule" ADD CONSTRAINT "SportRule_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_courtId_fkey" FOREIGN KEY ("courtId") REFERENCES "Court"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- =============================================================================
-- Restricciones Críticas PostgreSQL Anti-Doble Reserva e Integridad (PGT-7 / PGT-16)
-- =============================================================================

-- 1) Índice UNIQUE parcial sobre reservas activas: impide dobles reservas simultáneas
--    sin bloquear la reutilización del horario tras CANCELED, EXPIRED o NO_SHOW.
CREATE UNIQUE INDEX "booking_active_slot_unique_idx"
  ON "Booking" ("courtId", "startTimeUtc")
  WHERE "status" IN ('PENDING_PAYMENT', 'DEPOSIT_PAID', 'CONFIRMED');

-- 2) Integridad temporal y monetaria en Booking
ALTER TABLE "Booking"
  ADD CONSTRAINT "booking_time_range_valid_chk" CHECK ("endTimeUtc" > "startTimeUtc"),
  ADD CONSTRAINT "booking_amounts_valid_chk" CHECK (
    "totalAmountCents" >= 0
    AND "depositAmountCents" >= 0
    AND "depositAmountCents" <= "totalAmountCents"
  );

-- 3) Integridad anti-ciclo y tarifaria en Court
ALTER TABLE "Court"
  ADD CONSTRAINT "court_no_self_parent_chk" CHECK ("parentCourtId" IS NULL OR "parentCourtId" <> "id"),
  ADD CONSTRAINT "court_rates_valid_chk" CHECK (
    "hourlyRateCents" > 0
    AND ("nightRateCents" IS NULL OR "nightRateCents" >= 0)
    AND ("nightStartHour" IS NULL OR ("nightStartHour" >= 0 AND "nightStartHour" <= 23))
  );

-- 4) Integridad de porcentaje de seña en SportRule
ALTER TABLE "SportRule"
  ADD CONSTRAINT "sport_rule_deposit_pct_chk" CHECK ("depositPercentage" >= 0 AND "depositPercentage" <= 100);
