"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  Banknote,
  CalendarCheck2,
  CalendarDays,
  Copy,
  Home,
  LayoutGrid,
} from "lucide-react";
import { toast } from "sonner";
import { DEMO_CLUB } from "@/modules/demo/mvp-demo.service";

const NAV_ITEMS = [
  { href: "/agenda", label: "Agenda Diaria", icon: CalendarDays },
  { href: "/canchas", label: "Canchas y Tarifas", icon: LayoutGrid },
  { href: "/finanzas", label: "Finanzas y Caja", icon: Banknote },
];

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  function copyPublicUrl() {
    const url = `${window.location.origin}/reservar/${DEMO_CLUB.slug}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    toast.success(`Enlace copiado: /reservar/${DEMO_CLUB.slug}`);
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 md:flex-row dark:bg-slate-950">
      {/* Desktop Dark Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-slate-800 bg-[#050C17] p-5 text-white md:flex">
        <div className="space-y-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950">
              <CalendarCheck2 className="size-5 stroke-[2.4]" />
            </span>
            <span className="font-display text-lg font-extrabold">
              Turnos<span className="text-emerald-400">Pro</span>
            </span>
          </Link>

          {/* Tenant Card */}
          <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
            <div className="text-sm font-bold text-white">{DEMO_CLUB.name}</div>
            <div className="mt-0.5 text-[11px] font-semibold text-emerald-400">
              Plan Multi-Deporte Pro · Activo
            </div>
            <div className="mt-2 font-mono text-[10px] text-slate-400">
              tenant: {DEMO_CLUB.organizationId}
            </div>
          </div>

          <nav className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    active
                      ? "bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20"
                      : "text-slate-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <item.icon className="size-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3">
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3.5">
            <div className="text-[11px] font-semibold text-slate-300">Tu portal público</div>
            <Link
              href={`/reservar/${DEMO_CLUB.slug}`}
              className="mt-1 inline-flex items-center gap-1 font-mono text-xs font-bold text-emerald-300 hover:underline"
            >
              /reservar/{DEMO_CLUB.slug} <ArrowUpRight className="size-3.5" />
            </Link>
            <button
              type="button"
              onClick={copyPublicUrl}
              className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/10 py-1.5 text-xs font-semibold text-white transition hover:bg-white/15"
            >
              <Copy className="size-3.5" /> Copiar enlace
            </button>
          </div>
          <Link
            href="/"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-400 hover:bg-white/5 hover:text-white"
          >
            <Home className="size-3.5" /> Volver a Landing Comercial
          </Link>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="flex items-center justify-between border-b border-slate-800 bg-[#050C17] px-4 py-3 text-white md:hidden">
        <div>
          <div className="font-display text-sm font-extrabold">{DEMO_CLUB.name}</div>
          <div className="text-[11px] font-semibold text-emerald-400">Multi-Deporte Pro</div>
        </div>
        <Link
          href={`/reservar/${DEMO_CLUB.slug}`}
          className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950"
        >
          Ver /reservar
        </Link>
      </header>

      {/* Main Content */}
      <div className="flex-1 pb-20 md:pb-8">{children}</div>

      {/* Mobile Bottom Nav */}
      <nav className="fixed right-0 bottom-0 left-0 z-40 flex items-center justify-around border-t border-slate-200 bg-white/95 py-2 backdrop-blur md:hidden dark:border-slate-800 dark:bg-slate-950/95">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[11px] font-bold ${
                active ? "text-emerald-600 dark:text-emerald-400" : "text-slate-500"
              }`}
            >
              <item.icon className="size-4" />
              {item.label.split(" ")[0]}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
