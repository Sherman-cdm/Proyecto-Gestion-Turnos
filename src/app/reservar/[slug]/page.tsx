/**
 * Vista Pública de Reserva para Jugadores (`src/app/reservar/[slug]/page.tsx`).
 *
 * Responsabilidad (PGT-9):
 *   Ofrecer una experiencia mobile-first para que jugadores seleccionen deporte,
 *   cancha y horario en un club identificado por `slug`, y abonen la seña online.
 *
 * Regla arquitectónica:
 *   Componer `SelectorCancha`, `GrillaHoraria` y `ResumenTurno` desde
 *   `src/components/booking/`. Consultar disponibilidad únicamente a través de
 *   `src/modules/bookings/`.
 */

interface PublicBookingPageProps {
  params: Promise<{ slug: string }>;
}

export default async function PublicBookingPage({
  params,
}: PublicBookingPageProps) {
  const { slug } = await params;

  return (
    <main>
      <h1>Reservar Turno — {slug}</h1>
      <p>Scaffolding inicial (PGT-9). Pendiente de implementación.</p>
    </main>
  );
}
