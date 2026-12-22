"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarCheck2, Globe, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button, Input, Label } from "@/components/ui";
import { normalizeSlug } from "@/lib/validations";
import type { SportType } from "@/types";

export function RegisterForm() {
  const router = useRouter();
  const [ownerName, setOwnerName] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [password, setPassword] = useState("");
  const [clubName, setClubName] = useState("");
  const [slugInput, setSlugInput] = useState("");
  const [selectedSports, setSelectedSports] = useState<SportType[]>(["PADEL", "FUTBOL"]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const normalizedSlug = normalizeSlug(slugInput || clubName);

  function toggleSport(sport: SportType) {
    setSelectedSports((prev) => {
      if (prev.includes(sport)) {
        return prev.length > 1 ? prev.filter((s) => s !== sport) : prev;
      }
      return [...prev, sport];
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const planTier = selectedSports.length === 1 ? "SINGLE_SPORT" : "MULTI_SPORT";
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ownerName,
          ownerEmail,
          password,
          clubName,
          desiredSlug: normalizedSlug,
          planTier,
          selectedSports,
        }),
      });

      const data = (await response.json()) as { message?: string };
      if (!response.ok) {
        const msg = data.message ?? "Revisá los datos ingresados.";
        setErrorMsg(msg);
        toast.error(msg);
        return;
      }

      toast.success("¡Complejo registrado! Sesión multi-tenant iniciada.");
      router.push("/agenda");
      router.refresh();
    } catch {
      const msg = "Error de conexión al registrar el complejo.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="bg-stadium-radial flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-lg space-y-6 rounded-3xl border border-white/15 bg-slate-950/90 p-8 text-white shadow-2xl backdrop-blur-xl">
        <div className="flex flex-col items-center text-center">
          <Link
            href="/"
            className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 shadow-lg shadow-emerald-500/25"
          >
            <CalendarCheck2 className="size-6 stroke-[2.4]" />
          </Link>
          <h1 className="font-display mt-4 text-2xl font-extrabold">Creá tu complejo gratis</h1>
          <p className="mt-1 text-xs text-slate-400">
            Activá tu entorno multi-tenant aislado y tu enlace público <code>/reservar/[slug]</code>
            .
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ownerName" className="text-slate-300">
                Tu nombre
              </Label>
              <Input
                id="ownerName"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Ej.: Martín Gómez"
                className="border-white/15 bg-white/5 text-white"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ownerEmail" className="text-slate-300">
                Email administrador
              </Label>
              <Input
                id="ownerEmail"
                type="email"
                value={ownerEmail}
                onChange={(e) => setOwnerEmail(e.target.value)}
                placeholder="admin@tuclub.com"
                className="border-white/15 bg-white/5 text-white"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="clubName" className="text-slate-300">
              Nombre del complejo deportivo
            </Label>
            <Input
              id="clubName"
              value={clubName}
              onChange={(e) => {
                setClubName(e.target.value);
                setSlugInput(normalizeSlug(e.target.value));
              }}
              placeholder="Ej.: Club Pádel & Fútbol Oeste"
              className="border-white/15 bg-white/5 text-white"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="slug" className="text-slate-300">
              URL pública de reservas
            </Label>
            <div className="flex items-center overflow-hidden rounded-lg border border-white/15 bg-white/5">
              <span className="flex items-center gap-1 border-r border-white/15 px-3 py-2 text-xs text-slate-400">
                <Globe className="size-3.5 text-emerald-400" />
                /reservar/
              </span>
              <input
                id="slug"
                value={slugInput}
                onChange={(e) => setSlugInput(e.target.value)}
                placeholder="tu-club"
                className="w-full bg-transparent px-3 py-2 font-mono text-sm text-white outline-none"
                required
              />
            </div>
            <p className="text-[11px] text-slate-400">
              Slug final:{" "}
              <code className="text-emerald-400">/reservar/{normalizedSlug || "tu-club"}</code>
            </p>
          </div>

          <div className="space-y-1.5">
            <Label className="text-slate-300">Disciplinas activas</Label>
            <div className="grid grid-cols-2 gap-2">
              {(["PADEL", "FUTBOL"] as const).map((sport) => {
                const active = selectedSports.includes(sport);
                return (
                  <button
                    key={sport}
                    type="button"
                    onClick={() => toggleSport(sport)}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      active
                        ? "border-emerald-400 bg-emerald-500/20 text-emerald-200"
                        : "border-white/15 bg-white/5 text-slate-400 hover:text-white"
                    }`}
                  >
                    {sport === "PADEL" ? "🎾 Pádel (60/90 min)" : "⚽ Fútbol (F5 / F8)"}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-slate-300">
              Contraseña (mín. 8 caracteres, letras y números)
            </Label>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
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
                <Loader2 className="size-4 animate-spin" /> Creando entorno...
              </>
            ) : (
              <>
                <Sparkles className="size-4" /> Crear complejo y entrar
              </>
            )}
          </Button>

          <p className="text-center text-xs text-slate-400">
            ¿Ya tenés cuenta?{" "}
            <Link href="/login" className="font-semibold text-emerald-400 hover:underline">
              Iniciar sesión
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
