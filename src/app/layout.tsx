/**
 * Root Layout de Next.js App Router (`src/app/layout.tsx`).
 *
 * Responsabilidad:
 *   Definir metadatos globales, estructura HTML raíz y proveedores de tema/UI.
 *   No debe contener consultas directas a base de datos ni reglas de dominio.
 */

import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Proyecto Gestión de Turnos | SaaS Multi-Tenant para Complejos Deportivos",
  description:
    "Plataforma multi-tenant de gestión de turnos deportivos para complejos de Pádel, Fútbol y más disciplinas.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
