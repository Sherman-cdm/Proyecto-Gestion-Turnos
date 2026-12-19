"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Lock, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui";
import { formatArsFromCents } from "@/modules/billing/plans.catalog";
import { calculateDemoSlotPricing } from "@/modules/demo/mvp-demo.service";
import { FutbolDivisiblePitchBlueprint } from "./CourtBlueprints";

type SimChoice = "NONE" | "F8" | "F5_A" | "F5_B";

export function InteractiveSimulator() {
  const [pitchChoice, setPitchChoice] = useState<SimChoice>("F8");
  const [includePaddles, setIncludePaddles] = useState(true);
  const [padelHour, setPadelHour] = useState<"17:00" | "20:00">("20:00");

  const padelPricing = calculateDemoSlotPricing({
    courtId: "court_padel_1",
    date: "2026-12-19",
    time: padelHour,
    durationMinutes: 90,
    includeEquipmentRental: includePaddles,
    equipmentUnits: 2,
  });

  const futbolCourtId =
    pitchChoice === "F5_A"
      ? "court_futbol_5a"
      : pitchChoice === "F5_B"
        ? "court_futbol_5b"
        : "court_futbol_8";

  const futbolPricing = calculateDemoSlotPricing({
    courtId: futbolCourtId,
    date: "2026-12-19",
    time: "20:00",
    durationMinutes: 60,
  });

  return (
    <section id="simulador" className="relative overflow-hidden bg-[#050C17] py-20 text-white">
      <div className="bg-stadium-grid pointer-events-none absolute inset-0 opacity-35" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl space-y-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300">
              <Sparkles className="size-3.5" /> Simulador Interactivo en Vivo
            </span>
            <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Probalo ahora: mirá cómo actúan nuestras reglas por deporte
            </h2>
            <p className="text-sm text-slate-300 sm:text-base">
              Todo lo que ves abajo corre sobre nuestro motor real{" "}
              <code className="rounded bg-white/10 px-1.5 py-0.5 text-emerald-300">
                PadelStrategy
              </code>{" "}
              y{" "}
              <code className="rounded bg-white/10 px-1.5 py-0.5 text-purple-300">
                FutbolStrategy
              </code>
              .
            </p>
          </div>
          <Button
            asChild
            variant="outline"
            className="border-emerald-400/40 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20 hover:text-white"
          >
            <Link href="/agenda">
              Abrir Agenda Admin Completa <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          {/* Simulador 1: Fútbol F8 ↔ 2x F5 */}
          <div className="rounded-2xl border border-white/15 bg-slate-900/80 p-6 backdrop-blur">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-extrabold text-white">
                  1. Bloqueo Combinable Fútbol 8 ↔ 2× Fútbol 5
                </h3>
                <p className="text-xs text-slate-400">
                  Tocá una cancha a las 20:00 hs y observá el bloqueo automático en el plano:
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPitchChoice("NONE")}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white"
              >
                <RotateCcw className="size-3.5" /> Liberar
              </button>
            </div>

            <FutbolDivisiblePitchBlueprint activeMode={pitchChoice} />

            <div className="mt-4 grid grid-cols-3 gap-2.5">
              {[
                { id: "F8" as const, label: "Reservar F8", sub: "Bloquea F5 A + B" },
                { id: "F5_A" as const, label: "Reservar F5 A", sub: "F5 B queda libre" },
                { id: "F5_B" as const, label: "Reservar F5 B", sub: "F5 A queda libre" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPitchChoice(opt.id)}
                  className={`rounded-xl border px-3 py-2.5 text-left transition ${
                    pitchChoice === opt.id
                      ? "border-purple-400 bg-purple-500/20 text-white shadow-lg shadow-purple-950/50"
                      : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25"
                  }`}
                >
                  <div className="text-xs font-bold">{opt.label}</div>
                  <div className="text-[10px] text-slate-400">{opt.sub}</div>
                </button>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-purple-400/25 bg-purple-950/30 px-4 py-3 text-xs">
              <div className="flex items-center gap-2 text-purple-200">
                <Lock className="size-4 text-purple-400" />
                {pitchChoice === "NONE"
                  ? "Todas las canchas libres para reservar a las 20:00 hs."
                  : pitchChoice === "F8"
                    ? "Fútbol 8 activa: F5 A y F5 B auto-bloqueadas en DB."
                    : `${pitchChoice.replace("_", " ")} activa: Fútbol 8 bloqueada, la otra F5 sigue libre.`}
              </div>
              {pitchChoice !== "NONE" ? (
                <span className="font-bold text-emerald-300">
                  Seña 30%: {formatArsFromCents(futbolPricing.depositAmountCents)}
                </span>
              ) : null}
            </div>
          </div>

          {/* Simulador 2: Pádel Pricing Dinámico */}
          <div className="flex flex-col justify-between rounded-2xl border border-white/15 bg-slate-900/80 p-6 backdrop-blur">
            <div>
              <h3 className="font-display text-lg font-extrabold text-white">
                2. Recálculo Dinámico de Pádel (Diurno vs. Nocturno)
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Cambiá horario y extras para ver cómo el servidor recalcula tarifa, luz LED y seña:
              </p>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPadelHour("17:00")}
                  className={`rounded-xl border p-3.5 text-left transition ${
                    padelHour === "17:00"
                      ? "border-emerald-400 bg-emerald-500/15 text-white"
                      : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25"
                  }`}
                >
                  <div className="text-xs font-bold">17:00 hs · Turno Diurno</div>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    90 min · Sin suplemento luz
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setPadelHour("20:00")}
                  className={`rounded-xl border p-3.5 text-left transition ${
                    padelHour === "20:00"
                      ? "border-amber-400 bg-amber-500/15 text-white"
                      : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25"
                  }`}
                >
                  <div className="text-xs font-bold">20:00 hs ★ Nocturno</div>
                  <div className="mt-0.5 text-[11px] text-amber-200">
                    90 min · Tarifa noche + Luz LED
                  </div>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIncludePaddles((prev) => !prev)}
                className={`mt-3 flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-xs font-semibold transition ${
                  includePaddles
                    ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200"
                    : "border-white/10 bg-white/[0.03] text-slate-300"
                }`}
              >
                <span className="flex items-center gap-2">
                  <CheckCircle2
                    className={`size-4 ${includePaddles ? "text-emerald-400" : "text-slate-500"}`}
                  />
                  Incluir alquiler de 2 paletas profesionales
                </span>
                <span>+$4.000</span>
              </button>

              {/* Desglose estilo ticket */}
              <div className="mt-5 space-y-2.5 rounded-xl border border-white/10 bg-slate-950/70 p-4 text-sm">
                <div className="flex justify-between text-slate-300">
                  <span>
                    Tarifa cancha 90 min ({padelHour === "20:00" ? "Nocturna" : "Diurna"})
                  </span>
                  <span className="font-semibold text-white">
                    {formatArsFromCents(padelPricing.baseAmountCents)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Suplemento iluminación LED</span>
                  <span className="font-semibold text-amber-300">
                    {formatArsFromCents(padelPricing.lightingSurchargeCents)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Alquiler de equipamiento (2 paletas)</span>
                  <span className="font-semibold text-white">
                    {formatArsFromCents(padelPricing.equipmentRentalCents)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-white/10 pt-2.5 text-base font-extrabold text-white">
                  <span>Total calculado en servidor</span>
                  <span>{formatArsFromCents(padelPricing.totalAmountCents)}</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-emerald-400">
                  <span>Seña online a cobrar (30%)</span>
                  <span>{formatArsFromCents(padelPricing.depositAmountCents)}</span>
                </div>
              </div>
            </div>

            <Button
              asChild
              className="mt-5 w-full bg-gradient-to-r from-emerald-400 to-teal-400 font-bold text-slate-950 hover:from-emerald-300 hover:to-teal-300"
            >
              <Link href="/reservar/club-padel-norte">
                Probar flujo real de reserva del jugador <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
