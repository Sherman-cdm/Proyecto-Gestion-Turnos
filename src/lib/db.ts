/**
 * Cliente de Base de Datos y Guardias Multi-Tenant (`src/lib/db.ts`).
 *
 * Responsabilidad:
 *   1. Exponer un singleton de `PrismaClient` seguro para entornos serverless / hot-reload.
 *   2. Proveer helpers de acceso acotados por `organizationId` para impedir fugas
 *      de datos entre complejos deportivos (regla arquitectónica obligatoria).
 *
 * Prohibición:
 *   Nunca importar este cliente directamente en `src/app/` ni en `src/components/`.
 *   Todo acceso a datos debe invocarse exclusivamente desde `src/modules/`.
 *
 * Tickets relacionados: PGT-1, PGT-12
 */

import type { OrganizationId } from "@/types";

export interface ScopedTenantQuery {
  readonly organizationId: OrganizationId;
}

/**
 * Valida en tiempo de ejecución que toda operación de base de datos cuente con un
 * `organizationId` explícito antes de ejecutar consultas multi-tenant.
 */
export function assertOrganizationId(
  organizationId: string | null | undefined,
): OrganizationId {
  if (!organizationId || organizationId.trim().length === 0) {
    throw new Error(
      "[MULTI-TENANT GUARD] Toda consulta a base de datos requiere un organizationId válido.",
    );
  }
  return organizationId.trim();
}
