/**
 * Abstracción de SDKs de Pagos (`src/lib/payments.ts`).
 *
 * Responsabilidad:
 *   Encapsular la integración con pasarelas de pago (Mercado Pago / Stripe)
 *   para:
 *   - Cobro de suscripciones recurrentes SaaS (PGT-4).
 *   - Cobro de señas online de jugadores (PGT-9).
 *   - Verificación criptográfica de firmas en webhooks entrantes.
 *
 * Regla de seguridad:
 *   Los montos de planes y señas NUNCA se confían al cliente; siempre se
 *   calculan en `src/modules/billing/` y `src/modules/sports/`.
 */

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
  createCheckoutSession(
    request: CheckoutSessionRequest,
  ): Promise<CheckoutSessionResponse>;
  verifyWebhookSignature(rawBody: string, signatureHeader: string): boolean;
}
