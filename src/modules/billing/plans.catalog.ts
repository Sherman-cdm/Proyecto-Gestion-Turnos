/**
 * Catálogo Autoritativo de Planes SaaS por Disciplina (`src/modules/billing/plans.catalog.ts`).
 *
 * Responsabilidad (`PGT-22`, `PGT-25`, `PGT-49`):
 *   Única fuente de verdad de precios, funcionalidades y comparativa de planes SaaS.
 *   La UI (`PricingCards`, `FeatureComparison`, `/checkout`) lee desde aquí y el servidor
 *   recalcula importes con estas mismas definiciones sin confiar jamás en el cliente.
 */

import type { MoneyCents, PlanTier, SportType } from "@/types";

export interface PlanCatalogItem {
  id: string;
  tier: PlanTier;
  name: string;
  tagline: string;
  badge?: string;
  featured: boolean;
  sports: SportType[];
  monthlyPriceCents: MoneyCents;
  annualMonthlyPriceCents: MoneyCents; // -20% facturación anual
  ctaLabel: string;
  checkoutQuery: string;
  highlights: string[];
}

export interface FeatureComparisonRow {
  feature: string;
  category: "Operación" | "Reglas por Deporte" | "Pagos & Crecimiento";
  padel: string | boolean;
  pro: string | boolean;
  futbol: string | boolean;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export const ANNUAL_DISCOUNT_PERCENT = 20;

export const SAAS_PLANS: PlanCatalogItem[] = [
  {
    id: "plan-padel",
    tier: "SINGLE_SPORT",
    name: "Plan Pádel",
    tagline: "Diseñado para clubes de pádel que buscan maximizar turnos de 60 y 90 min.",
    featured: false,
    sports: ["PADEL"],
    monthlyPriceCents: 2_900_000, // $29.000 ARS
    annualMonthlyPriceCents: 2_320_000, // $23.200 ARS/mes
    ctaLabel: "Elegir Plan Pádel",
    checkoutQuery: "/checkout?plan=SINGLE_SPORT&sport=PADEL",
    highlights: [
      "Canchas de pádel ilimitadas (Blindex, Panorámica, Techada)",
      "Turnos flexibles de 60 y 90 min sin huecos muertos",
      "Suplemento automático de iluminación nocturna por hora local",
      "Extras de alquiler de paletas y tubos de pelotas en checkout",
      "Portal público /reservar/tu-club + señas con Mercado Pago",
      "Motor anti-doble reserva con bloqueo temporal de 10 minutos",
    ],
  },
  {
    id: "plan-multi-sport",
    tier: "MULTI_SPORT",
    name: "Multi-Deporte Pro",
    tagline: "La suite completa para complejos con Pádel, Fútbol y canchas combinables.",
    badge: "Más elegido",
    featured: true,
    sports: ["PADEL", "FUTBOL", "TENIS", "BASQUET"],
    monthlyPriceCents: 4_900_000, // $49.000 ARS
    annualMonthlyPriceCents: 3_920_000, // $39.200 ARS/mes
    ctaLabel: "Empezar 14 días gratis",
    checkoutQuery: "/checkout?plan=MULTI_SPORT&sport=PADEL,FUTBOL",
    highlights: [
      "Todas las disciplinas habilitadas (Pádel, Fútbol y futuras)",
      "Motor padre/hijo: reservar Fútbol 8 bloquea 2× Fútbol 5",
      "Seña obligatoria configurable anti no-show + caja diaria CSV",
      "Cron automático cada 1 min para liberar turnos impagos",
      "Comprobantes por Email (Resend) y recordatorios WhatsApp 3h antes",
      "Panel multi-staff con permisos por rol y soporte prioritario",
    ],
  },
  {
    id: "plan-futbol",
    tier: "SINGLE_SPORT",
    name: "Plan Fútbol",
    tagline: "Control total de canchas divisibles F5/F7/F8 y cobro de señas sin ausencias.",
    featured: false,
    sports: ["FUTBOL"],
    monthlyPriceCents: 2_900_000, // $29.000 ARS
    annualMonthlyPriceCents: 2_320_000, // $23.200 ARS/mes
    ctaLabel: "Elegir Plan Fútbol",
    checkoutQuery: "/checkout?plan=SINGLE_SPORT&sport=FUTBOL",
    highlights: [
      "Canchas divisibles padre/hijo (F8 ↔ 2× F5) sin superposiciones",
      "Porcentaje de seña obligatoria configurable por horario",
      "Tarifas diurnas y nocturnas con recargo de luz automático",
      "Agenda rápida para cargar turnos telefónicos o de WhatsApp",
      "Portal público /reservar/tu-club optimizado para celular",
      "Reportes diarios de señas cobradas online vs. saldo en cancha",
    ],
  },
];

export const FEATURE_COMPARISON_ROWS: FeatureComparisonRow[] = [
  {
    feature: "Portal público mobile-first (/reservar/[slug])",
    category: "Operación",
    padel: true,
    pro: true,
    futbol: true,
  },
  {
    feature: "Bloqueo anti-doble reserva (Hold 10 min + UNIQUE DB)",
    category: "Operación",
    padel: true,
    pro: true,
    futbol: true,
  },
  {
    feature: "Agenda diaria interactiva y carga manual WhatsApp",
    category: "Operación",
    padel: true,
    pro: true,
    futbol: true,
  },
  {
    feature: "Turnos 60/90 min + alquiler de paletas y pelotas",
    category: "Reglas por Deporte",
    padel: true,
    pro: true,
    futbol: false,
  },
  {
    feature: "Canchas combinables padre/hijo (Fútbol 8 ↔ 2× Fútbol 5)",
    category: "Reglas por Deporte",
    padel: false,
    pro: true,
    futbol: true,
  },
  {
    feature: "Tarifas nocturnas y suplemento de iluminación automático",
    category: "Reglas por Deporte",
    padel: true,
    pro: true,
    futbol: true,
  },
  {
    feature: "Cobro de señas online (Mercado Pago / Stripe)",
    category: "Pagos & Crecimiento",
    padel: true,
    pro: true,
    futbol: true,
  },
  {
    feature: "Notificaciones Email + Recordatorios WhatsApp 3h antes",
    category: "Pagos & Crecimiento",
    padel: "Email incluido",
    pro: "Email + WhatsApp",
    futbol: "Email incluido",
  },
  {
    feature: "Finanzas avanzadas, tasa de ocupación y exportación CSV",
    category: "Pagos & Crecimiento",
    padel: "Caja básica",
    pro: "Completo + CSV",
    futbol: "Caja básica",
  },
];

export const LANDING_FAQ: FaqItem[] = [
  {
    question:
      "¿Cómo funciona el bloqueo anti-doble reserva si dos personas eligen el mismo horario?",
    answer:
      "Al iniciar una reserva creamos un bloqueo temporal PENDING_PAYMENT por 10 minutos respaldado por un índice UNIQUE parcial en PostgreSQL. Si dos jugadores hacen clic en el mismo milisegundo, el motor garantiza que solo uno retiene el turno y el otro recibe aviso instantáneo. Si no se paga en 10 minutos, el cron libera el horario automáticamente.",
  },
  {
    question: "¿Cómo evita errores con canchas divisibles de Fútbol 8 y Fútbol 5?",
    answer:
      "Nuestro motor FutbolStrategy vincula la cancha padre (Fútbol 8) con sus canchas hijas (Fútbol 5 A y B). Cuando alguien reserva Fútbol 8, ambas canchas de Fútbol 5 se bloquean atómicamente en la grilla y en la agenda. Si alguien reserva Fútbol 5 A, Fútbol 8 queda bloqueada pero Fútbol 5 B sigue vendiéndose libremente.",
  },
  {
    question: "¿Cuánto tarda activar mi complejo después de contratar?",
    answer:
      "Es automático: apenas se confirma tu suscripción por webhook idempotente, provisionamos tu complejo aislado, precargamos las reglas de tu deporte y habilitamos tu enlace público /reservar/tu-club en menos de 5 minutos.",
  },
  {
    question: "¿Cobran comisión por cada seña que paga el jugador?",
    answer:
      "No cobramos comisión adicional por turno. El dinero de las señas entra directamente a tu cuenta de Mercado Pago o Stripe; vos solo abonás la tarifa plana mensual o anual de tu plan.",
  },
];

/**
 * Formatea centavos enteros como moneda legible en pesos argentinos (ej. 2_900_000 -> "$29.000").
 */
export function formatArsFromCents(cents: MoneyCents): string {
  const pesos = Math.round(cents / 100);
  return `$${pesos.toLocaleString("es-AR")}`;
}

export function resolveCatalogPlan(tier: PlanTier, sports: SportType[]): PlanCatalogItem {
  if (tier === "SINGLE_SPORT" && sports.length === 1 && sports[0] === "FUTBOL") {
    return SAAS_PLANS[2]!;
  }
  if (tier === "SINGLE_SPORT" && sports.length === 1 && sports[0] === "PADEL") {
    return SAAS_PLANS[0]!;
  }
  return SAAS_PLANS[1]!;
}
