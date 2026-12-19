import { describe, expect, it } from "vitest";
import { localDateTimeToUtc } from "@/lib/timezone";
import {
  DEMO_CLUB,
  INITIAL_DEMO_BOOKINGS,
  calculateDemoSlotPricing,
  resolveSlotOccupation,
} from "@/modules/demo/mvp-demo.service";
import { getSportStrategy } from "@/modules/sports";

describe("SportStrategy — PadelStrategy & FutbolStrategy (PGT-28 / PGT-29)", () => {
  it("calcula tarifa nocturna de 90 min, suplemento de luz y paletas en Pádel", () => {
    const pricing = calculateDemoSlotPricing({
      courtId: "court_padel_1",
      date: "2026-12-19",
      time: "20:00",
      durationMinutes: 90,
      includeEquipmentRental: true,
      equipmentUnits: 2,
    });

    // 90m nocturno ($16.000 * 1.5 = $24.000) + luz ($2.000 * 1.5 = $3.000) + 2 paletas ($4.000) = $31.000
    expect(pricing.baseAmountCents).toBe(2_400_000);
    expect(pricing.lightingSurchargeCents).toBe(300_000);
    expect(pricing.equipmentRentalCents).toBe(400_000);
    expect(pricing.totalAmountCents).toBe(3_100_000);
    expect(pricing.depositAmountCents).toBe(930_000); // 30%
  });

  it("valida duraciones inválidas en Pádel y equipamiento deshabilitado", () => {
    const padel = getSportStrategy("PADEL");
    const court = DEMO_CLUB.courts.find((c) => c.id === "court_padel_1")!;
    const result = padel.validateBooking({
      court,
      rule: { ...DEMO_CLUB.sportRules.PADEL, allowEquipmentRental: false },
      startTimeUtc: localDateTimeToUtc({ date: "2026-12-19", time: "18:00" }),
      durationMinutes: 45,
      clubTimezone: DEMO_CLUB.timezone,
      includeEquipmentRental: true,
    });

    expect(result.valid).toBe(false);
    expect(result.errors).toHaveLength(2);
  });

  it("bloquea ambas canchas hijas F5 cuando se reserva la cancha padre F8", () => {
    const futbol = getSportStrategy("FUTBOL");
    const f8 = DEMO_CLUB.courts.find((c) => c.id === "court_futbol_8")!;
    const affected = futbol.getAffectedCourtIds(f8, DEMO_CLUB.courts);

    expect(affected).toContain("court_futbol_8");
    expect(affected).toContain("court_futbol_5a");
    expect(affected).toContain("court_futbol_5b");

    // En la grilla demo, F8 está reservada a las 20:00 => F5 A y F5 B deben aparecer bloqueadas
    const f5aAt20 = resolveSlotOccupation({
      courtId: "court_futbol_5a",
      date: "2026-12-19",
      time: "20:00",
      bookings: INITIAL_DEMO_BOOKINGS,
    });
    const f5bAt20 = resolveSlotOccupation({
      courtId: "court_futbol_5b",
      date: "2026-12-19",
      time: "20:00",
      bookings: INITIAL_DEMO_BOOKINGS,
    });

    expect(f5aAt20.state).toBe("COMBINABLE_BLOCKED");
    expect(f5bAt20.state).toBe("COMBINABLE_BLOCKED");
  });

  it("bloquea F8 cuando se reserva F5 A pero mantiene libre F5 B", () => {
    // En la grilla demo, F5 A está reservada a las 19:00 => F8 bloqueada y F5 B libre
    const f8At19 = resolveSlotOccupation({
      courtId: "court_futbol_8",
      date: "2026-12-19",
      time: "19:00",
      bookings: INITIAL_DEMO_BOOKINGS,
    });
    const f5bAt19 = resolveSlotOccupation({
      courtId: "court_futbol_5b",
      date: "2026-12-19",
      time: "19:00",
      bookings: INITIAL_DEMO_BOOKINGS,
    });

    expect(f8At19.state).toBe("COMBINABLE_BLOCKED");
    expect(f5bAt19.state).toBe("FREE");
  });

  it("exige seña obligatoria mínima en Fútbol", () => {
    const pricing = calculateDemoSlotPricing({
      courtId: "court_futbol_8",
      date: "2026-12-19",
      time: "20:00",
      durationMinutes: 60,
    });

    // $48.000 nocturno + $4.000 luz = $52.000; seña 30% = $15.600
    expect(pricing.totalAmountCents).toBe(5_200_000);
    expect(pricing.depositAmountCents).toBe(1_560_000);
  });
});
