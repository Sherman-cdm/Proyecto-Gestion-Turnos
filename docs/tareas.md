# Backlog Operativo MVP (`tareas.md`)

> Sincronizado con el tablero Scrum de Jira [`PGT`](https://mauri0027.atlassian.net/jira/software/projects/PGT/boards/2) y [plan_implementacion.md](./plan_implementacion.md).

| Tarea / Ticket | Objetivo | Dependencias | Criterio Observable de Finalización (DoD) | Estado |
| :--- | :--- | :--- | :--- | :---: |
| **`PGT-2` / `PGT-13`** | Setup base Next.js 15, Tailwind v4, `shadcn/ui`, ESLint 9 y Prettier | — | `format:check`, `lint`, `typecheck` y `build` en verde | ✅ Listo |
| **`PGT-14`** | Pipeline CI en GitHub Actions | `PGT-13` | Workflow `ci.yml` en verde en GitHub Actions (`develop`) | ✅ Listo |
| **`PGT-19`** | Utilidades UTC/zona horaria, Zod compartidos y Vitest | `PGT-13` | 17/17 tests en `timezone.test.ts` y `validations.test.ts` en verde | ✅ Listo |
| **`PGT-49` (Prioritaria)** | Armado de MVP Funcional y Landing Page Comercial de Alto Impacto Estético | `PGT-13`, `PGT-19` | Home `/`, `/deportes/padel`, `/deportes/futbol`, `/checkout`, `/reservar/[slug]` y `/(dashboard)/agenda` navegables, estéticos y verificados en Desktop (1440px) y Mobile (390px) con `build` y `CI` en verde | ✅ Listo |
| **`PGT-28` / `PGT-29`** | Tests unitarios completos para `PadelStrategy` y `FutbolStrategy` (F8↔2×F5) | `PGT-19` | Suite Vitest cubriendo tarifas nocturnas, 90m, paletas, seña obligatoria y bloqueo bidireccional F8↔F5 en verde | ✅ Listo |
| **`PGT-21`..`PGT-24`** | Landing comercial, `PricingCards`, `FeatureComparison`, `/deportes/padel` y `/deportes/futbol` | `PGT-13` | Todas las rutas marketing renderizan con precios desde `plans.catalog.ts` y CTAs funcionales a `/checkout` | ✅ Listo |
| **`PGT-50` (Prioritaria)** | Upgrade visual premium del archivo Figma (Web 1440px + Mobile 390px) | Cuota Figma Starter / Pro | Archivo `LBQnbAHzu1Hkr1Y2CyUbAG` actualizado con la estética V2 de alto impacto y capturas en `docs/design/` | ⏸️ Bloqueada por cuota Figma Starter |
| **`PGT-15` / `PGT-16`** | PostgreSQL real (Neon/Supabase/Docker), migración Prisma, seed e índice `UNIQUE` parcial + `getTenantDb` | Credenciales DB en `.env.local` | Migración SQL (`booking_active_slot_unique_idx` + `CHECKs`), `002_btree_gist`, `src/lib/db.ts`, `prisma/seed.ts` y `docker-compose.yml` listos; falta ejecutar `db:migrate:deploy` + `db:seed` contra una instancia PostgreSQL viva | 🔄 Código listo · falta conexión DB viva |
| **`PGT-17` / `PGT-18`** | Autenticación multi-tenant y middleware `organizationId` | `PGT-15`, `PGT-16` | Login/registro real + HTTP 403/404 ante acceso cross-tenant | ⏳ Pendiente |
| **`PGT-26` / `PGT-27`** | Mercado Pago / Stripe real + webhook idempotente `/api/webhooks/billing` | `PGT-15`, `PGT-17` | Firma HMAC verificada + `ProcessedWebhookEvent` evita duplicados | ⏳ Pendiente |
| **`PGT-47` / `PGT-48`** | Pruebas de concurrencia (25 requests simultáneas) y deploy en Vercel | `PGT-36`, `PGT-37`, `PGT-41` | 0 dobles reservas + app en HTTPS en Vercel con cron activo cada 1 min | ⏳ Pendiente |
