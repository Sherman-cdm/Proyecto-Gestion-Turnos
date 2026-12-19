"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Crown, Sparkles } from "lucide-react";
import { Button } from "@/components/ui";
import {
  ANNUAL_DISCOUNT_PERCENT,
  SAAS_PLANS,
  formatArsFromCents,
} from "@/modules/billing/plans.catalog";

interface PricingCardsProps {
  highlightSport?: "PADEL" | "FUTBOL";
}

export function PricingCards({ highlightSport }: PricingCardsProps) {
  const [annual, setAnnual] = useState(true);

  return (
    <section id="precios" className="bg-white py-20 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-bold tracking-wider text-emerald-700 uppercase dark:text-emerald-400">
            <Sparkles className="size-3.5" /> Planes SaaS sin comisiones por turno
          </span>
          <h2 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
            Pagás solo por el deporte que gestionás
          </h2>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
            El 100% de las señas entra directo a tu cuenta de Mercado Pago o Stripe. 14 días de
            prueba gratis, sin permanencia.
          </p>

          {/* Toggle Mensual / Anual */}
          <div className="mt-7 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-100 p-1.5 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setAnnual(false)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                !annual
                  ? "bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400"
              }`}
            >
              Facturación Mensual
            </button>
            <button
              type="button"
              onClick={() => setAnnual(true)}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                annual
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400"
              }`}
            >
              Facturación Anual
              <span className="rounded-full bg-emerald-400/25 px-2 py-0.5 text-[10px] font-extrabold text-emerald-100">
                -{ANNUAL_DISCOUNT_PERCENT}%
              </span>
            </button>
          </div>
        </div>

        {/* 3 Cards */}
        <div className="mt-12 grid gap-6 lg:grid-cols-3 lg:items-stretch">
          {SAAS_PLANS.map((plan) => {
            const isHighlighted =
              (highlightSport && plan.sports.length === 1 && plan.sports[0] === highlightSport) ||
              (!highlightSport && plan.featured);
            const activePrice = annual ? plan.annualMonthlyPriceCents : plan.monthlyPriceCents;

            return (
              <div
                key={plan.id}
                className={`relative flex flex-col justify-between rounded-2xl p-7 transition ${
                  isHighlighted
                    ? "border-2 border-emerald-500 bg-gradient-to-b from-emerald-50/80 via-white to-white shadow-2xl shadow-emerald-500/15 dark:from-emerald-950/40 dark:via-slate-900 dark:to-slate-900"
                    : "border border-slate-200 bg-white shadow-sm hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-xl font-extrabold text-slate-950 dark:text-white">
                      {plan.name}
                    </h3>
                    {plan.badge || isHighlighted ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white">
                        <Crown className="size-3" />
                        {plan.badge ?? "Recomendado"}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{plan.tagline}</p>

                  <div className="mt-6 flex items-baseline gap-1.5">
                    <span className="font-display text-4xl font-extrabold tracking-tight text-slate-950 dark:text-white">
                      {formatArsFromCents(activePrice)}
                    </span>
                    <span className="text-sm font-medium text-slate-500">/mes</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {annual
                      ? `Facturado anualmente · Ahorrás ${formatArsFromCents((plan.monthlyPriceCents - plan.annualMonthlyPriceCents) * 12)}/año`
                      : "Facturación mensual · Cancelás cuando quieras"}
                  </p>

                  <ul className="mt-6 space-y-3 border-t border-slate-200 pt-6 dark:border-slate-800">
                    {plan.highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300"
                      >
                        <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                          <Check className="size-3.5 stroke-[2.6]" />
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Button
                  asChild
                  size="lg"
                  variant={isHighlighted ? "default" : "outline"}
                  className={`mt-8 w-full font-bold ${
                    isHighlighted
                      ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-600/25 hover:from-emerald-500 hover:to-teal-500"
                      : ""
                  }`}
                >
                  <Link href={`${plan.checkoutQuery}&billing=${annual ? "annual" : "monthly"}`}>
                    {plan.ctaLabel}
                  </Link>
                </Button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
