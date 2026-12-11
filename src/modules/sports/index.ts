/**
 * Registro central de estrategias deportivas (`src/modules/sports/index.ts`).
 *
 * Responsabilidad:
 *   Resolver la instancia de `SportStrategy` correspondiente a cada `SportType`
 *   sin exponer condicionales deportivos al resto de la aplicación.
 */

import type { SportType } from "@/types";
import { FutbolStrategy } from "./futbol.rules";
import { PadelStrategy } from "./padel.rules";
import type { SportStrategy } from "./sport.interface";

const strategies: Partial<Record<SportType, SportStrategy>> = {
  PADEL: new PadelStrategy(),
  FUTBOL: new FutbolStrategy(),
};

export function getSportStrategy(sportType: SportType): SportStrategy {
  const strategy = strategies[sportType];
  if (!strategy) {
    throw new Error(
      `No existe una SportStrategy registrada para la disciplina: ${sportType}`,
    );
  }
  return strategy;
}

export type {
  CalculatedPricing,
  CourtDescriptor,
  PricingContext,
  SportRuleConfig,
  SportStrategy,
  SportValidationResult,
} from "./sport.interface";
export { FutbolStrategy, PadelStrategy };
