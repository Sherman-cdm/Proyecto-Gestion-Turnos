import type { ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";

/**
 * Layout Privado del Panel Administrativo (`src/app/(dashboard)/layout.tsx`).
 * Tickets: PGT-20, PGT-49
 */
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <DashboardShell>{children}</DashboardShell>;
}
