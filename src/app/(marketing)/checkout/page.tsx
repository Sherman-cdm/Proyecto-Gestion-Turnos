/**
 * Checkout de Contratación del Plan SaaS (`src/app/(marketing)/checkout/page.tsx`).
 * Tickets: PGT-4, PGT-25, PGT-49
 */

import { CheckoutWizard } from "@/components/marketing/CheckoutWizard";
import type { PlanTier, SportType } from "@/types";

interface CheckoutPageProps {
  searchParams: Promise<{
    plan?: string;
    sport?: string;
    billing?: string;
  }>;
}

export default async function SaasCheckoutPage({ searchParams }: CheckoutPageProps) {
  const params = await searchParams;
  const initialTier: PlanTier =
    params.plan === "SINGLE_SPORT"
      ? "SINGLE_SPORT"
      : params.plan === "ENTERPRISE"
        ? "ENTERPRISE"
        : "MULTI_SPORT";

  const rawSports = (params.sport ?? "")
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter((s): s is SportType => s === "PADEL" || s === "FUTBOL");

  const initialSports: SportType[] =
    rawSports.length > 0
      ? initialTier === "SINGLE_SPORT"
        ? [rawSports[0]!]
        : rawSports
      : initialTier === "SINGLE_SPORT"
        ? ["PADEL"]
        : ["PADEL", "FUTBOL"];

  const initialAnnual = params.billing !== "monthly";

  return (
    <section className="bg-slate-50 py-14 dark:bg-slate-950">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 max-w-2xl">
          <span className="inline-flex rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
            Onboarding Instantáneo Multi-Tenant
          </span>
          <h1 className="font-display mt-3 text-3xl font-extrabold text-slate-950 sm:text-4xl dark:text-white">
            Activá tu complejo deportivo en 2 minutos
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Elegí tu plan, reservá tu URL pública <code>/reservar/[slug]</code> y empezá a cobrar
            señas sin dobles reservas.
          </p>
        </div>

        <CheckoutWizard
          initialTier={initialTier}
          initialSports={initialSports}
          initialAnnual={initialAnnual}
        />
      </div>
    </section>
  );
}
