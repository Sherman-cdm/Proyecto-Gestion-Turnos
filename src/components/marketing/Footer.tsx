import Link from "next/link";
import { CalendarCheck2, ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#030712] text-slate-400">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="space-y-4 md:col-span-2">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950">
                <CalendarCheck2 className="size-5 stroke-[2.4]" />
              </span>
              <span className="font-display text-lg font-extrabold text-white">
                Turnos<span className="text-emerald-400">Pro</span>
              </span>
            </Link>
            <p className="max-w-md text-sm leading-relaxed text-slate-400">
              SaaS multi-tenant para complejos deportivos de Pádel, Fútbol y nuevas disciplinas.
              Motor transaccional anti-doble reserva, cobro automático de señas y reglas por deporte
              desacopladas.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
              <ShieldCheck className="size-3.5" />
              Persistencia UTC · Aislamiento Multi-Tenant · PostgreSQL UNIQUE
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold tracking-wider text-white uppercase">Disciplinas</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/deportes/padel" className="transition hover:text-emerald-400">
                  Software para Pádel
                </Link>
              </li>
              <li>
                <Link href="/deportes/futbol" className="transition hover:text-emerald-400">
                  Software para Fútbol F5/F8
                </Link>
              </li>
              <li>
                <Link href="/#precios" className="transition hover:text-emerald-400">
                  Planes y Precios SaaS
                </Link>
              </li>
              <li>
                <Link href="/checkout" className="transition hover:text-emerald-400">
                  Alta instantánea de club
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold tracking-wider text-white uppercase">
              Demo MVP en Vivo
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  href="/reservar/club-padel-norte"
                  className="transition hover:text-emerald-400"
                >
                  Portal Jugador (/reservar)
                </Link>
              </li>
              <li>
                <Link href="/agenda" className="transition hover:text-emerald-400">
                  Agenda Admin (F8 ↔ 2×F5)
                </Link>
              </li>
              <li>
                <Link href="/canchas" className="transition hover:text-emerald-400">
                  Panel Canchas y Tarifas
                </Link>
              </li>
              <li>
                <Link href="/finanzas" className="transition hover:text-emerald-400">
                  Finanzas y Caja Diaria
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>
            © {new Date().getFullYear()} Proyecto-Gestion-Turnos (TurnosPro). Todos los derechos
            reservados.
          </p>
          <p>Next.js App Router · TypeScript · Tailwind CSS v4 · Prisma · Mercado Pago</p>
        </div>
      </div>
    </footer>
  );
}
