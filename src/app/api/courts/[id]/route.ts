/**
 * Edición y Baja Lógica de Cancha Multi-Tenant (`src/app/api/courts/[id]/route.ts`).
 * Tickets: PGT-6, PGT-30, PGT-33
 */

import { NextRequest, NextResponse } from "next/server";
import { courtUpdateSchema } from "@/lib/validations";
import { AuthError, requireTenantSession } from "@/modules/auth";
import {
  CourtServiceError,
  deactivateTenantCourt,
  updateTenantCourt,
} from "@/modules/courts/court.service";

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

    const parsed = courtUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "validation_error",
          message: parsed.error.issues[0]?.message ?? "Datos de actualización inválidos.",
        },
        { status: 400 },
      );
    }

    const updated = await updateTenantCourt(session.organizationId, id, parsed.data);
    return NextResponse.json({ court: updated });
  } catch (error) {
    if (error instanceof AuthError || error instanceof CourtServiceError) {
      return NextResponse.json(
        { error: "request_error", message: error.message },
        { status: error.statusCode },
      );
    }
    console.error("[API PATCH /api/courts/[id]] Error inesperado:", error);
    return NextResponse.json(
      { error: "internal_error", message: "No se pudo actualizar la cancha." },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const session = await requireTenantSession();
    const { id } = await context.params;
    const deactivated = await deactivateTenantCourt(session.organizationId, id);
    return NextResponse.json({ court: deactivated });
  } catch (error) {
    if (error instanceof AuthError || error instanceof CourtServiceError) {
      return NextResponse.json(
        { error: "request_error", message: error.message },
        { status: error.statusCode },
      );
    }
    console.error("[API DELETE /api/courts/[id]] Error inesperado:", error);
    return NextResponse.json(
      { error: "internal_error", message: "No se pudo desactivar la cancha." },
      { status: 500 },
    );
  }
}
