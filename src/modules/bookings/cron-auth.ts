/**
 * Verificación Criptográfica de Autorización para Cron Jobs (`src/modules/bookings/cron-auth.ts`).
 *
 * Utiliza comparación en tiempo constante (`crypto.timingSafeEqual`) para evitar
 * ataques de temporización sobre `CRON_SECRET` en `/api/cron/release-expired`.
 */

import { timingSafeEqual } from "node:crypto";

export type CronAuthResult = { ok: true } | { ok: false; status: 401 | 503; reason: string };

const PLACEHOLDER_SECRETS = new Set(["replace-with-cron-bearer-secret", "changeme", "secret"]);

export function verifyCronAuthorization(
  authorizationHeader: string | null,
  configuredSecret: string | null = process.env.CRON_SECRET ?? null,
): CronAuthResult {
  const secret = configuredSecret?.trim();
  if (!secret || secret.length < 16 || PLACEHOLDER_SECRETS.has(secret)) {
    return {
      ok: false,
      status: 503,
      reason: "CRON_SECRET no está configurado con un secreto seguro en el entorno.",
    };
  }

  if (!authorizationHeader || !authorizationHeader.startsWith("Bearer ")) {
    return {
      ok: false,
      status: 401,
      reason: "Cabecera Authorization Bearer faltante o inválida.",
    };
  }

  const providedToken = authorizationHeader.slice("Bearer ".length).trim();
  const expectedBuf = Buffer.from(secret, "utf8");
  const providedBuf = Buffer.from(providedToken, "utf8");

  if (expectedBuf.length !== providedBuf.length) {
    return {
      ok: false,
      status: 401,
      reason: "Token de cron inválido.",
    };
  }

  const isMatch = timingSafeEqual(expectedBuf, providedBuf);
  if (!isMatch) {
    return {
      ok: false,
      status: 401,
      reason: "Token de cron inválido.",
    };
  }

  return { ok: true };
}
