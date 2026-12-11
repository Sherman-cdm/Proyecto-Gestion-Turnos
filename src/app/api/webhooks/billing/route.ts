/**
 * Endpoint de Webhooks de Facturación y Pagos (`src/app/api/webhooks/billing/route.ts`).
 *
 * Responsabilidad (PGT-4, PGT-9):
 *   1. Validar la firma criptográfica del proveedor (Mercado Pago / Stripe).
 *   2. Validar el payload con Zod.
 *   3. Delegar el procesamiento idempotente a `src/modules/billing/` (onboarding
 *      de suscripciones SaaS) o `src/modules/bookings/` (confirmación de señas).
 *
 * Regla arquitectónica:
 *   Prohibido ejecutar consultas a Prisma o lógica de negocio directamente aquí.
 */

import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      status: "not_implemented",
      message:
        "Webhook de pagos pendiente de implementación en PGT-4 / PGT-9.",
    },
    { status: 501 },
  );
}
