"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Banknote,
  CalendarCheck2,
  CalendarDays,
  Copy,
  Home,
  LayoutGrid,
  LogOut,
} from "lucide-react";
import { toast } from "sonner";
import type { SessionPayload } from "@/modules/auth/session";
import { DEMO_CLUB } from "@/modules/demo/mvp-demo.service";

const NAV_ITEMS = [
  { href: "/agenda", label: "Agenda Diaria", icon: CalendarDays },
  { href: "/canchas", label: "Canchas y Tarifas", icon: LayoutGrid },
  { href: "/finanzas", label: "Finanzas y Caja", icon: Banknote },
];

interface DashboardShellProps {
  children: ReactNode;
  session?: Pick<
    SessionPayload,
    "organizationId" | "organizationName" | "organizationSlug" | "email" | "userName" | "role"
  >;
}

export function DashboardShell({ children, session }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const clubName = session?.organizationName ?? DEMO_CLUB.name;
  const clubSlug = session?.organizationSlug ?? DEMO_CLUB.slug;
  const orgId = session?.organizationId ?? DEMO_CLUB.organizationId;

  function copyPublicUrl() {
    const url = `${window.location.origin}/reservar/${clubSlug}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    toast.success(`Enlace copiado: /reservar/${clubSlug}`);
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      toast.info("Sesión cerrada correctamente.");
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("No se pudo cerrar la sesión.");
    } finally {
      setLoggingOut(false);
    }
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
            <div className="flex items-center justify-between gap-2">
              <div className="truncate text-sm font-bold text-white">{clubName}</div>
              {session?.role ? (
                <span className="shrink-0 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                  {session.role}
                </span>
              ) : null}
            </div>
            <div className="mt-0.5 truncate text-[11px] font-medium text-slate-300">
              {session?.email ?? "Modo demo local"}
            </div>
            <div className="mt-2 truncate font-mono text-[10px] text-slate-400">
              tenant: {orgId}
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

        <div className="space-y-2.5">
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3.5">
            <div className="text-[11px] font-semibold text-slate-300">Tu portal público</div>
            <Link
              href={`/reservar/${clubSlug}`}
              className="mt-1 inline-flex items-center gap-1 font-mono text-xs font-bold text-emerald-300 hover:underline"
            >
              /reservar/{clubSlug} <ArrowUpRight className="size-3.5" />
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
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-500/15 hover:text-red-200 disabled:opacity-50"
          >
            <LogOut className="size-3.5" />
            {loggingOut ? "Cerrando sesión..." : "Cerrar sesión"}
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="flex items-center justify-between gap-2 border-b border-slate-800 bg-[#050C17] px-4 py-3 text-white md:hidden">
        <div className="min-w-0">
          <div className="font-display truncate text-sm font-extrabold">{clubName}</div>
          <div className="truncate font-mono text-[10px] text-emerald-400">
            /reservar/{clubSlug}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href={`/reservar/${clubSlug}`}
            className="rounded-lg bg-emerald-500 px-2.5 py-1.5 text-xs font-bold text-slate-950"
          >
            Ver /reservar
          </Link>
          <button
            type="button"
            aria-label="Cerrar sesión"
            onClick={handleLogout}
            disabled={loggingOut}
            className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-slate-300 hover:text-red-300"
          >
            <LogOut className="size-4" />
          </button>
        </div>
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
