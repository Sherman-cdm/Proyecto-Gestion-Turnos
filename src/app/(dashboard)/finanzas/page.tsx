"use client";

import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { buildCsvDocument } from "@/lib/csv";
import { formatArsFromCents } from "@/modules/billing/plans.catalog";
import { DEMO_CLUB, INITIAL_DEMO_BOOKINGS } from "@/modules/demo/mvp-demo.service";

export default function DashboardFinanzasPage() {
  const confirmed = INITIAL_DEMO_BOOKINGS.filter(
    (b) => b.status === "CONFIRMED" || b.status === "DEPOSIT_PAID",
  );
  const totalBilled = confirmed.reduce((acc, b) => acc + b.totalAmountCents, 0);
  const totalDeposits = confirmed.reduce((acc, b) => acc + b.depositAmountCents, 0);
  const pendingAtClub = totalBilled - totalDeposits;

  function exportCsv() {
    const csvContent = buildCsvDocument(
      ["ID", "Fecha", "Hora", "Cliente", "Estado", "TotalARS", "SenaARS", "Origen"],
      INITIAL_DEMO_BOOKINGS.map((b) => [
        b.id,
        b.date,
        b.time,
        b.customerName,
        b.status,
        b.totalAmountCents / 100,
        b.depositAmountCents / 100,
        b.source,
      ]),
    );
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `caja-${DEMO_CLUB.slug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Reporte CSV seguro descargado.");
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
            Finanzas y Caja Diaria
          </h1>
          <p className="text-xs text-slate-500">
            Resumen financiero aislado a <code>{DEMO_CLUB.organizationId}</code>.
          </p>
        </div>
        <Button type="button" onClick={exportCsv} variant="outline" size="sm">
          <Download className="size-4" /> Exportar CSV
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500">Facturación Confirmada Hoy</div>
          <div className="font-display mt-1 text-3xl font-extrabold text-slate-950 dark:text-white">
            {formatArsFromCents(totalBilled)}
          </div>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 dark:border-emerald-900 dark:bg-emerald-950/40">
          <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
            Señas Acreditadas Online
          </div>
          <div className="font-display mt-1 text-3xl font-extrabold text-emerald-700 dark:text-emerald-300">
            {formatArsFromCents(totalDeposits)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500">Saldo a Cobrar en Club</div>
          <div className="font-display mt-1 text-3xl font-extrabold text-slate-950 dark:text-white">
            {formatArsFromCents(pendingAtClub)}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500 uppercase dark:border-slate-800 dark:bg-slate-950">
            <tr>
              <th className="px-4 py-3">Turno</th>
              <th className="px-4 py-3">Cliente</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3 text-right">Seña</th>
              <th className="px-4 py-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {INITIAL_DEMO_BOOKINGS.map((b) => (
              <tr key={b.id}>
                <td className="px-4 py-3 font-mono text-xs font-bold">{b.time} hs</td>
                <td className="px-4 py-3 font-medium">{b.customerName}</td>
                <td className="px-4 py-3 text-xs font-semibold">{b.status}</td>
                <td className="px-4 py-3 text-right font-bold text-emerald-600">
                  {formatArsFromCents(b.depositAmountCents)}
                </td>
                <td className="px-4 py-3 text-right font-bold">
                  {formatArsFromCents(b.totalAmountCents)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
