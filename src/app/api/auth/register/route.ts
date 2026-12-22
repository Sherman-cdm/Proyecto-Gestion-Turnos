/**
 * Endpoint de Registro de Nuevo Complejo + Administrador (`src/app/api/auth/register/route.ts`).
 * Tickets: PGT-17, PGT-18
 */

import { NextRequest, NextResponse } from "next/server";
import { registerClubSchema } from "@/lib/validations";
import { AuthError, buildSessionCookieOptions, registerClubAdmin } from "@/modules/auth";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "invalid_json", message: "El cuerpo de la petición debe ser JSON válido." },
      { status: 400 },
    );
  }

  const parsed = registerClubSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "validation_error",
        message: parsed.error.issues[0]?.message ?? "Revisá los datos del registro.",
        issues: parsed.error.issues.map((i) => i.message),
      },
      { status: 400 },
    );
  }

  try {
    const result = await registerClubAdmin(parsed.data);
    const response = NextResponse.json(
      {
        user: {
          id: result.session.userId,
          email: result.session.email,
          name: result.session.userName,
          role: result.session.role,
        },
        tenant: {
          organizationId: result.session.organizationId,
          organizationSlug: result.session.organizationSlug,
          organizationName: result.session.organizationName,
          timezone: result.session.timezone,
        },
        mode: result.mode,
      },
      { status: 201 },
    );

    response.cookies.set({
      ...buildSessionCookieOptions(),
      value: result.token,
    });

    return response;
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { error: "auth_error", message: error.message },
        { status: error.statusCode },
      );
    }
    console.error("[AUTH /api/auth/register] Error inesperado:", error);
    return NextResponse.json(
      { error: "internal_error", message: "No se pudo registrar el complejo." },
      { status: 500 },
    );
  }
}
