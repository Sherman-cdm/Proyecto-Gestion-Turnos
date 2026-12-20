/**
 * Utilidades de Fecha, Hora y Zona Horaria (`src/lib/timezone.ts`).
 *
 * Responsabilidad (PGT-19):
 *   Garantizar la regla arquitectónica de persistencia en UTC (AGENTS.md):
 *   - Toda fecha/hora guardada en PostgreSQL debe estar estrictamente en UTC.
 *   - La conversión bidireccional hacia/desde la zona horaria del club
 *     (`America/Argentina/Buenos_Aires` por defecto o `Organization.timezone`)
 *     ocurre únicamente en presentación o al calcular franjas/tarifas locales.
 *   - Independiente de la zona horaria del sistema operativo o servidor.
 */

export const DEFAULT_CLUB_TIMEZONE = "America/Argentina/Buenos_Aires";
export const DEFAULT_LOCALE = "es-AR";
export const DEFAULT_NIGHT_END_HOUR = 6;

export interface LocalDateParts {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
  hour: number; // 0..23
  minute: number; // 0..59
  second: number; // 0..59
}

export interface UtcDayBounds {
  startUtc: Date;
  endUtc: Date;
}

const LOCAL_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const LOCAL_TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

/**
 * Valida si una cadena corresponde a un identificador IANA reconocido por `Intl`.
 */
export function isValidIanaTimezone(timezone: string): boolean {
  if (!timezone || timezone.trim().length === 0) {
    return false;
  }
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

function assertValidTimezone(timezone: string): string {
  if (!isValidIanaTimezone(timezone)) {
    throw new Error(`Zona horaria IANA inválida: "${timezone}"`);
  }
  return timezone;
}

function parseStrictLocalDate(localDate: string): { year: number; month: number; day: number } {
  const match = LOCAL_DATE_REGEX.exec(localDate);
  if (!match) {
    throw new Error(`Fecha local inválida "${localDate}". Formato esperado: YYYY-MM-DD.`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() + 1 !== month ||
    check.getUTCDate() !== day
  ) {
    throw new Error(`Fecha calendario inexistente: "${localDate}".`);
  }
  return { year, month, day };
}

function parseStrictLocalTime(localTime: string): { hour: number; minute: number } {
  const match = LOCAL_TIME_REGEX.exec(localTime);
  if (!match) {
    throw new Error(`Hora local inválida "${localTime}". Formato esperado: HH:mm (00:00..23:59).`);
  }
  return { hour: Number(match[1]), minute: Number(match[2]) };
}

/**
 * Extrae las partes calendario y horarias de un instante UTC expresado en la zona horaria del club.
 */
export function getLocalDatePartsInTimezone(
  utcDate: Date,
  timezone: string = DEFAULT_CLUB_TIMEZONE,
): LocalDateParts {
  const tz = assertValidTimezone(timezone);
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

  const parts = formatter.formatToParts(utcDate);
  const getNum = (type: Intl.DateTimeFormatPartTypes): number => {
    const raw = parts.find((p) => p.type === type)?.value;
    return Number(raw ?? "0");
  };

  return {
    year: getNum("year"),
    month: getNum("month"),
    day: getNum("day"),
    hour: getNum("hour") % 24,
    minute: getNum("minute"),
    second: getNum("second"),
  };
}

/**
 * Devuelve la hora local (0..23) correspondiente a un instante UTC en la zona horaria del club.
 */
export function getLocalHourInTimezone(
  utcDate: Date,
  timezone: string = DEFAULT_CLUB_TIMEZONE,
): number {
  return getLocalDatePartsInTimezone(utcDate, timezone).hour;
}

/**
 * Devuelve la fecha local (`YYYY-MM-DD`) correspondiente a un instante UTC en la zona horaria del club.
 */
export function formatLocalIsoDate(
  utcDate: Date,
  timezone: string = DEFAULT_CLUB_TIMEZONE,
): string {
  const { year, month, day } = getLocalDatePartsInTimezone(utcDate, timezone);
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/**
 * Convierte una fecha y hora local del club (`YYYY-MM-DD` + `HH:mm`) al instante exacto en UTC.
 * Utiliza resolución en 2 pasos sobre `Intl.DateTimeFormat` para exactitud en zonas con o sin DST.
 */
export function localDateTimeToUtc(params: {
  date: string;
  time: string;
  timezone?: string;
}): Date {
  const tz = assertValidTimezone(params.timezone ?? DEFAULT_CLUB_TIMEZONE);
  const { year, month, day } = parseStrictLocalDate(params.date);
  const { hour, minute } = parseStrictLocalTime(params.time);

  const wallAsUtcMs = Date.UTC(year, month - 1, day, hour, minute, 0, 0);

  const computeOffsetMs = (instantMs: number): number => {
    const p = getLocalDatePartsInTimezone(new Date(instantMs), tz);
    const localRenderedAsUtcMs = Date.UTC(
      p.year,
      p.month - 1,
      p.day,
      p.hour,
      p.minute,
      p.second,
      0,
    );
    return localRenderedAsUtcMs - instantMs;
  };

  const firstOffset = computeOffsetMs(wallAsUtcMs);
  const candidateMs = wallAsUtcMs - firstOffset;
  const secondOffset = computeOffsetMs(candidateMs);

  return new Date(wallAsUtcMs - secondOffset);
}

/**
 * Calcula los límites UTC `[startUtc, endUtc)` correspondientes al día calendario completo
 * (`00:00` del día dado hasta `00:00` del día siguiente) en la zona horaria del club.
 * Ideal para consultas de agenda diaria y cálculo de disponibilidad en PostgreSQL.
 */
export function getUtcDayBoundsForLocalDate(
  localDate: string,
  timezone: string = DEFAULT_CLUB_TIMEZONE,
): UtcDayBounds {
  const tz = assertValidTimezone(timezone);
  const { year, month, day } = parseStrictLocalDate(localDate);
  const nextDayDate = new Date(Date.UTC(year, month - 1, day + 1));
  const nextLocalDate = `${String(nextDayDate.getUTCFullYear()).padStart(4, "0")}-${String(
    nextDayDate.getUTCMonth() + 1,
  ).padStart(2, "0")}-${String(nextDayDate.getUTCDate()).padStart(2, "0")}`;

  return {
    startUtc: localDateTimeToUtc({ date: localDate, time: "00:00", timezone: tz }),
    endUtc: localDateTimeToUtc({ date: nextLocalDate, time: "00:00", timezone: tz }),
  };
}

/**
 * Formatea un instante UTC como hora local legible (`HH:mm`) en la zona horaria del club.
 */
export function formatLocalTime(utcDate: Date, timezone: string = DEFAULT_CLUB_TIMEZONE): string {
  const { hour, minute } = getLocalDatePartsInTimezone(utcDate, timezone);
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

/**
 * Formatea un rango horario local legible (ej. `"21:00 - 22:30"`) para UI y notificaciones.
 */
export function formatLocalTimeRange(
  startUtc: Date,
  endUtc: Date,
  timezone: string = DEFAULT_CLUB_TIMEZONE,
): string {
  return `${formatLocalTime(startUtc, timezone)} - ${formatLocalTime(endUtc, timezone)}`;
}

/**
 * Formatea un instante UTC en español legible con fecha y hora local del club.
 */
export function formatLocalDateTime(
  utcDate: Date,
  timezone: string = DEFAULT_CLUB_TIMEZONE,
  locale: string = DEFAULT_LOCALE,
): string {
  const tz = assertValidTimezone(timezone);
  return new Intl.DateTimeFormat(locale, {
    timeZone: tz,
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(utcDate);
}

/**
 * Determina si una hora local (0..23) pertenece a la franja nocturna del club.
 * Contempla correctamente turnos que cruzan la medianoche (ej. 19:00 a 05:59).
 */
export function isNightHour(
  localHour: number,
  nightStartHour: number | null,
  nightEndHour: number = DEFAULT_NIGHT_END_HOUR,
): boolean {
  if (nightStartHour === null) {
    return false;
  }
  const normalizedHour = ((Math.trunc(localHour) % 24) + 24) % 24;
  const normalizedStart = ((Math.trunc(nightStartHour) % 24) + 24) % 24;
  const normalizedEnd = ((Math.trunc(nightEndHour) % 24) + 24) % 24;

  if (normalizedStart === normalizedEnd) {
    return true;
  }
  if (normalizedStart > normalizedEnd) {
    // Franja estándar nocturna que cruza medianoche (ej. 19..23 y 00..05).
    return normalizedHour >= normalizedStart || normalizedHour < normalizedEnd;
  }
  return normalizedHour >= normalizedStart && normalizedHour < normalizedEnd;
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
