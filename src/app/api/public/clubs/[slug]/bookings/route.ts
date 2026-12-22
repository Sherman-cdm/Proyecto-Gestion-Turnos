/**
 * Creación Pública Transaccional de Reserva PENDING_PAYMENT (+10 min) (`PGT-36`).
 * Ruta: `POST /api/public/clubs/[slug]/bookings`
 */

import { NextRequest, NextResponse } from "next/server";
import { bookingCreateSchema, normalizeSlug } from "@/lib/validations";
import {
  BookingConflictError,
  BookingNotFoundError,
  BookingValidationError,
  DatabaseUnavailableError,
  createPublicBookingBySlug,
} from "@/modules/bookings/booking.service";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function POST(request: NextRequest, context: RouteContext) {
  const { slug } = await context.params;
  const safeSlug = normalizeSlug(slug);
  if (safeSlug.length < 3) {
    return NextResponse.json(
      { error: "invalid_slug", message: "Identificador de club inválido." },
      { status: 400 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "invalid_json", message: "Cuerpo JSON inválido." },
      { status: 400 },
    );
  }

  // `.strict()` rechaza cualquier intento del cliente de enviar totalAmountCents u organizationId
  const parsed = bookingCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "validation_error",
        message: parsed.error.issues[0]?.message ?? "Datos de reserva inválidos.",
      },
      { status: 400 },
    );
  }

  try {
    const result = await createPublicBookingBySlug(safeSlug, parsed.data);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (
      error instanceof BookingConflictError ||
      error instanceof BookingValidationError ||
      error instanceof BookingNotFoundError ||
      error instanceof DatabaseUnavailableError
    ) {
      return NextResponse.json(
        { error: error.name, message: error.message },
        { status: error.statusCode },
      );
    }
    console.error("[API POST /api/public/clubs/[slug]/bookings] Error:", error);
    return NextResponse.json(
      { error: "internal_error", message: "No se pudo procesar la reserva." },
      { status: 500 },
    );
  }
}
