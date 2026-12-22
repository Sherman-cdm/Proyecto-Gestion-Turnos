/**
 * Módulo Core de Reservas y Control Anti-Doble Reserva (`src/modules/bookings/booking.service.ts`).
 *
 * Responsabilidad (`PGT-7`, `PGT-8`, `PGT-9`, `PGT-10`, `PGT-16`, `PGT-36`, `PGT-37`):
 *   1. Validar pertenencia multi-tenant (`organizationId`) y reglas deportivas (`SportStrategy`).
 *   2. Recalcular tarifa, luz nocturna, extras y seña 100% en el servidor.
 *   3. Crear reservas transaccionales (`Serializable`) en estado `PENDING_PAYMENT` con bloqueo
 *      temporal `expiresAt = now() + 10 min` en UTC, verificando solapamientos reales sobre
 *      todas las canchas combinables afectadas (`Fútbol 8 ↔ 2× Fútbol 5`) y respaldado por
 *      el índice `UNIQUE` parcial `booking_active_slot_unique_idx` de PostgreSQL.
 *   4. Liberar turnos impagos vencidos (`PENDING_PAYMENT` con `expiresAt < now()`)
 *      pasándolos a `EXPIRED` vía cron job cada 1 minuto.
 */

import { Prisma, type BookingStatus } from "@prisma/client";
import {
  assertOrganizationId,
  getTenantDb,
  isDatabaseConfigured,
  isPrismaConcurrencyConflict,
  prisma,
} from "@/lib/db";
import { computeHoldExpirationUtc } from "@/lib/timezone";
import {
  getSportStrategy,
  type CalculatedPricing,
  type CourtDescriptor,
  type SportRuleConfig,
} from "@/modules/sports";
import type { BookingId, CourtId, OrganizationId, TimeSlot, UtcIsoString } from "@/types";

export const BOOKING_HOLD_MINUTES = 10;

export const ACTIVE_BOOKING_STATUSES: readonly BookingStatus[] = [
  "PENDING_PAYMENT",
  "DEPOSIT_PAID",
  "CONFIRMED",
];

export class BookingConflictError extends Error {
  readonly statusCode = 409;
  constructor(message: string) {
    super(message);
    this.name = "BookingConflictError";
  }
}

export class BookingValidationError extends Error {
  readonly statusCode = 400;
  constructor(message: string) {
    super(message);
    this.name = "BookingValidationError";
  }
}

export class BookingNotFoundError extends Error {
  readonly statusCode = 404;
  constructor(message: string) {
    super(message);
    this.name = "BookingNotFoundError";
  }
}

export class DatabaseUnavailableError extends Error {
  readonly statusCode = 503;
  constructor(
    message = "Base de datos PostgreSQL no configurada. Definí DATABASE_URL y DIRECT_URL en .env.local (PGT-15).",
  ) {
    super(message);
    this.name = "DatabaseUnavailableError";
  }
}

export interface CreatePendingBookingInput {
  organizationId: OrganizationId;
  courtId: CourtId;
  startTimeUtc: UtcIsoString;
  durationMinutes: number;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  includeEquipmentRental?: boolean;
  equipmentUnits?: number;
  notes?: string;
}

export interface PendingBookingResult {
  bookingId: BookingId;
  status: "PENDING_PAYMENT";
  expiresAtUtc: UtcIsoString;
  blockedCourtIds: CourtId[];
  pricing: CalculatedPricing;
}

export interface ReleaseExpiredResult {
  releasedCount: number;
  executedAtUtc: UtcIsoString;
}

export interface BookingServiceContract {
  getAvailableSlots(params: {
    organizationId: OrganizationId;
    courtId: CourtId;
    dateUtc: UtcIsoString;
  }): Promise<TimeSlot[]>;

  createPendingBooking(input: CreatePendingBookingInput): Promise<PendingBookingResult>;

  releaseExpiredBookings(nowUtc?: Date): Promise<ReleaseExpiredResult>;
}

/**
 * Prepara la ventana de bloqueo temporal en UTC validando el tenant.
 */
export function buildHoldWindow(organizationId: OrganizationId): {
  organizationId: OrganizationId;
  expiresAtUtc: Date;
} {
  return {
    organizationId: assertOrganizationId(organizationId),
    expiresAtUtc: computeHoldExpirationUtc(new Date(), BOOKING_HOLD_MINUTES),
  };
}

/**
 * Libera atómicamente todas las reservas `PENDING_PAYMENT` cuyo `expiresAt < nowUtc`
 * pasándolas a estado `EXPIRED` (`PGT-8` / `PGT-37`).
 */
export async function releaseExpiredBookings(
  nowUtc: Date = new Date(),
): Promise<ReleaseExpiredResult> {
  if (!isDatabaseConfigured()) {
    throw new DatabaseUnavailableError();
  }

  const result = await prisma.booking.updateMany({
    where: {
      status: "PENDING_PAYMENT",
      expiresAt: { lt: nowUtc },
    },
    data: {
      status: "EXPIRED",
    },
  });

  return {
    releasedCount: result.count,
    executedAtUtc: nowUtc.toISOString(),
  };
}

/**
 * Crea una reserva transaccional `PENDING_PAYMENT` (+10 min UTC) en PostgreSQL:
 *  - Aislada estrictamente por `organizationId`.
 *  - Precios y señas recalculados 100% en el servidor mediante `SportStrategy`.
 *  - Verifica solapamiento real de rangos UTC sobre la cancha y sus canchas combinables.
 *  - Traduce colisiones `P2002` / `P2034` / `23P01` a `BookingConflictError` (HTTP 409).
 */
export async function createPendingBooking(
  input: CreatePendingBookingInput,
  nowUtc: Date = new Date(),
): Promise<PendingBookingResult> {
  const organizationId = assertOrganizationId(input.organizationId);

  if (!isDatabaseConfigured()) {
    throw new DatabaseUnavailableError();
  }

  const startTimeUtc = new Date(input.startTimeUtc);
  if (Number.isNaN(startTimeUtc.getTime())) {
    throw new BookingValidationError("Marca temporal startTimeUtc inválida.");
  }

  const endTimeUtc = new Date(startTimeUtc.getTime() + input.durationMinutes * 60_000);
  if (endTimeUtc <= startTimeUtc) {
    throw new BookingValidationError("La duración del turno debe ser mayor a 0 minutos.");
  }

  try {
    return await prisma.$transaction(
      async (tx) => {
        const org = await tx.organization.findFirst({
          where: { id: organizationId, isActive: true },
          select: { id: true, timezone: true },
        });
        if (!org) {
          throw new BookingNotFoundError("Complejo deportivo no encontrado o inactivo.");
        }

        const orgCourts = await tx.court.findMany({
          where: { organizationId, isActive: true },
          include: {
            childCourts: {
              where: { organizationId, isActive: true },
              select: { id: true },
            },
          },
        });

        const courtRow = orgCourts.find((c) => c.id === input.courtId);
        if (!courtRow) {
          throw new BookingNotFoundError(
            "La cancha seleccionada no existe o no pertenece a este complejo.",
          );
        }

        const sportRuleRow = await tx.sportRule.findUnique({
          where: {
            organizationId_sportType: {
              organizationId,
              sportType: courtRow.sportType,
            },
          },
        });

        const courtDescriptors: CourtDescriptor[] = orgCourts.map((c) => ({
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

        const targetCourt = courtDescriptors.find((c) => c.id === courtRow.id)!;
        const strategy = getSportStrategy(targetCourt.sportType);

        const ruleConfig: SportRuleConfig = sportRuleRow
          ? {
              slotDurationsMin: sportRuleRow.slotDurationsMin,
              lightingSurchargeCents: sportRuleRow.lightingSurchargeCents,
              requiresDeposit: sportRuleRow.requiresDeposit,
              depositPercentage: sportRuleRow.depositPercentage,
              allowEquipmentRental: sportRuleRow.allowEquipmentRental,
              rulesConfig:
                sportRuleRow.rulesConfig && typeof sportRuleRow.rulesConfig === "object"
                  ? (sportRuleRow.rulesConfig as Record<string, unknown>)
                  : undefined,
            }
          : {
              slotDurationsMin: [],
              lightingSurchargeCents: 0,
              requiresDeposit: true,
              depositPercentage: 30,
              allowEquipmentRental: false,
            };

        const pricingContext = {
          court: targetCourt,
          rule: ruleConfig,
          startTimeUtc,
          durationMinutes: input.durationMinutes,
          clubTimezone: org.timezone,
          includeEquipmentRental: input.includeEquipmentRental,
          equipmentUnits: input.equipmentUnits,
        };

        const validation = strategy.validateBooking(pricingContext);
        if (!validation.valid) {
          throw new BookingValidationError(validation.errors.join(" "));
        }

        const pricing = strategy.calculatePricing(pricingContext);
        const affectedCourtIds = strategy.getAffectedCourtIds(targetCourt, courtDescriptors);

        // Expirar oportunistamente holds ya vencidos sobre las canchas afectadas antes de verificar solapamiento
        await tx.booking.updateMany({
          where: {
            organizationId,
            courtId: { in: affectedCourtIds },
            status: "PENDING_PAYMENT",
            expiresAt: { lt: nowUtc },
          },
          data: { status: "EXPIRED" },
        });

        // Verificar solapamiento real de rangos UTC sobre la cancha y sus canchas combinables padre/hijo
        const conflictingBooking = await tx.booking.findFirst({
          where: {
            organizationId,
            courtId: { in: affectedCourtIds },
            status: { in: [...ACTIVE_BOOKING_STATUSES] },
            startTimeUtc: { lt: endTimeUtc },
            endTimeUtc: { gt: startTimeUtc },
          },
          select: { id: true, courtId: true },
        });

        if (conflictingBooking) {
          throw new BookingConflictError(
            "El horario seleccionado ya está ocupado o bloqueado por una cancha combinable.",
          );
        }

        const expiresAtUtc = computeHoldExpirationUtc(nowUtc, BOOKING_HOLD_MINUTES);

        const created = await tx.booking.create({
          data: {
            organizationId,
            courtId: targetCourt.id,
            startTimeUtc,
            endTimeUtc,
            status: "PENDING_PAYMENT",
            source: "ONLINE_MP",
            expiresAt: expiresAtUtc,
            totalAmountCents: pricing.totalAmountCents,
            depositAmountCents: pricing.depositAmountCents,
            customerName: input.customerName.trim(),
            customerEmail: input.customerEmail.trim().toLowerCase(),
            customerPhone: input.customerPhone?.trim() || null,
            notes: input.notes?.trim() || null,
            metadata: {
              includeEquipmentRental: Boolean(input.includeEquipmentRental),
              equipmentUnits: input.includeEquipmentRental ? (input.equipmentUnits ?? 1) : 0,
              baseAmountCents: pricing.baseAmountCents,
              lightingSurchargeCents: pricing.lightingSurchargeCents,
              equipmentRentalCents: pricing.equipmentRentalCents,
              blockedCourtIds: affectedCourtIds,
            },
          },
          select: { id: true, expiresAt: true },
        });

        return {
          bookingId: created.id,
          status: "PENDING_PAYMENT",
          expiresAtUtc: (created.expiresAt ?? expiresAtUtc).toISOString(),
          blockedCourtIds: affectedCourtIds,
          pricing,
        };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );
  } catch (error) {
    if (isPrismaConcurrencyConflict(error)) {
      throw new BookingConflictError(
        "Otro jugador reservó este turno en el mismo instante. Elegí otro horario disponible.",
      );
    }
    throw error;
  }
}

/**
 * Crea una reserva pública `PENDING_PAYMENT` resolviendo la organización desde su `slug`.
 */
export async function createPublicBookingBySlug(
  slug: string,
  input: Omit<CreatePendingBookingInput, "organizationId">,
): Promise<PendingBookingResult> {
  if (!isDatabaseConfigured()) {
    throw new DatabaseUnavailableError();
  }

  const org = await prisma.organization.findFirst({
    where: { slug, isActive: true },
    select: { id: true },
  });

  if (!org) {
    throw new BookingNotFoundError("Complejo deportivo no encontrado.");
  }

  return createPendingBooking({
    ...input,
    organizationId: org.id,
  });
}

/**
 * Actualiza el estado de una reserva validando estrictamente que pertenezca al tenant autenticado.
 */
export async function updateTenantBookingStatus(
  organizationId: OrganizationId,
  bookingId: BookingId,
  nextStatus: Extract<BookingStatus, "CONFIRMED" | "DEPOSIT_PAID" | "CANCELED" | "NO_SHOW">,
): Promise<{ bookingId: BookingId; status: BookingStatus }> {
  if (!isDatabaseConfigured()) {
    throw new DatabaseUnavailableError();
  }

  const tenantDb = getTenantDb(organizationId);
  const updated = await tenantDb.updateBookingStatus(bookingId, nextStatus);
  if (updated.count === 0) {
    throw new BookingNotFoundError("Reserva no encontrada en este complejo.");
  }

  return { bookingId, status: nextStatus };
}
