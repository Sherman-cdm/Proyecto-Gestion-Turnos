import type { ReactNode } from "react";
import { Footer, Navbar } from "@/components/marketing";

/**
 * Layout Comercial Público (`src/app/(marketing)/layout.tsx`).
 * Aplica Navbar sticky glassmorphic y Footer a todas las rutas de venta.
 */
export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
