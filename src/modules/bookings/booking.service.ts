/**
 * Módulo Core de Reservas y Control Anti-Doble Reserva (`src/modules/bookings/`).
 *
 * Responsabilidad (PGT-7, PGT-8, PGT-9, PGT-10):
 *   1. Calcular grilla de disponibilidad horaria consultando canchas activas,
 *      reglas del deporte (`SportStrategy`) y bloqueos padre/hijo combinables.
 *   2. Crear reservas transaccionales en estado `PENDING_PAYMENT` con bloqueo
 *      temporal `expires_at = now() + 10 min` en UTC, apoyándose en la restricción
 *      `UNIQUE` parcial de PostgreSQL sobre `(courtId, startTimeUtc)` para estados activos.
 *   3. Confirmar reservas únicamente cuando el webhook de pago ha sido verificado.
 *   4. Liberar turnos impagos vencidos (`PENDING_PAYMENT` con `expiresAt < now()`)
 *      pasándolos a `EXPIRED` vía cron job cada 1 minuto.
 *
 * Reglas obligatorias:
 *   - Toda consulta filtra por `organizationId` (aislamiento multi-tenant).
 *   - Todos los montos se recalculan en el servidor mediante `SportStrategy`.
 */

import { assertOrganizationId } from "@/lib/db";
import { computeHoldExpirationUtc } from "@/lib/timezone";
import type {
  BookingId,
  CourtId,
  OrganizationId,
  TimeSlot,
  UtcIsoString,
} from "@/types";

export const BOOKING_HOLD_MINUTES = 10;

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
}

export interface PendingBookingResult {
  bookingId: BookingId;
  status: "PENDING_PAYMENT";
  expiresAtUtc: UtcIsoString;
  blockedCourtIds: CourtId[];
}

export interface ReleaseExpiredResult {
  releasedCount: number;
  executedAtUtc: UtcIsoString;
}

/**
 * Contrato del servicio de dominio de reservas.
 * Su implementación contra Prisma se completará en los tickets PGT-7 y PGT-8.
 */
export interface BookingServiceContract {
  getAvailableSlots(params: {
    organizationId: OrganizationId;
    courtId: CourtId;
    dateUtc: UtcIsoString;
  }): Promise<TimeSlot[]>;

  createPendingBooking(
    input: CreatePendingBookingInput,
  ): Promise<PendingBookingResult>;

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
