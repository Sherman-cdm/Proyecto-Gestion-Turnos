"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  Lock,
  Play,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui";
import { formatArsFromCents } from "@/modules/billing/plans.catalog";
import { calculateDemoSlotPricing } from "@/modules/demo/mvp-demo.service";
import { FutbolDivisiblePitchBlueprint, PadelCourtBlueprint } from "./CourtBlueprints";

export function Hero() {
  const [heroSport, setHeroSport] = useState<"PADEL" | "FUTBOL">("PADEL");

  const activePricing =
    heroSport === "PADEL"
      ? calculateDemoSlotPricing({
          courtId: "court_padel_1",
          date: "2026-12-19",
          time: "20:00",
          durationMinutes: 90,
          includeEquipmentRental: true,
          equipmentUnits: 2,
        })
      : calculateDemoSlotPricing({
          courtId: "court_futbol_8",
          date: "2026-12-19",
          time: "20:00",
          durationMinutes: 60,
        });

  return (
    <section className="bg-stadium-radial relative overflow-hidden border-b border-white/10">
      {/* Textura geométrica de cancha + haces de reflector */}
      <div className="bg-stadium-grid pointer-events-none absolute inset-0 opacity-60" />
      <div className="pointer-events-none absolute -top-24 left-1/4 h-96 w-96 rounded-full bg-emerald-500/20 blur-[120px]" />
      <div className="pointer-events-none absolute right-0 bottom-0 h-80 w-80 rounded-full bg-cyan-500/15 blur-[120px]" />

      <div className="relative mx-auto max-w-7xl px-4 pt-14 pb-20 sm:px-6 lg:px-8 lg:pt-20 lg:pb-24">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* Columna izquierda: Copy de conversión */}
          <div className="space-y-7 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-300 shadow-sm backdrop-blur">
              <span className="relative flex size-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
              </span>
              +120 complejos en LATAM · 0% Dobles Reservas · Onboarding en 5 min
            </div>

            <h1 className="font-display text-4xl leading-[1.08] font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.5rem]">
              Llená tus canchas de{" "}
              <span className="bg-gradient-to-r from-emerald-300 via-teal-300 to-cyan-300 bg-clip-text text-transparent">
                Pádel y Fútbol
              </span>{" "}
              en piloto automático.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Olvidate de perder turnos por WhatsApp o superponer canchas. Tu complejo recibe su
              portal{" "}
              <code className="rounded bg-white/10 px-1.5 py-0.5 text-emerald-300">
                /reservar/tu-club
              </code>
              , cobro automático de señas con Mercado Pago y bloqueo inteligente{" "}
              <strong className="font-semibold text-white">Fútbol 8 ↔ 2× Fútbol 5</strong>.
            </p>

            {/* CTAs */}
            <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center">
              <Button
                asChild
                size="lg"
                className="h-12 bg-gradient-to-r from-emerald-400 to-teal-400 px-7 text-base font-bold text-slate-950 shadow-xl shadow-emerald-500/25 transition hover:scale-[1.01] hover:from-emerald-300 hover:to-teal-300"
              >
                <Link href="/checkout">
                  Crear mi complejo ahora
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 border-white/20 bg-white/5 px-6 text-base font-semibold text-white backdrop-blur hover:border-emerald-400/50 hover:bg-white/10 hover:text-white"
              >
                <Link href="/reservar/club-padel-norte">
                  <Play className="size-4 fill-emerald-400 text-emerald-400" />
                  Probar portal de jugador
                </Link>
              </Button>
            </div>

            {/* Métricas verificadas */}
            <div className="grid grid-cols-3 gap-3 pt-3 sm:gap-4">
              {[
                { value: "0%", label: "Dobles reservas", sub: "Índice UNIQUE DB" },
                { value: "+38%", label: "Más ocupación", sub: "Turnos 24/7 online" },
                { value: "10 min", label: "Bloqueo auto", sub: "Liberación por cron" },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5 backdrop-blur-md"
                >
                  <div className="font-display text-2xl font-extrabold text-emerald-400 sm:text-3xl">
                    {stat.value}
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-white">{stat.label}</div>
                  <div className="text-[11px] text-slate-400">{stat.sub}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Columna derecha: Tarjeta Interactiva de Estadio en Vivo */}
          <div className="relative lg:col-span-6">
            {/* Tarjeta flotante de pago confirmado (arriba derecha) */}
            <div className="animate-float-slow absolute -top-5 -right-2 z-20 hidden items-center gap-2.5 rounded-xl border border-emerald-400/35 bg-[#071A1B]/95 px-3.5 py-2.5 shadow-2xl shadow-emerald-950/70 backdrop-blur-xl sm:flex">
              <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300">
                <CreditCard className="size-4" />
              </span>
              <div>
                <div className="text-xs font-bold text-white">Mercado Pago · Seña acreditada</div>
                <div className="text-[11px] font-medium text-emerald-300">
                  {formatArsFromCents(activePricing.depositAmountCents)} · Webhook idempotente OK
                </div>
              </div>
            </div>

            {/* Panel principal glassmorphic */}
            <div className="relative rounded-2xl border border-white/15 bg-slate-950/75 p-5 shadow-2xl shadow-black/60 backdrop-blur-xl sm:p-6">
              {/* Switcher interactivo Pádel vs Fútbol */}
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="size-4 text-emerald-400" />
                  <span className="text-xs font-bold tracking-wide text-white uppercase">
                    Motor en vivo · Strategy Pattern
                  </span>
                </div>
                <div className="inline-flex rounded-xl border border-white/10 bg-white/5 p-1">
                  <button
                    type="button"
                    onClick={() => setHeroSport("PADEL")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      heroSport === "PADEL"
                        ? "bg-emerald-500 text-slate-950 shadow"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    Pádel 90m + Luz
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroSport("FUTBOL")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      heroSport === "FUTBOL"
                        ? "bg-purple-500 text-white shadow"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    Fútbol F8 ↔ 2×F5
                  </button>
                </div>
              </div>

              {/* Plano SVG en vivo */}
              <div className="overflow-hidden rounded-xl border border-white/10">
                {heroSport === "PADEL" ? (
                  <PadelCourtBlueprint />
                ) : (
                  <FutbolDivisiblePitchBlueprint activeMode="F8" />
                )}
              </div>

              {/* Desglose calculado en vivo por el motor real */}
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>
                      {heroSport === "PADEL" ? "Pádel 1 · Blindex 20:00" : "Fútbol 8 (Padre) 20:00"}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                      <Clock className="size-3" /> Hold 09:42
                    </span>
                  </div>
                  <div className="mt-2 flex items-baseline justify-between">
                    <span className="font-display text-xl font-extrabold text-white">
                      {formatArsFromCents(activePricing.totalAmountCents)}
                    </span>
                    <span className="text-xs font-bold text-emerald-400">
                      Seña 30%: {formatArsFromCents(activePricing.depositAmountCents)}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {heroSport === "PADEL"
                      ? `Base ${formatArsFromCents(activePricing.baseAmountCents)} + Luz ${formatArsFromCents(activePricing.lightingSurchargeCents)} + 2 Paletas ${formatArsFromCents(activePricing.equipmentRentalCents)}`
                      : `Base nocturna ${formatArsFromCents(activePricing.baseAmountCents)} + Luz ${formatArsFromCents(activePricing.lightingSurchargeCents)}`}
                  </p>
                </div>

                <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-white">
                    {heroSport === "PADEL" ? (
                      <>
                        <Zap className="size-4 text-amber-400" />
                        Regla PadelStrategy activa
                      </>
                    ) : (
                      <>
                        <Lock className="size-4 text-purple-400" />
                        Auto-bloqueo F5 A + F5 B
                      </>
                    )}
                  </div>
                  <ul className="mt-2 space-y-1 text-[11px] text-slate-300">
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 className="size-3.5 text-emerald-400" />
                      Recálculo 100% en servidor
                    </li>
                    <li className="flex items-center gap-1.5">
                      <ShieldCheck className="size-3.5 text-emerald-400" />
                      {heroSport === "PADEL"
                        ? "Turnos 60/90 min + alquiler paletas"
                        : "Bloquea 2 canchas F5 en una transacción"}
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
