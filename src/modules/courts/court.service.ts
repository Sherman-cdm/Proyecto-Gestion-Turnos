/**
 * Servicio Multi-Tenant CRUD de Canchas (`src/modules/courts/court.service.ts`).
 *
 * Responsabilidad (`PGT-6`, `PGT-30`, `PGT-33`):
 *   - Listar, crear, actualizar y desactivar canchas estrictamente acotadas a `organizationId`.
 *   - Validar integridad de relaciones combinables padre/hijo (`Fútbol 8 ↔ 2× Fútbol 5`):
 *     - La cancha padre debe existir en la MISMA `organizationId`.
 *     - La cancha padre debe compartir el mismo `sportType`.
 *     - Prohibición de auto-referencias y ciclos padre/hijo.
 */

import { getTenantDb, isDatabaseConfigured, prisma } from "@/lib/db";
import type { CourtCreateInput, CourtUpdateInput } from "@/lib/validations";
import { DEMO_CLUB } from "@/modules/demo/mvp-demo.service";
import type { CourtId, OrganizationId, SportType } from "@/types";

export class CourtServiceError extends Error {
  readonly statusCode: 400 | 404 | 409 | 503;

  constructor(message: string, statusCode: 400 | 404 | 409 | 503) {
    super(message);
    this.name = "CourtServiceError";
    this.statusCode = statusCode;
  }
}

export async function listTenantCourts(organizationId: OrganizationId, sportType?: SportType) {
  if (!isDatabaseConfigured()) {
    if (process.env.NODE_ENV === "production") {
      throw new CourtServiceError("Base de datos PostgreSQL no configurada.", 503);
    }
    const courts = DEMO_CLUB.courts.filter((c) => (!sportType ? true : c.sportType === sportType));
    return { courts, mode: "demo" as const };
  }

  const tenantDb = getTenantDb(organizationId);
  const rows = await tenantDb.listActiveCourts(sportType);
  return {
    courts: rows.map((c) => ({
      id: c.id,
      organizationId: c.organizationId,
      name: c.name,
      sportType: c.sportType,
      surface: c.surface,
      isIndoor: c.isIndoor,
      hasLighting: c.hasLighting,
      hourlyRateCents: c.hourlyRateCents,
      nightRateCents: c.nightRateCents,
      nightStartHour: c.nightStartHour,
      parentCourtId: c.parentCourtId,
      childCourtIds: c.childCourts.map((ch) => ch.id),
      isActive: c.isActive,
    })),
    mode: "postgresql" as const,
  };
}

export async function createTenantCourt(organizationId: OrganizationId, input: CourtCreateInput) {
  if (!isDatabaseConfigured()) {
    throw new CourtServiceError(
      "Conectá PostgreSQL (DATABASE_URL en .env.local) para persistir canchas nuevas (PGT-15).",
      503,
    );
  }

  const tenantDb = getTenantDb(organizationId);

  if (input.parentCourtId) {
    const parent = await tenantDb.findCourtById(input.parentCourtId);
    if (!parent) {
      throw new CourtServiceError(
        "La cancha padre indicada no existe o no pertenece a este complejo.",
        404,
      );
    }
    if (parent.sportType !== input.sportType) {
      throw new CourtServiceError(
        "Las canchas combinables padre/hijo deben pertenecer a la misma disciplina deportiva.",
        400,
      );
    }
    if (parent.parentCourtId !== null) {
      throw new CourtServiceError(
        "No se permiten jerarquías anidadas de más de 2 niveles (Padre → Hija).",
        400,
      );
    }
  }

  return prisma.court.create({
    data: {
      organizationId: tenantDb.organizationId,
      name: input.name,
      sportType: input.sportType,
      surface: input.surface ?? null,
      isIndoor: input.isIndoor,
      hasLighting: input.hasLighting,
      hourlyRateCents: input.hourlyRateCents,
      nightRateCents: input.nightRateCents ?? null,
      nightStartHour: input.nightStartHour ?? null,
      parentCourtId: input.parentCourtId ?? null,
      isActive: true,
    },
  });
}

export async function updateTenantCourt(
  organizationId: OrganizationId,
  courtId: CourtId,
  input: CourtUpdateInput,
) {
  if (!isDatabaseConfigured()) {
    throw new CourtServiceError(
      "Conectá PostgreSQL (DATABASE_URL en .env.local) para editar canchas (PGT-15).",
      503,
    );
  }

  const tenantDb = getTenantDb(organizationId);
  const existing = await tenantDb.findCourtById(courtId);
  if (!existing) {
    throw new CourtServiceError("Cancha no encontrada en este complejo.", 404);
  }

  const nextNightRate =
    input.nightRateCents !== undefined ? input.nightRateCents : existing.nightRateCents;
  const nextNightStart =
    input.nightStartHour !== undefined ? input.nightStartHour : existing.nightStartHour;

  if (nextNightRate !== null && nextNightStart === null) {
    throw new CourtServiceError(
      "Si definís una tarifa nocturna, debés indicar la hora de inicio nocturno.",
      400,
    );
  }

  if (input.parentCourtId !== undefined && input.parentCourtId !== null) {
    if (input.parentCourtId === courtId) {
      throw new CourtServiceError("Una cancha no puede ser padre de sí misma.", 400);
    }
    if (existing.childCourts.length > 0) {
      throw new CourtServiceError(
        "Esta cancha ya tiene canchas hijas asignadas y no puede convertirse en hija.",
        400,
      );
    }
    const parent = await tenantDb.findCourtById(input.parentCourtId);
    if (!parent) {
      throw new CourtServiceError(
        "La cancha padre indicada no existe o no pertenece a este complejo.",
        404,
      );
    }
    if (parent.sportType !== existing.sportType) {
      throw new CourtServiceError(
        "La cancha padre debe pertenecer a la misma disciplina deportiva.",
        400,
      );
    }
    if (parent.parentCourtId !== null) {
      throw new CourtServiceError(
        "No se permiten jerarquías anidadas de más de 2 niveles (Padre → Hija).",
        400,
      );
    }
  }

  return prisma.court.update({
    where: { id: existing.id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.surface !== undefined ? { surface: input.surface } : {}),
      ...(input.isIndoor !== undefined ? { isIndoor: input.isIndoor } : {}),
      ...(input.hasLighting !== undefined ? { hasLighting: input.hasLighting } : {}),
      ...(input.hourlyRateCents !== undefined ? { hourlyRateCents: input.hourlyRateCents } : {}),
      ...(input.nightRateCents !== undefined ? { nightRateCents: input.nightRateCents } : {}),
      ...(input.nightStartHour !== undefined ? { nightStartHour: input.nightStartHour } : {}),
      ...(input.parentCourtId !== undefined ? { parentCourtId: input.parentCourtId } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
  });
}

export async function deactivateTenantCourt(organizationId: OrganizationId, courtId: CourtId) {
  if (!isDatabaseConfigured()) {
    throw new CourtServiceError(
      "Conectá PostgreSQL (DATABASE_URL en .env.local) para desactivar canchas (PGT-15).",
      503,
    );
  }

  const tenantDb = getTenantDb(organizationId);
  const existing = await tenantDb.findCourtById(courtId);
  if (!existing) {
    throw new CourtServiceError("Cancha no encontrada en este complejo.", 404);
  }

  return prisma.court.update({
    where: { id: existing.id },
    data: { isActive: false },
  });
}
