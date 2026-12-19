/**
 * Vista Pública de Reserva para Jugadores (`src/app/reservar/[slug]/page.tsx`).
 * Tickets: PGT-9, PGT-38, PGT-39, PGT-40, PGT-49
 */

import { PublicBookingFlow } from "@/components/booking";
import { formatClubTitleFromSlug } from "@/modules/demo/mvp-demo.service";

interface PublicBookingPageProps {
  params: Promise<{ slug: string }>;
}

export default async function PublicBookingPage({ params }: PublicBookingPageProps) {
  const { slug } = await params;
  const clubName = formatClubTitleFromSlug(slug);

  return <PublicBookingFlow clubSlug={slug} clubName={clubName} />;
}
