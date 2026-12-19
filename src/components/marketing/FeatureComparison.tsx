import { Check, Minus } from "lucide-react";
import { FEATURE_COMPARISON_ROWS } from "@/modules/billing/plans.catalog";

function CellValue({ value }: { value: string | boolean }) {
  if (value === true) {
    return (
      <span className="inline-flex size-6 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
        <Check className="size-3.5 stroke-[2.8]" />
      </span>
    );
  }
  if (value === false) {
    return <Minus className="mx-auto size-4 text-slate-300 dark:text-slate-700" />;
  }
  return <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{value}</span>;
}

export function FeatureComparison() {
  return (
    <section className="border-y border-slate-200 bg-slate-50 py-16 dark:border-slate-800 dark:bg-slate-900/40">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <h2 className="font-display text-2xl font-extrabold text-slate-950 sm:text-3xl dark:text-white">
            Comparativa detallada por disciplina
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Todas las funciones críticas de concurrencia y cobro incluidas desde el plan inicial.
          </p>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900">
                <th className="px-6 py-4 font-bold text-slate-900 dark:text-white">
                  Funcionalidad
                </th>
                <th className="px-4 py-4 text-center font-bold text-slate-700 dark:text-slate-200">
                  Plan Pádel
                </th>
                <th className="bg-emerald-500/10 px-4 py-4 text-center font-extrabold text-emerald-700 dark:text-emerald-400">
                  Multi-Deporte Pro
                </th>
                <th className="px-4 py-4 text-center font-bold text-slate-700 dark:text-slate-200">
                  Plan Fútbol
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {FEATURE_COMPARISON_ROWS.map((row) => (
                <tr key={row.feature} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-6 py-3.5">
                    <div className="font-medium text-slate-900 dark:text-slate-100">
                      {row.feature}
                    </div>
                    <div className="text-[11px] font-medium text-slate-400">{row.category}</div>
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <CellValue value={row.padel} />
                  </td>
                  <td className="bg-emerald-500/[0.04] px-4 py-3.5 text-center">
                    <CellValue value={row.pro} />
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <CellValue value={row.futbol} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
