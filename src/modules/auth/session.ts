/**
 * Tokens de Sesión Firmados con HMAC-SHA256 — Compatible Edge + Node (`src/modules/auth/session.ts`).
 *
 * Responsabilidad (`PGT-17`, `PGT-18`):
 *   Firmar y verificar cookies `HttpOnly` de sesión multi-tenant usando Web Crypto API
 *   (`crypto.subtle`), permitiendo su ejecución nativa tanto en Next.js Edge Middleware
 *   (`src/middleware.ts`) como en Route Handlers / Server Components sin servicios pagos.
 */

import type { OrganizationId } from "@/types";

export const SESSION_COOKIE_NAME = "turnospro_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 días

export const TENANT_HEADER_ORG_ID = "x-tenant-organization-id";
export const TENANT_HEADER_ORG_SLUG = "x-tenant-organization-slug";
export const TENANT_HEADER_USER_ID = "x-tenant-user-id";
export const TENANT_HEADER_ROLE = "x-tenant-user-role";

export type SessionRole = "OWNER" | "STAFF";

export interface SessionPayload {
  userId: string;
  email: string;
  userName: string;
  organizationId: OrganizationId;
  organizationSlug: string;
  organizationName: string;
  timezone: string;
  role: SessionRole;
  exp: number; // Unix epoch en segundos
}

const PLACEHOLDER_AUTH_SECRETS = new Set([
  "replace-with-32-byte-random-secret",
  "changeme",
  "secret",
]);

const DEV_FALLBACK_AUTH_SECRET = "turnospro-local-dev-only-hmac-secret-do-not-use-in-production";

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(input: string): Uint8Array {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const pad = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  const binary = atob(normalized + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Resuelve el secreto HMAC para sesiones.
 * En producción exige `AUTH_SECRET` >= 32 caracteres y distinto de placeholders.
 */
export function resolveAuthSecret(
  configuredSecret: string | null = process.env.AUTH_SECRET ?? null,
  nodeEnv: string | undefined = process.env.NODE_ENV,
): string {
  const trimmed = configuredSecret?.trim();
  const isValidConfigured =
    Boolean(trimmed) && trimmed!.length >= 32 && !PLACEHOLDER_AUTH_SECRETS.has(trimmed!);

  if (isValidConfigured) {
    return trimmed!;
  }

  if (nodeEnv === "production") {
    throw new Error(
      "[AUTH SECURITY] AUTH_SECRET debe configurarse con al menos 32 caracteres aleatorios en producción.",
    );
  }

  return DEV_FALLBACK_AUTH_SECRET;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

/**
 * Firma un payload de sesión multi-tenant en formato compacto `<payloadB64Url>.<sigB64Url>`.
 */
export async function signSessionToken(
  payload: Omit<SessionPayload, "exp"> & { exp?: number },
  secretOverride?: string,
  nowEpochSec: number = Math.floor(Date.now() / 1000),
): Promise<string> {
  if (!payload.organizationId?.trim() || !payload.userId?.trim()) {
    throw new Error("El payload de sesión requiere organizationId y userId válidos.");
  }

  const secret = secretOverride ?? resolveAuthSecret();
  const fullPayload: SessionPayload = {
    ...payload,
    organizationId: payload.organizationId.trim(),
    userId: payload.userId.trim(),
    exp: payload.exp ?? nowEpochSec + SESSION_TTL_SECONDS,
  };

  const encoder = new TextEncoder();
  const encodedPayload = toBase64Url(encoder.encode(JSON.stringify(fullPayload)));
  const key = await importHmacKey(secret);
  const sigBuffer = await crypto.subtle.sign("HMAC", key, encoder.encode(encodedPayload));
  const encodedSignature = toBase64Url(new Uint8Array(sigBuffer));

  return `${encodedPayload}.${encodedSignature}`;
}

/**
 * Verifica firma HMAC-SHA256 y expiración de un token de sesión.
 * Retorna `null` ante cualquier manipulación, expiración o formato inválido.
 */
export async function verifySessionToken(
  token: string | null | undefined,
  secretOverride?: string,
  nowEpochSec: number = Math.floor(Date.now() / 1000),
): Promise<SessionPayload | null> {
  if (!token || typeof token !== "string") {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return null;
  }

  try {
    const secret = secretOverride ?? resolveAuthSecret();
    const encoder = new TextEncoder();
    const key = await importHmacKey(secret);
    const sigBytes = fromBase64Url(parts[1]);
    const validSig = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes.buffer.slice(
        sigBytes.byteOffset,
        sigBytes.byteOffset + sigBytes.byteLength,
      ) as ArrayBuffer,
      encoder.encode(parts[0]),
    );

    if (!validSig) {
      return null;
    }

    const decoded = new TextDecoder().decode(fromBase64Url(parts[0]));
    const parsed = JSON.parse(decoded) as Partial<SessionPayload>;

    if (
      typeof parsed.userId !== "string" ||
      parsed.userId.trim().length === 0 ||
      typeof parsed.organizationId !== "string" ||
      parsed.organizationId.trim().length === 0 ||
      typeof parsed.organizationSlug !== "string" ||
      parsed.organizationSlug.trim().length === 0 ||
      typeof parsed.email !== "string" ||
      typeof parsed.exp !== "number" ||
      parsed.exp <= nowEpochSec ||
      (parsed.role !== "OWNER" && parsed.role !== "STAFF")
    ) {
      return null;
    }

    return parsed as SessionPayload;
  } catch {
    return null;
  }
}

/**
 * Sanitiza destinos de redirección post-login para prevenir Open Redirects.
 * Solo permite rutas internas relativas que comienzan con `/` (nunca `//` ni URLs absolutas).
 */
export function sanitizePostLoginRedirect(nextPath: string | null | undefined): string {
  if (!nextPath) return "/agenda";
  const trimmed = nextPath.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return "/agenda";
  }
  return trimmed;
}
