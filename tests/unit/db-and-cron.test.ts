import { afterEach, describe, expect, it } from "vitest";
import {
  assertOrganizationId,
  getTenantDb,
  isDatabaseConfigured,
  isPrismaConcurrencyConflict,
  isValidDatabaseUrl,
} from "@/lib/db";
import {
  DatabaseUnavailableError,
  createPendingBooking,
  releaseExpiredBookings,
} from "@/modules/bookings/booking.service";
import { verifyCronAuthorization } from "@/modules/bookings/cron-auth";

describe("Multi-Tenant DB Guards & PostgreSQL Error Mapping (PGT-15 / PGT-16)", () => {
  const originalDbUrl = process.env.DATABASE_URL;

  afterEach(() => {
    if (originalDbUrl === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = originalDbUrl;
    }
  });

  it("exige organizationId válido y bloquea tenants vacíos o nulos", () => {
    expect(assertOrganizationId("  org_club_norte  ")).toBe("org_club_norte");
    expect(() => assertOrganizationId("")).toThrow(/MULTI-TENANT GUARD/);
    expect(() => assertOrganizationId("   ")).toThrow(/MULTI-TENANT GUARD/);
    expect(() => assertOrganizationId(null)).toThrow(/MULTI-TENANT GUARD/);
    expect(() => assertOrganizationId(undefined)).toThrow(/MULTI-TENANT GUARD/);
  });

  it("construye getTenantDb acotado por tenant y falla si falta organizationId", () => {
    const db = getTenantDb("org_club_padel_norte");
    expect(db.organizationId).toBe("org_club_padel_norte");
    expect(() => getTenantDb("   ")).toThrow(/MULTI-TENANT GUARD/);
  });

  it("detecta correctamente si DATABASE_URL está configurada o es placeholder", () => {
    expect(isValidDatabaseUrl(undefined)).toBe(false);
    expect(isValidDatabaseUrl(null)).toBe(false);
    expect(isValidDatabaseUrl("")).toBe(false);
    expect(isValidDatabaseUrl("postgresql://USER:PASSWORD@HOST:5432/proyecto_gestion_turnos")).toBe(
      false,
    );
    expect(isValidDatabaseUrl("mysql://user:pass@localhost:3306/db")).toBe(false);
    expect(
      isValidDatabaseUrl("postgresql://turnospro:dev@localhost:5432/proyecto_gestion_turnos"),
    ).toBe(true);
    expect(
      isValidDatabaseUrl("postgres://neondb_owner:secret@ep-demo.neon.tech/neondb?sslmode=require"),
    ).toBe(true);

    delete process.env.DATABASE_URL;
    expect(isDatabaseConfigured()).toBe(false);
    process.env.DATABASE_URL = "postgresql://turnospro:dev@localhost:5432/proyecto_gestion_turnos";
    expect(isDatabaseConfigured()).toBe(true);
  });

  it("identifica códigos de colisión de concurrencia Prisma y PostgreSQL", () => {
    expect(isPrismaConcurrencyConflict({ code: "P2002" })).toBe(true);
    expect(isPrismaConcurrencyConflict({ code: "P2034" })).toBe(true);
    expect(isPrismaConcurrencyConflict({ code: "23505" })).toBe(true);
    expect(isPrismaConcurrencyConflict({ code: "23P01" })).toBe(true);
    expect(isPrismaConcurrencyConflict({ meta: { code: "23P01" } })).toBe(true);
    expect(isPrismaConcurrencyConflict({ code: "P2025" })).toBe(false);
    expect(isPrismaConcurrencyConflict(new Error("generic"))).toBe(false);
  });

  it("devuelve DatabaseUnavailableError (503) de forma limpia sin DATABASE_URL real", async () => {
    delete process.env.DATABASE_URL;

    await expect(releaseExpiredBookings()).rejects.toBeInstanceOf(DatabaseUnavailableError);
    await expect(
      createPendingBooking({
        organizationId: "org_club_padel_norte",
        courtId: "court_norte_padel_1",
        startTimeUtc: "2026-12-21T21:00:00.000Z",
        durationMinutes: 90,
        customerName: "Test Player",
        customerEmail: "test@ejemplo.com",
      }),
    ).rejects.toBeInstanceOf(DatabaseUnavailableError);
  });
});

describe("Cron Authorization — timingSafeEqual (PGT-8 / PGT-37)", () => {
  const validSecret = "super-secure-cron-secret-2026-turnospro";

  it("rechaza con 503 si CRON_SECRET falta, es corto o es placeholder", () => {
    expect(verifyCronAuthorization("Bearer anything", null)).toMatchObject({
      ok: false,
      status: 503,
    });
    expect(
      verifyCronAuthorization("Bearer anything", "replace-with-cron-bearer-secret"),
    ).toMatchObject({
      ok: false,
      status: 503,
    });
    expect(verifyCronAuthorization("Bearer short", "short")).toMatchObject({
      ok: false,
      status: 503,
    });
  });

  it("rechaza con 401 si falta cabecera Bearer o el token no coincide", () => {
    expect(verifyCronAuthorization(null, validSecret)).toMatchObject({ ok: false, status: 401 });
    expect(verifyCronAuthorization("Basic abc", validSecret)).toMatchObject({
      ok: false,
      status: 401,
    });
    expect(verifyCronAuthorization("Bearer wrong-token", validSecret)).toMatchObject({
      ok: false,
      status: 401,
    });
    expect(
      verifyCronAuthorization("Bearer super-secure-cron-secret-2026-turnospr0", validSecret),
    ).toMatchObject({
      ok: false,
      status: 401,
    });
  });

  it("autoriza únicamente con coincidencia exacta Bearer", () => {
    expect(verifyCronAuthorization(`Bearer ${validSecret}`, validSecret)).toEqual({ ok: true });
  });
});
