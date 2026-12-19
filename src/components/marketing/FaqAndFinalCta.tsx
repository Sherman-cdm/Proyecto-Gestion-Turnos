"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui";
import { LANDING_FAQ } from "@/modules/billing/plans.catalog";

export function FaqAndFinalCta() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="bg-white py-20 dark:bg-slate-950">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="font-display text-3xl font-extrabold text-slate-950 dark:text-white">
            Preguntas frecuentes
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Todo lo que preguntan los dueños de clubes antes de activar su portal online.
          </p>
        </div>

        <div className="mt-10 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {LANDING_FAQ.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.question} className="p-5">
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 text-left"
                >
                  <span className="font-display text-base font-bold text-slate-950 dark:text-white">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`size-5 shrink-0 text-slate-400 transition-transform ${
                      isOpen ? "rotate-180 text-emerald-500" : ""
                    }`}
                  />
                </button>
                {isOpen ? (
                  <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.answer}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>

        {/* Final Conversion Banner */}
        <div className="bg-stadium-radial relative mt-16 overflow-hidden rounded-3xl border border-emerald-500/30 p-8 text-center shadow-2xl sm:p-12">
          <div className="bg-stadium-grid pointer-events-none absolute inset-0 opacity-40" />
          <div className="relative mx-auto max-w-2xl space-y-5">
            <h3 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
              Activá tu complejo hoy y dejá de perder turnos por WhatsApp
            </h3>
            <p className="text-sm text-slate-300 sm:text-base">
              Probá el portal completo gratis durante 14 días. Sin comisiones por reserva, con
              onboarding instantáneo y soporte en español.
            </p>
            <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row">
              <Button
                asChild
                size="lg"
                className="h-12 bg-gradient-to-r from-emerald-400 to-teal-400 px-8 font-bold text-slate-950 hover:from-emerald-300 hover:to-teal-300"
              >
                <Link href="/checkout">
                  Crear mi complejo gratis <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 border-white/25 bg-white/5 text-white hover:bg-white/10 hover:text-white"
              >
                <Link href="/reservar/club-padel-norte">Ver experiencia del jugador</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
