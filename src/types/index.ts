/**
 * Tipos e interfaces globales de TypeScript para Proyecto-Gestion-Turnos.
 *
 * Responsabilidad:
 *   Centralizar los tipos de dominio compartidos entre `src/modules/`, `src/lib/`
 *   y los componentes de UI sin acoplar el dominio a Prisma ni a frameworks HTTP.
 */

export type OrganizationId = string;
export type CourtId = string;
export type BookingId = string;

/** Timestamp ISO-8601 expresado estrictamente en UTC (ej. "2026-12-11T21:00:00.000Z"). */
export type UtcIsoString = string;

/** Montos monetarios expresados en centavos enteros para evitar pérdida de precisión flotante. */
export type MoneyCents = number;

export type SportType = "PADEL" | "FUTBOL" | "TENIS" | "BASQUET" | "OTRO";

export type BookingStatus =
  | "PENDING_PAYMENT"
  | "DEPOSIT_PAID"
  | "CONFIRMED"
  | "CANCELED"
  | "EXPIRED"
  | "NO_SHOW";

export type PlanTier = "SINGLE_SPORT" | "MULTI_SPORT" | "ENTERPRISE";

export interface TenantContext {
  organizationId: OrganizationId;
  organizationSlug: string;
  timezone: string;
}

export interface TimeSlot {
  startTimeUtc: UtcIsoString;
  endTimeUtc: UtcIsoString;
  durationMinutes: number;
  isAvailable: boolean;
  estimatedPriceCents: MoneyCents;
}
