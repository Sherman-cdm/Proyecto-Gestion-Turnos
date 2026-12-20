/**
 * Vista Pública de Reserva para Jugadores (`src/app/reservar/[slug]/page.tsx`).
 * Tickets: PGT-9, PGT-38, PGT-39, PGT-40, PGT-49
 */

import { notFound } from "next/navigation";
import { PublicBookingFlow } from "@/components/booking";
import { normalizeSlug } from "@/lib/validations";
import { formatClubTitleFromSlug } from "@/modules/demo/mvp-demo.service";

interface PublicBookingPageProps {
  params: Promise<{ slug: string }>;
}

export default async function PublicBookingPage({ params }: PublicBookingPageProps) {
  const { slug } = await params;
  const safeSlug = normalizeSlug(slug);
  if (safeSlug.length < 3) {
    notFound();
  }

  const clubName = formatClubTitleFromSlug(safeSlug);

  return <PublicBookingFlow clubSlug={safeSlug} clubName={clubName} />;
}
