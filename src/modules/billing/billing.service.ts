/**
 * Módulo Core de Facturación, Suscripciones SaaS y Webhooks Idempotentes (`src/modules/billing/billing.service.ts`).
 *
 * Responsabilidad (`PGT-4`, `PGT-9`, `PGT-27`, `PGT-41`):
 *   1. Resolver definiciones autoritativas de planes SaaS exclusivamente desde `plans.catalog.ts`.
 *   2. Procesar webhooks de Mercado Pago / Stripe de forma estrictamente **idempotente**
 *      mediante `ProcessedWebhookEvent` (`@@unique([provider, externalEventId])`).
 *   3. Ejecutar:
 *      - `subscription.activated`: onboarding automático de `Organization` + `Subscription(ACTIVE)` + `SportRule`s.
 *      - `booking.deposit_paid`: confirmación de seña (`PENDING_PAYMENT` → `DEPOSIT_PAID`, limpiando `expiresAt`).
 */

import { z } from "zod";
import { isDatabaseConfigured, isPrismaConcurrencyConflict, prisma } from "@/lib/db";
import type { SupportedPaymentProvider } from "@/lib/payments";
import { DEFAULT_CLUB_TIMEZONE } from "@/lib/timezone";
import { planTierSchema, slugSchema, sportTypeSchema } from "@/lib/validations";
import type { MoneyCents, PlanTier, SportType } from "@/types";
import { resolveCatalogPlan } from "./plans.catalog";

export class BillingServiceError extends Error {
  readonly statusCode: 400 | 404 | 503;

  constructor(message: string, statusCode: 400 | 404 | 503) {
    super(message);
    this.name = "BillingServiceError";
    this.statusCode = statusCode;
  }
}

export interface SaasPlanDefinition {
  tier: PlanTier;
  includedSports: SportType[];
  monthlyPriceCents: MoneyCents;
  currency: "ARS" | "USD";
}

export interface WebhookProcessingResult {
  processed: boolean;
  alreadyHandled: boolean;
  eventType: string;
  organizationSlug?: string;
  bookingId?: string;
}

const subscriptionActivatedSchema = z
  .object({
    externalEventId: z.string().trim().min(1),
    eventType: z.literal("subscription.activated"),
    data: z.object({
      clubName: z.string().trim().min(2).max(100),
      desiredSlug: slugSchema,
      planTier: planTierSchema,
      selectedSports: z.array(sportTypeSchema).min(1),
      externalSubscriptionId: z.string().trim().min(1),
      externalCustomerId: z.string().trim().optional(),
      timezone: z.string().trim().optional(),
    }),
  })
  .strict();

const bookingDepositPaidSchema = z
  .object({
    externalEventId: z.string().trim().min(1),
    eventType: z.literal("booking.deposit_paid"),
    data: z.object({
      organizationId: z.string().trim().min(1),
      bookingId: z.string().trim().min(1),
      paidAmountCents: z.number().int().min(0),
    }),
  })
  .strict();

export const billingWebhookPayloadSchema = z.discriminatedUnion("eventType", [
  subscriptionActivatedSchema,
  bookingDepositPaidSchema,
]);

export type BillingWebhookPayload = z.infer<typeof billingWebhookPayloadSchema>;

/**
 * Resuelve la definición autoritativa del plan SaaS en servidor (sin confiar en el cliente).
 */
export function resolvePlanDefinition(
  planTier: PlanTier,
  selectedSports: SportType[],
): SaasPlanDefinition {
  const catalogPlan = resolveCatalogPlan(planTier, selectedSports);
  return {
    tier: catalogPlan.tier,
    includedSports: selectedSports.length > 0 ? selectedSports : catalogPlan.sports,
    monthlyPriceCents: catalogPlan.monthlyPriceCents,
    currency: "ARS",
  };
}

/**
 * Procesa eventos de webhooks de pagos verificados criptográficamente de forma idempotente.
 */
export async function processBillingWebhook(
  provider: SupportedPaymentProvider,
  payload: BillingWebhookPayload,
): Promise<WebhookProcessingResult> {
  if (!isDatabaseConfigured()) {
    throw new BillingServiceError(
      "Base de datos PostgreSQL no configurada para procesar webhooks de facturación (PGT-15).",
      503,
    );
  }

  try {
    return await prisma.$transaction(async (tx) => {
      // 1. Barrera de idempotencia: intentar registrar el evento antes de mutar estado
      await tx.processedWebhookEvent.create({
        data: {
          provider,
          externalEventId: payload.externalEventId,
          eventType: payload.eventType,
        },
      });

      if (payload.eventType === "subscription.activated") {
        const plan = resolvePlanDefinition(payload.data.planTier, payload.data.selectedSports);
        const now = new Date();
        const nextMonth = new Date(now.getTime() + 30 * 24 * 60 * 60_000);

        const org = await tx.organization.upsert({
          where: { slug: payload.data.desiredSlug },
          update: {
            name: payload.data.clubName,
            enabledSports: plan.includedSports,
            isActive: true,
          },
          create: {
            name: payload.data.clubName,
            slug: payload.data.desiredSlug,
            timezone: payload.data.timezone || DEFAULT_CLUB_TIMEZONE,
            enabledSports: plan.includedSports,
            isActive: true,
          },
        });

        await tx.subscription.upsert({
          where: { organizationId: org.id },
          update: {
            planTier: plan.tier,
            includedSports: plan.includedSports,
            status: "ACTIVE",
            provider,
            externalCustomerId: payload.data.externalCustomerId ?? null,
            externalSubscriptionId: payload.data.externalSubscriptionId,
            currentPeriodStartUtc: now,
            currentPeriodEndUtc: nextMonth,
          },
          create: {
            organizationId: org.id,
            planTier: plan.tier,
            includedSports: plan.includedSports,
            status: "ACTIVE",
            provider,
            externalCustomerId: payload.data.externalCustomerId ?? null,
            externalSubscriptionId: payload.data.externalSubscriptionId,
            currentPeriodStartUtc: now,
            currentPeriodEndUtc: nextMonth,
          },
        });

        for (const sport of plan.includedSports) {
          await tx.sportRule.upsert({
            where: {
              organizationId_sportType: {
                organizationId: org.id,
                sportType: sport,
              },
            },
            update: {},
            create: {
              organizationId: org.id,
              sportType: sport,
              slotDurationsMin: sport === "PADEL" ? [60, 90] : [60, 120],
              lightingSurchargeCents: sport === "PADEL" ? 200_000 : 400_000,
              requiresDeposit: true,
              depositPercentage: 30,
              allowEquipmentRental: sport === "PADEL",
              rulesConfig:
                sport === "PADEL"
                  ? { equipmentUnitCents: 200_000, nightEndHour: 6 }
                  : { nightEndHour: 6 },
            },
          });
        }

        return {
          processed: true,
          alreadyHandled: false,
          eventType: payload.eventType,
          organizationSlug: org.slug,
        };
      }

      // booking.deposit_paid: confirmar reserva únicamente dentro de su organizationId
      const booking = await tx.booking.findFirst({
        where: {
          id: payload.data.bookingId,
          organizationId: payload.data.organizationId,
        },
      });

      if (!booking) {
        throw new BillingServiceError(
          "Reserva no encontrada para la organización indicada en el webhook.",
          404,
        );
      }

      if (payload.data.paidAmountCents < booking.depositAmountCents) {
        throw new BillingServiceError(
          "El importe acreditado es inferior a la seña calculada por el servidor.",
          400,
        );
      }

      await tx.booking.update({
        where: { id: booking.id },
        data: {
          status:
            payload.data.paidAmountCents >= booking.totalAmountCents ? "CONFIRMED" : "DEPOSIT_PAID",
          expiresAt: null,
        },
      });

      return {
        processed: true,
        alreadyHandled: false,
        eventType: payload.eventType,
        bookingId: booking.id,
      };
    });
  } catch (error) {
    // Evento ya registrado en ProcessedWebhookEvent → respuesta idempotente 200 OK
    if (isPrismaConcurrencyConflict(error)) {
      return {
        processed: false,
        alreadyHandled: true,
        eventType: payload.eventType,
      };
    }
    throw error;
  }
}
