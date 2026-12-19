/**
 * Landing Comercial Específica: Pádel (`src/app/(marketing)/deportes/padel/page.tsx`).
 * Tickets: PGT-3, PGT-23, PGT-49
 */

import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, Sparkles, SunMoon, Trophy } from "lucide-react";
import { PadelCourtBlueprint, PricingCards } from "@/components/marketing";
import { Button } from "@/components/ui";

export const metadata: Metadata = {
  title: "Sistema de Turnos para Clubes de Pádel | TurnosPro",
  description:
    "Software especializado para complejos de Pádel: turnos de 60 y 90 minutos, suplemento de luz nocturna, alquiler de paletas y canchas blindex/techadas.",
};

const PADEL_FEATURES = [
  {
    icon: Clock,
    title: "Turnos flexibles de 60 y 90 minutos",
    desc: "Configurá grillas adaptadas a partidos de hora y media sin dejar huecos imposibles de vender.",
  },
  {
    icon: SunMoon,
    title: "Suplemento de luz LED automático",
    desc: "Definí la hora de cambio nocturno según la zona horaria de tu club y prorrateá el valor de luz automáticamente.",
  },
  {
    icon: Trophy,
    title: "Alquiler de paletas y tubos de pelotas",
    desc: "Sumá ingresos extra dejando que los jugadores agreguen paletas al confirmar su seña online.",
  },
  {
    icon: CheckCircle2,
    title: "Atributos Blindex, Panorámica y Techada",
    desc: "Los jugadores filtran en segundos por superficie o techo para los días de lluvia.",
  },
];

export default function PadelLandingPage() {
  return (
    <>
      <section className="bg-stadium-radial relative overflow-hidden border-b border-white/10 py-16 text-white lg:py-24">
        <div className="bg-stadium-grid pointer-events-none absolute inset-0 opacity-50" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-6 lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-sky-400/35 bg-sky-500/15 px-3.5 py-1 text-xs font-bold text-sky-300">
              <Sparkles className="size-3.5" /> Módulo Especializado · Pádel
            </span>
            <h1 className="font-display text-4xl leading-tight font-extrabold sm:text-5xl">
              El gestor definitivo para clubes de{" "}
              <span className="bg-gradient-to-r from-sky-300 to-emerald-300 bg-clip-text text-transparent">
                Pádel Blindex y Techadas
              </span>
            </h1>
            <p className="text-base leading-relaxed text-slate-300">
              Turnos de 60 y 90 min, recargo automático de luz nocturna, alquiler de paletas en el
              checkout y cobro de señas con Mercado Pago para eliminar cancelaciones de último
              minuto.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button
                asChild
                size="lg"
                className="h-12 bg-gradient-to-r from-emerald-400 to-teal-400 px-7 font-bold text-slate-950"
              >
                <Link href="/checkout?plan=SINGLE_SPORT&sport=PADEL">
                  Activar Plan Pádel <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 border-white/25 bg-white/5 text-white hover:bg-white/10 hover:text-white"
              >
                <Link href="/reservar/club-padel-norte">Probar grilla de Pádel</Link>
              </Button>
            </div>
          </div>

          <div className="rounded-2xl border border-sky-400/25 bg-slate-950/75 p-5 shadow-2xl backdrop-blur lg:col-span-6">
            <PadelCourtBlueprint />
            <div className="mt-4 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                <div className="font-display text-lg font-extrabold text-sky-300">60 / 90m</div>
                <div className="text-[11px] text-slate-400">Duración flexible</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                <div className="font-display text-lg font-extrabold text-amber-300">+Luz LED</div>
                <div className="text-[11px] text-slate-400">Auto tras 19:00 hs</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                <div className="font-display text-lg font-extrabold text-emerald-300">Paletas</div>
                <div className="text-[11px] text-slate-400">Upsell en checkout</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-slate-50 py-16 dark:bg-slate-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {PADEL_FEATURES.map((f) => (
              <div
                key={f.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <span className="flex size-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400">
                  <f.icon className="size-5" />
                </span>
                <h3 className="font-display mt-4 text-base font-bold text-slate-950 dark:text-white">
                  {f.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <PricingCards highlightSport="PADEL" />
    </>
  );
}
