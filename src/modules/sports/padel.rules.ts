/**
 * Reglas de Negocio para Pádel — Implementación de `SportStrategy` (`PGT-5`).
 *
 * Responsabilidad:
 *   Encapsular las particularidades operativas del Pádel:
 *   - Turnos de 60 o 90 minutos (configurables por complejo).
 *   - Suplemento por iluminación nocturna según hora local del club.
 *   - Alquiler opcional de paletas y tubos de pelotas.
 *   - Soporte para metadatos de cancha techada / blindex / panorámica.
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

const DEFAULT_PADEL_DURATIONS = [60, 90];
const DEFAULT_EQUIPMENT_UNIT_CENTS = 250_000; // Valor por defecto configurable vía rulesConfig

export class PadelStrategy implements SportStrategy {
  readonly sportType = "PADEL" as const;

  getAllowedSlotDurations(rule: SportRuleConfig): number[] {
    return rule.slotDurationsMin.length > 0
      ? rule.slotDurationsMin
      : DEFAULT_PADEL_DURATIONS;
  }

  validateBooking(context: PricingContext): SportValidationResult {
    const errors: string[] = [];
    const allowedDurations = this.getAllowedSlotDurations(context.rule);

    if (!allowedDurations.includes(context.durationMinutes)) {
      errors.push(
        `Duración inválida para Pádel (${context.durationMinutes} min). Permitidas: ${allowedDurations.join(", ")} min.`,
      );
    }

    if (context.includeEquipmentRental && !context.rule.allowEquipmentRental) {
      errors.push(
        "El complejo no tiene habilitado el alquiler de paletas/pelotas para esta disciplina.",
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

    const equipmentUnitPrice =
      typeof context.rule.rulesConfig?.equipmentUnitCents === "number"
        ? context.rule.rulesConfig.equipmentUnitCents
        : DEFAULT_EQUIPMENT_UNIT_CENTS;

    const equipmentRentalCents =
      context.includeEquipmentRental && context.rule.allowEquipmentRental
        ? equipmentUnitPrice * Math.max(1, context.equipmentUnits ?? 1)
        : 0;

    const totalAmountCents =
      baseAmountCents + lightingSurchargeCents + equipmentRentalCents;

    const depositAmountCents = context.rule.requiresDeposit
      ? Math.round((totalAmountCents * context.rule.depositPercentage) / 100)
      : 0;

    return {
      baseAmountCents,
      lightingSurchargeCents,
      equipmentRentalCents,
      totalAmountCents,
      depositAmountCents,
    };
  }

  getAffectedCourtIds(court: CourtDescriptor): CourtId[] {
    // Las canchas de Pádel son independientes (1 cancha reservada = 1 cancha bloqueada).
    return [court.id];
  }
}
