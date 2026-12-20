/**
 * Reglas de Negocio para Fútbol — Implementación de `SportStrategy` (`PGT-5`).
 *
 * Responsabilidad:
 *   Encapsular las particularidades operativas del Fútbol:
 *   - Canchas combinables padre/hijo (ej.: reservar 1 cancha de Fútbol 8 bloquea
 *     automáticamente sus 2 canchas hijas de Fútbol 5; reservar una hija bloquea
 *     la cancha padre de Fútbol 8).
 *   - Porcentaje de seña obligatoria configurable para mitigar ausentismo (no-show).
 *   - Tarifa diferenciada diurna/nocturna e iluminación.
 */

import { assertOrganizationId } from "@/lib/db";
import { DEFAULT_NIGHT_END_HOUR, getLocalHourInTimezone, isNightHour } from "@/lib/timezone";
import type { CourtId } from "@/types";
import type {
  CalculatedPricing,
  CourtDescriptor,
  PricingContext,
  SportRuleConfig,
  SportStrategy,
  SportValidationResult,
} from "./sport.interface";

const DEFAULT_FUTBOL_DURATIONS = [60, 120];
const MIN_REQUIRED_DEPOSIT_PERCENTAGE = 20;

function resolveNightEndHour(rule: SportRuleConfig): number {
  const configured = rule.rulesConfig?.nightEndHour;
  if (
    typeof configured === "number" &&
    Number.isInteger(configured) &&
    configured >= 0 &&
    configured <= 23
  ) {
    return configured;
  }
  return DEFAULT_NIGHT_END_HOUR;
}

export class FutbolStrategy implements SportStrategy {
  readonly sportType = "FUTBOL" as const;

  getAllowedSlotDurations(rule: SportRuleConfig): number[] {
    return rule.slotDurationsMin.length > 0 ? rule.slotDurationsMin : DEFAULT_FUTBOL_DURATIONS;
  }

  validateBooking(context: PricingContext): SportValidationResult {
    const errors: string[] = [];
    const allowedDurations = this.getAllowedSlotDurations(context.rule);

    if (!Number.isInteger(context.durationMinutes) || context.durationMinutes <= 0) {
      errors.push("La duración del turno debe ser un número entero positivo de minutos.");
    } else if (!allowedDurations.includes(context.durationMinutes)) {
      errors.push(
        `Duración inválida para Fútbol (${context.durationMinutes} min). Permitidas: ${allowedDurations.join(", ")} min.`,
      );
    }

    return { valid: errors.length === 0, errors };
  }

  calculatePricing(context: PricingContext): CalculatedPricing {
    const hoursFactor = Math.max(0, context.durationMinutes) / 60;
    const localHour = getLocalHourInTimezone(context.startTimeUtc, context.clubTimezone);
    const isNightSlot = isNightHour(
      localHour,
      context.court.nightStartHour,
      resolveNightEndHour(context.rule),
    );

    const hourlyRate =
      isNightSlot && context.court.nightRateCents !== null
        ? context.court.nightRateCents
        : context.court.hourlyRateCents;

    const baseAmountCents = Math.round(hourlyRate * hoursFactor);
    const lightingSurchargeCents =
      isNightSlot && context.court.hasLighting
        ? Math.round(Math.max(0, context.rule.lightingSurchargeCents) * hoursFactor)
        : 0;

    const totalAmountCents = baseAmountCents + lightingSurchargeCents;

    // En Fútbol la seña es obligatoria por defecto para prevenir cancelaciones de último momento.
    const rawDepositPct = Math.max(
      context.rule.depositPercentage,
      context.rule.requiresDeposit ? MIN_REQUIRED_DEPOSIT_PERCENTAGE : 0,
    );
    const effectiveDepositPct = Math.min(100, Math.max(0, rawDepositPct));

    const depositAmountCents = Math.round((totalAmountCents * effectiveDepositPct) / 100);

    return {
      baseAmountCents,
      lightingSurchargeCents,
      equipmentRentalCents: 0,
      totalAmountCents,
      depositAmountCents,
    };
  }

  getAffectedCourtIds(court: CourtDescriptor, organizationCourts: CourtDescriptor[]): CourtId[] {
    const tenantId = assertOrganizationId(court.organizationId);
    const affected = new Set<CourtId>([court.id]);

    // Aislamiento multi-tenant estricto: jamás afectar canchas de otra organización.
    const foreignCourtIds = new Set<CourtId>();
    const sameTenantCourts: CourtDescriptor[] = [];

    for (const candidate of organizationCourts) {
      if (candidate.organizationId === tenantId) {
        sameTenantCourts.push(candidate);
      } else {
        foreignCourtIds.add(candidate.id);
      }
    }

    // Si es cancha PADRE (ej. Fútbol 8), bloquea sus canchas HIJAS del mismo tenant (sin auto-ciclos).
    for (const childId of court.childCourtIds) {
      if (childId && childId !== court.id && !foreignCourtIds.has(childId)) {
        affected.add(childId);
      }
    }

    // Respaldo por relación inversa estrictamente dentro del mismo tenant.
    for (const candidate of sameTenantCourts) {
      if (candidate.id !== court.id && candidate.parentCourtId === court.id) {
        affected.add(candidate.id);
      }
    }

    // Si es cancha HIJA (ej. Fútbol 5), bloquea la cancha PADRE del mismo tenant (sin auto-ciclo).
    if (
      court.parentCourtId &&
      court.parentCourtId !== court.id &&
      !foreignCourtIds.has(court.parentCourtId)
    ) {
      affected.add(court.parentCourtId);
    }

    return Array.from(affected);
  }
}
