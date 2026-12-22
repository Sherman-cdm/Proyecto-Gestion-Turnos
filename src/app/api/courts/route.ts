/**
 * Endpoints CRUD Multi-Tenant de Canchas (`src/app/api/courts/route.ts`).
 * Tickets: PGT-6, PGT-30
 */

import { NextRequest, NextResponse } from "next/server";
import { courtCreateSchema, sportTypeSchema } from "@/lib/validations";
import { AuthError, requireTenantSession } from "@/modules/auth";
import {
  CourtServiceError,
  createTenantCourt,
  listTenantCourts,
} from "@/modules/courts/court.service";

export async function GET(request: NextRequest) {
  try {
    const session = await requireTenantSession();
    const rawSport = request.nextUrl.searchParams.get("sport");
    const parsedSport = rawSport ? sportTypeSchema.safeParse(rawSport.toUpperCase()) : null;
    if (parsedSport && !parsedSport.success) {
      return NextResponse.json(
        { error: "invalid_sport", message: "Disciplina deportiva inválida." },
        { status: 400 },
      );
    }

    const result = await listTenantCourts(session.organizationId, parsedSport?.data);
    return NextResponse.json({
      organizationId: session.organizationId,
      courts: result.courts,
      mode: result.mode,
    });
  } catch (error) {
    if (error instanceof AuthError || error instanceof CourtServiceError) {
      return NextResponse.json(
        { error: "request_error", message: error.message },
        { status: error.statusCode },
      );
    }
    console.error("[API GET /api/courts] Error inesperado:", error);
    return NextResponse.json(
      { error: "internal_error", message: "No se pudieron listar las canchas." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireTenantSession();
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "invalid_json", message: "Cuerpo JSON inválido." },
        { status: 400 },
      );
    }

    const parsed = courtCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "validation_error",
          message: parsed.error.issues[0]?.message ?? "Datos de cancha inválidos.",
        },
        { status: 400 },
      );
    }

    const created = await createTenantCourt(session.organizationId, parsed.data);
    return NextResponse.json({ court: created }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError || error instanceof CourtServiceError) {
      return NextResponse.json(
        { error: "request_error", message: error.message },
        { status: error.statusCode },
      );
    }
    console.error("[API POST /api/courts] Error inesperado:", error);
    return NextResponse.json(
      { error: "internal_error", message: "No se pudo crear la cancha." },
      { status: 500 },
    );
  }
}
