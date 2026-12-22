import { describe, expect, it } from "vitest";
import { loginSchema, registerClubSchema } from "@/lib/validations";
import { hashPassword, verifyPassword } from "@/modules/auth/password";
import {
  resolveAuthSecret,
  sanitizePostLoginRedirect,
  signSessionToken,
  verifySessionToken,
} from "@/modules/auth/session";

describe("Password Hashing — scrypt + timingSafeEqual (PGT-17)", () => {
  it("genera hashes con sal aleatoria distinta y verifica correctamente", () => {
    const h1 = hashPassword("TurnosPro2026!");
    const h2 = hashPassword("TurnosPro2026!");

    expect(h1).not.toBe(h2);
    expect(h1.startsWith("scrypt$")).toBe(true);
    expect(verifyPassword("TurnosPro2026!", h1)).toBe(true);
    expect(verifyPassword("TurnosPro2026!", h2)).toBe(true);
    expect(verifyPassword("OtraClave123", h1)).toBe(false);
    expect(verifyPassword("TurnosPro2026!", "invalid-format")).toBe(false);
  });
});

describe("Multi-Tenant HMAC-SHA256 Sessions (PGT-17 / PGT-18)", () => {
  const testSecret = "0123456789abcdef0123456789abcdef0123456789abcdef";

  it("firma y verifica payload multi-tenant correctamente", async () => {
    const now = 1_800_000_000;
    const token = await signSessionToken(
      {
        userId: "user_1",
        email: "admin@clubpadelnorte.com",
        userName: "Admin Norte",
        organizationId: "org_club_padel_norte",
        organizationSlug: "club-padel-norte",
        organizationName: "Club Pádel & Fútbol Norte",
        timezone: "America/Argentina/Buenos_Aires",
        role: "OWNER",
      },
      testSecret,
      now,
    );

    const verified = await verifySessionToken(token, testSecret, now + 60);
    expect(verified).not.toBeNull();
    expect(verified?.organizationId).toBe("org_club_padel_norte");
    expect(verified?.role).toBe("OWNER");
  });

  it("rechaza tokens manipulados, firmados con otro secreto o expirados", async () => {
    const now = 1_800_000_000;
    const token = await signSessionToken(
      {
        userId: "user_1",
        email: "admin@clubpadelnorte.com",
        userName: "Admin Norte",
        organizationId: "org_club_padel_norte",
        organizationSlug: "club-padel-norte",
        organizationName: "Club Pádel & Fútbol Norte",
        timezone: "America/Argentina/Buenos_Aires",
        role: "OWNER",
        exp: now + 300,
      },
      testSecret,
      now,
    );

    // Manipular payload (cambiar organizationId)
    const [payloadB64, sigB64] = token.split(".");
    const tamperedPayload = Buffer.from(
      JSON.stringify({
        userId: "user_1",
        email: "admin@clubpadelnorte.com",
        userName: "Admin Norte",
        organizationId: "org_otro_complejo",
        organizationSlug: "otro-complejo",
        organizationName: "Otro",
        timezone: "America/Argentina/Buenos_Aires",
        role: "OWNER",
        exp: now + 300,
      }),
    ).toString("base64url");

    expect(
      await verifySessionToken(`${tamperedPayload}.${sigB64}`, testSecret, now + 10),
    ).toBeNull();
    expect(
      await verifySessionToken(`${payloadB64}.bad_signature`, testSecret, now + 10),
    ).toBeNull();
    expect(
      await verifySessionToken(token, "otro-secreto-diferente-de-32-caracteres-minimo", now + 10),
    ).toBeNull();
    // Expirado
    expect(await verifySessionToken(token, testSecret, now + 301)).toBeNull();
  });

  it("exige AUTH_SECRET fuerte en producción y permite fallback local solo fuera de producción", () => {
    expect(() => resolveAuthSecret(null, "production")).toThrow(/AUTH SECURITY/);
    expect(() => resolveAuthSecret("replace-with-32-byte-random-secret", "production")).toThrow(
      /AUTH SECURITY/,
    );
    expect(() => resolveAuthSecret("too-short", "production")).toThrow(/AUTH SECURITY/);
    expect(resolveAuthSecret(testSecret, "production")).toBe(testSecret);
    expect(resolveAuthSecret(null, "development").length).toBeGreaterThanOrEqual(32);
  });

  it("previene Open Redirects al sanitizar el destino post-login", () => {
    expect(sanitizePostLoginRedirect("/agenda")).toBe("/agenda");
    expect(sanitizePostLoginRedirect("/canchas?tab=tarifas")).toBe("/canchas?tab=tarifas");
    expect(sanitizePostLoginRedirect("https://evil.test/phish")).toBe("/agenda");
    expect(sanitizePostLoginRedirect("//evil.test/phish")).toBe("/agenda");
    expect(sanitizePostLoginRedirect("/\\evil.test")).toBe("/agenda");
    expect(sanitizePostLoginRedirect(undefined)).toBe("/agenda");
  });

  it("valida loginSchema y registerClubSchema estrictamente", () => {
    expect(
      loginSchema.safeParse({ email: "ADMIN@Club.com", password: "Password123" }).success,
    ).toBe(true);
    expect(loginSchema.safeParse({ email: "invalid", password: "123" }).success).toBe(false);

    const reg = registerClubSchema.safeParse({
      ownerName: "Martín Gómez",
      ownerEmail: "martin@cluboeste.com",
      password: "Password2026",
      clubName: "Club Pádel Oeste",
      desiredSlug: "Club Pádel Oeste",
      planTier: "SINGLE_SPORT",
      selectedSports: ["PADEL"],
    });
    expect(reg.success).toBe(true);
    if (reg.success) {
      expect(reg.data.desiredSlug).toBe("club-padel-oeste");
    }

    // Contraseña sin números debe fallar
    expect(
      registerClubSchema.safeParse({
        ownerName: "Martín",
        ownerEmail: "martin@cluboeste.com",
        password: "SoloLetrasPassword",
        clubName: "Club Oeste",
        desiredSlug: "club-oeste",
        planTier: "SINGLE_SPORT",
        selectedSports: ["PADEL"],
      }).success,
    ).toBe(false);
  });
});
