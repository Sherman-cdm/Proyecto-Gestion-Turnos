/**
 * Contrato Base del Motor de Reglas por Deporte — Strategy Pattern (`PGT-5`).
 *
 * Responsabilidad:
 *   Desacoplar todas las reglas específicas de cada disciplina (duraciones de turno,
 *   tarifas nocturnas/luz, alquiler de equipamiento, canchas combinables padre/hijo,
 *   señas obligatorias) del motor de calendario y de la UI.
 *
 * Regla arquitectónica obligatoria:
 *   Para agregar un nuevo deporte (ej. Tenis o Básquet), crear `<deporte>.rules.ts`
 *   implementando `SportStrategy` y registrarlo en `src/modules/sports/index.ts`.
 *   PROHIBIDO agregar condicionales `if (sport === "...")` en `src/app/` o `src/components/`.
 */

import type { CourtId, MoneyCents, OrganizationId, SportType } from "@/types";

export interface CourtDescriptor {
  id: CourtId;
  organizationId: OrganizationId;
  sportType: SportType;
  surface: string | null;
  isIndoor: boolean;
  hasLighting: boolean;
  hourlyRateCents: MoneyCents;
  nightRateCents: MoneyCents | null;
  nightStartHour: number | null;
  parentCourtId: CourtId | null;
  childCourtIds: CourtId[];
}

export interface SportRuleConfig {
  slotDurationsMin: number[];
  lightingSurchargeCents: MoneyCents;
  requiresDeposit: boolean;
  depositPercentage: number; // 0..100
  allowEquipmentRental: boolean;
  rulesConfig?: Record<string, unknown>;
}

export interface PricingContext {
  court: CourtDescriptor;
  rule: SportRuleConfig;
  startTimeUtc: Date;
  durationMinutes: number;
  clubTimezone: string;
  includeEquipmentRental?: boolean;
  equipmentUnits?: number;
}

export interface CalculatedPricing {
  baseAmountCents: MoneyCents;
  lightingSurchargeCents: MoneyCents;
  equipmentRentalCents: MoneyCents;
  totalAmountCents: MoneyCents;
  depositAmountCents: MoneyCents;
}

export interface SportValidationResult {
  valid: boolean;
  errors: string[];
}

export interface SportStrategy {
  readonly sportType: SportType;

  /** Devuelve las duraciones de turno permitidas en minutos (ej. [60, 90] para Pádel). */
  getAllowedSlotDurations(rule: SportRuleConfig): number[];

  /** Valida que los parámetros del turno cumplan con las reglas del deporte. */
  validateBooking(context: PricingContext): SportValidationResult;

  /**
   * Calcula de forma determinista en el servidor el precio total y la seña obligatoria.
   * Nunca confiar en importes provenientes del cliente.
   */
  calculatePricing(context: PricingContext): CalculatedPricing;

  /**
   * Determina todas las canchas que deben bloquearse atómicamente al reservar `court`
   * (incluyendo relaciones padre/hijo en deportes con canchas combinables).
   */
  getAffectedCourtIds(
    court: CourtDescriptor,
    organizationCourts: CourtDescriptor[],
  ): CourtId[];
}
