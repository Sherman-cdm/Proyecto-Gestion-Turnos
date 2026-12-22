/**
 * Motor de Cálculo de Disponibilidad Horaria con Canchas Combinables (`src/modules/bookings/availability.service.ts`).
 *
 * Responsabilidad (`PGT-7`, `PGT-35`, `PGT-38`):
 *   - Calcular la grilla exacta de slots disponibles en UTC para cualquier cancha, fecha local
 *     del club y duración, usando `SportStrategy` (`PadelStrategy` / `FutbolStrategy`).
 *   - Aplicar bloqueos cruzados bidireccionales de canchas padre/hijo (`Fútbol 8 ↔ 2× Fútbol 5`)
 *     y detectar solapamientos parciales por intervalo real `[startUtc, endUtc)`.
 *   - Ignorar reservas `PENDING_PAYMENT` cuyo `expiresAt < nowUtc` (expiración lógica inmediata).
 */

import { isDatabaseConfigured, prisma } from "@/lib/db";
import {
  formatLocalTime,
  getLocalHourInTimezone,
  getUtcDayBoundsForLocalDate,
  isNightHour,
  localDateTimeToUtc,
} from "@/lib/timezone";
import { DEMO_CLUB, INITIAL_DEMO_BOOKINGS } from "@/modules/demo/mvp-demo.service";
import { getSportStrategy, type CourtDescriptor, type SportRuleConfig } from "@/modules/sports";
import type {
  BookingStatus,
  CourtId,
  MoneyCents,
  OrganizationId,
  SportType,
  TimeSlot,
} from "@/types";
import { ACTIVE_BOOKING_STATUSES } from "./booking.service";

export interface ExistingBookingWindow {
  id: string;
  organizationId: OrganizationId;
  courtId: CourtId;
  startTimeUtc: Date;
  endTimeUtc: Date;
  status: BookingStatus;
  expiresAt?: Date | null;
}

export interface ComputedAvailabilitySlot extends TimeSlot {
  localTime: string;
  isNightRate: boolean;
  depositAmountCents: MoneyCents;
  occupationState: "FREE" | "BOOKED" | "COMBINABLE_BLOCKED";
  blockedByCourtId?: CourtId;
}

export interface ComputeAvailabilityParams {
  court: CourtDescriptor;
  organizationCourts: CourtDescriptor[];
  rule: SportRuleConfig;
  localDate: string; // YYYY-MM-DD en zona horaria del club
  clubTimezone: string;
  durationMinutes: number;
  existingBookings: ExistingBookingWindow[];
  openHour?: number; // 0..23 (por defecto 8)
  closeHour?: number; // 1..24 (por defecto 24)
  stepMinutes?: number; // por defecto 60 (o 90 si coincide)
  nowUtc?: Date;
}

const ACTIVE_STATUS_SET = new Set<BookingStatus>(ACTIVE_BOOKING_STATUSES);

function isBookingBlockingAt(booking: ExistingBookingWindow, nowUtc: Date): boolean {
  if (!ACTIVE_STATUS_SET.has(booking.status)) {
    return false;
  }
  if (booking.status === "PENDING_PAYMENT" && booking.expiresAt && booking.expiresAt < nowUtc) {
    return false;
  }
  return true;
}

/**
 * Función pura de dominio para calcular todos los slots disponibles de una cancha en una fecha local.
 * 100% determinista, independiente de la zona horaria del servidor y testeable sin DB.
 */
export function computeAvailableSlotsForCourt(
  params: ComputeAvailabilityParams,
): ComputedAvailabilitySlot[] {
  const {
    court,
    organizationCourts,
    rule,
    localDate,
    clubTimezone,
    durationMinutes,
    existingBookings,
    openHour = 8,
    closeHour = 24,
    stepMinutes = 60,
    nowUtc = new Date(),
  } = params;

  const strategy = getSportStrategy(court.sportType);
  const allowedDurations = strategy.getAllowedSlotDurations(rule);
  if (!allowedDurations.includes(durationMinutes)) {
    return [];
  }

  const affectedCourtIds = new Set(strategy.getAffectedCourtIds(court, organizationCourts));

  // Filtrar solo reservas activas vigentes del MISMO tenant que afecten esta cancha o combinables
  const relevantBookings = existingBookings.filter(
    (b) =>
      b.organizationId === court.organizationId &&
      affectedCourtIds.has(b.courtId) &&
      isBookingBlockingAt(b, nowUtc),
  );

  const slots: ComputedAvailabilitySlot[] = [];
  const startMinuteOfDay = Math.max(0, openHour * 60);
  const endMinuteOfDay = Math.min(24 * 60, closeHour * 60);
  const safeStep = Math.max(15, Math.trunc(stepMinutes));

  for (
    let minuteOfDay = startMinuteOfDay;
    minuteOfDay + durationMinutes <= endMinuteOfDay;
    minuteOfDay += safeStep
  ) {
    const hh = String(Math.floor(minuteOfDay / 60)).padStart(2, "0");
    const mm = String(minuteOfDay % 60).padStart(2, "0");
    const localTime = `${hh}:${mm}`;

    const slotStartUtc = localDateTimeToUtc({
      date: localDate,
      time: localTime,
      timezone: clubTimezone,
    });
    const slotEndUtc = new Date(slotStartUtc.getTime() + durationMinutes * 60_000);
    const slotStartMs = slotStartUtc.getTime();
    const slotEndMs = slotEndUtc.getTime();

    const directConflict = relevantBookings.find(
      (b) =>
        b.courtId === court.id &&
        slotStartMs < b.endTimeUtc.getTime() &&
        slotEndMs > b.startTimeUtc.getTime(),
    );

    const combinableConflict = !directConflict
      ? relevantBookings.find(
          (b) =>
            b.courtId !== court.id &&
            slotStartMs < b.endTimeUtc.getTime() &&
            slotEndMs > b.startTimeUtc.getTime(),
        )
      : undefined;

    const occupationState = directConflict
      ? "BOOKED"
      : combinableConflict
        ? "COMBINABLE_BLOCKED"
        : "FREE";

    const pricing = strategy.calculatePricing({
      court,
      rule,
      startTimeUtc: slotStartUtc,
      durationMinutes,
      clubTimezone,
    });

    const localHour = getLocalHourInTimezone(slotStartUtc, clubTimezone);
    const configuredNightEnd =
      typeof rule.rulesConfig?.nightEndHour === "number" ? rule.rulesConfig.nightEndHour : 6;

    slots.push({
      startTimeUtc: slotStartUtc.toISOString(),
      endTimeUtc: slotEndUtc.toISOString(),
      localTime: formatLocalTime(slotStartUtc, clubTimezone),
      durationMinutes,
      isAvailable: occupationState === "FREE",
      estimatedPriceCents: pricing.totalAmountCents,
      depositAmountCents: pricing.depositAmountCents,
      isNightRate: isNightHour(localHour, court.nightStartHour, configuredNightEnd),
      occupationState,
      ...(combinableConflict ? { blockedByCourtId: combinableConflict.courtId } : {}),
    });
  }

  return slots;
}

export interface ClubAvailabilityResult {
  club: {
    organizationId: OrganizationId;
    name: string;
    slug: string;
    timezone: string;
    address: string | null;
    enabledSports: SportType[];
  };
  localDate: string;
  courts: {
    courtId: CourtId;
    name: string;
    sportType: SportType;
    surface: string | null;
    isIndoor: boolean;
    hasLighting: boolean;
    parentCourtId: CourtId | null;
    childCourtIds: CourtId[];
    durationMinutes: number;
    slots: ComputedAvailabilitySlot[];
  }[];
  mode: "postgresql" | "demo";
}

/**
 * Resuelve disponibilidad pública de un complejo por `slug` (PostgreSQL real o fallback demo en dev).
 */
export async function getClubAvailabilityBySlug(params: {
  slug: string;
  localDate: string;
  sportType?: SportType;
  durationMinutes?: number;
  nowUtc?: Date;
}): Promise<ClubAvailabilityResult | null> {
  const nowUtc = params.nowUtc ?? new Date();

  if (!isDatabaseConfigured()) {
    if (process.env.NODE_ENV === "production") {
      return null;
    }

    const demoCourts = DEMO_CLUB.courts.filter((c) =>
      params.sportType ? c.sportType === params.sportType : true,
    );

    const demoBookingWindows: ExistingBookingWindow[] = INITIAL_DEMO_BOOKINGS.map((b) => {
      const start = localDateTimeToUtc({
        date: b.date,
        time: b.time,
        timezone: DEMO_CLUB.timezone,
      });
      return {
        id: b.id,
        organizationId: b.organizationId,
        courtId: b.courtId,
        startTimeUtc: start,
        endTimeUtc: new Date(start.getTime() + b.durationMinutes * 60_000),
        status: b.status,
      };
    });

    return {
      club: {
        organizationId: DEMO_CLUB.organizationId,
        name: DEMO_CLUB.name,
        slug: params.slug,
        timezone: DEMO_CLUB.timezone,
        address: DEMO_CLUB.address,
        enabledSports: DEMO_CLUB.enabledSports,
      },
      localDate: params.localDate,
      courts: demoCourts.map((court) => {
        const rule =
          court.sportType === "FUTBOL" ? DEMO_CLUB.sportRules.FUTBOL : DEMO_CLUB.sportRules.PADEL;
        const duration = params.durationMinutes ?? (court.sportType === "PADEL" ? 90 : 60);
        return {
          courtId: court.id,
          name: court.name,
          sportType: court.sportType,
          surface: court.surface,
          isIndoor: court.isIndoor,
          hasLighting: court.hasLighting,
          parentCourtId: court.parentCourtId,
          childCourtIds: court.childCourtIds,
          durationMinutes: duration,
          slots: computeAvailableSlotsForCourt({
            court,
            organizationCourts: DEMO_CLUB.courts,
            rule,
            localDate: params.localDate,
            clubTimezone: DEMO_CLUB.timezone,
            durationMinutes: duration,
            existingBookings: demoBookingWindows,
            openHour: 14,
            closeHour: 24,
            stepMinutes: court.sportType === "PADEL" && duration === 90 ? 90 : 60,
            nowUtc,
          }),
        };
      }),
      mode: "demo",
    };
  }

  const org = await prisma.organization.findFirst({
    where: { slug: params.slug, isActive: true },
    include: {
      courts: {
        where: { isActive: true },
        include: {
          childCourts: {
            where: { isActive: true },
            select: { id: true },
          },
        },
        orderBy: { name: "asc" },
      },
      sportRules: true,
    },
  });

  if (!org) {
    return null;
  }

  const bounds = getUtcDayBoundsForLocalDate(params.localDate, org.timezone);
  // Margen de 4h a ambos lados para contemplar turnos que cruzan la medianoche
  const queryStartUtc = new Date(bounds.startUtc.getTime() - 4 * 60 * 60_000);
  const queryEndUtc = new Date(bounds.endUtc.getTime() + 4 * 60 * 60_000);

  const dayBookings = await prisma.booking.findMany({
    where: {
      organizationId: org.id,
      status: { in: [...ACTIVE_BOOKING_STATUSES] },
      startTimeUtc: { lt: queryEndUtc },
      endTimeUtc: { gt: queryStartUtc },
    },
    select: {
      id: true,
      organizationId: true,
      courtId: true,
      startTimeUtc: true,
      endTimeUtc: true,
      status: true,
      expiresAt: true,
    },
  });

  const allDescriptors: CourtDescriptor[] = org.courts.map((c) => ({
    id: c.id,
    organizationId: c.organizationId,
    sportType: c.sportType,
    surface: c.surface,
    isIndoor: c.isIndoor,
    hasLighting: c.hasLighting,
    hourlyRateCents: c.hourlyRateCents,
    nightRateCents: c.nightRateCents,
    nightStartHour: c.nightStartHour,
    parentCourtId: c.parentCourtId,
    childCourtIds: c.childCourts.map((ch) => ch.id),
  }));

  const targetCourts = org.courts.filter((c) =>
    params.sportType ? c.sportType === params.sportType : true,
  );

  return {
    club: {
      organizationId: org.id,
      name: org.name,
      slug: org.slug,
      timezone: org.timezone,
      address: org.address,
      enabledSports: org.enabledSports,
    },
    localDate: params.localDate,
    courts: targetCourts.map((c) => {
      const descriptor = allDescriptors.find((d) => d.id === c.id)!;
      const ruleRow = org.sportRules.find((r) => r.sportType === c.sportType);
      const ruleConfig: SportRuleConfig = ruleRow
        ? {
            slotDurationsMin: ruleRow.slotDurationsMin,
            lightingSurchargeCents: ruleRow.lightingSurchargeCents,
            requiresDeposit: ruleRow.requiresDeposit,
            depositPercentage: ruleRow.depositPercentage,
            allowEquipmentRental: ruleRow.allowEquipmentRental,
            rulesConfig:
              ruleRow.rulesConfig && typeof ruleRow.rulesConfig === "object"
                ? (ruleRow.rulesConfig as Record<string, unknown>)
                : undefined,
          }
        : {
            slotDurationsMin: c.sportType === "PADEL" ? [60, 90] : [60, 120],
            lightingSurchargeCents: 0,
            requiresDeposit: true,
            depositPercentage: 30,
            allowEquipmentRental: false,
          };

      const strategy = getSportStrategy(c.sportType);
      const allowedDurations = strategy.getAllowedSlotDurations(ruleConfig);
      const duration = params.durationMinutes ?? allowedDurations[0] ?? 60;

      return {
        courtId: c.id,
        name: c.name,
        sportType: c.sportType,
        surface: c.surface,
        isIndoor: c.isIndoor,
        hasLighting: c.hasLighting,
        parentCourtId: c.parentCourtId,
        childCourtIds: descriptor.childCourtIds,
        durationMinutes: duration,
        slots: computeAvailableSlotsForCourt({
          court: descriptor,
          organizationCourts: allDescriptors,
          rule: ruleConfig,
          localDate: params.localDate,
          clubTimezone: org.timezone,
          durationMinutes: duration,
          existingBookings: dayBookings,
          nowUtc,
        }),
      };
    }),
    mode: "postgresql",
  };
}
