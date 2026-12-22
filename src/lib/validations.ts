/**
 * Esquemas de Validación Zod Compartidos (`src/lib/validations.ts`).
 *
 * Responsabilidad (PGT-19):
 *   Centralizar los contratos Zod reutilizables por endpoints de escritura,
 *   Server Actions y servicios de dominio, garantizando:
 *   - Validación estricta de timestamps UTC, slugs, teléfonos y montos en centavos.
 *   - Mensajes de error claros en español.
 *   - Prevención estructural contra manipulación de precios desde el cliente:
 *     `bookingCreateSchema` y `saasCheckoutSchema` NUNCA aceptan montos ni señas.
 */

import { z } from "zod";
import { isValidIanaTimezone } from "./timezone";

export const RESERVED_SLUGS = new Set([
  "admin",
  "agenda",
  "api",
  "app",
  "auth",
  "billing",
  "canchas",
  "checkout",
  "configuracion",
  "cron",
  "dashboard",
  "deportes",
  "finanzas",
  "forgot-password",
  "futbol",
  "login",
  "logout",
  "padel",
  "pricing",
  "register",
  "reservar",
  "settings",
  "webhooks",
  "www",
]);

/**
 * Normaliza un texto a formato slug URL-safe (minúsculas, sin tildes, guiones simples).
 */
export function normalizeSlug(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const slugSchema = z
  .string()
  .trim()
  .transform(normalizeSlug)
  .pipe(
    z
      .string()
      .min(3, "El slug debe tener al menos 3 caracteres.")
      .max(50, "El slug no puede superar los 50 caracteres.")
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "El slug solo puede contener letras minúsculas, números y guiones.",
      )
      .refine((value) => !RESERVED_SLUGS.has(value), {
        message: "Este identificador está reservado por el sistema. Elegí otro slug.",
      }),
  );

export const ianaTimezoneSchema = z
  .string()
  .trim()
  .min(1, "La zona horaria es obligatoria.")
  .refine(isValidIanaTimezone, {
    message: "Zona horaria IANA inválida (ej. America/Argentina/Buenos_Aires).",
  });

/**
 * Valida y normaliza números telefónicos / WhatsApp (E.164 o dígitos limpios).
 */
export const phoneSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/[\s().-]+/g, ""))
  .pipe(
    z
      .string()
      .regex(
        /^\+?[1-9]\d{7,14}$/,
        "Ingresá un teléfono válido con código de área/país (8 a 15 dígitos, ej. +5491112345678).",
      ),
  );

/**
 * Valida timestamps ISO-8601 estrictamente en UTC (sufijo obligatorio `Z`).
 */
export const utcIsoSchema = z
  .string()
  .trim()
  .regex(
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?Z$/,
    "La fecha y hora deben enviarse en formato ISO-8601 UTC finalizado en 'Z'.",
  )
  .refine((value) => !Number.isNaN(Date.parse(value)), {
    message: "Marca temporal UTC inválida.",
  });

/**
 * Valida una fecha calendario local `YYYY-MM-DD` existente (rechaza ej. 2026-02-30).
 */
export const localDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Formato de fecha inválido. Usá YYYY-MM-DD.")
  .refine((value) => {
    const [y, m, d] = value.split("-").map(Number);
    if (!y || !m || !d) return false;
    const probe = new Date(Date.UTC(y, m - 1, d));
    return (
      probe.getUTCFullYear() === y && probe.getUTCMonth() + 1 === m && probe.getUTCDate() === d
    );
  }, "La fecha calendario ingresada no existe.");

export const localTimeSchema = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Formato de hora inválido. Usá HH:mm (00:00 a 23:59).");

export const moneyCentsSchema = z
  .number({ error: "El monto debe ser numérico (en centavos enteros)." })
  .int("El monto debe expresarse en centavos enteros sin decimales.")
  .min(0, "El monto no puede ser negativo.");

export const sportTypeSchema = z.enum(["PADEL", "FUTBOL", "TENIS", "BASQUET", "OTRO"]);
export const planTierSchema = z.enum(["SINGLE_SPORT", "MULTI_SPORT", "ENTERPRISE"]);
export const bookingStatusSchema = z.enum([
  "PENDING_PAYMENT",
  "DEPOSIT_PAID",
  "CONFIRMED",
  "CANCELED",
  "EXPIRED",
  "NO_SHOW",
]);

export const courtCreateSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "El nombre de la cancha debe tener al menos 2 caracteres.")
      .max(80, "El nombre de la cancha no puede superar 80 caracteres."),
    sportType: sportTypeSchema,
    surface: z.string().trim().max(80).nullable().optional(),
    isIndoor: z.boolean().default(false),
    hasLighting: z.boolean().default(true),
    hourlyRateCents: moneyCentsSchema.refine((v) => v > 0, {
      message: "La tarifa horaria debe ser mayor a 0.",
    }),
    nightRateCents: moneyCentsSchema.nullable().optional(),
    nightStartHour: z
      .number()
      .int()
      .min(0, "La hora nocturna debe estar entre 0 y 23.")
      .max(23, "La hora nocturna debe estar entre 0 y 23.")
      .nullable()
      .optional(),
    parentCourtId: z.string().trim().min(1).nullable().optional(),
  })
  .refine(
    (data) =>
      data.nightRateCents === null ||
      data.nightRateCents === undefined ||
      (data.nightStartHour !== null && data.nightStartHour !== undefined),
    {
      message: "Si definís una tarifa nocturna, debés indicar la hora de inicio nocturno.",
      path: ["nightStartHour"],
    },
  );

export const courtUpdateSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    surface: z.string().trim().max(80).nullable().optional(),
    isIndoor: z.boolean().optional(),
    hasLighting: z.boolean().optional(),
    hourlyRateCents: moneyCentsSchema
      .refine((v) => v > 0, {
        message: "La tarifa horaria debe ser mayor a 0.",
      })
      .optional(),
    nightRateCents: moneyCentsSchema.nullable().optional(),
    nightStartHour: z.number().int().min(0).max(23).nullable().optional(),
    parentCourtId: z.string().trim().min(1).nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .strict();

/**
 * Payload de creación de reserva pública.
 * `.strict()` garantiza el rechazo explícito si un cliente intenta inyectar `totalAmountCents`,
 * `depositAmountCents` u `organizationId`.
 */
export const bookingCreateSchema = z
  .object({
    courtId: z.string().trim().min(1, "Debés seleccionar una cancha."),
    startTimeUtc: utcIsoSchema,
    durationMinutes: z
      .number()
      .int()
      .min(30, "La duración mínima del turno es 30 minutos.")
      .max(240, "La duración máxima del turno es 240 minutos.")
      .refine((v) => v % 30 === 0, {
        message: "La duración debe ser múltiplo de 30 minutos.",
      }),
    customerName: z
      .string()
      .trim()
      .min(2, "Ingresá tu nombre completo.")
      .max(100, "El nombre no puede superar 100 caracteres."),
    customerEmail: z.string().trim().email("Ingresá un correo electrónico válido."),
    customerPhone: phoneSchema.optional(),
    includeEquipmentRental: z.boolean().default(false),
    equipmentUnits: z.number().int().min(1).max(8).optional(),
    notes: z.string().trim().max(300).optional(),
  })
  .strict();

export const saasCheckoutSchema = z
  .object({
    clubName: z
      .string()
      .trim()
      .min(2, "El nombre del complejo debe tener al menos 2 caracteres.")
      .max(100, "El nombre del complejo no puede superar 100 caracteres."),
    desiredSlug: slugSchema,
    ownerEmail: z.string().trim().email("Ingresá un correo electrónico válido."),
    planTier: planTierSchema,
    selectedSports: z
      .array(sportTypeSchema)
      .min(1, "Seleccioná al menos una disciplina deportiva.")
      .refine((arr) => new Set(arr).size === arr.length, {
        message: "No se pueden repetir disciplinas en el mismo plan.",
      }),
  })
  .strict()
  .refine((data) => data.planTier !== "SINGLE_SPORT" || data.selectedSports.length === 1, {
    message: "El plan de disciplina única permite seleccionar exactamente 1 deporte.",
    path: ["selectedSports"],
  });

export const sportRuleUpdateSchema = z
  .object({
    sportType: sportTypeSchema,
    slotDurationsMin: z
      .array(z.number().int().min(30).max(240))
      .min(1, "Definí al menos una duración de turno permitida."),
    lightingSurchargeCents: moneyCentsSchema.default(0),
    requiresDeposit: z.boolean(),
    depositPercentage: z.number().int().min(0).max(100),
    allowEquipmentRental: z.boolean().default(false),
    openHour: z.number().int().min(0).max(23).optional(),
    closeHour: z.number().int().min(1).max(24).optional(),
  })
  .refine(
    (data) =>
      data.openHour === undefined || data.closeHour === undefined || data.openHour < data.closeHour,
    {
      message: "La hora de apertura debe ser anterior a la hora de cierre.",
      path: ["closeHour"],
    },
  );

export const loginSchema = z
  .object({
    email: z.string().trim().toLowerCase().email("Ingresá un correo electrónico válido."),
    password: z
      .string()
      .min(8, "La contraseña debe tener al menos 8 caracteres.")
      .max(128, "La contraseña no puede superar 128 caracteres."),
  })
  .strict();

export const registerClubSchema = z
  .object({
    ownerName: z
      .string()
      .trim()
      .min(2, "Ingresá tu nombre completo.")
      .max(100, "El nombre no puede superar 100 caracteres."),
    ownerEmail: z.string().trim().toLowerCase().email("Ingresá un correo electrónico válido."),
    password: z
      .string()
      .min(8, "La contraseña debe tener al menos 8 caracteres.")
      .max(128, "La contraseña no puede superar 128 caracteres.")
      .regex(
        /^(?=.*[A-Za-z])(?=.*\d).+$/,
        "La contraseña debe incluir al menos una letra y un número.",
      ),
    clubName: z
      .string()
      .trim()
      .min(2, "El nombre del complejo debe tener al menos 2 caracteres.")
      .max(100, "El nombre del complejo no puede superar 100 caracteres."),
    desiredSlug: slugSchema,
    planTier: planTierSchema.default("MULTI_SPORT"),
    selectedSports: z
      .array(sportTypeSchema)
      .min(1, "Seleccioná al menos una disciplina deportiva.")
      .refine((arr) => new Set(arr).size === arr.length, {
        message: "No se pueden repetir disciplinas en el mismo plan.",
      }),
  })
  .strict()
  .refine((data) => data.planTier !== "SINGLE_SPORT" || data.selectedSports.length === 1, {
    message: "El plan de disciplina única permite seleccionar exactamente 1 deporte.",
    path: ["selectedSports"],
  });

export const bookingStatusUpdateSchema = z
  .object({
    status: z.enum(["CONFIRMED", "DEPOSIT_PAID", "CANCELED", "NO_SHOW"]),
  })
  .strict();

export type CourtCreateInput = z.infer<typeof courtCreateSchema>;
export type CourtUpdateInput = z.infer<typeof courtUpdateSchema>;
export type BookingCreateInput = z.infer<typeof bookingCreateSchema>;
export type BookingStatusUpdateInput = z.infer<typeof bookingStatusUpdateSchema>;
export type SaasCheckoutInput = z.infer<typeof saasCheckoutSchema>;
export type SportRuleUpdateInput = z.infer<typeof sportRuleUpdateSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterClubInput = z.infer<typeof registerClubSchema>;
