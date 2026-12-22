/**
 * Abstracción de Pasarelas de Pago y Verificación Criptográfica HMAC-SHA256 (`src/lib/payments.ts`).
 *
 * Responsabilidad (`PGT-4`, `PGT-9`, `PGT-26`):
 *   - Verificar criptográficamente firmas entrantes de **Mercado Pago** (`x-signature`)
 *     y **Stripe** (`stripe-signature`) usando `crypto.createHmac("sha256", secret)` y
 *     comparación en tiempo constante (`crypto.timingSafeEqual`) + ventana anti-replay.
 *   - Proveer adaptadores tipados para futuras llamadas de checkout de suscripciones y señas.
 *
 * Regla de seguridad:
 *   Los montos de planes y señas NUNCA se confían al cliente; siempre se calculan en
 *   `src/modules/billing/` y `src/modules/sports/`.
 */

import { createHmac, timingSafeEqual } from "node:crypto";
import type { MoneyCents } from "@/types";

export type SupportedPaymentProvider = "MERCADOPAGO" | "STRIPE";

export interface CheckoutSessionRequest {
  provider: SupportedPaymentProvider;
  referenceId: string;
  title: string;
  amountCents: MoneyCents;
  currency: "ARS" | "USD";
  successUrl: string;
  cancelUrl: string;
}

export interface CheckoutSessionResponse {
  provider: SupportedPaymentProvider;
  externalCheckoutId: string;
  checkoutUrl: string;
}

export interface PaymentGatewayAdapter {
  readonly provider: SupportedPaymentProvider;
  createCheckoutSession(request: CheckoutSessionRequest): Promise<CheckoutSessionResponse>;
  verifyWebhookSignature(params: {
    rawBody: string;
    signatureHeader: string;
    requestId?: string | null;
    dataId?: string | null;
  }): boolean;
}

export const DEFAULT_WEBHOOK_TOLERANCE_SECONDS = 300; // 5 minutos anti-replay

function safeHexEqual(aHex: string, bHex: string): boolean {
  if (!/^[a-f0-9]+$/i.test(aHex) || !/^[a-f0-9]+$/i.test(bHex)) {
    return false;
  }
  if (aHex.length !== bHex.length) {
    return false;
  }
  const aBuf = Buffer.from(aHex.toLowerCase(), "hex");
  const bBuf = Buffer.from(bHex.toLowerCase(), "hex");
  if (aBuf.length !== bBuf.length) {
    return false;
  }
  return timingSafeEqual(aBuf, bBuf);
}

/**
 * Construye el manifiesto oficial de Mercado Pago:
 * `id:<dataId>;request-id:<xRequestId>;ts:<ts>;` omitiendo campos ausentes.
 */
export function buildMercadoPagoManifest(params: {
  dataId?: string | null;
  requestId?: string | null;
  ts: string;
}): string {
  const parts: string[] = [];
  if (params.dataId) {
    parts.push(`id:${params.dataId.toLowerCase()};`);
  }
  if (params.requestId) {
    parts.push(`request-id:${params.requestId};`);
  }
  parts.push(`ts:${params.ts};`);
  return parts.join("");
}

/**
 * Verifica la cabecera `x-signature` de Mercado Pago (`ts=<epoch>,v1=<hmac_hex>`).
 */
export function verifyMercadoPagoSignature(params: {
  signatureHeader: string | null | undefined;
  secret: string | null | undefined;
  requestId?: string | null;
  dataId?: string | null;
  toleranceSeconds?: number;
  nowEpochSec?: number;
}): boolean {
  const {
    signatureHeader,
    secret,
    requestId,
    dataId,
    toleranceSeconds = DEFAULT_WEBHOOK_TOLERANCE_SECONDS,
    nowEpochSec = Math.floor(Date.now() / 1000),
  } = params;

  if (!signatureHeader || !secret || secret.trim().length === 0) {
    return false;
  }

  let ts: string | null = null;
  let v1: string | null = null;

  for (const segment of signatureHeader.split(",")) {
    const [rawKey, rawVal] = segment.split("=");
    const key = rawKey?.trim();
    const val = rawVal?.trim();
    if (key === "ts" && val) ts = val;
    if (key === "v1" && val) v1 = val;
  }

  if (!ts || !v1) {
    return false;
  }

  const tsNum = Number(ts);
  if (!Number.isFinite(tsNum) || tsNum <= 0) {
    return false;
  }
  // Normalizar si Mercado Pago envía milisegundos en vez de segundos
  const tsEpochSec = tsNum > 1e12 ? Math.floor(tsNum / 1000) : tsNum;
  if (Math.abs(nowEpochSec - tsEpochSec) > toleranceSeconds) {
    return false;
  }

  const manifest = buildMercadoPagoManifest({ dataId, requestId, ts });
  const expectedHex = createHmac("sha256", secret).update(manifest, "utf8").digest("hex");
  return safeHexEqual(v1, expectedHex);
}

/**
 * Verifica la cabecera `stripe-signature` de Stripe (`t=<epoch>,v1=<hmac_hex>,...`).
 * Soporta rotación de secretos (múltiples entradas `v1=`) y ventana anti-replay.
 */
export function verifyStripeSignature(params: {
  signatureHeader: string | null | undefined;
  rawBody: string;
  secret: string | null | undefined;
  toleranceSeconds?: number;
  nowEpochSec?: number;
}): boolean {
  const {
    signatureHeader,
    rawBody,
    secret,
    toleranceSeconds = DEFAULT_WEBHOOK_TOLERANCE_SECONDS,
    nowEpochSec = Math.floor(Date.now() / 1000),
  } = params;

  if (!signatureHeader || !secret || secret.trim().length === 0) {
    return false;
  }

  let timestamp: string | null = null;
  const signatures: string[] = [];

  for (const segment of signatureHeader.split(",")) {
    const [rawKey, rawVal] = segment.split("=");
    const key = rawKey?.trim();
    const val = rawVal?.trim();
    if (key === "t" && val) timestamp = val;
    if (key === "v1" && val) signatures.push(val);
  }

  if (!timestamp || signatures.length === 0) {
    return false;
  }

  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum) || Math.abs(nowEpochSec - tsNum) > toleranceSeconds) {
    return false;
  }

  const signedPayload = `${timestamp}.${rawBody}`;
  const expectedHex = createHmac("sha256", secret).update(signedPayload, "utf8").digest("hex");

  return signatures.some((candidate) => safeHexEqual(candidate, expectedHex));
}

export class MercadoPagoGatewayAdapter implements PaymentGatewayAdapter {
  readonly provider = "MERCADOPAGO" as const;

  constructor(
    private readonly webhookSecret: string | undefined = process.env.MERCADOPAGO_WEBHOOK_SECRET,
  ) {}

  async createCheckoutSession(request: CheckoutSessionRequest): Promise<CheckoutSessionResponse> {
    throw new Error(
      `Integración HTTP de preferencias de Mercado Pago pendiente de configurar MERCADOPAGO_ACCESS_TOKEN (ref: ${request.referenceId}).`,
    );
  }

  verifyWebhookSignature(params: {
    rawBody: string;
    signatureHeader: string;
    requestId?: string | null;
    dataId?: string | null;
  }): boolean {
    return verifyMercadoPagoSignature({
      signatureHeader: params.signatureHeader,
      secret: this.webhookSecret,
      requestId: params.requestId,
      dataId: params.dataId,
    });
  }
}

export class StripeGatewayAdapter implements PaymentGatewayAdapter {
  readonly provider = "STRIPE" as const;

  constructor(
    private readonly webhookSecret: string | undefined = process.env.STRIPE_WEBHOOK_SECRET,
  ) {}

  async createCheckoutSession(request: CheckoutSessionRequest): Promise<CheckoutSessionResponse> {
    throw new Error(
      `Integración HTTP de Stripe Checkout pendiente de configurar STRIPE_SECRET_KEY (ref: ${request.referenceId}).`,
    );
  }

  verifyWebhookSignature(params: { rawBody: string; signatureHeader: string }): boolean {
    return verifyStripeSignature({
      signatureHeader: params.signatureHeader,
      rawBody: params.rawBody,
      secret: this.webhookSecret,
    });
  }
}
