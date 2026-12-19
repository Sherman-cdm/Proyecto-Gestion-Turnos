"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, CreditCard, Globe, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button, Input, Label } from "@/components/ui";
import { normalizeSlug, saasCheckoutSchema } from "@/lib/validations";
import {
  ANNUAL_DISCOUNT_PERCENT,
  formatArsFromCents,
  resolveCatalogPlan,
} from "@/modules/billing/plans.catalog";
import type { PlanTier, SportType } from "@/types";

interface CheckoutWizardProps {
  initialTier: PlanTier;
  initialSports: SportType[];
  initialAnnual: boolean;
}

export function CheckoutWizard({ initialTier, initialSports, initialAnnual }: CheckoutWizardProps) {
  const [tier, setTier] = useState<PlanTier>(initialTier);
  const [sports, setSports] = useState<SportType[]>(initialSports);
  const [annual, setAnnual] = useState(initialAnnual);
  const [clubName, setClubName] = useState("Club Pádel & Fútbol Norte");
  const [slugInput, setSlugInput] = useState("club-padel-norte");
  const [ownerEmail, setOwnerEmail] = useState("admin@clubpadelnorte.com");
  const [errors, setErrors] = useState<string[]>([]);
  const [provisionedSlug, setProvisionedSlug] = useState<string | null>(null);

  const normalizedSlug = normalizeSlug(slugInput || clubName);
  const plan = resolveCatalogPlan(tier, sports);
  const monthlyEquivalent = annual ? plan.annualMonthlyPriceCents : plan.monthlyPriceCents;

  function selectPlan(nextTier: PlanTier, nextSports: SportType[]) {
    setTier(nextTier);
    setSports(nextSports);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = saasCheckoutSchema.safeParse({
      clubName,
      desiredSlug: normalizedSlug,
      ownerEmail,
      planTier: tier,
      selectedSports: sports,
    });

    if (!parsed.success) {
      const msgs = parsed.error.issues.map((i) => i.message);
      setErrors(msgs);
      toast.error(msgs[0] ?? "Revisá los datos del complejo.");
      return;
    }

    setErrors([]);
    setProvisionedSlug(parsed.data.desiredSlug);
    toast.success(`Complejo "${parsed.data.clubName}" provisionado en modo MVP demo.`);
  }

  if (provisionedSlug) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-emerald-500/30 bg-white p-8 text-center shadow-2xl dark:bg-slate-900">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="size-8" />
        </div>
        <h2 className="font-display mt-5 text-2xl font-extrabold text-slate-950 dark:text-white">
          ¡Tu complejo ya está listo para recibir reservas!
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          En producción este paso se dispara automáticamente al recibirse el webhook idempotente de
          Mercado Pago / Stripe (<code>PGT-27</code>). Ya podés probar tu portal y tu agenda:
        </p>

        <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-left dark:border-emerald-900 dark:bg-emerald-950/40">
          <div className="text-xs font-bold text-emerald-700 uppercase dark:text-emerald-400">
            Tu enlace público activo
          </div>
          <div className="mt-1 font-mono text-sm font-bold text-slate-950 dark:text-white">
            /reservar/{provisionedSlug}
          </div>
          <div className="mt-2 text-xs text-slate-600 dark:text-slate-300">
            Plan: <strong>{plan.name}</strong> · Disciplinas: <strong>{sports.join(", ")}</strong>
          </div>
        </div>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Button
            asChild
            size="lg"
            className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-600 font-bold text-white"
          >
            <Link href={`/reservar/${provisionedSlug}`}>
              Abrir /reservar/{provisionedSlug} <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="flex-1">
            <Link href="/agenda">Ir al Dashboard Admin</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-12">
      {/* Columna izquierda: Configuración */}
      <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="font-display text-xl font-extrabold text-slate-950 dark:text-white">
            1. Elegí tu plan y disciplina
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {[
              {
                label: "Plan Pádel",
                sub: "$29k/m",
                t: "SINGLE_SPORT" as const,
                s: ["PADEL"] as SportType[],
              },
              {
                label: "Multi-Deporte Pro",
                sub: "$49k/m",
                t: "MULTI_SPORT" as const,
                s: ["PADEL", "FUTBOL"] as SportType[],
              },
              {
                label: "Plan Fútbol",
                sub: "$29k/m",
                t: "SINGLE_SPORT" as const,
                s: ["FUTBOL"] as SportType[],
              },
            ].map((opt) => {
              const active =
                tier === opt.t &&
                opt.s.every((sp) => sports.includes(sp)) &&
                opt.s.length === sports.length;
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => selectPlan(opt.t, opt.s)}
                  className={`rounded-xl border p-3.5 text-left transition ${
                    active
                      ? "border-emerald-500 bg-emerald-50/70 shadow-sm dark:bg-emerald-950/40"
                      : "border-slate-200 hover:border-slate-300 dark:border-slate-800"
                  }`}
                >
                  <div className="text-sm font-bold text-slate-950 dark:text-white">
                    {opt.label}
                  </div>
                  <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    {opt.sub}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-4 border-t border-slate-200 pt-6 dark:border-slate-800">
          <h2 className="font-display text-xl font-extrabold text-slate-950 dark:text-white">
            2. Datos de tu complejo
          </h2>

          <div className="space-y-2">
            <Label htmlFor="clubName">Nombre comercial del complejo</Label>
            <Input
              id="clubName"
              value={clubName}
              onChange={(e) => {
                setClubName(e.target.value);
                setSlugInput(normalizeSlug(e.target.value));
              }}
              placeholder="Ej.: Club Pádel Norte"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="desiredSlug">Tu enlace público de reservas (slug único)</Label>
            <div className="border-input flex items-center overflow-hidden rounded-lg border bg-slate-50 dark:bg-slate-950">
              <span className="border-input flex items-center gap-1.5 border-r px-3 py-2 text-xs font-semibold text-slate-500">
                <Globe className="size-3.5 text-emerald-500" />
                turnospro.app/reservar/
              </span>
              <input
                id="desiredSlug"
                value={slugInput}
                onChange={(e) => setSlugInput(e.target.value)}
                className="w-full bg-transparent px-3 py-2 font-mono text-sm font-semibold text-slate-900 outline-none dark:text-white"
                placeholder="tu-club"
              />
            </div>
            <p className="text-xs text-slate-500">
              Vista normalizada:{" "}
              <code className="font-semibold text-emerald-600">
                /reservar/{normalizedSlug || "tu-club"}
              </code>
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="ownerEmail">Email del administrador principal</Label>
            <Input
              id="ownerEmail"
              type="email"
              value={ownerEmail}
              onChange={(e) => setOwnerEmail(e.target.value)}
              placeholder="dueno@complejo.com"
              required
            />
          </div>

          {errors.length > 0 ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300">
              {errors.map((err) => (
                <p key={err}>• {err}</p>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {/* Columna derecha: Resumen autoritativo */}
      <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-950 p-6 text-white shadow-xl sm:p-8 lg:col-span-5">
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
              <Sparkles className="size-3.5" /> 14 días de prueba incluidos
            </span>
            <button
              type="button"
              onClick={() => setAnnual((a) => !a)}
              className="text-xs font-semibold text-emerald-300 underline-offset-4 hover:underline"
            >
              {annual ? `Anual (-${ANNUAL_DISCOUNT_PERCENT}%)` : "Cambiar a anual (-20%)"}
            </button>
          </div>

          <div>
            <h3 className="font-display text-2xl font-extrabold">{plan.name}</h3>
            <p className="mt-1 text-xs text-slate-400">{plan.tagline}</p>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-slate-300">Importe autoritativo del plan</span>
              <div>
                <span className="font-display text-3xl font-extrabold text-emerald-400">
                  {formatArsFromCents(monthlyEquivalent)}
                </span>
                <span className="text-xs text-slate-400"> /mes</span>
              </div>
            </div>
            <p className="mt-2 text-[11px] text-slate-400">
              Recalculado con <code>src/modules/billing/plans.catalog.ts</code>. Validación estricta
              con Zod (<code>saasCheckoutSchema</code>).
            </p>
          </div>

          <ul className="space-y-2 text-xs text-slate-300">
            {plan.highlights.slice(0, 4).map((h) => (
              <li key={h} className="flex items-center gap-2">
                <CheckCircle2 className="size-3.5 shrink-0 text-emerald-400" />
                {h}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 space-y-3">
          <Button
            type="submit"
            size="lg"
            className="h-12 w-full bg-gradient-to-r from-emerald-400 to-teal-400 font-bold text-slate-950 hover:from-emerald-300 hover:to-teal-300"
          >
            <CreditCard className="size-4" />
            Activar complejo (Simulación MVP)
          </Button>
          <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="size-3.5 text-emerald-400" />
            Mercado Pago / Stripe · Webhook idempotente
          </p>
        </div>
      </div>
    </form>
  );
}
