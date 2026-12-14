/**
 * Root Layout de Next.js App Router (`src/app/layout.tsx`).
 *
 * Responsabilidad:
 *   Definir metadatos globales, tipografía base (`Inter`), hoja global de
 *   Tailwind CSS v4 (`globals.css`), proveedor de tema y notificaciones toast.
 *   No debe contener consultas directas a base de datos ni reglas de dominio.
 */

import type { Metadata } from "next";
import { Inter } from "next/font/google";
import type { ReactNode } from "react";
import { ThemeProvider, Toaster } from "@/components/ui";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Proyecto Gestión de Turnos | SaaS Multi-Tenant para Complejos Deportivos",
  description:
    "Plataforma multi-tenant de gestión de turnos deportivos para complejos de Pádel, Fútbol y más disciplinas.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={inter.variable} suppressHydrationWarning>
      <body>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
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
