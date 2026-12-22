/**
 * Middleware de Protección de Rutas y Aislamiento Multi-Tenant (`src/middleware.ts`).
 *
 * Responsabilidad (`PGT-18`):
 *   1. Eliminar SIEMPRE cualquier cabecera `x-tenant-*` enviada por el cliente (anti-spoofing).
 *   2. Verificar la cookie `HttpOnly` firmada con HMAC-SHA256 (`turnospro_session`) mediante
 *      Web Crypto API (compatible con Edge Runtime).
 *   3. Proteger rutas del panel privado (`/agenda`, `/canchas`, `/finanzas`) redirigiendo
 *      a `/login?next=<ruta>`, y proteger APIs administrativas (`/api/courts`, `/api/bookings`)
 *      con HTTP `401 Unauthorized`.
 *   4. Inyectar cabeceras verificadas `x-tenant-organization-id`, `x-tenant-organization-slug`,
 *      `x-tenant-user-id` y `x-tenant-user-role` para trazabilidad en servidor.
 */

import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  TENANT_HEADER_ORG_ID,
  TENANT_HEADER_ORG_SLUG,
  TENANT_HEADER_ROLE,
  TENANT_HEADER_USER_ID,
  verifySessionToken,
} from "@/modules/auth/session";

const PROTECTED_API_PREFIXES = ["/api/courts", "/api/bookings"];

function isProtectedApiPath(pathname: string): boolean {
  return PROTECTED_API_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // 1. Limpieza anti-spoofing: jamás confiar en cabeceras x-tenant-* entrantes
  const requestHeaders = new Headers(request.headers);
  requestHeaders.delete(TENANT_HEADER_ORG_ID);
  requestHeaders.delete(TENANT_HEADER_ORG_SLUG);
  requestHeaders.delete(TENANT_HEADER_USER_ID);
  requestHeaders.delete(TENANT_HEADER_ROLE);

  // 2. Verificar sesión firmada HMAC-SHA256
  const rawCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(rawCookie);

  if (!session) {
    if (isProtectedApiPath(pathname)) {
      return NextResponse.json(
        {
          error: "unauthorized",
          message: "Sesión administrativa requerida para acceder a este recurso.",
        },
        { status: 401 },
      );
    }

    const loginUrl = new URL("/login", request.url);
    const nextTarget = `${pathname}${search}`;
    loginUrl.searchParams.set("next", nextTarget);
    return NextResponse.redirect(loginUrl);
  }

  // 3. Inyectar contexto multi-tenant verificado criptográficamente
  requestHeaders.set(TENANT_HEADER_ORG_ID, session.organizationId);
  requestHeaders.set(TENANT_HEADER_ORG_SLUG, session.organizationSlug);
  requestHeaders.set(TENANT_HEADER_USER_ID, session.userId);
  requestHeaders.set(TENANT_HEADER_ROLE, session.role);

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: [
    "/agenda/:path*",
    "/canchas/:path*",
    "/finanzas/:path*",
    "/api/courts/:path*",
    "/api/bookings/:path*",
  ],
};
