/**
 * Módulo Core de Facturación, Suscripciones SaaS y Señas (`src/modules/billing/`).
 *
 * Responsabilidad (PGT-4, PGT-9):
 *   1. Gestionar el catálogo de planes SaaS por disciplina (Pádel, Fútbol, Multi-deporte)
 *      con precios calculados exclusivamente en el servidor.
 *   2. Procesar webhooks de pago (Mercado Pago / Stripe) de forma idempotente usando
 *      `ProcessedWebhookEvent` para evitar provisionamientos o cobros duplicados.
 *   3. Ejecutar el onboarding automático al confirmarse una suscripción SaaS:
 *      crear `Organization`, generar slug público `/reservar/[slug]` y precargar
 *      las `SportRule` por defecto del deporte contratado.
 */

import type { MoneyCents, PlanTier, SportType } from "@/types";
import type { SupportedPaymentProvider } from "@/lib/payments";

export interface SaasPlanDefinition {
  tier: PlanTier;
  includedSports: SportType[];
  monthlyPriceCents: MoneyCents;
  currency: "ARS" | "USD";
}

export interface OnboardingProvisionInput {
  clubName: string;
  desiredSlug: string;
  ownerEmail: string;
  planTier: PlanTier;
  selectedSports: SportType[];
  provider: SupportedPaymentProvider;
  externalEventId: string;
  externalSubscriptionId: string;
}

export interface WebhookProcessingResult {
  processed: boolean;
  alreadyHandled: boolean;
  organizationSlug?: string;
}

/**
 * Contrato del servicio de facturación SaaS y señas.
 * Su implementación completa se abordará en PGT-4 y PGT-9.
 */
export interface BillingServiceContract {
  resolvePlanDefinition(
    planTier: PlanTier,
    selectedSports: SportType[],
  ): SaasPlanDefinition;

  handleSubscriptionWebhook(
    input: OnboardingProvisionInput,
  ): Promise<WebhookProcessingResult>;
}
