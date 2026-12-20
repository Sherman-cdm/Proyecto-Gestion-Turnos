/**
 * Endpoint de Cron Job para Liberación de Turnos Impagos (`src/app/api/cron/release-expired/route.ts`).
 *
 * Responsabilidad (`PGT-8` / `PGT-37`):
 *   1. Verificar `Authorization: Bearer <CRON_SECRET>` en tiempo constante.
 *   2. Delegar en `releaseExpiredBookings()` (`src/modules/bookings/`) para pasar a
 *      `EXPIRED` las reservas `PENDING_PAYMENT` cuyo `expiresAt < now()` (UTC).
 *   3. Soporta `POST` (schedulers externos) y `GET` (Vercel Cron estándar).
 *
 * Regla arquitectónica (`AGENTS.md`):
 *   Prohibido importar `@prisma/client` o `@/lib/db` en `src/app/`.
 */

import { NextRequest, NextResponse } from "next/server";
import {
  DatabaseUnavailableError,
  releaseExpiredBookings,
} from "@/modules/bookings/booking.service";
import { verifyCronAuthorization } from "@/modules/bookings/cron-auth";

async function handleReleaseExpired(request: NextRequest) {
  const auth = verifyCronAuthorization(request.headers.get("authorization"));
  if (!auth.ok) {
    return NextResponse.json(
      {
        error: auth.status === 401 ? "unauthorized" : "cron_not_configured",
        message: auth.reason,
      },
      { status: auth.status },
    );
  }

  try {
    const result = await releaseExpiredBookings();
    return NextResponse.json({
      status: "ok",
      releasedCount: result.releasedCount,
      executedAtUtc: result.executedAtUtc,
    });
  } catch (error) {
    if (error instanceof DatabaseUnavailableError) {
      return NextResponse.json(
        {
          error: "database_unavailable",
          message: error.message,
        },
        { status: 503 },
      );
    }

    console.error("[CRON /api/cron/release-expired] Error inesperado:", error);
    return NextResponse.json(
      {
        error: "internal_error",
        message: "No se pudieron liberar las reservas expiradas.",
      },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  return handleReleaseExpired(request);
}

export async function GET(request: NextRequest) {
  return handleReleaseExpired(request);
}
