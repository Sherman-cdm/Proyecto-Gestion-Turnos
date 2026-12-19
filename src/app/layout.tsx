/**
 * Root Layout de Next.js App Router (`src/app/layout.tsx`).
 *
 * Responsabilidad:
 *   Definir metadatos globales, tipografías (`Inter` + `Plus Jakarta Sans`),
 *   hoja global de Tailwind CSS v4 (`globals.css`), proveedor de tema y toast.
 *   No contiene consultas directas a base de datos ni reglas de dominio.
 */

import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { ThemeProvider, Toaster } from "@/components/ui";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: "TurnosPro | SaaS Multi-Tenant de Gestión de Turnos para Pádel y Fútbol",
  description:
    "Plataforma multi-tenant para complejos deportivos con portal /reservar/[slug], cobro de señas online, bloqueo anti-doble reserva y canchas combinables Fútbol 8 ↔ 2× Fútbol 5.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="es"
      className={`${inter.variable} ${plusJakarta.variable} scroll-smooth`}
      suppressHydrationWarning
    >
      <body>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster richColors position="top-right" />
        </ThemeProvider>
      </body>
    </html>
  );
}
