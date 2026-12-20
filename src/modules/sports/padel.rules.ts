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

const DEFAULT_PADEL_DURATIONS = [60, 90];
const DEFAULT_EQUIPMENT_UNIT_CENTS = 250_000; // Valor por defecto configurable vía rulesConfig
const MAX_EQUIPMENT_UNITS = 8;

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

export class PadelStrategy implements SportStrategy {
  readonly sportType = "PADEL" as const;

  getAllowedSlotDurations(rule: SportRuleConfig): number[] {
    return rule.slotDurationsMin.length > 0 ? rule.slotDurationsMin : DEFAULT_PADEL_DURATIONS;
  }

  validateBooking(context: PricingContext): SportValidationResult {
    const errors: string[] = [];
    const allowedDurations = this.getAllowedSlotDurations(context.rule);

    if (!Number.isInteger(context.durationMinutes) || context.durationMinutes <= 0) {
      errors.push("La duración del turno debe ser un número entero positivo de minutos.");
    } else if (!allowedDurations.includes(context.durationMinutes)) {
      errors.push(
        `Duración inválida para Pádel (${context.durationMinutes} min). Permitidas: ${allowedDurations.join(", ")} min.`,
      );
    }

    if (context.includeEquipmentRental && !context.rule.allowEquipmentRental) {
      errors.push(
        "El complejo no tiene habilitado el alquiler de paletas/pelotas para esta disciplina.",
      );
    }

    if (context.includeEquipmentRental && context.equipmentUnits !== undefined) {
      if (
        !Number.isInteger(context.equipmentUnits) ||
        context.equipmentUnits < 1 ||
        context.equipmentUnits > MAX_EQUIPMENT_UNITS
      ) {
        errors.push(
          `La cantidad de paletas/equipamiento debe estar entre 1 y ${MAX_EQUIPMENT_UNITS} unidades.`,
        );
      }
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

    const equipmentUnitPrice =
      typeof context.rule.rulesConfig?.equipmentUnitCents === "number" &&
      context.rule.rulesConfig.equipmentUnitCents >= 0
        ? context.rule.rulesConfig.equipmentUnitCents
        : DEFAULT_EQUIPMENT_UNIT_CENTS;

    const equipmentUnits = Math.min(
      MAX_EQUIPMENT_UNITS,
      Math.max(1, Math.trunc(context.equipmentUnits ?? 1)),
    );

    const equipmentRentalCents =
      context.includeEquipmentRental && context.rule.allowEquipmentRental
        ? equipmentUnitPrice * equipmentUnits
        : 0;

    const totalAmountCents = baseAmountCents + lightingSurchargeCents + equipmentRentalCents;

    const clampedDepositPct = Math.min(100, Math.max(0, context.rule.depositPercentage));
    const depositAmountCents = context.rule.requiresDeposit
      ? Math.round((totalAmountCents * clampedDepositPct) / 100)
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
    assertOrganizationId(court.organizationId);
    // Las canchas de Pádel son independientes (1 cancha reservada = 1 cancha bloqueada).
    return [court.id];
  }
}
