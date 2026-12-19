# Plan de Implementación — MVP Funcional & Estética Premium (`Proyecto-Gestion-Turnos`)

> **Diagnóstico Andru.ia Solutions Architect (Hybrid Engine v2.0)** · Escenario: **Evolución**
> **Fecha:** 2026-12-19 · **Tablero Jira:** [`PGT`](https://mauri0027.atlassian.net/jira/software/projects/PGT/boards/2) · **Figma Base:** [LBQnbAHzu1Hkr1Y2CyUbAG](https://www.figma.com/design/LBQnbAHzu1Hkr1Y2CyUbAG)

---

## 1. Squad de Skills Verificadas (Registro Real del Entorno)

Se consultó el registro local de skills y se leyeron las guías pertinentes antes de asignarlas:

| Skill ID (Verificado) | Responsabilidad en el MVP |
| :--- | :--- |
| `andres` | Diagnóstico de evolución, priorización MVP y trazabilidad entre `plan_implementacion.md` y `tareas.md`. |
| `react-best-practices` | Rendimiento React 19 / Next.js 15 App Router: composición limpia Server/Client, minimización de re-renders, SVG optimizados y carga rápida. |
| `verification` | Verificación end-to-end en navegador real (Desktop 1440px y Mobile 390px), comprobación de consola, flujos interactivos y evidencia visual. |
| `figma-use` + `figma-generate-design` | Gestión de tokens y pantallas en Figma (actualmente bloqueado temporalmente por cuota MCP del plan Starter de Figma; se reactiva en `PGT-50`). |
| `deployments-cicd` | Preparación de CI/CD en GitHub Actions y posterior despliegue en Vercel (`PGT-48`). |

**Brechas declaradas (sin inventar IDs):** No hay skills dedicadas instaladas para **Prisma ORM** ni para el SDK de **Mercado Pago**; se cubren directamente mediante las guías oficiales y las invariantes arquitectónicas de `AGENTS.md`.

---

## 2. Separación de Observaciones Verificadas vs. Supuestos Pendientes

- **Observaciones verificadas hoy:** Next.js 15.5 + React 19 + TS estricto + Tailwind v4 + 11 primitivos `shadcn/ui`, ESLint 9 con guarda arquitectónica `no-restricted-imports`, GitHub Actions CI en verde (54s), `timezone.ts` y `validations.ts` con 17 tests Vitest pasando, y 48 tarjetas en Jira (`PGT-2`, `PGT-13`, `PGT-14`, `PGT-19` en `Listo`).
- **Supuestos y decisiones pendientes para producción real:**
  1. Proveedor PostgreSQL definitivo para `PGT-15` (Supabase, Neon o Docker local) — pendiente de credenciales del usuario.
  2. Proveedor de Auth productivo (`PGT-17`: Better Auth / Clerk / Auth.js) y credenciales sandbox de Mercado Pago (`PGT-26`).
  3. Renovación de cuota MCP del plan Figma Starter para aplicar el rediseño visual V2 directamente en el archivo `LBQnbAHzu1Hkr1Y2CyUbAG` (`PGT-50`).

---

## 3. Fases de Ejecución del MVP Funcional

### Fase M1 — Núcleo Comercial, Catálogo y Reglas Deportivas Verificadas (`PGT-49`, `PGT-21`..`PGT-24`, `PGT-28`, `PGT-29`)
- **Alcance:** Catálogo autoritativo de planes SaaS (`src/modules/billing/plans.catalog.ts`), motor interactivo MVP usando `PadelStrategy` y `FutbolStrategy` reales (`src/modules/demo/mvp-demo.service.ts`), y suite de tests unitarios para ambos deportes.
- **Archivos previstos:** `src/modules/billing/plans.catalog.ts`, `src/modules/demo/mvp-demo.service.ts`, `tests/unit/sports-strategies.test.ts`.
- **Comprobación concreta:** `npm run test` (todas las pruebas de timezone, Zod, Pádel y Fútbol en verde).

### Fase M2 — Landing Page de Alto Impacto Estético y Rutas Verticales (`PGT-49`, `PGT-21`..`PGT-25`)
- **Alcance:** Identidad visual de estadio nocturno + cristal/esmeralda (`Plus Jakarta Sans` + `Inter`), Hero con simulador interactivo en vivo, Bento Grid con diagramas SVG de canchas y anti-doble reserva, comparativa Pádel vs. Fútbol, precios con toggle Mensual/Anual (-20%), tabla comparativa, FAQ interactivo, landings `/deportes/padel` y `/deportes/futbol`, y checkout SaaS interactivo `/checkout` con validador de slug en tiempo real.
- **Archivos previstos:** `src/app/globals.css`, `src/app/layout.tsx`, `src/components/marketing/**`, `src/app/(marketing)/**`.
- **Comprobación concreta:** Inspección visual en navegador real (`localhost:3000`) a 1440px y 390px sin errores de consola ni desbordes horizontales.

### Fase M3 — Portal de Reservas Interactivo y Dashboard Admin MVP (`PGT-49`, `PGT-38`..`PGT-44`)
- **Alcance:** Portal público `/reservar/[slug]` mobile-first con selección de deporte/fecha/duración/cancha/horario, bloqueo en vivo **Fútbol 8 ↔ 2× Fútbol 5**, extras de paletas, temporizador de 10 min (`PENDING_PAYMENT`) y comprobante; más panel `(dashboard)` con sidebar multi-tenant, grilla de Agenda interactiva (alta manual WhatsApp y cambio de estados), Canchas y Finanzas.
- **Archivos previstos:** `src/components/booking/**`, `src/components/dashboard/**`, `src/app/reservar/[slug]/page.tsx`, `src/app/(dashboard)/**`.
- **Comprobación concreta:** Flujo interactivo completo verificado en navegador (crear reserva, verificar bloqueo F8→F5, comprobar `npm run lint`, `npm run typecheck`, `npm run build`).

### Fase M4 — Persistencia Real PostgreSQL, Auth, Pagos Reales y Upgrade Figma (`PGT-15`..`PGT-18`, `PGT-26`..`PGT-27`, `PGT-50`)
- **Alcance:** Conectar base PostgreSQL real, ejecutar migración con índice `UNIQUE` parcial, habilitar Auth y webhooks reales de Mercado Pago, y portar la estética V2 al archivo Figma `LBQnbAHzu1Hkr1Y2CyUbAG` apenas se libere el cupo Starter.
- **Comprobación concreta:** Pruebas de concurrencia `PGT-47` (0 dobles reservas en 25 requests simultáneas) y deploy productivo en Vercel (`PGT-48`).
