import Link from "next/link";
import {
  ArrowUpRight,
  BarChart3,
  Clock,
  CreditCard,
  Lock,
  MessageCircle,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { FutbolDivisiblePitchBlueprint, PadelCourtBlueprint } from "./CourtBlueprints";

export function BentoShowcase() {
  return (
    <section className="relative bg-slate-50 py-20 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-3">
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-bold tracking-wider text-emerald-700 uppercase dark:text-emerald-400">
            Arquitectura de Alto Nivel
          </span>
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
            Todo lo que un complejo serio necesita para escalar sin caos
          </h2>
          <p className="text-base text-slate-600 dark:text-slate-400">
            Cada módulo fue pensado desde los problemas reales de cancha: dobles reservas, ausencias
            de último minuto, recargos de luz nocturna y canchas combinables.
          </p>
        </div>

        {/* Bento Grid Asimétrico */}
        <div className="mt-12 grid gap-5 md:grid-cols-6">
          {/* Tile 1: Motor Anti-Doble Reserva (span 4) */}
          <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-[#06111E] via-[#0B1C2D] to-[#062320] p-6 text-white shadow-xl md:col-span-4">
            <div className="pointer-events-none absolute -top-12 -right-12 size-48 rounded-full bg-emerald-500/20 blur-3xl" />
            <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-md space-y-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                  <ShieldCheck className="size-3.5" /> Motor Transaccional Anti-Colisión
                </span>
                <h3 className="font-display text-2xl font-extrabold">
                  Cero dobles reservas, incluso con 50 jugadores tocando a la vez
                </h3>
                <p className="text-sm leading-relaxed text-slate-300">
                  Al iniciar el turno bloqueamos el slot en <code>PENDING_PAYMENT</code> durante 10
                  minutos con índice <code>UNIQUE</code> parcial en PostgreSQL. Si el jugador no
                  paga a tiempo, nuestro cron lo libera automáticamente cada minuto.
                </p>
              </div>
              <div className="grid w-full shrink-0 gap-2.5 sm:grid-cols-3 lg:w-64 lg:grid-cols-1">
                {[
                  {
                    icon: Clock,
                    title: "1. Bloqueo 10 min",
                    desc: "expires_at = now() + 10m UTC",
                    color: "text-amber-300 bg-amber-500/15 border-amber-400/30",
                  },
                  {
                    icon: Lock,
                    title: "2. Índice UNIQUE DB",
                    desc: "Rechaza colisiones con HTTP 409",
                    color: "text-emerald-300 bg-emerald-500/15 border-emerald-400/30",
                  },
                  {
                    icon: CreditCard,
                    title: "3. Webhook Idempotente",
                    desc: "Confirma pago o expira en 1 min",
                    color: "text-cyan-300 bg-cyan-500/15 border-cyan-400/30",
                  },
                ].map((step) => (
                  <div
                    key={step.title}
                    className={`flex items-start gap-2.5 rounded-xl border p-3 ${step.color}`}
                  >
                    <step.icon className="mt-0.5 size-4 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-white">{step.title}</div>
                      <div className="text-[11px] text-slate-300">{step.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Tile 2: WhatsApp Cloud API (span 2) */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:col-span-2 dark:border-slate-800 dark:bg-slate-900">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                <MessageCircle className="size-3.5" /> WhatsApp + Email
              </span>
              <h3 className="font-display text-lg font-extrabold text-slate-950 dark:text-white">
                Recordatorios automáticos 3h antes
              </h3>
            </div>
            <div className="mt-4 space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-emerald-900 dark:bg-emerald-950/40">
              <div className="text-[10px] font-bold tracking-wide text-emerald-700 uppercase dark:text-emerald-400">
                TurnosPro Bot · 17:00
              </div>
              <p className="text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                ¡Hola Juan! 🎾 Te recordamos tu turno hoy a las <strong>20:00 hs</strong> en{" "}
                <strong>Cancha 1 Blindex</strong> (Club Pádel Norte). Seña pagada: $9.300 · Saldo:
                $21.700.
              </p>
            </div>
          </div>

          {/* Tile 3: Portal Mobile-First (span 2) */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:col-span-2 dark:border-slate-800 dark:bg-slate-900">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/10 px-2.5 py-1 text-[11px] font-bold text-sky-700 dark:text-sky-400">
                <Smartphone className="size-3.5" /> Mobile-First
              </span>
              <h3 className="font-display text-lg font-extrabold text-slate-950 dark:text-white">
                Tu link /reservar/tu-club en 3 toques
              </h3>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Sin descargar apps. El jugador entra desde tu bio de Instagram o WhatsApp, elige
                horario y paga la seña en 40 segundos.
              </p>
            </div>
            <Link
              href="/reservar/club-padel-norte"
              className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-emerald-600 hover:text-emerald-500 dark:text-emerald-400"
            >
              Abrir portal demo ahora <ArrowUpRight className="size-3.5" />
            </Link>
          </div>

          {/* Tile 4: Canchas Combinables (span 2) */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:col-span-2 dark:border-slate-800 dark:bg-slate-900">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/10 px-2.5 py-1 text-[11px] font-bold text-purple-700 dark:text-purple-400">
                <Lock className="size-3.5" /> FutbolStrategy
              </span>
              <h3 className="font-display text-lg font-extrabold text-slate-950 dark:text-white">
                Canchas combinables F8 ↔ 2×F5
              </h3>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Bloqueo bidireccional atómico entre cancha padre e hijas para que jamás vendas la
                misma superficie dos veces.
              </p>
            </div>
            <Link
              href="/deportes/futbol"
              className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-purple-600 hover:text-purple-500 dark:text-purple-400"
            >
              Ver módulo de Fútbol <ArrowUpRight className="size-3.5" />
            </Link>
          </div>

          {/* Tile 5: Finanzas & Caja Diaria (span 2) */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:col-span-2 dark:border-slate-800 dark:bg-slate-900">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-2.5 py-1 text-[11px] font-bold text-amber-700 dark:text-amber-400">
                <BarChart3 className="size-3.5" /> Caja y Reportes
              </span>
              <h3 className="font-display text-lg font-extrabold text-slate-950 dark:text-white">
                Caja diaria y ocupación en vivo
              </h3>
            </div>
            {/* Mini gráfico de barras */}
            <div className="mt-4 flex items-end justify-between gap-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
              {[
                { day: "Mar", h: "h-8" },
                { day: "Mié", h: "h-10" },
                { day: "Jue", h: "h-12" },
                { day: "Vie", h: "h-14" },
                { day: "Sáb", h: "h-16 bg-emerald-500" },
                { day: "Dom", h: "h-12" },
              ].map((b) => (
                <div key={b.day} className="flex flex-1 flex-col items-center gap-1">
                  <div className={`w-full rounded-t-md bg-emerald-500/40 ${b.h}`} />
                  <span className="text-[10px] font-semibold text-slate-500">{b.day}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Tarjetas Comparativas Visuales Pádel vs Fútbol */}
        <div className="mt-14 grid gap-6 lg:grid-cols-2">
          <div className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-sky-400/60 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900">
            <div className="space-y-4">
              <PadelCourtBlueprint />
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-sky-500/10 px-3 py-1 text-xs font-bold text-sky-700 dark:text-sky-400">
                  Módulo Pádel
                </span>
                <span className="text-xs font-semibold text-slate-500">/deportes/padel</span>
              </div>
              <h3 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
                Especializado para Clubes de Pádel
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Turnos de 60 y 90 minutos sin huecos muertos, recargo automático de iluminación LED
                nocturna y alquiler de paletas/tubos de pelotas integrado en el resumen del turno.
              </p>
            </div>
            <Link
              href="/deportes/padel"
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-emerald-600 transition group-hover:translate-x-0.5 dark:text-emerald-400"
            >
              Explorar solución para Pádel <ArrowUpRight className="size-4" />
            </Link>
          </div>

          <div className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-purple-400/60 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900">
            <div className="space-y-4">
              <FutbolDivisiblePitchBlueprint activeMode="F8" />
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-purple-500/10 px-3 py-1 text-xs font-bold text-purple-700 dark:text-purple-400">
                  Módulo Fútbol 5 / 7 / 8
                </span>
                <span className="text-xs font-semibold text-slate-500">/deportes/futbol</span>
              </div>
              <h3 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
                Inteligencia para Complejos de Fútbol
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Bloqueo padre/hijo automático (reservar F8 bloquea ambas F5), seña obligatoria
                configurable para bajar ausencias a cero y caja diaria por turno.
              </p>
            </div>
            <Link
              href="/deportes/futbol"
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-purple-600 transition group-hover:translate-x-0.5 dark:text-purple-400"
            >
              Explorar solución para Fútbol <ArrowUpRight className="size-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
