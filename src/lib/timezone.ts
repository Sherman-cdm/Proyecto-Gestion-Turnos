/**
 * Utilidades de Fecha, Hora y Zona Horaria (`src/lib/timezone.ts`).
 *
 * Responsabilidad:
 *   Garantizar la regla arquitectónica de persistencia en UTC:
 *   - Toda fecha/hora guardada en PostgreSQL debe estar en UTC.
 *   - La conversión a la zona horaria del club (`America/Argentina/Buenos_Aires`
 *     por defecto o `organization.timezone`) ocurre únicamente en presentación
 *     o validaciones de franja horaria (ej. horario nocturno).
 */

export const DEFAULT_CLUB_TIMEZONE = "America/Argentina/Buenos_Aires";

/**
 * Devuelve la hora local (0-23) correspondiente a un instante UTC en la zona horaria del club.
 */
export function getLocalHourInTimezone(
  utcDate: Date,
  timezone: string = DEFAULT_CLUB_TIMEZONE,
): number {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hour: "2-digit",
    hour12: false,
  });
  const parsed = Number(formatter.format(utcDate));
  return Number.isNaN(parsed) ? 0 : parsed % 24;
}

/**
 * Calcula la marca temporal UTC de expiración para una reserva en estado PENDING_PAYMENT.
 * Por defecto aplica un bloqueo temporal de 10 minutos (PGT-7 / PGT-8).
 */
export function computeHoldExpirationUtc(
  baseUtc: Date = new Date(),
  holdMinutes: number = 10,
): Date {
  return new Date(baseUtc.getTime() + holdMinutes * 60_000);
}
