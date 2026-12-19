"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarCheck2, Menu, Moon, Sparkles, Sun, X } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui";

const NAV_LINKS = [
  { href: "/deportes/padel", label: "Pádel" },
  { href: "/deportes/futbol", label: "Fútbol F5/F8" },
  { href: "/#simulador", label: "Simulador en vivo" },
  { href: "/#precios", label: "Precios" },
  { href: "/agenda", label: "Demo Admin" },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#040914]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link href="/" className="group flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 shadow-lg shadow-emerald-500/25 transition-transform group-hover:scale-105">
            <CalendarCheck2 className="size-5 stroke-[2.4]" />
          </span>
          <div className="flex flex-col leading-none">
            <span className="font-display text-lg font-extrabold tracking-tight text-white">
              Turnos<span className="text-emerald-400">Pro</span>
            </span>
            <span className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              SaaS Deportivo
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-7 lg:flex">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-slate-300 transition-colors hover:text-emerald-400"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-2.5 lg:flex">
          <button
            type="button"
            aria-label="Cambiar tema claro u oscuro"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            className="flex size-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 transition hover:border-emerald-400/40 hover:text-white"
          >
            <Sun className="size-4 scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90" />
            <Moon className="absolute size-4 scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0" />
          </button>
          <Button
            asChild
            variant="ghost"
            className="text-slate-200 hover:bg-white/10 hover:text-white"
          >
            <Link href="/reservar/club-padel-norte">Probar Reservas</Link>
          </Button>
          <Button
            asChild
            className="bg-gradient-to-r from-emerald-500 to-teal-500 font-semibold text-slate-950 shadow-lg shadow-emerald-500/25 hover:from-emerald-400 hover:to-teal-400"
          >
            <Link href="/checkout">
              <Sparkles className="size-4" />
              Empezar gratis
            </Link>
          </Button>
        </div>

        {/* Mobile/Tablet Menu Toggle */}
        <button
          type="button"
          aria-label="Abrir menú de navegación"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="flex size-10 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white lg:hidden"
        >
          {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {/* Mobile/Tablet Dropdown */}
      {mobileOpen ? (
        <div className="border-t border-white/10 bg-[#060E1C] px-4 pt-3 pb-5 lg:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-emerald-400"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="mt-4 flex flex-col gap-2.5 border-t border-white/10 pt-4">
            <Button
              asChild
              variant="outline"
              className="w-full border-white/20 bg-white/5 text-white hover:bg-white/10"
            >
              <Link href="/reservar/club-padel-norte" onClick={() => setMobileOpen(false)}>
                Probar Portal /reservar
              </Link>
            </Button>
            <Button
              asChild
              className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 font-bold text-slate-950"
            >
              <Link href="/checkout" onClick={() => setMobileOpen(false)}>
                Empezar 14 días gratis
              </Link>
            </Button>
          </div>
        </div>
      ) : null}
    </header>
  );
}
