# AGENTS.md — Gobernanza Obligatoria de Arquitectura e IA

> **Documento Maestro Obligatorio** para todo agente o asistente de IA (Antigravity, GitHub Copilot, Claude, Cursor, Codex, etc.) y para cualquier colaborador humano que trabaje en **Proyecto-Gestion-Turnos**.
>
> Este documento se mantiene sincronizado en:
> - `AGENTS.md` (fuente de verdad en raíz)
> - `.agent/rules/project-architecture.md` (reglas nativas Antigravity)
> - `CLAUDE.md` (agentes Claude)
> - `.github/copilot-instructions.md` (GitHub Copilot)

---

## 1. Identidad y Contexto del Proyecto

- **Proyecto:** **Proyecto-Gestion-Turnos**
- **Modelo de Negocio:** SaaS **multi-tenant** de gestión de turnos deportivos con Landing Page comercial orientada a conversión y venta de planes específicos por disciplina (**Pádel**, **Fútbol** y futuras disciplinas). Cada complejo deportivo (`Organization`) opera aislado con su panel privado `(dashboard)` y su página pública de reservas `/reservar/[slug]`.
- **Tablero Scrum de Jira (`PGT`):** https://mauri0027.atlassian.net/jira/software/projects/PGT/boards/2
- **Backlog de Jira (`PGT`):** https://mauri0027.atlassian.net/jira/software/c/projects/PGT/boards/2/backlog?epics=visible
- **Repositorio GitHub:** https://github.com/Sherman-cdm/Proyecto-Gestion-Turnos
- **Diseño UI/UX en Figma (Web & Mobile):** https://www.figma.com/design/LBQnbAHzu1Hkr1Y2CyUbAG (capturas en `docs/design/`)
- **Stack Tecnológico:** Next.js (App Router), TypeScript estricto, Tailwind CSS, shadcn/ui, PostgreSQL (Supabase/Neon), Prisma ORM, Zod, Mercado Pago / Stripe, Resend y WhatsApp Cloud API.

---

## 2. Reglas Estrictas de Arquitectura (Innegociables)

Toda generación, modificación o refactorización de código DEBE cumplir las siguientes reglas sin excepciones:

1. **Separación estricta de capas (Core desacoplado):**
   - **PROHIBIDO** escribir lógica de negocio, cálculos de tarifas/señas, validaciones deportivas o consultas directas a la base de datos dentro de `src/app/` o `src/components/`.
   - Las rutas de `src/app/` y los Route Handlers de `src/app/api/` actúan únicamente como adaptadores HTTP / presentación que delegan en `src/modules/`.
   - Toda regla particular de un deporte DEBE vivir en `src/modules/sports/` implementando la interfaz `SportStrategy` (`src/modules/sports/sport.interface.ts`), por ejemplo `padel.rules.ts` y `futbol.rules.ts`, y registrarse en `src/modules/sports/index.ts`. Nunca escribir ramas `if (sport === "...")` en el calendario o la UI.

2. **Aislamiento Multi-Tenant Obligatorio (`organizationId`):**
   - **Todo acceso a base de datos** (lectura, creación, actualización o borrado) DEBE filtrar obligatoriamente por `organizationId` y validar la pertenencia del usuario/tenant al recurso solicitado.
   - Nunca aceptar un `organizationId` sin verificación de sesión/propiedad en rutas privadas `(dashboard)` ni confiar en IDs cruzados entre tenants.

3. **Estandarización Temporal en UTC:**
   - **Todas las fechas y horas se persisten estrictamente en UTC** en PostgreSQL (`startTimeUtc`, `endTimeUtc`, `expiresAt`, `createdAt`).
   - La conversión a zona horaria local (`America/Argentina/Buenos_Aires` por defecto o `Organization.timezone` configurada por el club) se realiza únicamente en capa de presentación o al evaluar franjas horarias locales (ej. horario nocturno) usando `src/lib/timezone.ts`.

4. **Validación de Entrada y Recálculo en Servidor:**
   - **Todo endpoint de escritura** (Route Handlers, Server Actions y Webhooks) DEBE validar estrictamente su entrada con **Zod**.
   - **Nunca confiar en montos provenientes del cliente**: precios de planes SaaS, tarifas por hora, suplementos de iluminación, alquiler de equipamiento y porcentajes de seña SIEMPRE se recalculan desde el servidor en `src/modules/sports/` y `src/modules/billing/`.
   - Todo webhook de pagos DEBE verificar firma criptográfica y garantizar **idempotencia** (`ProcessedWebhookEvent`).

5. **Seguridad y Secretos:**
   - Prohibido hardcodear tokens, claves de API o cadenas de conexión. Utilizar exclusivamente variables de entorno documentadas en `.env.example`.

---

## 3. Flujos Críticos Documentados

### 3.1 Flujo de Negocio (End-to-End)

```text
Landing Comercial (marketing) [/ , /deportes/padel , /deportes/futbol]
   └─► Checkout SaaS (/checkout) [Mercado Pago / Stripe]
          └─► Webhook idempotente (/api/webhooks/billing)
                 └─► Crea Organization + Subscription + precarga SportRule + URL /reservar/[slug]
                        └─► Club configura canchas y tarifas en (dashboard)/canchas
                               └─► Jugador reserva y paga seña en /reservar/[slug]
                                      └─► Webhook confirma pago → Turno CONFIRMED/DEPOSIT_PAID + Notificación (Email/WhatsApp)
```

### 3.2 Flujo Técnico Anti-Doble Reserva (Concurrencia)

1. Al iniciar una reserva, `src/modules/bookings/` resuelve las canchas afectadas vía `SportStrategy.getAffectedCourtIds()` (por ejemplo, reservar Fútbol 8 bloquea atómicamente sus 2 canchas hijas de Fútbol 5).
2. Se inserta el registro en estado **`PENDING_PAYMENT`** con **`expiresAt = now() + 10 min` (UTC)**.
3. PostgreSQL aplica una **restricción `UNIQUE` parcial** sobre `("courtId", "startTimeUtc")` para estados activos (`PENDING_PAYMENT`, `DEPOSIT_PAID`, `CONFIRMED`), rechazando cualquier colisión concurrente de forma atómica.
4. Si el jugador completa el pago dentro de los 10 minutos, el webhook verificado actualiza la reserva a `DEPOSIT_PAID` / `CONFIRMED`.
5. Si el pago no se completa a tiempo, el **Cron Job** `/api/cron/release-expired` (ejecutado cada **1 minuto**) actualiza las reservas `PENDING_PAYMENT` con `expiresAt < now()` a estado **`EXPIRED`**, liberando el horario automáticamente.

---

## 4. Convención Git + Jira (`PGT`)

- **Ramas base:**
  - `main`: rama de producción protegida (solo recibe merges validados desde `develop` o hotfixes aprobados).
  - `develop`: rama principal de integración continua.
- **Nomenclatura de ramas de trabajo** (siempre creadas a partir de `develop`):
  - Nuevas funcionalidades: `feat/PGT-<numero>-descripcion-corta`
  - Correcciones de errores: `fix/PGT-<numero>-descripcion-corta`
- **Nomenclatura de commits (Conventional Commits + Jira Key):**
  - `feat(modulo): descripción clara [PGT-<numero>]`
  - `fix(modulo): descripción clara [PGT-<numero>]`
  - `chore(modulo): descripción clara [PGT-<numero>]`
- **Etiquetas de dificultad en Jira (`PGT`):**
  - 🟢 `nivel-facil` (VERDE): configuración básica, maquetado estático, CRUD simples.
  - 🟡 `nivel-intermedio` (AMARILLO): lógica por deporte, validaciones, multi-tenancy, dashboards.
  - 🔴 `nivel-dificil` (ROJO): control de concurrencia anti-doble reserva, webhooks idempotentes, cron jobs.

---

## 5. Protocolo de Observabilidad de IA (Obligatorio)

**Regla obligatoria para toda IA que opere en este repositorio:**

Antes de dar por finalizada cualquier tarea que genere, modifique, refactorice o elimine código o configuración en este repositorio, la IA **DEBE añadir una nueva fila** en [`AI_OBSERVABILITY_LOG.md`](./AI_OBSERVABILITY_LOG.md) indicando obligatoriamente:

1. **ID de Entrada** correlativo (`#001`, `#002`, ...).
2. **Fecha y Hora** (incluyendo zona horaria / UTC).
3. **Agente / Modelo utilizado** (ej. Antigravity, GitHub Copilot, Claude, Cursor).
4. **Ticket de Jira (`PGT-X`)** asociado.
5. **Archivos modificados / creados / eliminados**.
6. **Resumen de decisiones técnicas** tomadas y su alineación con las reglas de arquitectura.
7. **Verificación realizada** (typecheck, lint, tests de concurrencia, revisión manual, etc.).

Ningún Pull Request asistido por IA debe aprobarse si omite su registro en `AI_OBSERVABILITY_LOG.md`.
