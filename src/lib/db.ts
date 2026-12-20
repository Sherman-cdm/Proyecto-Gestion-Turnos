/**
 * Cliente de Base de Datos PostgreSQL (Prisma) y Guardias Multi-Tenant (`src/lib/db.ts`).
 *
 * Responsabilidad (`PGT-1`, `PGT-12`, `PGT-15`, `PGT-16`):
 *   1. Exponer un singleton de `PrismaClient` seguro para entornos serverless / hot-reload.
 *   2. Verificar configuración real de `DATABASE_URL` (`isDatabaseConfigured`) antes de
 *      ejecutar operaciones contra PostgreSQL.
 *   3. Proveer `getTenantDb(organizationId)` como fachada acotada por tenant para impedir
 *      estructuralmente fugas de datos entre complejos deportivos.
 *   4. Identificar errores de concurrencia/colisión de PostgreSQL (`P2002`, `P2034`, `23P01`).
 *
 * Prohibición arquitectónica (`AGENTS.md` + `eslint.config.mjs`):
 *   Nunca importar este módulo ni `@prisma/client` desde `src/app/` o `src/components/`.
 *   Todo acceso a datos debe invocarse exclusivamente desde `src/modules/`.
 */

import { Prisma, PrismaClient, type BookingStatus, type SportType } from "@prisma/client";
import type { BookingId, CourtId, OrganizationId } from "@/types";

const globalForPrisma = globalThis as unknown as {
  __turnosProPrisma?: PrismaClient;
};

/**
 * Instancia singleton de PrismaClient reutilizada durante hot-reload en desarrollo.
 * Prisma abre la conexión de forma perezosa (lazy) al ejecutarse la primera consulta.
 */
export const prisma: PrismaClient =
  globalForPrisma.__turnosProPrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.__turnosProPrisma = prisma;
}

export interface ScopedTenantQuery {
  readonly organizationId: OrganizationId;
}

/**
 * Valida si una cadena de conexión PostgreSQL es utilizable (no vacía ni placeholder).
 */
export function isValidDatabaseUrl(databaseUrl: string | null | undefined): boolean {
  if (!databaseUrl) return false;
  const trimmed = databaseUrl.trim();
  if (!trimmed.startsWith("postgresql://") && !trimmed.startsWith("postgres://")) {
    return false;
  }
  if (trimmed.includes("USER:PASSWORD@HOST")) {
    return false;
  }
  return true;
}

/**
 * Indica si `DATABASE_URL` en el entorno apunta a una instancia PostgreSQL configurada.
 */
export function isDatabaseConfigured(): boolean {
  return isValidDatabaseUrl(process.env.DATABASE_URL);
}

/**
 * Valida en tiempo de ejecución que toda operación de base de datos cuente con un
 * `organizationId` explícito antes de ejecutar consultas multi-tenant.
 */
export function assertOrganizationId(organizationId: string | null | undefined): OrganizationId {
  if (!organizationId || organizationId.trim().length === 0) {
    throw new Error(
      "[MULTI-TENANT GUARD] Toda consulta a base de datos requiere un organizationId válido.",
    );
  }
  return organizationId.trim();
}

/**
 * Detecta colisiones de concurrencia en PostgreSQL / Prisma:
 *  - `P2002`: Violación de índice UNIQUE (ej. `booking_active_slot_unique_idx`).
 *  - `P2034`: Conflicto de transacción `Serializable` / deadlock recuperable.
 *  - `23505` / `23P01`: Códigos nativos PostgreSQL de unique o exclusion constraint (`btree_gist`).
 */
export function isPrismaConcurrencyConflict(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002" || error.code === "P2034") {
      return true;
    }
  }

  if (typeof error === "object" && error !== null) {
    const record = error as { code?: unknown; meta?: { code?: unknown } };
    const code = typeof record.code === "string" ? record.code : undefined;
    const metaCode = typeof record.meta?.code === "string" ? record.meta.code : undefined;
    if (
      code === "P2002" ||
      code === "P2034" ||
      code === "23505" ||
      code === "23P01" ||
      metaCode === "23505" ||
      metaCode === "23P01"
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Fachada de acceso multi-tenant estrictamente acotada por `organizationId` (`PGT-16`).
 * Todas las lecturas y mutaciones inyectan `organizationId` de forma obligatoria.
 */
export function getTenantDb(organizationId: OrganizationId) {
  const tenantId = assertOrganizationId(organizationId);

  return {
    organizationId: tenantId,

    findOrganization() {
      return prisma.organization.findUnique({
        where: { id: tenantId },
        include: { subscription: true },
      });
    },

    listActiveCourts(sportType?: SportType) {
      return prisma.court.findMany({
        where: {
          organizationId: tenantId,
          isActive: true,
          ...(sportType ? { sportType } : {}),
        },
        include: {
          childCourts: {
            where: { organizationId: tenantId, isActive: true },
            select: { id: true },
          },
        },
        orderBy: { name: "asc" },
      });
    },

    findCourtById(courtId: CourtId) {
      return prisma.court.findFirst({
        where: {
          id: courtId,
          organizationId: tenantId,
        },
        include: {
          childCourts: {
            where: { organizationId: tenantId },
            select: { id: true },
          },
        },
      });
    },

    findSportRule(sportType: SportType) {
      return prisma.sportRule.findUnique({
        where: {
          organizationId_sportType: {
            organizationId: tenantId,
            sportType,
          },
        },
      });
    },

    listBookingsInRange(params: {
      startUtc: Date;
      endUtc: Date;
      courtIds?: CourtId[];
      statuses?: BookingStatus[];
    }) {
      return prisma.booking.findMany({
        where: {
          organizationId: tenantId,
          startTimeUtc: { lt: params.endUtc },
          endTimeUtc: { gt: params.startUtc },
          ...(params.courtIds && params.courtIds.length > 0
            ? { courtId: { in: params.courtIds } }
            : {}),
          ...(params.statuses && params.statuses.length > 0
            ? { status: { in: params.statuses } }
            : {}),
        },
        orderBy: { startTimeUtc: "asc" },
      });
    },

    updateBookingStatus(bookingId: BookingId, status: BookingStatus) {
      return prisma.booking.updateMany({
        where: {
          id: bookingId,
          organizationId: tenantId,
        },
        data: { status },
      });
    },
  };
}
