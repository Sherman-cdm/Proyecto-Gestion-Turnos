import Link from "next/link";
import { CalendarCheck2 } from "lucide-react";
import { Button, Input, Label } from "@/components/ui";

/**
 * Pantalla de Acceso para Administradores (`src/app/(auth)/login/page.tsx`).
 * Tickets: PGT-17, PGT-49
 */
export default function LoginPage() {
  return (
    <div className="bg-stadium-radial flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6 rounded-3xl border border-white/15 bg-slate-950/90 p-8 text-white shadow-2xl backdrop-blur-xl">
        <div className="flex flex-col items-center text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 shadow-lg shadow-emerald-500/25">
            <CalendarCheck2 className="size-6 stroke-[2.4]" />
          </span>
          <h1 className="font-display mt-4 text-2xl font-extrabold">Panel de Complejos</h1>
          <p className="mt-1 text-xs text-slate-400">
            Ingresá para administrar tu agenda, canchas y caja diaria.
          </p>
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-slate-300">
              Email del administrador
            </Label>
            <Input
              id="email"
              type="email"
              defaultValue="admin@clubpadelnorte.com"
              className="border-white/15 bg-white/5 text-white"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-slate-300">
              Contraseña
            </Label>
            <Input
              id="password"
              type="password"
              defaultValue="••••••••••••"
              className="border-white/15 bg-white/5 text-white"
            />
          </div>
          <Button
            asChild
            size="lg"
            className="w-full bg-gradient-to-r from-emerald-400 to-teal-400 font-bold text-slate-950"
          >
            <Link href="/agenda">Ingresar al Dashboard Demo</Link>
          </Button>
          <p className="text-center text-xs text-slate-400">
            ¿Todavía no tenés cuenta?{" "}
            <Link href="/checkout" className="font-semibold text-emerald-400 hover:underline">
              Activá tu complejo gratis
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
