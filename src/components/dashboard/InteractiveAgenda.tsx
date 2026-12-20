"use client";

import { useMemo, useState } from "react";
import { Lock, Plus, RotateCcw, X } from "lucide-react";
import { toast } from "sonner";
import { Button, Input, Label } from "@/components/ui";
import { formatArsFromCents } from "@/modules/billing/plans.catalog";
import {
  DEMO_CLUB,
  INITIAL_DEMO_BOOKINGS,
  calculateDemoSlotPricing,
  resolveSlotOccupation,
  type DemoBooking,
} from "@/modules/demo/mvp-demo.service";
import type { BookingStatus } from "@/types";

const AGENDA_COURTS = [
  DEMO_CLUB.courts.find((c) => c.id === "court_padel_1")!,
  DEMO_CLUB.courts.find((c) => c.id === "court_futbol_8")!,
  DEMO_CLUB.courts.find((c) => c.id === "court_futbol_5a")!,
  DEMO_CLUB.courts.find((c) => c.id === "court_futbol_5b")!,
];

const AGENDA_HOURS = ["18:00", "19:00", "20:00", "21:00", "22:00"];
const AGENDA_DATE = "2026-12-19";

const STATUS_STYLES: Record<BookingStatus, { card: string; label: string }> = {
  CONFIRMED: {
    card: "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200",
    label: "Confirmado",
  },
  DEPOSIT_PAID: {
    card: "border-blue-300 bg-blue-50 text-blue-900 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-200",
    label: "Señado 30%",
  },
  PENDING_PAYMENT: {
    card: "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200",
    label: "Hold 10m",
  },
  CANCELED: {
    card: "border-slate-200 bg-slate-100 text-slate-500",
    label: "Cancelado",
  },
  EXPIRED: {
    card: "border-slate-200 bg-slate-100 text-slate-500",
    label: "Expirado",
  },
  NO_SHOW: {
    card: "border-red-300 bg-red-50 text-red-800",
    label: "Ausente",
  },
};

export function InteractiveAgenda() {
  const [bookings, setBookings] = useState<DemoBooking[]>(INITIAL_DEMO_BOOKINGS);
  const [modalSlot, setModalSlot] = useState<{ courtId: string; time: string } | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<DemoBooking | null>(null);
  const [manualName, setManualName] = useState("Reserva WhatsApp");
  const [manualPhone, setManualPhone] = useState("+54 9 11 4000-2211");

  const activeBookings = useMemo(
    () =>
      bookings.filter(
        (b) =>
          b.status === "CONFIRMED" || b.status === "DEPOSIT_PAID" || b.status === "PENDING_PAYMENT",
      ),
    [bookings],
  );

  const depositsCollected = useMemo(
    () =>
      bookings
        .filter((b) => b.status === "CONFIRMED" || b.status === "DEPOSIT_PAID")
        .reduce((acc, b) => acc + b.depositAmountCents, 0),
    [bookings],
  );

  const pendingCount = useMemo(
    () => bookings.filter((b) => b.status === "PENDING_PAYMENT").length,
    [bookings],
  );

  function handleCreateManual(e: React.FormEvent) {
    e.preventDefault();
    if (!modalSlot) return;

    const court = AGENDA_COURTS.find((c) => c.id === modalSlot.courtId);
    if (!court) return;

    const duration = court.sportType === "PADEL" ? 90 : 60;
    const conflict = resolveSlotOccupation({
      courtId: court.id,
      date: AGENDA_DATE,
      time: modalSlot.time,
      durationMinutes: duration,
      bookings,
    });

    if (conflict.state !== "FREE") {
      toast.error(
        conflict.state === "COMBINABLE_BLOCKED"
          ? `Conflicto (409): horario bloqueado automáticamente por ${conflict.blockedByCourtName}.`
          : `Conflicto (409): la cancha se solapa con la reserva de ${conflict.booking?.customerName ?? "otro jugador"}.`,
      );
      return;
    }

    const pricing = calculateDemoSlotPricing({
      courtId: court.id,
      date: AGENDA_DATE,
      time: modalSlot.time,
      durationMinutes: duration,
    });

    const newBooking: DemoBooking = {
      id: `WA-${Math.floor(100 + Math.random() * 900)}`,
      organizationId: DEMO_CLUB.organizationId,
      courtId: court.id,
      date: AGENDA_DATE,
      time: modalSlot.time,
      durationMinutes: duration,
      status: "CONFIRMED",
      customerName: manualName.trim() || "Cliente WhatsApp",
      customerPhone: manualPhone.trim(),
      totalAmountCents: pricing.totalAmountCents,
      depositAmountCents: pricing.depositAmountCents,
      source: "MANUAL_WA",
      notes: "Carga manual por WhatsApp",
    };

    setBookings((prev) => [...prev, newBooking]);
    setModalSlot(null);
    toast.success(
      court.id === "court_futbol_8"
        ? "Fútbol 8 reservada: F5 A y F5 B bloqueadas automáticamente."
        : `Reserva manual creada en ${court.name} (${modalSlot.time} hs).`,
    );
  }

  function handleUpdateStatus(bookingId: string, nextStatus: BookingStatus) {
    setBookings((prev) => prev.map((b) => (b.id === bookingId ? { ...b, status: nextStatus } : b)));
    setSelectedBooking(null);
    toast.success(`Estado actualizado a ${STATUS_STYLES[nextStatus].label}.`);
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
            Agenda Diaria — Sábado 19 de Diciembre
          </h1>
          <p className="text-xs text-slate-500">
            Hacé clic en cualquier horario libre para cargar una reserva manual y probar el bloqueo
            automático <strong>Fútbol 8 ↔ 2× Fútbol 5</strong>.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setBookings(INITIAL_DEMO_BOOKINGS);
              toast.info("Agenda demo restaurada.");
            }}
          >
            <RotateCcw className="size-3.5" /> Restaurar demo
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              const preferred = resolveSlotOccupation({
                courtId: "court_futbol_8",
                date: AGENDA_DATE,
                time: "21:00",
                durationMinutes: 60,
                bookings,
              });
              if (preferred.state === "FREE") {
                setModalSlot({ courtId: "court_futbol_8", time: "21:00" });
                return;
              }
              for (const h of AGENDA_HOURS) {
                for (const c of AGENDA_COURTS) {
                  const occ = resolveSlotOccupation({
                    courtId: c.id,
                    date: AGENDA_DATE,
                    time: h,
                    durationMinutes: c.sportType === "PADEL" ? 90 : 60,
                    bookings,
                  });
                  if (occ.state === "FREE") {
                    setModalSlot({ courtId: c.id, time: h });
                    return;
                  }
                }
              }
              toast.info("Todos los horarios de la grilla están ocupados.");
            }}
            className="bg-emerald-600 font-bold text-white hover:bg-emerald-500"
          >
            <Plus className="size-4" /> Reserva Manual (WhatsApp)
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          {
            title: "Turnos Activos Hoy",
            val: String(activeBookings.length),
            sub: "Aislado por tenant",
          },
          {
            title: "Ocupación Grilla",
            val: `${Math.min(100, Math.round((activeBookings.length / 15) * 100))}%`,
            sub: "Franja pico 18–22h",
          },
          {
            title: "Señas Acreditadas",
            val: formatArsFromCents(depositsCollected),
            sub: "Mercado Pago + Manual",
          },
          {
            title: "Pendientes (Hold 10m)",
            val: String(pendingCount),
            sub: "Cron liberación c/1m",
          },
        ].map((k) => (
          <div
            key={k.title}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="text-xs font-medium text-slate-500">{k.title}</div>
            <div className="font-display mt-1 text-2xl font-extrabold text-slate-950 dark:text-white">
              {k.val}
            </div>
            <div className="mt-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              {k.sub}
            </div>
          </div>
        ))}
      </div>

      {/* Leyenda */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-bold text-slate-700 dark:text-slate-300">Estados:</span>
        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-bold text-emerald-800">
          Confirmado
        </span>
        <span className="rounded-full bg-blue-100 px-2.5 py-0.5 font-bold text-blue-800">
          Señado 30%
        </span>
        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-bold text-amber-800">
          Pendiente (10m)
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-2.5 py-0.5 font-bold text-purple-800">
          <Lock className="size-3" /> Bloqueo Combinable F8 ↔ 2×F5
        </span>
      </div>

      {/* Grilla por Canchas */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full min-w-[760px] border-separate border-spacing-2.5">
          <thead>
            <tr>
              <th className="w-20 text-left text-xs font-bold text-slate-400 uppercase">Hora</th>
              {AGENDA_COURTS.map((c) => (
                <th
                  key={c.id}
                  className="rounded-xl bg-slate-100 px-3 py-2.5 text-left text-xs font-extrabold text-slate-900 dark:bg-slate-800 dark:text-white"
                >
                  <div>{c.name}</div>
                  <div className="text-[10px] font-medium text-slate-500">{c.badge}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {AGENDA_HOURS.map((hour) => (
              <tr key={hour}>
                <td className="font-display text-sm font-extrabold text-slate-600 dark:text-slate-300">
                  {hour}
                </td>
                {AGENDA_COURTS.map((court) => {
                  const occ = resolveSlotOccupation({
                    courtId: court.id,
                    date: AGENDA_DATE,
                    time: hour,
                    durationMinutes: 60,
                    bookings,
                  });

                  if (occ.state === "BOOKED" && occ.booking) {
                    const style = STATUS_STYLES[occ.booking.status];
                    return (
                      <td key={court.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedBooking(occ.booking!)}
                          className={`w-full rounded-xl border p-3 text-left transition hover:brightness-95 ${style.card}`}
                        >
                          <div className="flex items-center justify-between gap-1 text-xs font-extrabold">
                            <span className="truncate">{occ.booking.customerName}</span>
                            <span className="shrink-0 text-[10px] opacity-80">{style.label}</span>
                          </div>
                          <div className="mt-1 text-[11px] opacity-85">
                            {formatArsFromCents(occ.booking.totalAmountCents)} · Seña{" "}
                            {formatArsFromCents(occ.booking.depositAmountCents)}
                          </div>
                        </button>
                      </td>
                    );
                  }

                  if (occ.state === "COMBINABLE_BLOCKED") {
                    return (
                      <td key={court.id}>
                        <div className="rounded-xl border border-purple-300 bg-purple-50 p-3 text-purple-900 dark:border-purple-900 dark:bg-purple-950/40 dark:text-purple-200">
                          <div className="flex items-center gap-1.5 text-xs font-extrabold">
                            <Lock className="size-3.5 shrink-0" />
                            Auto-bloqueada
                          </div>
                          <div className="mt-1 truncate text-[11px] opacity-85">
                            Ocupada por {occ.blockedByCourtName}
                          </div>
                        </div>
                      </td>
                    );
                  }

                  return (
                    <td key={court.id}>
                      <button
                        type="button"
                        onClick={() => setModalSlot({ courtId: court.id, time: hour })}
                        className="w-full rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-3 text-left text-slate-500 transition hover:border-emerald-400 hover:bg-emerald-50/60 hover:text-emerald-700 dark:border-slate-800 dark:bg-slate-950 dark:hover:border-emerald-500"
                      >
                        <div className="text-xs font-bold">+ Disponible</div>
                        <div className="mt-0.5 text-[11px]">Clic para cargar turno</div>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal Alta Manual */}
      {modalSlot ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleCreateManual}
            className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold text-slate-950 dark:text-white">
                Nueva Reserva Manual ({modalSlot.time} hs)
              </h3>
              <button
                type="button"
                onClick={() => setModalSlot(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="size-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Cancha: <strong>{AGENDA_COURTS.find((c) => c.id === modalSlot.courtId)?.name}</strong>
            </p>
            <div className="space-y-3">
              <div>
                <Label htmlFor="m-name">Nombre del jugador / equipo</Label>
                <Input
                  id="m-name"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  className="mt-1"
                  required
                />
              </div>
              <div>
                <Label htmlFor="m-phone">Teléfono / WhatsApp</Label>
                <Input
                  id="m-phone"
                  value={manualPhone}
                  onChange={(e) => setManualPhone(e.target.value)}
                  className="mt-1"
                  required
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setModalSlot(null)}>
                Cancelar
              </Button>
              <Button
                type="submit"
                className="bg-emerald-600 font-bold text-white hover:bg-emerald-500"
              >
                Confirmar turno
              </Button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Modal Gestión de Estado */}
      {selectedBooking ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold text-slate-950 dark:text-white">
                {selectedBooking.customerName}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="size-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              {selectedBooking.time} hs · {selectedBooking.customerPhone} · Total{" "}
              <strong>{formatArsFromCents(selectedBooking.totalAmountCents)}</strong>
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                onClick={() => handleUpdateStatus(selectedBooking.id, "CONFIRMED")}
                className="bg-emerald-600 text-white hover:bg-emerald-500"
              >
                Confirmado
              </Button>
              <Button
                type="button"
                onClick={() => handleUpdateStatus(selectedBooking.id, "DEPOSIT_PAID")}
                className="bg-blue-600 text-white hover:bg-blue-500"
              >
                Señado
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleUpdateStatus(selectedBooking.id, "NO_SHOW")}
              >
                Marcar Ausente
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={() => handleUpdateStatus(selectedBooking.id, "CANCELED")}
              >
                Cancelar y Liberar
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
