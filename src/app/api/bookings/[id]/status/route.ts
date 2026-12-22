/**
 * Cambio de Estado de Reserva Multi-Tenant (`PATCH /api/bookings/[id]/status`).
 * Tickets: PGT-10, PGT-43
 */

import { NextRequest, NextResponse } from "next/server";
import { bookingStatusUpdateSchema } from "@/lib/validations";
import { AuthError, requireTenantSession } from "@/modules/auth";
import {
  BookingNotFoundError,
  DatabaseUnavailableError,
  updateTenantBookingStatus,
} from "@/modules/bookings/booking.service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const session = await requireTenantSession();
    const { id } = await context.params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "invalid_json", message: "Cuerpo JSON inválido." },
        { status: 400 },
      );
    }

    const parsed = bookingStatusUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "validation_error",
          message: parsed.error.issues[0]?.message ?? "Estado de reserva inválido.",
        },
        { status: 400 },
      );
    }

    const result = await updateTenantBookingStatus(session.organizationId, id, parsed.data.status);
    return NextResponse.json(result);
  } catch (error) {
    if (
      error instanceof AuthError ||
      error instanceof BookingNotFoundError ||
      error instanceof DatabaseUnavailableError
    ) {
      return NextResponse.json(
        { error: error.name, message: error.message },
        { status: error.statusCode },
      );
    }
    console.error("[API PATCH /api/bookings/[id]/status] Error:", error);
    return NextResponse.json(
      { error: "internal_error", message: "No se pudo actualizar el estado de la reserva." },
      { status: 500 },
    );
  }
}
