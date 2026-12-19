# Diseño UI/UX — Proyecto-Gestion-Turnos (Figma)

- **Archivo Figma Oficial:** https://www.figma.com/design/LBQnbAHzu1Hkr1Y2CyUbAG
- **Página 1 — Design System & Components:** https://www.figma.com/design/LBQnbAHzu1Hkr1Y2CyUbAG?node-id=0-1
- **Página 2 — Web Desktop (1440px):** https://www.figma.com/design/LBQnbAHzu1Hkr1Y2CyUbAG?node-id=2-2
- **Página 3 — Mobile App / Celular (390px):** https://www.figma.com/design/LBQnbAHzu1Hkr1Y2CyUbAG?node-id=2-3

> Todos los tokens de color en Figma (`TurnosPro Tokens`) están sincronizados con `src/app/globals.css` (Tailwind CSS v4 + `shadcn/ui`) y utilizan la tipografía oficial `Inter` cargada en `src/app/layout.tsx`.

---

## 1. Estética V2 en Vivo — Hero Landing Comercial (`PGT-49`)

Captura real renderizada de la aplicación Next.js (estadio nocturno, iluminación LED, plano SVG interactivo de Pádel/Fútbol y tarjeta flotante Mercado Pago):

![MVP V2 Landing Hero](./v2-web-landing-hero.png)

---

## 2. Design System & Tokens (Figma Base)

![Design System TurnosPro](./00-design-system.png)

---

## 2. Vistas Web Desktop (1440px)

### 2.1 Landing Comercial (`/`) — `PGT-3`, `PGT-21`, `PGT-22`
![Web Landing Comercial](./web-01-landing-comercial.png)

### 2.2 Portal Público de Reserva (`/reservar/[slug]`) — `PGT-9`, `PGT-38`..`PGT-40`
![Web Portal de Reserva](./web-02-portal-reservar.png)

### 2.3 Dashboard Administrativo — Agenda Diaria (`/(dashboard)/agenda`) — `PGT-10`, `PGT-42`, `PGT-43`
Incluye visualización de la regla de canchas combinables **Fútbol 8 (Padre) ↔ 2× Fútbol 5 (Hijas)** y bloqueo temporal `PENDING_PAYMENT` (+10 min).

![Web Dashboard Agenda](./web-03-dashboard-agenda.png)

---

## 3. Vistas Mobile / Celular (390px)

| Landing Comercial (`/`) | Portal Reserva — Grilla Horaria | Resumen y Pago de Seña | Dashboard Agenda Móvil |
| :---: | :---: | :---: | :---: |
| ![Mobile Landing](./mobile-01-landing.png) | ![Mobile Grilla](./mobile-02-reservar-grilla.png) | ![Mobile Checkout](./mobile-03-reservar-checkout.png) | ![Mobile Agenda](./mobile-04-dashboard-agenda.png) |

> **Nota:** Las 4 pantallas móviles en el [archivo vivo de Figma](https://www.figma.com/design/LBQnbAHzu1Hkr1Y2CyUbAG?node-id=2-3) ya incluyen el ajuste final de encabezados oscuros transparentes y espaciado en la tarjeta F8.
