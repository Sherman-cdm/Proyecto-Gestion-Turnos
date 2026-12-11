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

import { getLocalHourInTimezone } from "@/lib/timezone";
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

export class FutbolStrategy implements SportStrategy {
  readonly sportType = "FUTBOL" as const;

  getAllowedSlotDurations(rule: SportRuleConfig): number[] {
    return rule.slotDurationsMin.length > 0
      ? rule.slotDurationsMin
      : DEFAULT_FUTBOL_DURATIONS;
  }

  validateBooking(context: PricingContext): SportValidationResult {
    const errors: string[] = [];
    const allowedDurations = this.getAllowedSlotDurations(context.rule);

    if (!allowedDurations.includes(context.durationMinutes)) {
      errors.push(
        `Duración inválida para Fútbol (${context.durationMinutes} min). Permitidas: ${allowedDurations.join(", ")} min.`,
      );
    }

    return { valid: errors.length === 0, errors };
  }

  calculatePricing(context: PricingContext): CalculatedPricing {
    const hoursFactor = context.durationMinutes / 60;
    const localHour = getLocalHourInTimezone(
      context.startTimeUtc,
      context.clubTimezone,
    );
    const isNightSlot =
      context.court.nightStartHour !== null &&
      localHour >= context.court.nightStartHour;

    const hourlyRate =
      isNightSlot && context.court.nightRateCents !== null
        ? context.court.nightRateCents
        : context.court.hourlyRateCents;

    const baseAmountCents = Math.round(hourlyRate * hoursFactor);
    const lightingSurchargeCents =
      isNightSlot && context.court.hasLighting
        ? Math.round(context.rule.lightingSurchargeCents * hoursFactor)
        : 0;

    const totalAmountCents = baseAmountCents + lightingSurchargeCents;

    // En Fútbol la seña es obligatoria por defecto para prevenir cancelaciones de último momento.
    const effectiveDepositPct = Math.max(
      context.rule.depositPercentage,
      context.rule.requiresDeposit ? MIN_REQUIRED_DEPOSIT_PERCENTAGE : 0,
    );

    const depositAmountCents = Math.round(
      (totalAmountCents * effectiveDepositPct) / 100,
    );

    return {
      baseAmountCents,
      lightingSurchargeCents,
      equipmentRentalCents: 0,
      totalAmountCents,
      depositAmountCents,
    };
  }

  getAffectedCourtIds(
    court: CourtDescriptor,
    organizationCourts: CourtDescriptor[],
  ): CourtId[] {
    const affected = new Set<CourtId>([court.id]);

    // Si es cancha PADRE (ej. Fútbol 8), bloquea todas sus canchas HIJAS (ej. 2x Fútbol 5).
    for (const childId of court.childCourtIds) {
      affected.add(childId);
    }

    // Respaldo por relación inversa dentro del mismo tenant.
    for (const candidate of organizationCourts) {
      if (candidate.parentCourtId === court.id) {
        affected.add(candidate.id);
      }
    }

    // Si es cancha HIJA (ej. Fútbol 5), bloquea la cancha PADRE combinada (ej. Fútbol 8).
    if (court.parentCourtId) {
      affected.add(court.parentCourtId);
    }

    return Array.from(affected);
  }
}
