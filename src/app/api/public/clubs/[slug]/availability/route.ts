/**
 * Consulta Pública de Disponibilidad por Club (`src/app/api/public/clubs/[slug]/availability/route.ts`).
 * Tickets: PGT-35, PGT-38, PGT-39
 */

import { NextRequest, NextResponse } from "next/server";
import { localDateSchema, normalizeSlug, sportTypeSchema } from "@/lib/validations";
import { getClubAvailabilityBySlug } from "@/modules/bookings/availability.service";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  const { slug } = await context.params;
  const safeSlug = normalizeSlug(slug);
  if (safeSlug.length < 3) {
    return NextResponse.json(
      { error: "invalid_slug", message: "Identificador de club inválido." },
      { status: 400 },
    );
  }

  const rawDate = request.nextUrl.searchParams.get("date");
  const parsedDate = localDateSchema.safeParse(rawDate);
  if (!parsedDate.success) {
    return NextResponse.json(
      {
        error: "invalid_date",
        message: parsedDate.error.issues[0]?.message ?? "Indicá ?date=YYYY-MM-DD.",
      },
      { status: 400 },
    );
  }

  const rawSport = request.nextUrl.searchParams.get("sport");
  const parsedSport = rawSport ? sportTypeSchema.safeParse(rawSport.toUpperCase()) : null;
  if (parsedSport && !parsedSport.success) {
    return NextResponse.json(
      { error: "invalid_sport", message: "Disciplina deportiva inválida." },
      { status: 400 },
    );
  }

  const rawDuration = request.nextUrl.searchParams.get("duration");
  let durationMinutes: number | undefined;
  if (rawDuration) {
    const parsedNum = Number(rawDuration);
    if (!Number.isInteger(parsedNum) || parsedNum < 30 || parsedNum > 240) {
      return NextResponse.json(
        { error: "invalid_duration", message: "Duración inválida (30 a 240 minutos)." },
        { status: 400 },
      );
    }
    durationMinutes = parsedNum;
  }

  try {
    const result = await getClubAvailabilityBySlug({
      slug: safeSlug,
      localDate: parsedDate.data,
      sportType: parsedSport?.data,
      durationMinutes,
    });

    if (!result) {
      return NextResponse.json(
        { error: "club_not_found", message: "Complejo deportivo no encontrado." },
        { status: 404 },
      );
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("[API GET /api/public/clubs/[slug]/availability] Error:", error);
    return NextResponse.json(
      { error: "internal_error", message: "No se pudo calcular la disponibilidad." },
      { status: 500 },
    );
  }
}
