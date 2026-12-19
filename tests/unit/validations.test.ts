import { describe, expect, it } from "vitest";
import {
  bookingCreateSchema,
  courtCreateSchema,
  ianaTimezoneSchema,
  localDateSchema,
  localTimeSchema,
  moneyCentsSchema,
  normalizeSlug,
  phoneSchema,
  saasCheckoutSchema,
  slugSchema,
  sportRuleUpdateSchema,
  utcIsoSchema,
} from "@/lib/validations";

describe("shared Zod validations (PGT-19)", () => {
  it("normaliza slugs y rechaza identificadores reservados del sistema", () => {
    expect(normalizeSlug("  Club Pádel Norte! ")).toBe("club-padel-norte");
    expect(slugSchema.parse("  Complejo Fútbol Sur  ")).toBe("complejo-futbol-sur");

    const reserved = slugSchema.safeParse("admin");
    expect(reserved.success).toBe(false);

    const tooShort = slugSchema.safeParse("ab");
    expect(tooShort.success).toBe(false);
  });

  it("valida zonas horarias IANA y teléfonos normalizados", () => {
    expect(ianaTimezoneSchema.safeParse("America/Argentina/Buenos_Aires").success).toBe(true);
    expect(ianaTimezoneSchema.safeParse("Fake/Timezone").success).toBe(false);

    expect(phoneSchema.parse("+54 9 11 4567-8901")).toBe("+5491145678901");
    expect(phoneSchema.safeParse("123").success).toBe(false);
  });

  it("exige timestamps UTC estrictos (terminados en Z) y fechas calendario reales", () => {
    expect(utcIsoSchema.safeParse("2026-12-20T00:00:00.000Z").success).toBe(true);
    // Rechaza fechas locales sin indicador UTC 'Z'
    expect(utcIsoSchema.safeParse("2026-12-20T00:00:00").success).toBe(false);
    expect(utcIsoSchema.safeParse("2026-12-20T00:00:00-03:00").success).toBe(false);

    expect(localDateSchema.safeParse("2026-12-19").success).toBe(true);
    expect(localDateSchema.safeParse("2026-02-30").success).toBe(false);
    expect(localTimeSchema.safeParse("23:30").success).toBe(true);
    expect(localTimeSchema.safeParse("24:00").success).toBe(false);
  });

  it("valida montos en centavos enteros no negativos", () => {
    expect(moneyCentsSchema.safeParse(1500000).success).toBe(true);
    expect(moneyCentsSchema.safeParse(0).success).toBe(true);
    expect(moneyCentsSchema.safeParse(-100).success).toBe(false);
    expect(moneyCentsSchema.safeParse(150.5).success).toBe(false);
  });

  it("valida alta de canchas incluyendo consistencia de tarifa nocturna", () => {
    const valid = courtCreateSchema.safeParse({
      name: "Cancha Blindex 1",
      sportType: "PADEL",
      surface: "Césped sintético",
      isIndoor: true,
      hasLighting: true,
      hourlyRateCents: 2_000_000,
      nightRateCents: 2_500_000,
      nightStartHour: 19,
    });
    expect(valid.success).toBe(true);

    // Tarifa nocturna sin hora de inicio debe fallar
    const missingNightHour = courtCreateSchema.safeParse({
      name: "Cancha 2",
      sportType: "PADEL",
      hourlyRateCents: 2_000_000,
      nightRateCents: 2_500_000,
    });
    expect(missingNightHour.success).toBe(false);
  });

  it("bloquea inyección de precios u organizationId en bookingCreateSchema (seguridad servidor)", () => {
    const valid = bookingCreateSchema.safeParse({
      courtId: "court_padel_1",
      startTimeUtc: "2026-12-20T00:00:00.000Z",
      durationMinutes: 90,
      customerName: "Juan Pérez",
      customerEmail: "juan@ejemplo.com",
      customerPhone: "+54 9 11 5555-0000",
      includeEquipmentRental: true,
      equipmentUnits: 2,
    });
    expect(valid.success).toBe(true);

    // Intento de manipular totalAmountCents desde el cliente debe ser rechazado (.strict())
    const tampered = bookingCreateSchema.safeParse({
      courtId: "court_padel_1",
      startTimeUtc: "2026-12-20T00:00:00.000Z",
      durationMinutes: 90,
      customerName: "Juan Pérez",
      customerEmail: "juan@ejemplo.com",
      totalAmountCents: 1,
    });
    expect(tampered.success).toBe(false);
  });

  it("valida checkout SaaS y reglas de deporte por plan", () => {
    const singleSportOk = saasCheckoutSchema.safeParse({
      clubName: "Club Pádel Norte",
      desiredSlug: "Club Pádel Norte",
      ownerEmail: "dueno@padelnorte.com",
      planTier: "SINGLE_SPORT",
      selectedSports: ["PADEL"],
    });
    expect(singleSportOk.success).toBe(true);
    if (singleSportOk.success) {
      expect(singleSportOk.data.desiredSlug).toBe("club-padel-norte");
    }

    // SINGLE_SPORT con 2 deportes debe rechazarse
    const singleSportInvalid = saasCheckoutSchema.safeParse({
      clubName: "Complejo Mixto",
      desiredSlug: "complejo-mixto",
      ownerEmail: "owner@mixto.com",
      planTier: "SINGLE_SPORT",
      selectedSports: ["PADEL", "FUTBOL"],
    });
    expect(singleSportInvalid.success).toBe(false);
  });

  it("valida rangos de apertura y cierre en sportRuleUpdateSchema", () => {
    const valid = sportRuleUpdateSchema.safeParse({
      sportType: "FUTBOL",
      slotDurationsMin: [60, 120],
      lightingSurchargeCents: 300_000,
      requiresDeposit: true,
      depositPercentage: 30,
      openHour: 8,
      closeHour: 24,
    });
    expect(valid.success).toBe(true);

    const invalidHours = sportRuleUpdateSchema.safeParse({
      sportType: "FUTBOL",
      slotDurationsMin: [60],
      requiresDeposit: true,
      depositPercentage: 30,
      openHour: 22,
      closeHour: 10,
    });
    expect(invalidHours.success).toBe(false);
  });
});
