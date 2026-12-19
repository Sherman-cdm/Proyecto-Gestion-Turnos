/**
 * Landing Comercial Específica: Fútbol (`src/app/(marketing)/deportes/futbol/page.tsx`).
 * Tickets: PGT-3, PGT-24, PGT-49
 */

import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Banknote, CalendarClock, Lock, ShieldAlert } from "lucide-react";
import { FutbolDivisiblePitchBlueprint, PricingCards } from "@/components/marketing";
import { Button } from "@/components/ui";

export const metadata: Metadata = {
  title: "Sistema de Reservas para Canchas de Fútbol 5 y Fútbol 8 | TurnosPro",
  description:
    "Software para complejos de Fútbol con bloqueo automático de canchas combinables (Fútbol 8 bloquea 2× Fútbol 5), seña obligatoria anti-ausentismo y caja diaria.",
};

const FUTBOL_FEATURES = [
  {
    icon: Lock,
    title: "Canchas padre/hijo divisibles",
    desc: "Reservar Fútbol 8 bloquea atómicamente ambas canchas de Fútbol 5. Reservar F5 A bloquea F8 manteniendo F5 B disponible.",
  },
  {
    icon: ShieldAlert,
    title: "Seña obligatoria anti no-show",
    desc: "Cobrá 20% a 50% por adelantado con Mercado Pago para reducir las ausencias de último minuto en un 85%.",
  },
  {
    icon: CalendarClock,
    title: "Liberación automática cada 1 min",
    desc: "Si un grupo inicia una reserva y no paga la seña en 10 minutos, el turno vuelve a estar disponible automáticamente.",
  },
  {
    icon: Banknote,
    title: "Caja diaria y saldo en mostrador",
    desc: "Visualizá en tiempo real qué equipos ya pagaron seña online y cuánto falta cobrar en efectivo o transferencia.",
  },
];

export default function FutbolLandingPage() {
  return (
    <>
      <section className="bg-stadium-radial relative overflow-hidden border-b border-white/10 py-16 text-white lg:py-24">
        <div className="bg-stadium-grid pointer-events-none absolute inset-0 opacity-50" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-6 lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-purple-400/35 bg-purple-500/15 px-3.5 py-1 text-xs font-bold text-purple-200">
              <Lock className="size-3.5" /> Módulo Especializado · Fútbol 5 / 7 / 8
            </span>
            <h1 className="font-display text-4xl leading-tight font-extrabold sm:text-5xl">
              Canchas combinables{" "}
              <span className="bg-gradient-to-r from-emerald-300 via-teal-300 to-purple-300 bg-clip-text text-transparent">
                Fútbol 8 ↔ 2× Fútbol 5
              </span>{" "}
              sin una sola superposición
            </h1>
            <p className="text-base leading-relaxed text-slate-300">
              Automatizá tus canchas divisibles, cobrá seña obligatoria online antes del partido y
              cargá reservas de WhatsApp en dos clics desde la agenda interactiva.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button
                asChild
                size="lg"
                className="h-12 bg-gradient-to-r from-emerald-400 to-teal-400 px-7 font-bold text-slate-950"
              >
                <Link href="/checkout?plan=SINGLE_SPORT&sport=FUTBOL">
                  Activar Plan Fútbol <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 border-white/25 bg-white/5 text-white hover:bg-white/10 hover:text-white"
              >
                <Link href="/agenda">Ver bloqueo F8↔F5 en Agenda</Link>
              </Button>
            </div>
          </div>

          <div className="rounded-2xl border border-purple-400/30 bg-slate-950/75 p-5 shadow-2xl backdrop-blur lg:col-span-6">
            <FutbolDivisiblePitchBlueprint activeMode="F8" />
            <div className="mt-4 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                <div className="font-display text-lg font-extrabold text-purple-300">F8 ↔ 2×F5</div>
                <div className="text-[11px] text-slate-400">Bloqueo atómico</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                <div className="font-display text-lg font-extrabold text-emerald-300">-85%</div>
                <div className="text-[11px] text-slate-400">Ausencias (Seña)</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                <div className="font-display text-lg font-extrabold text-amber-300">10 min</div>
                <div className="text-[11px] text-slate-400">Hold impagos</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-slate-50 py-16 dark:bg-slate-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {FUTBOL_FEATURES.map((f) => (
              <div
                key={f.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <span className="flex size-10 items-center justify-center rounded-xl bg-purple-500/15 text-purple-600 dark:text-purple-400">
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

      <PricingCards highlightSport="FUTBOL" />
    </>
  );
}
