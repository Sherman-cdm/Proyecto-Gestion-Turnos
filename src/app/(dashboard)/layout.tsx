import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { getServerSession } from "@/modules/auth";

/**
 * Layout Privado del Panel Administrativo (`src/app/(dashboard)/layout.tsx`).
 * Doble defensa multi-tenant (`PGT-18`): además de `src/middleware.ts`, valida
 * la sesión firmada en el servidor antes de renderizar cualquier página privada.
 */
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  return <DashboardShell session={session}>{children}</DashboardShell>;
}
