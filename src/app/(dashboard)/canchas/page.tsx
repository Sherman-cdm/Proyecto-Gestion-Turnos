/**
 * Panel Administrativo de Canchas y Tarifas Horarias (`src/app/(dashboard)/canchas/page.tsx`).
 * Tickets: PGT-6, PGT-31, PGT-32, PGT-33, PGT-49
 */

import { Lock, SunMoon } from "lucide-react";
import { formatArsFromCents } from "@/modules/billing/plans.catalog";
import { DEMO_CLUB } from "@/modules/demo/mvp-demo.service";

export default function DashboardCanchasPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
          Canchas, Tarifas y Combinaciones
        </h1>
        <p className="text-xs text-slate-500">
          Configuración del complejo <strong>{DEMO_CLUB.name}</strong> (aislado por{" "}
          <code>{DEMO_CLUB.organizationId}</code>).
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {DEMO_CLUB.courts.map((court) => (
          <div
            key={court.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                  {court.sportType}
                </span>
                {court.childCourtIds.length > 0 || court.parentCourtId ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/10 px-2.5 py-0.5 text-[11px] font-bold text-purple-700 dark:text-purple-300">
                    <Lock className="size-3" />
                    {court.childCourtIds.length > 0 ? "Padre F8" : "Hija de F8"}
                  </span>
                ) : null}
              </div>
              <h2 className="font-display mt-3 text-base font-extrabold text-slate-950 dark:text-white">
                {court.name}
              </h2>
              <p className="mt-1 text-xs text-slate-500">{court.surface}</p>
            </div>

            <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
              <div className="flex justify-between">
                <span className="text-slate-500">Tarifa diurna / hora</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {formatArsFromCents(court.hourlyRateCents)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <SunMoon className="size-3.5 text-amber-500" />
                  Nocturna ({court.nightStartHour ?? 19}:00+)
                </span>
                <span className="font-bold text-amber-600 dark:text-amber-400">
                  {formatArsFromCents(court.nightRateCents ?? court.hourlyRateCents)}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
