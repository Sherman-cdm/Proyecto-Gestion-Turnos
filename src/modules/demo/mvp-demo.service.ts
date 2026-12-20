/**
 * Motor Interactivo de Demostración MVP (`src/modules/demo/mvp-demo.service.ts`).
 *
 * Responsabilidad (`PGT-49`):
 *   Proveer datos de ejemplo realistas y operaciones puras de dominio respaldadas por
 *   las implementaciones REALES de `PadelStrategy` y `FutbolStrategy` (`getSportStrategy`)
 *   para que el MVP sea 100% funcional e interactivo (Landing Simulator, `/reservar/[slug]`,
 *   `/(dashboard)/agenda`, `canchas` y `finanzas`) antes de conectar PostgreSQL (`PGT-15`).
 *
 * Cumplimiento AGENTS.md:
 *   - Toda lógica de precios, tarifas nocturnas, alquiler de paletas, señas y bloqueos
 *     combinables F8 ↔ 2×F5 se ejecuta exclusivamente a través de `getSportStrategy()`.
 *   - Todas las fechas base se construyen en UTC mediante `localDateTimeToUtc()`.
 */

import { DEFAULT_CLUB_TIMEZONE, isNightHour, localDateTimeToUtc } from "@/lib/timezone";
import {
  getSportStrategy,
  type CalculatedPricing,
  type CourtDescriptor,
  type SportRuleConfig,
} from "@/modules/sports";
import type { BookingStatus, CourtId, MoneyCents, SportType } from "@/types";

export interface DemoClubProfile {
  organizationId: string;
  name: string;
  slug: string;
  address: string;
  timezone: string;
  enabledSports: SportType[];
  courts: (CourtDescriptor & {
    name: string;
    badge: string;
  })[];
  sportRules: Record<"PADEL" | "FUTBOL", SportRuleConfig>;
}

export interface DemoBooking {
  id: string;
  organizationId: string;
  courtId: CourtId;
  date: string; // YYYY-MM-DD (local del club)
  time: string; // HH:mm (local del club)
  durationMinutes: number;
  status: BookingStatus;
  customerName: string;
  customerPhone: string;
  totalAmountCents: MoneyCents;
  depositAmountCents: MoneyCents;
  source: "ONLINE_MP" | "MANUAL_WA";
  notes?: string;
}

export const DEMO_CLUB: DemoClubProfile = {
  organizationId: "org_complejo_sur_demo",
  name: "Club Pádel & Fútbol Norte",
  slug: "club-padel-norte",
  address: "Av. del Libertador 4820, Palermo, CABA",
  timezone: DEFAULT_CLUB_TIMEZONE,
  enabledSports: ["PADEL", "FUTBOL"],
  courts: [
    {
      id: "court_padel_1",
      organizationId: "org_complejo_sur_demo",
      name: "Pádel 1 · Blindex Techada",
      badge: "Blindex · Techada · LED",
      sportType: "PADEL",
      surface: "Césped Sintético Azul Pro",
      isIndoor: true,
      hasLighting: true,
      hourlyRateCents: 1_400_000, // $14.000 / hora ($21.000 / 90m)
      nightRateCents: 1_600_000, // $16.000 / hora ($24.000 / 90m)
      nightStartHour: 19,
      parentCourtId: null,
      childCourtIds: [],
    },
    {
      id: "court_padel_2",
      organizationId: "org_complejo_sur_demo",
      name: "Pádel 2 · Panorámica",
      badge: "Panorámica · Luz LED",
      sportType: "PADEL",
      surface: "Césped Sintético Verde",
      isIndoor: false,
      hasLighting: true,
      hourlyRateCents: 1_200_000, // $12.000 / hora
      nightRateCents: 1_400_000, // $14.000 / hora
      nightStartHour: 19,
      parentCourtId: null,
      childCourtIds: [],
    },
    {
      id: "court_futbol_8",
      organizationId: "org_complejo_sur_demo",
      name: "Fútbol 8 · Principal (Padre)",
      badge: "Combinable · = F5 A + F5 B",
      sportType: "FUTBOL",
      surface: "Sintético FIFA Quality",
      isIndoor: false,
      hasLighting: true,
      hourlyRateCents: 4_200_000, // $42.000 / hora
      nightRateCents: 4_800_000, // $48.000 / hora
      nightStartHour: 19,
      parentCourtId: null,
      childCourtIds: ["court_futbol_5a", "court_futbol_5b"],
    },
    {
      id: "court_futbol_5a",
      organizationId: "org_complejo_sur_demo",
      name: "Fútbol 5 A · Norte (Hija)",
      badge: "Parte de F8 · Techada",
      sportType: "FUTBOL",
      surface: "Sintético FIFA Quality",
      isIndoor: true,
      hasLighting: true,
      hourlyRateCents: 2_200_000, // $22.000 / hora
      nightRateCents: 2_500_000, // $25.000 / hora
      nightStartHour: 19,
      parentCourtId: "court_futbol_8",
      childCourtIds: [],
    },
    {
      id: "court_futbol_5b",
      organizationId: "org_complejo_sur_demo",
      name: "Fútbol 5 B · Sur (Hija)",
      badge: "Parte de F8 · Techada",
      sportType: "FUTBOL",
      surface: "Sintético FIFA Quality",
      isIndoor: true,
      hasLighting: true,
      hourlyRateCents: 2_200_000,
      nightRateCents: 2_500_000,
      nightStartHour: 19,
      parentCourtId: "court_futbol_8",
      childCourtIds: [],
    },
  ],
  sportRules: {
    PADEL: {
      slotDurationsMin: [60, 90],
      lightingSurchargeCents: 200_000, // $2.000 / hora ($3.000 / 90m)
      requiresDeposit: true,
      depositPercentage: 30,
      allowEquipmentRental: true,
      rulesConfig: { equipmentUnitCents: 200_000 }, // $2.000 por paleta
    },
    FUTBOL: {
      slotDurationsMin: [60, 120],
      lightingSurchargeCents: 400_000, // $4.000 / hora
      requiresDeposit: true,
      depositPercentage: 30,
      allowEquipmentRental: false,
    },
  },
};

export const INITIAL_DEMO_BOOKINGS: DemoBooking[] = [
  {
    id: "bk_101",
    organizationId: DEMO_CLUB.organizationId,
    courtId: "court_padel_1",
    date: "2026-12-19",
    time: "18:00",
    durationMinutes: 90,
    status: "CONFIRMED",
    customerName: "Lucas Martínez",
    customerPhone: "+54 9 11 4521-8890",
    totalAmountCents: 2_100_000,
    depositAmountCents: 630_000,
    source: "ONLINE_MP",
  },
  {
    id: "bk_102",
    organizationId: DEMO_CLUB.organizationId,
    courtId: "court_futbol_5a",
    date: "2026-12-19",
    time: "19:00",
    durationMinutes: 60,
    status: "DEPOSIT_PAID",
    customerName: "Martín Gómez",
    customerPhone: "+54 9 11 6120-3344",
    totalAmountCents: 2_900_000,
    depositAmountCents: 870_000,
    source: "ONLINE_MP",
    notes: "Seña 30% acreditada por Mercado Pago",
  },
  {
    id: "bk_103",
    organizationId: DEMO_CLUB.organizationId,
    courtId: "court_futbol_8",
    date: "2026-12-19",
    time: "20:00",
    durationMinutes: 60,
    status: "CONFIRMED",
    customerName: "Torneo Amigos FC",
    customerPhone: "+54 9 11 5987-1122",
    totalAmountCents: 5_200_000,
    depositAmountCents: 1_560_000,
    source: "ONLINE_MP",
    notes: "Reserva F8 — bloquea automáticamente F5 A + F5 B",
  },
  {
    id: "bk_104",
    organizationId: DEMO_CLUB.organizationId,
    courtId: "court_padel_1",
    date: "2026-12-19",
    time: "20:00",
    durationMinutes: 90,
    status: "PENDING_PAYMENT",
    customerName: "Juan Pérez",
    customerPhone: "+54 9 11 5555-8901",
    totalAmountCents: 3_100_000,
    depositAmountCents: 930_000,
    source: "ONLINE_MP",
    notes: "Bloqueo temporal 10 min · +2 paletas",
  },
  {
    id: "bk_105",
    organizationId: DEMO_CLUB.organizationId,
    courtId: "court_futbol_5b",
    date: "2026-12-19",
    time: "22:00",
    durationMinutes: 60,
    status: "DEPOSIT_PAID",
    customerName: "Federico López",
    customerPhone: "+54 9 11 3340-7765",
    totalAmountCents: 2_900_000,
    depositAmountCents: 870_000,
    source: "MANUAL_WA",
    notes: "Tomado por WhatsApp",
  },
];

export function calculateDemoSlotPricing(params: {
  courtId: CourtId;
  date: string;
  time: string;
  durationMinutes: number;
  includeEquipmentRental?: boolean;
  equipmentUnits?: number;
}): CalculatedPricing {
  const court = DEMO_CLUB.courts.find((c) => c.id === params.courtId);
  if (!court) {
    throw new Error(`Cancha demo no encontrada: ${params.courtId}`);
  }
  const strategy = getSportStrategy(court.sportType);
  const rule =
    court.sportType === "FUTBOL" ? DEMO_CLUB.sportRules.FUTBOL : DEMO_CLUB.sportRules.PADEL;
  const startTimeUtc = localDateTimeToUtc({
    date: params.date,
    time: params.time,
    timezone: DEMO_CLUB.timezone,
  });

  return strategy.calculatePricing({
    court,
    rule,
    startTimeUtc,
    durationMinutes: params.durationMinutes,
    clubTimezone: DEMO_CLUB.timezone,
    includeEquipmentRental: params.includeEquipmentRental,
    equipmentUnits: params.equipmentUnits,
  });
}

/**
 * Determina si una cancha está ocupada directamente o bloqueada por relación padre/hijo
 * usando solapamiento real de rangos UTC (`[startUtc, endUtc)`) y la `SportStrategy` del deporte.
 *
 * Previene dobles reservas solapadas (ej. un turno de 90 min a las 18:00 bloquea las 19:00).
 */
export function resolveSlotOccupation(params: {
  courtId: CourtId;
  date: string;
  time: string;
  durationMinutes?: number;
  bookings: DemoBooking[];
  organizationId?: string;
}): {
  state: "FREE" | "BOOKED" | "COMBINABLE_BLOCKED";
  booking?: DemoBooking;
  blockedByCourtName?: string;
} {
  const activeStatuses = new Set<BookingStatus>(["PENDING_PAYMENT", "DEPOSIT_PAID", "CONFIRMED"]);
  const targetOrganizationId = params.organizationId ?? DEMO_CLUB.organizationId;
  const targetCourt = DEMO_CLUB.courts.find((c) => c.id === params.courtId);
  const slotDurationMin = params.durationMinutes ?? (targetCourt?.sportType === "PADEL" ? 90 : 60);

  const slotStartMs = localDateTimeToUtc({
    date: params.date,
    time: params.time,
    timezone: DEMO_CLUB.timezone,
  }).getTime();
  const slotEndMs = slotStartMs + Math.max(1, slotDurationMin) * 60_000;

  const overlappingBookings = params.bookings.filter((b) => {
    if (b.organizationId !== targetOrganizationId || !activeStatuses.has(b.status)) {
      return false;
    }
    const bookingStartMs = localDateTimeToUtc({
      date: b.date,
      time: b.time,
      timezone: DEMO_CLUB.timezone,
    }).getTime();
    const bookingEndMs = bookingStartMs + Math.max(1, b.durationMinutes) * 60_000;
    return slotStartMs < bookingEndMs && slotEndMs > bookingStartMs;
  });

  // 1. Ocupación directa sobre esta cancha
  const direct = overlappingBookings.find((b) => b.courtId === params.courtId);
  if (direct) {
    return { state: "BOOKED", booking: direct };
  }

  // 2. Bloqueo cruzado por canchas combinables padre/hijo (FutbolStrategy.getAffectedCourtIds)
  for (const b of overlappingBookings) {
    const bookedCourt = DEMO_CLUB.courts.find(
      (c) => c.id === b.courtId && c.organizationId === targetOrganizationId,
    );
    if (!bookedCourt) continue;
    const strategy = getSportStrategy(bookedCourt.sportType);
    const affectedIds = strategy.getAffectedCourtIds(bookedCourt, DEMO_CLUB.courts);
    if (affectedIds.includes(params.courtId)) {
      return {
        state: "COMBINABLE_BLOCKED",
        booking: b,
        blockedByCourtName: bookedCourt.name,
      };
    }
  }

  return { state: "FREE" };
}

/**
 * Indica si un horario local (`HH:mm`) cae en tarifa nocturna para la cancha demo indicada.
 */
export function isCourtNightTime(courtId: CourtId, localTime: string): boolean {
  const court = DEMO_CLUB.courts.find((c) => c.id === courtId);
  if (!court) return false;
  const hour = Number(localTime.split(":")[0]);
  if (!Number.isFinite(hour)) return false;
  return isNightHour(hour, court.nightStartHour);
}

export function formatClubTitleFromSlug(slug: string): string {
  if (slug === DEMO_CLUB.slug) return DEMO_CLUB.name;
  return slug
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}
