import { describe, expect, it } from "vitest";
import {
  DEFAULT_CLUB_TIMEZONE,
  computeHoldExpirationUtc,
  formatLocalDateTime,
  formatLocalIsoDate,
  formatLocalTime,
  formatLocalTimeRange,
  getLocalDatePartsInTimezone,
  getLocalHourInTimezone,
  getUtcDayBoundsForLocalDate,
  isNightHour,
  isValidIanaTimezone,
  localDateTimeToUtc,
} from "@/lib/timezone";

describe("timezone utilities (UTC <-> zona horaria del club)", () => {
  it("valida identificadores IANA reales y rechaza valores inválidos", () => {
    expect(isValidIanaTimezone(DEFAULT_CLUB_TIMEZONE)).toBe(true);
    expect(isValidIanaTimezone("America/Bogota")).toBe(true);
    expect(isValidIanaTimezone("Europe/Madrid")).toBe(true);
    expect(isValidIanaTimezone("UTC")).toBe(true);
    expect(isValidIanaTimezone("")).toBe(false);
    expect(isValidIanaTimezone("Mars/Olympus_Mons")).toBe(false);
  });

  it("convierte correctamente cambios de día cerca de las 23:00 en Argentina (UTC-3)", () => {
    const utc = localDateTimeToUtc({
      date: "2026-12-19",
      time: "23:30",
      timezone: "America/Argentina/Buenos_Aires",
    });

    // 23:30 ART del 19/12 equivale a 02:30Z del 20/12
    expect(utc.toISOString()).toBe("2026-12-20T02:30:00.000Z");
    expect(formatLocalIsoDate(utc, "America/Argentina/Buenos_Aires")).toBe("2026-12-19");
    expect(getLocalHourInTimezone(utc, "America/Argentina/Buenos_Aires")).toBe(23);
    expect(formatLocalTime(utc, "America/Argentina/Buenos_Aires")).toBe("23:30");
  });

  it("devuelve hora 0 (nunca 24) exactamente a medianoche local", () => {
    const midnightArtUtc = localDateTimeToUtc({
      date: "2026-12-20",
      time: "00:00",
      timezone: "America/Argentina/Buenos_Aires",
    });

    expect(midnightArtUtc.toISOString()).toBe("2026-12-20T03:00:00.000Z");
    expect(getLocalHourInTimezone(midnightArtUtc, "America/Argentina/Buenos_Aires")).toBe(0);
    expect(formatLocalTime(midnightArtUtc, "America/Argentina/Buenos_Aires")).toBe("00:00");
  });

  it("maneja correctamente America/Bogota (UTC-5) sin desplazamiento del host", () => {
    const utc = localDateTimeToUtc({
      date: "2026-08-10",
      time: "21:00",
      timezone: "America/Bogota",
    });

    expect(utc.toISOString()).toBe("2026-08-11T02:00:00.000Z");
    const parts = getLocalDatePartsInTimezone(utc, "America/Bogota");
    expect(parts).toMatchObject({
      year: 2026,
      month: 8,
      day: 10,
      hour: 21,
      minute: 0,
    });
  });

  it("maneja horario de invierno (CET +1) y verano (CEST +2) en Europe/Madrid", () => {
    const winterUtc = localDateTimeToUtc({
      date: "2026-01-15",
      time: "20:00",
      timezone: "Europe/Madrid",
    });
    expect(winterUtc.toISOString()).toBe("2026-01-15T19:00:00.000Z");

    const summerUtc = localDateTimeToUtc({
      date: "2026-07-15",
      time: "20:00",
      timezone: "Europe/Madrid",
    });
    expect(summerUtc.toISOString()).toBe("2026-07-15T18:00:00.000Z");
  });

  it("calcula límites UTC exactos de un día local (incluyendo día de cambio DST de 23h)", () => {
    // Día estándar en Argentina (24 horas exactas)
    const artBounds = getUtcDayBoundsForLocalDate("2026-12-19", "America/Argentina/Buenos_Aires");
    expect(artBounds.startUtc.toISOString()).toBe("2026-12-19T03:00:00.000Z");
    expect(artBounds.endUtc.toISOString()).toBe("2026-12-20T03:00:00.000Z");
    expect(artBounds.endUtc.getTime() - artBounds.startUtc.getTime()).toBe(24 * 60 * 60 * 1000);

    // Día de adelanto horario en Europe/Madrid (2026-03-29 tiene 23 horas locales)
    const madridDstBounds = getUtcDayBoundsForLocalDate("2026-03-29", "Europe/Madrid");
    expect(madridDstBounds.startUtc.toISOString()).toBe("2026-03-28T23:00:00.000Z");
    expect(madridDstBounds.endUtc.toISOString()).toBe("2026-03-29T22:00:00.000Z");
    expect(madridDstBounds.endUtc.getTime() - madridDstBounds.startUtc.getTime()).toBe(
      23 * 60 * 60 * 1000,
    );
  });

  it("formatea rangos horarios y fechas legibles en español", () => {
    const startUtc = new Date("2026-12-20T00:00:00.000Z"); // 21:00 ART del 19/12
    const endUtc = new Date("2026-12-20T01:30:00.000Z"); // 22:30 ART del 19/12

    expect(formatLocalTimeRange(startUtc, endUtc, "America/Argentina/Buenos_Aires")).toBe(
      "21:00 - 22:30",
    );
    const formatted = formatLocalDateTime(startUtc, "America/Argentina/Buenos_Aires");
    expect(formatted).toContain("19");
    expect(formatted).toContain("21:00");
  });

  it("calcula expiración de hold PENDING_PAYMENT (+10 min UTC por defecto)", () => {
    const base = new Date("2026-12-19T20:00:00.000Z");
    expect(computeHoldExpirationUtc(base).toISOString()).toBe("2026-12-19T20:10:00.000Z");
    expect(computeHoldExpirationUtc(base, 15).toISOString()).toBe("2026-12-19T20:15:00.000Z");
  });

  it("evalúa franja nocturna incluyendo madrugada tras medianoche (19:00..05:59)", () => {
    expect(isNightHour(18, 19)).toBe(false);
    expect(isNightHour(19, 19)).toBe(true);
    expect(isNightHour(23, 19)).toBe(true);
    expect(isNightHour(0, 19)).toBe(true);
    expect(isNightHour(2, 19)).toBe(true);
    expect(isNightHour(5, 19)).toBe(true);
    expect(isNightHour(6, 19)).toBe(false);
    expect(isNightHour(20, null)).toBe(false);
  });

  it("lanza errores claros ante fechas inexistentes o zonas horarias inválidas", () => {
    expect(() =>
      localDateTimeToUtc({ date: "2026-02-30", time: "10:00", timezone: DEFAULT_CLUB_TIMEZONE }),
    ).toThrow(/Fecha calendario inexistente/);

    expect(() =>
      localDateTimeToUtc({ date: "2026-12-19", time: "25:00", timezone: DEFAULT_CLUB_TIMEZONE }),
    ).toThrow(/Hora local inválida/);

    expect(() =>
      localDateTimeToUtc({ date: "2026-12-19", time: "10:00", timezone: "Invalid/Zone" }),
    ).toThrow(/Zona horaria IANA inválida/);
  });
});
