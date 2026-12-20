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

import { NextRequest, NextResponse } from "next/server";

const MAX_WEBHOOK_BYTES = 256 * 1024; // 256 KiB límite defensivo contra payloads sobredimensionados

export async function POST(request: NextRequest) {
  const mpSignature = request.headers.get("x-signature");
  const stripeSignature = request.headers.get("stripe-signature");

  if (!mpSignature && !stripeSignature) {
    return NextResponse.json(
      {
        error: "missing_webhook_signature",
        message: "Se requiere cabecera criptográfica válida (x-signature o stripe-signature).",
      },
      { status: 401 },
    );
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_WEBHOOK_BYTES) {
    return NextResponse.json(
      {
        error: "payload_too_large",
        message: "El payload del webhook supera el límite permitido.",
      },
      { status: 413 },
    );
  }

  return NextResponse.json(
    {
      status: "not_implemented",
      message: "Webhook de pagos pendiente de implementación completa en PGT-4 / PGT-26 / PGT-27.",
    },
    { status: 501 },
  );
}
