/**
 * Servicio de Autenticación Multi-Tenant (`src/modules/auth/auth.service.ts`).
 *
 * Responsabilidad (`PGT-17`, `PGT-18`):
 *   - Login contra PostgreSQL (`User` + `Membership` + `Organization`) con verificación `scrypt`.
 *   - Registro atómico de nuevo complejo (`Organization` + `User` + `Membership(OWNER)` + `SportRule`s + `Subscription`).
 *   - Emisión y lectura de sesiones `HttpOnly` firmadas con HMAC-SHA256.
 *   - Modo Demo Local estrictamente restringido a `NODE_ENV !== "production"` cuando PostgreSQL
 *     aún no está conectado, para mantener el MVP 100% navegable sin servicios externos pagos.
 */

import { cookies } from "next/headers";
import { isDatabaseConfigured, isPrismaConcurrencyConflict, prisma } from "@/lib/db";
import { DEFAULT_CLUB_TIMEZONE } from "@/lib/timezone";
import type { LoginInput, RegisterClubInput } from "@/lib/validations";
import { DEMO_CLUB } from "@/modules/demo/mvp-demo.service";
import { hashPassword, verifyPassword } from "./password";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  signSessionToken,
  verifySessionToken,
  type SessionPayload,
} from "./session";

export class AuthError extends Error {
  readonly statusCode: 400 | 401 | 403 | 409 | 503;

  constructor(message: string, statusCode: 400 | 401 | 403 | 409 | 503) {
    super(message);
    this.name = "AuthError";
    this.statusCode = statusCode;
  }
}

export interface AuthSuccessResult {
  session: SessionPayload;
  token: string;
  mode: "postgresql" | "demo";
}

interface DemoAdminAccount {
  userId: string;
  email: string;
  userName: string;
  passwordHash: string;
  organizationId: string;
  organizationSlug: string;
  organizationName: string;
  timezone: string;
  role: "OWNER";
}

let cachedDemoAccounts: DemoAdminAccount[] | null = null;

function getDemoAdminAccounts(): DemoAdminAccount[] {
  if (!cachedDemoAccounts) {
    // Contraseña demo compartida solo en entorno local sin DB (nunca activa en producción)
    const demoHash = hashPassword("TurnosPro2026!");
    cachedDemoAccounts = [
      {
        userId: "user_demo_norte",
        email: "admin@clubpadelnorte.com",
        userName: "Admin Club Norte",
        passwordHash: demoHash,
        organizationId: DEMO_CLUB.organizationId,
        organizationSlug: DEMO_CLUB.slug,
        organizationName: DEMO_CLUB.name,
        timezone: DEMO_CLUB.timezone,
        role: "OWNER",
      },
      {
        userId: "user_demo_sur",
        email: "admin@complejopadelsur.com",
        userName: "Admin Complejo Sur",
        passwordHash: demoHash,
        organizationId: "org_complejo_padel_sur",
        organizationSlug: "complejo-padel-sur",
        organizationName: "Complejo Pádel Sur",
        timezone: DEFAULT_CLUB_TIMEZONE,
        role: "OWNER",
      },
    ];
  }
  return cachedDemoAccounts;
}

export async function authenticateAdmin(input: LoginInput): Promise<AuthSuccessResult> {
  const email = input.email.trim().toLowerCase();

  if (isDatabaseConfigured()) {
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        memberships: {
          include: {
            organization: true,
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!user || !user.isActive || !verifyPassword(input.password, user.passwordHash)) {
      throw new AuthError("Correo o contraseña incorrectos.", 401);
    }

    const activeMembership = user.memberships.find((m) => m.organization.isActive);
    if (!activeMembership) {
      throw new AuthError("Tu cuenta no tiene un complejo deportivo activo asociado.", 403);
    }

    const sessionBase = {
      userId: user.id,
      email: user.email,
      userName: user.name,
      organizationId: activeMembership.organization.id,
      organizationSlug: activeMembership.organization.slug,
      organizationName: activeMembership.organization.name,
      timezone: activeMembership.organization.timezone,
      role: activeMembership.role,
    };

    const token = await signSessionToken(sessionBase);
    const verified = (await verifySessionToken(token))!;
    return { session: verified, token, mode: "postgresql" };
  }

  // En producción jamás se permiten credenciales demo sin PostgreSQL real
  if (process.env.NODE_ENV === "production") {
    throw new AuthError(
      "Servicio de autenticación no disponible: configurá DATABASE_URL en el entorno.",
      503,
    );
  }

  const demoUser = getDemoAdminAccounts().find((acc) => acc.email === email);
  if (!demoUser || !verifyPassword(input.password, demoUser.passwordHash)) {
    throw new AuthError(
      "Credenciales incorrectas. En modo demo usá admin@clubpadelnorte.com / TurnosPro2026!",
      401,
    );
  }

  const token = await signSessionToken({
    userId: demoUser.userId,
    email: demoUser.email,
    userName: demoUser.userName,
    organizationId: demoUser.organizationId,
    organizationSlug: demoUser.organizationSlug,
    organizationName: demoUser.organizationName,
    timezone: demoUser.timezone,
    role: demoUser.role,
  });
  const verified = (await verifySessionToken(token))!;
  return { session: verified, token, mode: "demo" };
}

export async function registerClubAdmin(input: RegisterClubInput): Promise<AuthSuccessResult> {
  const email = input.ownerEmail.trim().toLowerCase();
  const passwordHash = hashPassword(input.password);

  if (isDatabaseConfigured()) {
    try {
      const created = await prisma.$transaction(async (tx) => {
        const org = await tx.organization.create({
          data: {
            name: input.clubName.trim(),
            slug: input.desiredSlug,
            timezone: DEFAULT_CLUB_TIMEZONE,
            enabledSports: input.selectedSports,
            isActive: true,
          },
        });

        const user = await tx.user.create({
          data: {
            email,
            name: input.ownerName.trim(),
            passwordHash,
            isActive: true,
          },
        });

        await tx.membership.create({
          data: {
            userId: user.id,
            organizationId: org.id,
            role: "OWNER",
          },
        });

        await tx.subscription.create({
          data: {
            organizationId: org.id,
            planTier: input.planTier,
            includedSports: input.selectedSports,
            status: "TRIALING",
            provider: "MERCADOPAGO",
          },
        });

        for (const sport of input.selectedSports) {
          await tx.sportRule.create({
            data: {
              organizationId: org.id,
              sportType: sport,
              slotDurationsMin: sport === "PADEL" ? [60, 90] : [60, 120],
              lightingSurchargeCents: sport === "PADEL" ? 200_000 : 400_000,
              requiresDeposit: true,
              depositPercentage: 30,
              allowEquipmentRental: sport === "PADEL",
              rulesConfig:
                sport === "PADEL"
                  ? { equipmentUnitCents: 200_000, nightEndHour: 6 }
                  : { nightEndHour: 6 },
            },
          });
        }

        return { org, user };
      });

      const token = await signSessionToken({
        userId: created.user.id,
        email: created.user.email,
        userName: created.user.name,
        organizationId: created.org.id,
        organizationSlug: created.org.slug,
        organizationName: created.org.name,
        timezone: created.org.timezone,
        role: "OWNER",
      });
      const verified = (await verifySessionToken(token))!;
      return { session: verified, token, mode: "postgresql" };
    } catch (error) {
      if (isPrismaConcurrencyConflict(error)) {
        throw new AuthError(
          "Ya existe una cuenta con ese correo o un complejo con ese slug público.",
          409,
        );
      }
      throw error;
    }
  }

  if (process.env.NODE_ENV === "production") {
    throw new AuthError(
      "Registro no disponible: configurá DATABASE_URL en el entorno de producción.",
      503,
    );
  }

  const demoOrgId = `org_demo_${input.desiredSlug.replace(/-/g, "_")}`;
  const token = await signSessionToken({
    userId: `user_demo_${input.desiredSlug}`,
    email,
    userName: input.ownerName.trim(),
    organizationId: demoOrgId,
    organizationSlug: input.desiredSlug,
    organizationName: input.clubName.trim(),
    timezone: DEFAULT_CLUB_TIMEZONE,
    role: "OWNER",
  });
  const verified = (await verifySessionToken(token))!;
  return { session: verified, token, mode: "demo" };
}

export function buildSessionCookieOptions(maxAgeSeconds: number = SESSION_TTL_SECONDS) {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

/**
 * Lee y verifica la sesión autenticada directamente desde las cookies HTTP del servidor.
 */
export async function getServerSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(rawToken);
}

/**
 * Exige una sesión multi-tenant autenticada válida; lanza `AuthError(401)` si no existe.
 */
export async function requireTenantSession(): Promise<SessionPayload> {
  const session = await getServerSession();
  if (!session) {
    throw new AuthError("Debés iniciar sesión para realizar esta operación.", 401);
  }
  return session;
}
