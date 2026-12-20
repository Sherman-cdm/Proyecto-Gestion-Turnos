"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Lock,
  MapPin,
  ShieldCheck,
  Sparkles,
  SunMoon,
} from "lucide-react";
import { toast } from "sonner";
import { Button, Input, Label } from "@/components/ui";
import { localDateTimeToUtc } from "@/lib/timezone";
import { bookingCreateSchema } from "@/lib/validations";
import { formatArsFromCents } from "@/modules/billing/plans.catalog";
import {
  DEMO_CLUB,
  INITIAL_DEMO_BOOKINGS,
  calculateDemoSlotPricing,
  isCourtNightTime,
  resolveSlotOccupation,
  type DemoBooking,
} from "@/modules/demo/mvp-demo.service";

interface PublicBookingFlowProps {
  clubSlug: string;
  clubName: string;
}

const DATES = [
  { date: "2026-12-19", dow: "SÁB", day: "19", month: "Dic" },
  { date: "2026-12-20", dow: "DOM", day: "20", month: "Dic" },
  { date: "2026-12-21", dow: "LUN", day: "21", month: "Dic" },
  { date: "2026-12-22", dow: "MAR", day: "22", month: "Dic" },
  { date: "2026-12-23", dow: "MIÉ", day: "23", month: "Dic" },
  { date: "2026-12-24", dow: "JUE", day: "24", month: "Dic" },
];

const HOURS_BY_SPORT: Record<"PADEL" | "FUTBOL", string[]> = {
  PADEL: ["14:00", "15:30", "17:00", "18:00", "20:00", "21:30", "23:00"],
  FUTBOL: ["17:00", "18:00", "19:00", "20:00", "21:00", "22:00", "23:00"],
};

export function PublicBookingFlow({ clubSlug, clubName }: PublicBookingFlowProps) {
  const [sport, setSport] = useState<"PADEL" | "FUTBOL">("PADEL");
  const [selectedDate, setSelectedDate] = useState("2026-12-19");
  const [durationMinutes, setDurationMinutes] = useState(90);
  const [bookings, setBookings] = useState<DemoBooking[]>(INITIAL_DEMO_BOOKINGS);

  const sportCourts = useMemo(() => DEMO_CLUB.courts.filter((c) => c.sportType === sport), [sport]);
  const [selectedCourtId, setSelectedCourtId] = useState<string>("court_padel_1");
  const [selectedTime, setSelectedTime] = useState<string>("21:30");
  const [includePaddles, setIncludePaddles] = useState(true);
  const [equipmentUnits, setEquipmentUnits] = useState(2);

  // Datos jugador
  const [customerName, setCustomerName] = useState("Juan Pérez");
  const [customerEmail, setCustomerEmail] = useState("juan.perez@ejemplo.com");
  const [customerPhone, setCustomerPhone] = useState("+54 9 11 5555-8901");

  // Hold 10 minutos en vivo + confirmación
  const [holdSecondsLeft, setHoldSecondsLeft] = useState(582); // 09:42 demo inicial
  const [confirmedBooking, setConfirmedBooking] = useState<DemoBooking | null>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setHoldSecondsLeft((prev) => (prev > 0 ? prev - 1 : 600));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  function handleSportSwitch(nextSport: "PADEL" | "FUTBOL") {
    setSport(nextSport);
    const firstCourt = DEMO_CLUB.courts.find((c) => c.sportType === nextSport);
    if (firstCourt) setSelectedCourtId(firstCourt.id);
    setDurationMinutes(nextSport === "PADEL" ? 90 : 60);
    setSelectedTime(nextSport === "PADEL" ? "21:30" : "21:00");
    setConfirmedBooking(null);
  }

  const activeCourt = sportCourts.find((c) => c.id === selectedCourtId) ?? sportCourts[0]!;
  const allowedDurations = DEMO_CLUB.sportRules[sport].slotDurationsMin;

  const pricing = useMemo(
    () =>
      calculateDemoSlotPricing({
        courtId: activeCourt.id,
        date: selectedDate,
        time: selectedTime,
        durationMinutes,
        includeEquipmentRental: sport === "PADEL" && includePaddles,
        equipmentUnits,
      }),
    [
      activeCourt.id,
      selectedDate,
      selectedTime,
      durationMinutes,
      sport,
      includePaddles,
      equipmentUnits,
    ],
  );

  const selectedOccupation = resolveSlotOccupation({
    courtId: activeCourt.id,
    date: selectedDate,
    time: selectedTime,
    durationMinutes,
    bookings,
  });

  const holdMm = String(Math.floor(holdSecondsLeft / 60)).padStart(2, "0");
  const holdSs = String(holdSecondsLeft % 60).padStart(2, "0");

  function handleConfirmDeposit(e: React.FormEvent) {
    e.preventDefault();

    if (selectedOccupation.state !== "FREE") {
      toast.error(
        selectedOccupation.state === "COMBINABLE_BLOCKED"
          ? `Horario bloqueado automáticamente por ${selectedOccupation.blockedByCourtName}.`
          : "Ese horario ya fue tomado por otro jugador (HTTP 409 Conflict).",
      );
      return;
    }

    const startTimeUtc = localDateTimeToUtc({
      date: selectedDate,
      time: selectedTime,
      timezone: DEMO_CLUB.timezone,
    }).toISOString();

    const parsed = bookingCreateSchema.safeParse({
      courtId: activeCourt.id,
      startTimeUtc,
      durationMinutes,
      customerName,
      customerEmail,
      customerPhone,
      includeEquipmentRental: sport === "PADEL" && includePaddles,
      equipmentUnits: sport === "PADEL" && includePaddles ? equipmentUnits : undefined,
    });

    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Revisá tus datos para continuar.");
      return;
    }

    const created: DemoBooking = {
      id: `BK-${Math.floor(1000 + Math.random() * 9000)}`,
      organizationId: DEMO_CLUB.organizationId,
      courtId: activeCourt.id,
      date: selectedDate,
      time: selectedTime,
      durationMinutes,
      status: "DEPOSIT_PAID",
      customerName: parsed.data.customerName,
      customerPhone: parsed.data.customerPhone ?? customerPhone,
      totalAmountCents: pricing.totalAmountCents,
      depositAmountCents: pricing.depositAmountCents,
      source: "ONLINE_MP",
      notes:
        sport === "PADEL" && includePaddles
          ? `Incluye ${equipmentUnits} paletas · Seña 30% MP`
          : "Seña 30% acreditada vía Mercado Pago",
    };

    setBookings((prev) => [...prev, created]);
    setConfirmedBooking(created);
    toast.success(`¡Turno confirmado! Código ${created.id}.`);
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Club Atmospheric Top Header */}
      <header className="bg-stadium-radial relative border-b border-white/10 text-white">
        <div className="bg-stadium-grid pointer-events-none absolute inset-0 opacity-45" />
        <div className="relative mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 py-6 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/"
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <ArrowLeft className="size-3.5" /> Inicio
              </Link>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                <Sparkles className="size-3" /> Turnos Online 24/7
              </span>
              <span className="font-mono text-[11px] text-slate-400">/reservar/{clubSlug}</span>
            </div>
            <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{clubName}</h1>
            <p className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3.5 text-emerald-400" />
                {DEMO_CLUB.address}
              </span>
              <span>· Zona horaria: América/Buenos_Aires (ART)</span>
            </p>
          </div>

          {/* Sport Switcher */}
          <div className="inline-flex self-start rounded-xl border border-white/15 bg-white/5 p-1 md:self-center">
            <button
              type="button"
              onClick={() => handleSportSwitch("PADEL")}
              className={`rounded-lg px-4 py-2 text-xs font-bold transition sm:text-sm ${
                sport === "PADEL"
                  ? "bg-emerald-400 text-slate-950 shadow-lg"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              🎾 Pádel
            </button>
            <button
              type="button"
              onClick={() => handleSportSwitch("FUTBOL")}
              className={`rounded-lg px-4 py-2 text-xs font-bold transition sm:text-sm ${
                sport === "FUTBOL"
                  ? "bg-purple-500 text-white shadow-lg"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              ⚽ Fútbol 5 / 8
            </button>
          </div>
        </div>
      </header>

      {/* Main Booking Layout */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {confirmedBooking ? (
          <div className="mx-auto max-w-xl rounded-3xl border border-emerald-500/30 bg-white p-8 text-center shadow-xl dark:bg-slate-900">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="size-8" />
            </div>
            <span className="mt-4 inline-block rounded-full bg-emerald-500/10 px-3 py-1 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
              COMPROBANTE {confirmedBooking.id}
            </span>
            <h2 className="font-display mt-3 text-2xl font-extrabold text-slate-950 dark:text-white">
              ¡Turno reservado y seña acreditada!
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Enviamos tu comprobante por email y programamos recordatorio automático por WhatsApp 3
              horas antes del partido.
            </p>
            <div className="mt-6 space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left text-sm dark:border-slate-800 dark:bg-slate-950">
              <div className="flex justify-between">
                <span className="text-slate-500">Cancha</span>
                <span className="font-bold text-slate-950 dark:text-white">{activeCourt.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Fecha y hora (ART)</span>
                <span className="font-bold text-slate-950 dark:text-white">
                  {confirmedBooking.date} · {confirmedBooking.time} hs (
                  {confirmedBooking.durationMinutes} min)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Seña abonada (Mercado Pago)</span>
                <span className="font-extrabold text-emerald-600">
                  {formatArsFromCents(confirmedBooking.depositAmountCents)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Saldo a abonar en el club</span>
                <span className="font-bold text-slate-950 dark:text-white">
                  {formatArsFromCents(
                    confirmedBooking.totalAmountCents - confirmedBooking.depositAmountCents,
                  )}
                </span>
              </div>
            </div>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Button
                type="button"
                onClick={() => setConfirmedBooking(null)}
                variant="outline"
                className="flex-1"
              >
                Reservar otro horario (ver bloqueo aplicado)
              </Button>
              <Button
                asChild
                className="flex-1 bg-emerald-600 font-bold text-white hover:bg-emerald-500"
              >
                <Link href="/agenda">Ver en Agenda Admin</Link>
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Izquierda: Fecha + Cancha + Grilla Horaria */}
            <div className="space-y-6 lg:col-span-8">
              {/* 1. Fecha y Duración */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display flex items-center gap-2 text-base font-extrabold text-slate-950 dark:text-white">
                    <Calendar className="size-4 text-emerald-500" />
                    1. Elegí fecha y duración
                  </h2>
                  <div className="inline-flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                    {allowedDurations.map((dur) => (
                      <button
                        key={dur}
                        type="button"
                        onClick={() => setDurationMinutes(dur)}
                        className={`rounded-md px-3 py-1 text-xs font-bold transition ${
                          durationMinutes === dur
                            ? "bg-emerald-600 text-white shadow"
                            : "text-slate-600 hover:text-slate-950 dark:text-slate-300"
                        }`}
                      >
                        {dur} min
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {DATES.map((d) => {
                    const active = selectedDate === d.date;
                    return (
                      <button
                        key={d.date}
                        type="button"
                        onClick={() => setSelectedDate(d.date)}
                        className={`flex flex-col items-center rounded-xl border py-2.5 transition ${
                          active
                            ? "border-emerald-500 bg-emerald-600 text-white shadow-md shadow-emerald-600/25"
                            : "border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
                        }`}
                      >
                        <span className="text-[10px] font-bold opacity-80">{d.dow}</span>
                        <span className="font-display text-lg font-extrabold">{d.day}</span>
                        <span className="text-[10px] font-medium opacity-80">{d.month}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. SelectorCancha */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h2 className="font-display text-base font-extrabold text-slate-950 dark:text-white">
                  2. Seleccioná tu cancha ({sport === "PADEL" ? "Pádel" : "Fútbol 5 / 8"})
                </h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {sportCourts.map((court) => {
                    const active = activeCourt.id === court.id;
                    return (
                      <button
                        key={court.id}
                        type="button"
                        onClick={() => setSelectedCourtId(court.id)}
                        className={`rounded-xl border p-4 text-left transition ${
                          active
                            ? "border-2 border-emerald-500 bg-emerald-50/70 shadow-sm dark:bg-emerald-950/40"
                            : "border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950"
                        }`}
                      >
                        <div className="text-sm font-bold text-slate-950 dark:text-white">
                          {court.name}
                        </div>
                        <div className="mt-1 text-[11px] text-slate-500">{court.badge}</div>
                        <div className="mt-2.5 text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                          Desde {formatArsFromCents(court.hourlyRateCents)} / hora
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. GrillaHoraria */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-base font-extrabold text-slate-950 dark:text-white">
                    3. Horarios disponibles — {activeCourt.name}
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-700 dark:text-amber-300">
                    <SunMoon className="size-3.5" /> ★ Tarifa nocturna + Luz desde 19:00
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {HOURS_BY_SPORT[sport].map((hour) => {
                    const occ = resolveSlotOccupation({
                      courtId: activeCourt.id,
                      date: selectedDate,
                      time: hour,
                      durationMinutes,
                      bookings,
                    });
                    const slotPrice = calculateDemoSlotPricing({
                      courtId: activeCourt.id,
                      date: selectedDate,
                      time: hour,
                      durationMinutes,
                    });
                    const isNight = isCourtNightTime(activeCourt.id, hour);
                    const isSelected = selectedTime === hour && occ.state === "FREE";

                    return (
                      <button
                        key={hour}
                        type="button"
                        disabled={occ.state !== "FREE"}
                        onClick={() => setSelectedTime(hour)}
                        className={`flex flex-col items-center justify-center rounded-xl border px-3 py-3 text-center transition ${
                          occ.state === "COMBINABLE_BLOCKED"
                            ? "cursor-not-allowed border-purple-300 bg-purple-50 text-purple-700 dark:border-purple-900 dark:bg-purple-950/40 dark:text-purple-300"
                            : occ.state === "BOOKED"
                              ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-800/60"
                              : isSelected
                                ? "border-2 border-emerald-500 bg-emerald-600 text-white shadow-lg shadow-emerald-600/25"
                                : "border-slate-200 bg-white text-slate-900 hover:border-emerald-400 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                        }`}
                      >
                        <span className="font-display text-base font-extrabold">
                          {hour} {isNight ? "★" : ""}
                        </span>
                        <span className="mt-0.5 text-[11px] font-semibold opacity-90">
                          {occ.state === "COMBINABLE_BLOCKED" ? (
                            <span className="inline-flex items-center gap-1">
                              <Lock className="size-3" /> Bloq. F8/F5
                            </span>
                          ) : occ.state === "BOOKED" ? (
                            "Ocupado"
                          ) : (
                            formatArsFromCents(slotPrice.totalAmountCents)
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Derecha: ResumenTurno + Temporizador 10m + Checkout de Seña */}
            <div className="lg:col-span-4">
              <form
                onSubmit={handleConfirmDeposit}
                className="sticky top-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
              >
                <h2 className="font-display text-lg font-extrabold text-slate-950 dark:text-white">
                  Resumen de tu turno
                </h2>

                {/* Countdown PENDING_PAYMENT */}
                <div className="flex items-center gap-2 rounded-xl border border-amber-300/60 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
                  <Clock className="size-4 shrink-0" />
                  Bloqueo temporal: {holdMm}:{holdSs} min (PENDING_PAYMENT)
                </div>

                {/* Cancha seleccionada */}
                <div className="rounded-xl bg-slate-50 p-3.5 text-xs dark:bg-slate-950">
                  <div className="font-bold text-slate-950 dark:text-white">{activeCourt.name}</div>
                  <div className="mt-0.5 text-slate-500">
                    {selectedDate} · {selectedTime} hs ({durationMinutes} min)
                  </div>
                </div>

                {/* Extras de Pádel */}
                {sport === "PADEL" ? (
                  <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 dark:border-emerald-900 dark:bg-emerald-950/30">
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-emerald-900 dark:text-emerald-200">
                      <input
                        type="checkbox"
                        checked={includePaddles}
                        onChange={(e) => setIncludePaddles(e.target.checked)}
                        className="size-4 accent-emerald-600"
                      />
                      Alquiler de paletas ({equipmentUnits} u.)
                    </label>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setEquipmentUnits((u) => Math.max(1, u - 1))}
                        className="flex size-6 items-center justify-center rounded bg-white text-xs font-bold shadow-xs dark:bg-slate-800"
                      >
                        -
                      </button>
                      <button
                        type="button"
                        onClick={() => setEquipmentUnits((u) => Math.min(4, u + 1))}
                        className="flex size-6 items-center justify-center rounded bg-white text-xs font-bold shadow-xs dark:bg-slate-800"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ) : null}

                {/* Desglose calculado por SportStrategy */}
                <div className="space-y-2 border-y border-slate-200 py-3 text-xs dark:border-slate-800">
                  <div className="flex justify-between text-slate-600 dark:text-slate-400">
                    <span>Tarifa base ({durationMinutes} min)</span>
                    <span className="font-semibold text-slate-950 dark:text-white">
                      {formatArsFromCents(pricing.baseAmountCents)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600 dark:text-slate-400">
                    <span>Suplemento iluminación LED</span>
                    <span className="font-semibold text-amber-600 dark:text-amber-400">
                      {formatArsFromCents(pricing.lightingSurchargeCents)}
                    </span>
                  </div>
                  {pricing.equipmentRentalCents > 0 ? (
                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>Alquiler paletas ({equipmentUnits})</span>
                      <span className="font-semibold text-slate-950 dark:text-white">
                        {formatArsFromCents(pricing.equipmentRentalCents)}
                      </span>
                    </div>
                  ) : null}
                  <div className="flex justify-between pt-1 text-sm font-extrabold text-slate-950 dark:text-white">
                    <span>Total turno</span>
                    <span>{formatArsFromCents(pricing.totalAmountCents)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                    <span>Seña hoy (30%)</span>
                    <span>{formatArsFromCents(pricing.depositAmountCents)}</span>
                  </div>
                </div>

                {/* Datos Jugador */}
                <div className="space-y-2.5">
                  <div>
                    <Label htmlFor="p-name" className="text-xs">
                      Nombre y Apellido
                    </Label>
                    <Input
                      id="p-name"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="mt-1 h-9 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="p-email" className="text-xs">
                      Email (comprobante)
                    </Label>
                    <Input
                      id="p-email"
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="mt-1 h-9 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="p-phone" className="text-xs">
                      WhatsApp (recordatorio 3h antes)
                    </Label>
                    <Input
                      id="p-phone"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="mt-1 h-9 text-sm"
                      required
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  disabled={selectedOccupation.state !== "FREE"}
                  className="h-11 w-full bg-gradient-to-r from-emerald-600 to-teal-600 font-bold text-white shadow-lg shadow-emerald-600/20 hover:from-emerald-500 hover:to-teal-500"
                >
                  <CreditCard className="size-4" />
                  Pagar seña {formatArsFromCents(pricing.depositAmountCents)} (Mercado Pago)
                </Button>

                <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                  <ShieldCheck className="size-3.5 text-emerald-500" />
                  Saldo restante en el club:{" "}
                  {formatArsFromCents(pricing.totalAmountCents - pricing.depositAmountCents)}
                </p>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
