# Proyecto-Gestion-Turnos

**SaaS multi-tenant de gestión de turnos deportivos** (Pádel, Fútbol y futuras disciplinas) con Landing Page comercial orientada a conversión por disciplina, onboarding automático de complejos deportivos y motor transaccional anti-doble reserva.

[![Jira Scrum Board](https://img.shields.io/badge/Jira%20Board-PGT%20Proyecto%20Gesti%C3%B3n%20de%20Turnos-0052CC?style=for-the-badge&logo=jira&logoColor=white)](https://mauri0027.atlassian.net/jira/software/projects/PGT/boards/2)
[![Jira Backlog](https://img.shields.io/badge/Jira%20Backlog-PGT--1%20a%20PGT--12-2684FF?style=for-the-badge&logo=jira&logoColor=white)](https://mauri0027.atlassian.net/jira/software/c/projects/PGT/boards/2/backlog?epics=visible)
[![AI Governance](https://img.shields.io/badge/AI%20Governance-AGENTS.md-111827?style=for-the-badge)](./AGENTS.md)
[![AI Observability](https://img.shields.io/badge/Audit%20Log-AI__OBSERVABILITY__LOG.md-059669?style=for-the-badge)](./AI_OBSERVABILITY_LOG.md)

---

## Gestión en Jira (`PGT`) y Leyenda de Dificultad

- **Tablero Scrum (Sprints Activos):** https://mauri0027.atlassian.net/jira/software/projects/PGT/boards/2
- **Backlog Numerado (`PGT-1` a `PGT-12`):** https://mauri0027.atlassian.net/jira/software/c/projects/PGT/boards/2/backlog?epics=visible

### Leyenda de Etiquetas de Dificultad (con Color en Jira)

| Color | Etiqueta | Prioridad | Alcance |
| :---: | :--- | :--- | :--- |
| 🟢 **VERDE** | `nivel-facil` | Low | Configuración básica, maquetado estático, CRUD simples y notificaciones base. |
| 🟡 **AMARILLO** | `nivel-intermedio` | Medium | Lógica de negocio por deporte (`Strategy Pattern`), validaciones, multi-tenancy y dashboards. |
| 🔴 **ROJO** | `nivel-dificil` | Highest | Control de concurrencia anti-doble reserva, webhooks idempotentes de pagos y cron jobs de liberación. |

### Resumen del Backlog Numerado

| Ticket | Tipo | Título | Etiqueta |
| :--- | :--- | :--- | :--- |
| **PGT-1** | Épica | Arquitectura Base, Multi-tenancy y Modelado de Datos | 🟡 `nivel-intermedio` |
| **PGT-2** | Tarea | Setup de Entorno, Linter, Variables y CI Básico | 🟢 `nivel-facil` |
| **PGT-3** | Épica | Landing Page Comercial y Venta de Planes por Deporte | 🟢 `nivel-facil` |
| **PGT-4** | Historia | Checkout de Suscripciones SaaS y Onboarding Automático | 🔴 `nivel-dificil` |
| **PGT-5** | Épica | Motor de Reglas por Deporte (Strategy Pattern) | 🟡 `nivel-intermedio` |
| **PGT-6** | Historia | Panel Administrativo de Canchas y Tarifas Horarias | 🟡 `nivel-intermedio` |
| **PGT-7** | Épica | Motor de Reservas y Bloqueo Anti-Doble Reserva | 🔴 `nivel-dificil` |
| **PGT-8** | Tarea | Cron Job de Liberación de Turnos Impagos | 🔴 `nivel-dificil` |
| **PGT-9** | Historia | Vista Pública de Reserva para Jugadores y Cobro de Seña | 🟡 `nivel-intermedio` |
| **PGT-10** | Historia | Agenda Diaria Interactiva para el Administrador | 🟡 `nivel-intermedio` |
| **PGT-11** | Tarea | Notificaciones Automáticas (Email y WhatsApp) | 🟢 `nivel-facil` |
| **PGT-12** | Tarea | Pruebas de Concurrencia, Auditoría de Seguridad y Deploy | 🔴 `nivel-dificil` |

---

## Stack Tecnológico

| Capa | Tecnología | Rol en la Arquitectura |
| :--- | :--- | :--- |
| **Framework Web** | Next.js (App Router) | Rutas públicas `(marketing)`, portal `/reservar/[slug]`, panel `(dashboard)` y API Route Handlers |
| **Lenguaje** | TypeScript (estricto) | Tipado fuerte de dominio, contratos `SportStrategy` y prevención de errores en compilación |
| **UI & Estilos** | Tailwind CSS + shadcn/ui | Componentes accesibles y diseño mobile-first orientado a conversión |
| **Base de Datos** | PostgreSQL (Supabase / Neon) | Persistencia multi-tenant en UTC e índice `UNIQUE` parcial anti-doble reserva |
| **ORM** | Prisma ORM | Esquema declarativo (`Organization`, `Court`, `SportRule`, `Booking`, `Subscription`) y migraciones |
| **Validación** | Zod | Validación estricta de payloads en todos los endpoints de escritura y webhooks |
| **Pagos** | Mercado Pago / Stripe | Suscripciones recurrentes SaaS y cobro de señas online con webhooks idempotentes |
| **Notificaciones** | Resend + WhatsApp Cloud API | Comprobantes de turno confirmado y recordatorios automáticos pre-partido |
| **Despliegue & Cron** | Vercel | Hosting serverless y ejecución periódica de `/api/cron/release-expired` |

---

## Flujos Críticos de Arquitectura

### Flujo de Negocio (SaaS Multi-Tenant)

```mermaid
flowchart LR
    A["Landing Comercial (marketing)"] --> B["Checkout SaaS (/checkout)"]
    B --> C["Webhook Idempotente (/api/webhooks/billing)"]
    C --> D["Crea Organization + SportRules + /reservar/slug"]
    D --> E["Admin configura canchas en (dashboard)/canchas"]
    E --> F["Jugador elige turno y paga seña en /reservar/slug"]
    F --> G["Webhook confirma pago + Email/WhatsApp"]
```

### Flujo Técnico Anti-Doble Reserva

```mermaid
sequenceDiagram
    participant J as Jugador (/reservar/[slug])
    participant B as BookingService (src/modules/bookings)
    participant S as SportStrategy (src/modules/sports)
    participant DB as PostgreSQL (UNIQUE parcial)
    participant P as Pasarela (MP / Stripe)
    participant C as Cron (/api/cron/release-expired)

    J->>B: Solicita reservar cancha + horario (Zod validado)
    B->>S: getAffectedCourtIds() + calculatePricing() en servidor
    B->>DB: INSERT status=PENDING_PAYMENT, expiresAt=now()+10m (UTC)
    Note over DB: Índice UNIQUE parcial bloquea colisiones concurrentes
    DB-->>B: Reserva retenida 10 min
    B-->>J: Redirige a checkout de seña
    alt Pago confirmado dentro de 10 min
        P->>B: Webhook firmado e idempotente
        B->>DB: UPDATE status=DEPOSIT_PAID / CONFIRMED
    else Pago no completado en 10 min
        C->>DB: UPDATE status=EXPIRED WHERE status=PENDING_PAYMENT AND expiresAt < now()
    end
```

---

## Estructura de Carpetas Modulares

```text
Proyecto-Gestion-Turnos/
├── .agent/
│   └── rules/
│       └── project-architecture.md   # Reglas nativas para agentes Antigravity
├── .github/
│   └── copilot-instructions.md       # Instrucciones espejo para GitHub Copilot
├── prisma/
│   └── schema.prisma                 # Modelos: Organization, Court, SportRule, Booking, Subscription
├── src/
│   ├── app/
│   │   ├── (marketing)/              # Rutas públicas de venta (Landing Page)
│   │   │   ├── page.tsx              # Home: propuesta de valor y comparativa general
│   │   │   ├── deportes/
│   │   │   │   ├── padel/page.tsx    # Landing específica: gestor de pádel
│   │   │   │   └── futbol/page.tsx   # Landing específica: gestor de fútbol
│   │   │   └── checkout/page.tsx     # Contratación del plan SaaS
│   │   ├── (auth)/                   # Login, registro y recuperación de clave
│   │   ├── (dashboard)/              # Panel privado del dueño del complejo
│   │   │   ├── agenda/page.tsx       # Grilla horaria interactiva
│   │   │   ├── canchas/page.tsx      # Configuración de superficies y reglas
│   │   │   └── finanzas/page.tsx     # Caja diaria, señas y reportes
│   │   ├── reservar/[slug]/          # Página pública donde reservan los jugadores
│   │   └── api/
│   │       ├── webhooks/             # Escucha pagos confirmados (MP / Stripe)
│   │       └── cron/                 # Libera reservas pendientes expiradas
│   ├── components/
│   │   ├── ui/                       # Componentes base (shadcn/ui)
│   │   ├── marketing/                # PricingCards, FeatureComparison, Hero
│   │   └── booking/                  # GrillaHoraria, SelectorCancha, ResumenTurno
│   ├── modules/                      # Lógica de negocio desacoplada (Core)
│   │   ├── sports/                   # Particularidades por deporte (Strategy Pattern)
│   │   │   ├── sport.interface.ts    # Contrato base para cualquier deporte
│   │   │   ├── padel.rules.ts        # Turnos 60/90 min, iluminación, alquiler paletas, blindex
│   │   │   └── futbol.rules.ts       # Canchas combinables (dos de 5 = una de 8), seña obligatoria
│   │   ├── bookings/                 # Validación de disponibilidad, bloqueo temporal y concurrencia
│   │   └── billing/                  # Gestión de suscripciones SaaS y señas de jugadores
│   ├── lib/                          # Clientes de DB, SDK de pagos, utilidades UTC/timezone
│   └── types/                        # Interfaces y tipos globales de TypeScript
├── AGENTS.md                         # Documentación maestra obligatoria para cualquier IA
├── CLAUDE.md                         # Referencia obligatoria para agentes Claude
├── AI_OBSERVABILITY_LOG.md           # Registro auditable de acciones ejecutadas por IAs
├── .env.example                      # Plantilla de variables de entorno (sin secretos)
├── README.md                         # Documentación principal con link directo a Jira
└── package.json
```

---

## Gobernanza para Colaboradores y Agentes de IA

Antes de escribir código, abrir una rama o crear un Pull Request, **todo desarrollador y todo asistente de IA** (Antigravity, GitHub Copilot, Claude, Cursor, etc.) debe cumplir dos requisitos obligatorios:

1. **Leer y acatar [`AGENTS.md`](./AGENTS.md)** (sincronizado automáticamente en [`.agent/rules/project-architecture.md`](./.agent/rules/project-architecture.md), [`CLAUDE.md`](./CLAUDE.md) y [`.github/copilot-instructions.md`](./.github/copilot-instructions.md)):
   - Mantener toda lógica de negocio y consultas a DB dentro de `src/modules/`.
   - Filtrar cada consulta por `organizationId`, persistir fechas en UTC y validar/recalcular montos en servidor con Zod.
   - Trabajar en ramas `feat/PGT-<numero>-descripcion` o `fix/PGT-<numero>-descripcion` partiendo siempre desde `develop`, con commits `feat(modulo): descripción [PGT-<numero>]`.
2. **Registrar cada sesión asistida por IA en [`AI_OBSERVABILITY_LOG.md`](./AI_OBSERVABILITY_LOG.md)** detallando fecha/hora, agente/modelo, ticket `PGT-X`, archivos modificados, decisiones técnicas y verificación realizada.

---

## Primeros Pasos Locales

```bash
# 1. Clonar repositorio y posicionarse en la rama de integración
git clone https://github.com/Sherman-cdm/Proyecto-Gestion-Turnos.git
cd Proyecto-Gestion-Turnos
git checkout develop

# 2. Configurar variables de entorno (sin subir secretos al repo)
cp .env.example .env.local

# 3. Instalar dependencias y generar cliente de Prisma
npm install
npm run db:generate
```
