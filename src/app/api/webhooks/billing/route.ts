/**
 * Endpoint de Webhooks de Facturación y Pagos (`src/app/api/webhooks/billing/route.ts`).
 *
 * Responsabilidad (`PGT-4`, `PGT-9`, `PGT-26`, `PGT-27`, `PGT-41`):
 *   1. Validar tamaño máximo de payload y verificar firma HMAC-SHA256 del proveedor
 *      (Mercado Pago `x-signature` o Stripe `stripe-signature`) con `timingSafeEqual`.
 *   2. Validar el payload JSON con Zod (`billingWebhookPayloadSchema`).
 *   3. Delegar el procesamiento idempotente a `processBillingWebhook()` en `src/modules/billing/`.
 *
 * Regla arquitectónica (`AGENTS.md`):
 *   Prohibido importar Prisma o `@/lib/db` en `src/app/`.
 */

import { NextRequest, NextResponse } from "next/server";
import {
  verifyMercadoPagoSignature,
  verifyStripeSignature,
  type SupportedPaymentProvider,
} from "@/lib/payments";
import {
  BillingServiceError,
  billingWebhookPayloadSchema,
  processBillingWebhook,
} from "@/modules/billing/billing.service";

const MAX_WEBHOOK_BYTES = 256 * 1024; // 256 KiB límite defensivo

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

  const rawBody = await request.text();
  if (Buffer.byteLength(rawBody, "utf8") > MAX_WEBHOOK_BYTES) {
    return NextResponse.json(
      {
        error: "payload_too_large",
        message: "El payload del webhook supera el límite permitido.",
      },
      { status: 413 },
    );
  }

  const provider: SupportedPaymentProvider = stripeSignature ? "STRIPE" : "MERCADOPAGO";

  if (provider === "STRIPE") {
    const stripeSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
    if (!stripeSecret) {
      return NextResponse.json(
        {
          error: "webhook_secret_missing",
          message: "STRIPE_WEBHOOK_SECRET no está configurado en el entorno.",
        },
        { status: 503 },
      );
    }
    const valid = verifyStripeSignature({
      signatureHeader: stripeSignature,
      rawBody,
      secret: stripeSecret,
    });
    if (!valid) {
      return NextResponse.json(
        { error: "invalid_signature", message: "Firma de Stripe inválida o expirada." },
        { status: 401 },
      );
    }
  } else {
    const mpSecret = process.env.MERCADOPAGO_WEBHOOK_SECRET?.trim();
    if (!mpSecret) {
      return NextResponse.json(
        {
          error: "webhook_secret_missing",
          message: "MERCADOPAGO_WEBHOOK_SECRET no está configurado en el entorno.",
        },
        { status: 503 },
      );
    }
    const dataId = request.nextUrl.searchParams.get("data.id");
    const requestId = request.headers.get("x-request-id");
    const valid = verifyMercadoPagoSignature({
      signatureHeader: mpSignature,
      secret: mpSecret,
      requestId,
      dataId,
    });
    if (!valid) {
      return NextResponse.json(
        { error: "invalid_signature", message: "Firma de Mercado Pago inválida o expirada." },
        { status: 401 },
      );
    }
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { error: "invalid_json", message: "El cuerpo del webhook debe ser JSON válido." },
      { status: 400 },
    );
  }

  const parsedPayload = billingWebhookPayloadSchema.safeParse(parsedJson);
  if (!parsedPayload.success) {
    return NextResponse.json(
      {
        error: "validation_error",
        message: parsedPayload.error.issues[0]?.message ?? "Payload de webhook inválido.",
      },
      { status: 400 },
    );
  }

  try {
    const result = await processBillingWebhook(provider, parsedPayload.data);
    return NextResponse.json({
      status: result.alreadyHandled ? "already_processed" : "processed",
      ...result,
    });
  } catch (error) {
    if (error instanceof BillingServiceError) {
      return NextResponse.json(
        { error: "billing_error", message: error.message },
        { status: error.statusCode },
      );
    }
    console.error("[WEBHOOK /api/webhooks/billing] Error inesperado:", error);
    return NextResponse.json(
      { error: "internal_error", message: "Error al procesar el evento de facturación." },
      { status: 500 },
    );
  }
}
