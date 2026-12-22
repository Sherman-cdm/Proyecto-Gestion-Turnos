"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarCheck2, Loader2, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button, Input, Label } from "@/components/ui";
import { sanitizePostLoginRedirect } from "@/modules/auth/session";

interface LoginFormProps {
  nextPath?: string;
}

export function LoginForm({ nextPath }: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("admin@clubpadelnorte.com");
  const [password, setPassword] = useState("TurnosPro2026!");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const safeNext = sanitizePostLoginRedirect(nextPath);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = (await response.json()) as {
        message?: string;
        tenant?: { organizationName?: string };
      };

      if (!response.ok) {
        const msg = data.message ?? "No se pudo iniciar sesión.";
        setErrorMsg(msg);
        toast.error(msg);
        return;
      }

      toast.success(`Bienvenido a ${data.tenant?.organizationName ?? "tu complejo"}.`);
      router.push(safeNext);
      router.refresh();
    } catch {
      const msg = "Error de conexión con el servidor de autenticación.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="bg-stadium-radial flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6 rounded-3xl border border-white/15 bg-slate-950/90 p-8 text-white shadow-2xl backdrop-blur-xl">
        <div className="flex flex-col items-center text-center">
          <Link
            href="/"
            className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 shadow-lg shadow-emerald-500/25"
          >
            <CalendarCheck2 className="size-6 stroke-[2.4]" />
          </Link>
          <h1 className="font-display mt-4 text-2xl font-extrabold">Panel de Complejos</h1>
          <p className="mt-1 text-xs text-slate-400">
            Ingresá con tu cuenta multi-tenant para gestionar agenda, canchas y caja diaria.
          </p>
        </div>

        {/* Selector rápido de cuenta demo para probar aislamiento multi-tenant */}
        <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-emerald-300">
            <ShieldCheck className="size-3.5" /> Acceso rápido multi-tenant (entorno local)
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setEmail("admin@clubpadelnorte.com");
                setPassword("TurnosPro2026!");
                setErrorMsg(null);
              }}
              className={`rounded-lg border px-2.5 py-1.5 text-left transition ${
                email === "admin@clubpadelnorte.com"
                  ? "border-emerald-400 bg-emerald-500/20 text-white"
                  : "border-white/10 bg-white/5 text-slate-300 hover:border-white/25"
              }`}
            >
              <div className="font-bold">Club Norte</div>
              <div className="text-[10px] text-slate-300">Pádel + F8/F5</div>
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail("admin@complejopadelsur.com");
                setPassword("TurnosPro2026!");
                setErrorMsg(null);
              }}
              className={`rounded-lg border px-2.5 py-1.5 text-left transition ${
                email === "admin@complejopadelsur.com"
                  ? "border-emerald-400 bg-emerald-500/20 text-white"
                  : "border-white/10 bg-white/5 text-slate-300 hover:border-white/25"
              }`}
            >
              <div className="font-bold">Complejo Sur</div>
              <div className="text-[10px] text-slate-300">Tenant B aislado</div>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-slate-300">
              Email del administrador
            </Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="border-white/15 bg-white/5 text-white"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-slate-300">
              Contraseña
            </Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="border-white/15 bg-white/5 text-white"
              minLength={8}
              required
            />
          </div>

          {errorMsg ? (
            <div className="rounded-xl border border-red-500/40 bg-red-500/15 px-3.5 py-2.5 text-xs font-medium text-red-200">
              {errorMsg}
            </div>
          ) : null}

          <Button
            type="submit"
            size="lg"
            disabled={submitting}
            className="w-full bg-gradient-to-r from-emerald-400 to-teal-400 font-bold text-slate-950 hover:from-emerald-300 hover:to-teal-300"
          >
            {submitting ? (
              <>
                <Loader2 className="size-4 animate-spin" /> Validando sesión...
              </>
            ) : (
              <>
                <Lock className="size-4" /> Ingresar al Dashboard
              </>
            )}
          </Button>

          <p className="text-center text-xs text-slate-400">
            ¿Todavía no tenés cuenta?{" "}
            <Link href="/register" className="font-semibold text-emerald-400 hover:underline">
              Registrar mi complejo gratis
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
