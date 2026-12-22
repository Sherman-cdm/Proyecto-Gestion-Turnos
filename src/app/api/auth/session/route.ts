/**
 * Consulta de Sesión Activa (`src/app/api/auth/session/route.ts`).
 * Tickets: PGT-17, PGT-18
 */

import { NextResponse } from "next/server";
import { getServerSession } from "@/modules/auth";

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, session: null }, { status: 200 });
  }

  return NextResponse.json({
    authenticated: true,
    session: {
      userId: session.userId,
      email: session.email,
      userName: session.userName,
      organizationId: session.organizationId,
      organizationSlug: session.organizationSlug,
      organizationName: session.organizationName,
      timezone: session.timezone,
      role: session.role,
    },
  });
}
