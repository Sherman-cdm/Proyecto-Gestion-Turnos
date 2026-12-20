-- =============================================================================
-- Endurecimiento Opcional PostgreSQL: Exclusión de Solapamientos Parciales
-- Archivo: prisma/sql/002_btree_gist_overlap_exclusion.sql (PGT-16 / PGT-47)
-- =============================================================================
-- Compatible de forma nativa con Neon, Supabase y PostgreSQL 16 local.
-- Complementa al índice parcial `booking_active_slot_unique_idx` (ya aplicado
-- en la migración inicial) impidiendo a nivel de motor PostgreSQL que dos
-- reservas activas en la misma cancha se solapen aunque inicien a distinta hora
-- (ej. 18:00-19:30 y 19:00-20:00).
--
-- Aplicación manual una vez migrada la base:
--   npx prisma db execute --file prisma/sql/002_btree_gist_overlap_exclusion.sql
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS btree_gist;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'booking_no_active_time_overlap_excl'
  ) THEN
    ALTER TABLE "Booking"
      ADD CONSTRAINT "booking_no_active_time_overlap_excl"
      EXCLUDE USING gist (
        "courtId" WITH =,
        tsrange("startTimeUtc", "endTimeUtc", '[)') WITH &&
      )
      WHERE ("status" IN ('PENDING_PAYMENT', 'DEPOSIT_PAID', 'CONFIRMED'));
  END IF;
END $$;
