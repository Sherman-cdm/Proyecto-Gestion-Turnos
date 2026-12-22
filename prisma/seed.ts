/**
 * Seed Multi-Tenant Idempotente para PostgreSQL (`prisma/seed.ts` — `PGT-15`).
 *
 * Crea 2 organizaciones deportivas independientes para validar desde el día 1:
 *   1. `club-padel-norte` (MULTI_SPORT): 2 canchas de Pádel + Fútbol 8 Padre ↔ 2× Fútbol 5 Hijas.
 *   2. `complejo-padel-sur` (SINGLE_SPORT): 2 canchas de Pádel aisladas para pruebas cross-tenant.
 *
 * Ejecución segura y repetible (100% `upsert`):
 *   npm run db:seed
 */

import { PrismaClient } from "@prisma/client";
import { localDateTimeToUtc } from "../src/lib/timezone";
import { hashPassword } from "../src/modules/auth/password";

const prisma = new PrismaClient();
const DEFAULT_SEED_ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || "TurnosPro2026!";

async function seedTenantNorte() {
  const orgId = "org_club_padel_norte";
  const tz = "America/Argentina/Buenos_Aires";

  await prisma.organization.upsert({
    where: { id: orgId },
    update: {
      name: "Club Pádel & Fútbol Norte",
      slug: "club-padel-norte",
      address: "Av. del Libertador 4820, Palermo, CABA",
      contactPhone: "+54 9 11 4521-8800",
      timezone: tz,
      enabledSports: ["PADEL", "FUTBOL"],
      isActive: true,
    },
    create: {
      id: orgId,
      name: "Club Pádel & Fútbol Norte",
      slug: "club-padel-norte",
      address: "Av. del Libertador 4820, Palermo, CABA",
      contactPhone: "+54 9 11 4521-8800",
      timezone: tz,
      enabledSports: ["PADEL", "FUTBOL"],
      isActive: true,
    },
  });

  await prisma.subscription.upsert({
    where: { organizationId: orgId },
    update: {
      planTier: "MULTI_SPORT",
      includedSports: ["PADEL", "FUTBOL"],
      status: "ACTIVE",
      provider: "MERCADOPAGO",
    },
    create: {
      organizationId: orgId,
      planTier: "MULTI_SPORT",
      includedSports: ["PADEL", "FUTBOL"],
      status: "ACTIVE",
      provider: "MERCADOPAGO",
      externalSubscriptionId: "seed_sub_club_padel_norte",
      currentPeriodStartUtc: new Date("2026-12-01T00:00:00.000Z"),
      currentPeriodEndUtc: new Date("2027-01-01T00:00:00.000Z"),
    },
  });

  await prisma.sportRule.upsert({
    where: { organizationId_sportType: { organizationId: orgId, sportType: "PADEL" } },
    update: {
      slotDurationsMin: [60, 90],
      lightingSurchargeCents: 200_000,
      requiresDeposit: true,
      depositPercentage: 30,
      allowEquipmentRental: true,
      rulesConfig: { equipmentUnitCents: 200_000, nightEndHour: 6 },
    },
    create: {
      organizationId: orgId,
      sportType: "PADEL",
      slotDurationsMin: [60, 90],
      lightingSurchargeCents: 200_000,
      requiresDeposit: true,
      depositPercentage: 30,
      allowEquipmentRental: true,
      rulesConfig: { equipmentUnitCents: 200_000, nightEndHour: 6 },
    },
  });

  await prisma.sportRule.upsert({
    where: { organizationId_sportType: { organizationId: orgId, sportType: "FUTBOL" } },
    update: {
      slotDurationsMin: [60, 120],
      lightingSurchargeCents: 400_000,
      requiresDeposit: true,
      depositPercentage: 30,
      allowEquipmentRental: false,
      rulesConfig: { nightEndHour: 6 },
    },
    create: {
      organizationId: orgId,
      sportType: "FUTBOL",
      slotDurationsMin: [60, 120],
      lightingSurchargeCents: 400_000,
      requiresDeposit: true,
      depositPercentage: 30,
      allowEquipmentRental: false,
      rulesConfig: { nightEndHour: 6 },
    },
  });

  // Canchas independientes + Cancha Padre F8 (debe existir antes que las hijas F5)
  const parentCourts = [
    {
      id: "court_norte_padel_1",
      name: "Pádel 1 · Blindex Techada",
      sportType: "PADEL" as const,
      surface: "Césped Sintético Azul Pro",
      isIndoor: true,
      hasLighting: true,
      hourlyRateCents: 1_400_000,
      nightRateCents: 1_600_000,
      nightStartHour: 19,
      parentCourtId: null,
    },
    {
      id: "court_norte_padel_2",
      name: "Pádel 2 · Panorámica",
      sportType: "PADEL" as const,
      surface: "Césped Sintético Verde",
      isIndoor: false,
      hasLighting: true,
      hourlyRateCents: 1_200_000,
      nightRateCents: 1_400_000,
      nightStartHour: 19,
      parentCourtId: null,
    },
    {
      id: "court_norte_futbol_8",
      name: "Fútbol 8 · Principal (Padre)",
      sportType: "FUTBOL" as const,
      surface: "Sintético FIFA Quality",
      isIndoor: false,
      hasLighting: true,
      hourlyRateCents: 4_200_000,
      nightRateCents: 4_800_000,
      nightStartHour: 19,
      parentCourtId: null,
    },
  ];

  for (const court of parentCourts) {
    await prisma.court.upsert({
      where: { id: court.id },
      update: { ...court, organizationId: orgId, isActive: true },
      create: { ...court, organizationId: orgId, isActive: true },
    });
  }

  // Canchas Hijas F5 A y F5 B vinculadas a Fútbol 8 Padre
  const childCourts = [
    {
      id: "court_norte_futbol_5a",
      name: "Fútbol 5 A · Norte (Hija)",
      sportType: "FUTBOL" as const,
      surface: "Sintético FIFA Quality",
      isIndoor: true,
      hasLighting: true,
      hourlyRateCents: 2_200_000,
      nightRateCents: 2_500_000,
      nightStartHour: 19,
      parentCourtId: "court_norte_futbol_8",
    },
    {
      id: "court_norte_futbol_5b",
      name: "Fútbol 5 B · Sur (Hija)",
      sportType: "FUTBOL" as const,
      surface: "Sintético FIFA Quality",
      isIndoor: true,
      hasLighting: true,
      hourlyRateCents: 2_200_000,
      nightRateCents: 2_500_000,
      nightStartHour: 19,
      parentCourtId: "court_norte_futbol_8",
    },
  ];

  for (const court of childCourts) {
    await prisma.court.upsert({
      where: { id: court.id },
      update: { ...court, organizationId: orgId, isActive: true },
      create: { ...court, organizationId: orgId, isActive: true },
    });
  }

  // Reservas semilla en UTC estricto (18:00 y 20:00 ART del 2026-12-21)
  const padelStartUtc = localDateTimeToUtc({ date: "2026-12-21", time: "18:00", timezone: tz });
  const padelEndUtc = new Date(padelStartUtc.getTime() + 90 * 60_000);

  await prisma.booking.upsert({
    where: { id: "bk_seed_norte_padel_1" },
    update: {},
    create: {
      id: "bk_seed_norte_padel_1",
      organizationId: orgId,
      courtId: "court_norte_padel_1",
      startTimeUtc: padelStartUtc,
      endTimeUtc: padelEndUtc,
      status: "CONFIRMED",
      source: "ONLINE_MP",
      totalAmountCents: 2_100_000,
      depositAmountCents: 630_000,
      customerName: "Lucas Martínez",
      customerEmail: "lucas.martinez@ejemplo.com",
      customerPhone: "+5491145218890",
      notes: "Seed inicial Pádel 90m diurno",
    },
  });

  const f8StartUtc = localDateTimeToUtc({ date: "2026-12-21", time: "20:00", timezone: tz });
  const f8EndUtc = new Date(f8StartUtc.getTime() + 60 * 60_000);

  await prisma.booking.upsert({
    where: { id: "bk_seed_norte_f8_1" },
    update: {},
    create: {
      id: "bk_seed_norte_f8_1",
      organizationId: orgId,
      courtId: "court_norte_futbol_8",
      startTimeUtc: f8StartUtc,
      endTimeUtc: f8EndUtc,
      status: "DEPOSIT_PAID",
      source: "ONLINE_MP",
      totalAmountCents: 5_200_000,
      depositAmountCents: 1_560_000,
      customerName: "Torneo Amigos FC",
      customerEmail: "capitan@amigosfc.ejemplo.com",
      customerPhone: "+5491159871122",
      notes: "Seed F8 nocturno — bloquea F5 A y F5 B",
    },
  });
}

async function seedTenantSur() {
  const orgId = "org_complejo_padel_sur";
  const tz = "America/Argentina/Buenos_Aires";

  await prisma.organization.upsert({
    where: { id: orgId },
    update: {
      name: "Complejo Pádel Sur",
      slug: "complejo-padel-sur",
      address: "Av. Hipólito Yrigoyen 9150, Lomas de Zamora",
      contactPhone: "+54 9 11 4244-1000",
      timezone: tz,
      enabledSports: ["PADEL"],
      isActive: true,
    },
    create: {
      id: orgId,
      name: "Complejo Pádel Sur",
      slug: "complejo-padel-sur",
      address: "Av. Hipólito Yrigoyen 9150, Lomas de Zamora",
      contactPhone: "+54 9 11 4244-1000",
      timezone: tz,
      enabledSports: ["PADEL"],
      isActive: true,
    },
  });

  await prisma.subscription.upsert({
    where: { organizationId: orgId },
    update: {
      planTier: "SINGLE_SPORT",
      includedSports: ["PADEL"],
      status: "ACTIVE",
      provider: "MERCADOPAGO",
    },
    create: {
      organizationId: orgId,
      planTier: "SINGLE_SPORT",
      includedSports: ["PADEL"],
      status: "ACTIVE",
      provider: "MERCADOPAGO",
      externalSubscriptionId: "seed_sub_complejo_padel_sur",
      currentPeriodStartUtc: new Date("2026-12-01T00:00:00.000Z"),
      currentPeriodEndUtc: new Date("2027-01-01T00:00:00.000Z"),
    },
  });

  await prisma.sportRule.upsert({
    where: { organizationId_sportType: { organizationId: orgId, sportType: "PADEL" } },
    update: {
      slotDurationsMin: [60, 90],
      lightingSurchargeCents: 180_000,
      requiresDeposit: true,
      depositPercentage: 25,
      allowEquipmentRental: true,
      rulesConfig: { equipmentUnitCents: 150_000, nightEndHour: 6 },
    },
    create: {
      organizationId: orgId,
      sportType: "PADEL",
      slotDurationsMin: [60, 90],
      lightingSurchargeCents: 180_000,
      requiresDeposit: true,
      depositPercentage: 25,
      allowEquipmentRental: true,
      rulesConfig: { equipmentUnitCents: 150_000, nightEndHour: 6 },
    },
  });

  await prisma.court.upsert({
    where: { id: "court_sur_padel_1" },
    update: {
      organizationId: orgId,
      name: "Cancha Central Blindex",
      sportType: "PADEL",
      surface: "Césped Sintético Azul",
      isIndoor: true,
      hasLighting: true,
      hourlyRateCents: 1_300_000,
      nightRateCents: 1_500_000,
      nightStartHour: 19,
      isActive: true,
    },
    create: {
      id: "court_sur_padel_1",
      organizationId: orgId,
      name: "Cancha Central Blindex",
      sportType: "PADEL",
      surface: "Césped Sintético Azul",
      isIndoor: true,
      hasLighting: true,
      hourlyRateCents: 1_300_000,
      nightRateCents: 1_500_000,
      nightStartHour: 19,
      isActive: true,
    },
  });

  const surStartUtc = localDateTimeToUtc({ date: "2026-12-21", time: "21:00", timezone: tz });
  const surEndUtc = new Date(surStartUtc.getTime() + 90 * 60_000);

  await prisma.booking.upsert({
    where: { id: "bk_seed_sur_padel_1" },
    update: {},
    create: {
      id: "bk_seed_sur_padel_1",
      organizationId: orgId,
      courtId: "court_sur_padel_1",
      startTimeUtc: surStartUtc,
      endTimeUtc: surEndUtc,
      status: "CONFIRMED",
      source: "MANUAL_WA",
      totalAmountCents: 2_520_000,
      depositAmountCents: 630_000,
      customerName: "Sofía Fernández",
      customerEmail: "sofia.fernandez@ejemplo.com",
      customerPhone: "+5491167782233",
      notes: "Seed Tenant B para validación de aislamiento multi-tenant",
    },
  });
}

async function seedAdminUsers() {
  const passwordHash = hashPassword(DEFAULT_SEED_ADMIN_PASSWORD);

  const adminNorte = await prisma.user.upsert({
    where: { email: "admin@clubpadelnorte.com" },
    update: { name: "Admin Club Norte", isActive: true },
    create: {
      id: "user_seed_admin_norte",
      email: "admin@clubpadelnorte.com",
      name: "Admin Club Norte",
      passwordHash,
      isActive: true,
    },
  });

  await prisma.membership.upsert({
    where: {
      userId_organizationId: {
        userId: adminNorte.id,
        organizationId: "org_club_padel_norte",
      },
    },
    update: { role: "OWNER" },
    create: {
      userId: adminNorte.id,
      organizationId: "org_club_padel_norte",
      role: "OWNER",
    },
  });

  const adminSur = await prisma.user.upsert({
    where: { email: "admin@complejopadelsur.com" },
    update: { name: "Admin Complejo Sur", isActive: true },
    create: {
      id: "user_seed_admin_sur",
      email: "admin@complejopadelsur.com",
      name: "Admin Complejo Sur",
      passwordHash,
      isActive: true,
    },
  });

  await prisma.membership.upsert({
    where: {
      userId_organizationId: {
        userId: adminSur.id,
        organizationId: "org_complejo_padel_sur",
      },
    },
    update: { role: "OWNER" },
    create: {
      userId: adminSur.id,
      organizationId: "org_complejo_padel_sur",
      role: "OWNER",
    },
  });
}

async function main() {
  await seedTenantNorte();
  await seedTenantSur();
  await seedAdminUsers();
  console.info(
    "[SEED OK] 2 complejos multi-tenant y 2 cuentas OWNER cargados: club-padel-norte (admin@clubpadelnorte.com) y complejo-padel-sur (admin@complejopadelsur.com).",
  );
}

main()
  .catch((error) => {
    console.error("[SEED ERROR]", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
