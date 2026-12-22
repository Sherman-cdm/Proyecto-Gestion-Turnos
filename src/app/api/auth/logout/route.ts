/**
 * Endpoint de Cierre de Sesión (`src/app/api/auth/logout/route.ts`).
 * Ticket: PGT-17
 */

import { NextResponse } from "next/server";
import { buildSessionCookieOptions } from "@/modules/auth";

export async function POST() {
  const response = NextResponse.json({ status: "logged_out" });
  response.cookies.set({
    ...buildSessionCookieOptions(0),
    value: "",
  });
  return response;
}
