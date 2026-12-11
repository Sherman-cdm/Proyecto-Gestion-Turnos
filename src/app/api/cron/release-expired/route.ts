/**
 * Endpoint de Cron Job para Liberación de Turnos Impagos (`src/app/api/cron/release-expired/route.ts`).
 *
 * Responsabilidad (PGT-8):
 *   1. Verificar el secreto de autorización `Authorization: Bearer <CRON_SECRET>`.
 *   2. Invocar `releaseExpiredBookings()` en `src/modules/bookings/` para pasar a
 *      estado `EXPIRED` las reservas `PENDING_PAYMENT` cuyo `expires_at < now()` (UTC).
 *   3. Ejecución periódica configurada cada 1 minuto.
 *
 * Regla arquitectónica:
 *   Este route handler actúa únicamente como adaptador HTTP; la transacción
 *   de liberación vive exclusivamente en `src/modules/bookings/`.
 */

import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      status: "not_implemented",
      message:
        "Cron de liberación de turnos expirados pendiente de implementación en PGT-8.",
    },
    { status: 501 },
  );
}
