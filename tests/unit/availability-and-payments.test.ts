import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  buildMercadoPagoManifest,
  verifyMercadoPagoSignature,
  verifyStripeSignature,
} from "@/lib/payments";
import { localDateTimeToUtc } from "@/lib/timezone";
import {
  billingWebhookPayloadSchema,
  resolvePlanDefinition,
} from "@/modules/billing/billing.service";
import {
  computeAvailableSlotsForCourt,
  type ExistingBookingWindow,
} from "@/modules/bookings/availability.service";
import { DEMO_CLUB } from "@/modules/demo/mvp-demo.service";

describe("Availability Engine — computeAvailableSlotsForCourt (PGT-35)", () => {
  const tz = DEMO_CLUB.timezone;
  const date = "2026-12-22";

  it("bloquea F5 A y F5 B cuando F8 está reservada, y libera holds PENDING_PAYMENT expirados", () => {
    const f5a = DEMO_CLUB.courts.find((c) => c.id === "court_futbol_5a")!;
    const f8Start = localDateTimeToUtc({ date, time: "20:00", timezone: tz });
    const f8End = new Date(f8Start.getTime() + 60 * 60_000);

    const expiredHoldStart = localDateTimeToUtc({ date, time: "19:00", timezone: tz });
    const expiredHoldEnd = new Date(expiredHoldStart.getTime() + 60 * 60_000);
    const nowUtc = new Date("2026-12-22T15:00:00.000Z");

    const bookings: ExistingBookingWindow[] = [
      {
        id: "bk_f8_active",
        organizationId: DEMO_CLUB.organizationId,
        courtId: "court_futbol_8",
        startTimeUtc: f8Start,
        endTimeUtc: f8End,
        status: "CONFIRMED",
      },
      {
        id: "bk_f5a_expired_hold",
        organizationId: DEMO_CLUB.organizationId,
        courtId: "court_futbol_5a",
        startTimeUtc: expiredHoldStart,
        endTimeUtc: expiredHoldEnd,
        status: "PENDING_PAYMENT",
        expiresAt: new Date(nowUtc.getTime() - 60_000), // expiró hace 1 min
      },
      {
        id: "bk_foreign_tenant",
        organizationId: "org_otro_complejo",
        courtId: "court_futbol_5a",
        startTimeUtc: localDateTimeToUtc({ date, time: "21:00", timezone: tz }),
        endTimeUtc: new Date(
          localDateTimeToUtc({ date, time: "21:00", timezone: tz }).getTime() + 60 * 60_000,
        ),
        status: "CONFIRMED",
      },
    ];

    const slots = computeAvailableSlotsForCourt({
      court: f5a,
      organizationCourts: DEMO_CLUB.courts,
      rule: DEMO_CLUB.sportRules.FUTBOL,
      localDate: date,
      clubTimezone: tz,
      durationMinutes: 60,
      existingBookings: bookings,
      openHour: 18,
      closeHour: 23,
      stepMinutes: 60,
      nowUtc,
    });

    const slot19 = slots.find((s) => s.localTime === "19:00");
    const slot20 = slots.find((s) => s.localTime === "20:00");
    const slot21 = slots.find((s) => s.localTime === "21:00");

    // 19:00 tenía un hold expirado => debe aparecer LIBRE
    expect(slot19?.isAvailable).toBe(true);
    expect(slot19?.occupationState).toBe("FREE");
    expect(slot19?.isNightRate).toBe(true);

    // 20:00 está bloqueado por cancha padre F8 => COMBINABLE_BLOCKED
    expect(slot20?.isAvailable).toBe(false);
    expect(slot20?.occupationState).toBe("COMBINABLE_BLOCKED");
    expect(slot20?.blockedByCourtId).toBe("court_futbol_8");

    // 21:00 tenía reserva de otro tenant => aislamiento multi-tenant => LIBRE
    expect(slot21?.isAvailable).toBe(true);
  });

  it("detecta solapamiento parcial en Pádel (reserva de 90m a las 18:00 bloquea slot 19:00)", () => {
    const padel1 = DEMO_CLUB.courts.find((c) => c.id === "court_padel_1")!;
    const start18 = localDateTimeToUtc({ date, time: "18:00", timezone: tz });
    const end1930 = new Date(start18.getTime() + 90 * 60_000);

    const slots = computeAvailableSlotsForCourt({
      court: padel1,
      organizationCourts: DEMO_CLUB.courts,
      rule: DEMO_CLUB.sportRules.PADEL,
      localDate: date,
      clubTimezone: tz,
      durationMinutes: 60,
      existingBookings: [
        {
          id: "bk_padel_90m",
          organizationId: DEMO_CLUB.organizationId,
          courtId: "court_padel_1",
          startTimeUtc: start18,
          endTimeUtc: end1930,
          status: "DEPOSIT_PAID",
        },
      ],
      openHour: 17,
      closeHour: 22,
      stepMinutes: 60,
    });

    expect(slots.find((s) => s.localTime === "17:00")?.isAvailable).toBe(true);
    expect(slots.find((s) => s.localTime === "18:00")?.isAvailable).toBe(false);
    expect(slots.find((s) => s.localTime === "19:00")?.isAvailable).toBe(false);
    expect(slots.find((s) => s.localTime === "20:00")?.isAvailable).toBe(true);
  });
});

describe("Payment Webhook HMAC-SHA256 Verification (PGT-26 / PGT-27)", () => {
  const nowEpoch = 1_800_000_000;

  it("verifica firmas válidas de Mercado Pago y rechaza manipulación o replay vencido", () => {
    const secret = "mp_webhook_secret_test_123456";
    const ts = String(nowEpoch - 30);
    const dataId = "PAY-987654321";
    const requestId = "req-abc-001";
    const manifest = buildMercadoPagoManifest({ dataId, requestId, ts });
    const v1 = createHmac("sha256", secret).update(manifest, "utf8").digest("hex");
    const header = `ts=${ts},v1=${v1}`;

    expect(
      verifyMercadoPagoSignature({
        signatureHeader: header,
        secret,
        requestId,
        dataId,
        nowEpochSec: nowEpoch,
      }),
    ).toBe(true);

    // Manipulación de dataId
    expect(
      verifyMercadoPagoSignature({
        signatureHeader: header,
        secret,
        requestId,
        dataId: "PAY-000000000",
        nowEpochSec: nowEpoch,
      }),
    ).toBe(false);

    // Replay fuera de ventana (> 300s)
    expect(
      verifyMercadoPagoSignature({
        signatureHeader: header,
        secret,
        requestId,
        dataId,
        nowEpochSec: nowEpoch + 600,
      }),
    ).toBe(false);
  });

  it("verifica firmas válidas de Stripe (con rotación v1) y rechaza cuerpo manipulado", () => {
    const secret = "whsec_test_stripe_secret_987654";
    const rawBody = JSON.stringify({
      externalEventId: "evt_123",
      eventType: "booking.deposit_paid",
    });
    const ts = String(nowEpoch - 20);
    const sig = createHmac("sha256", secret).update(`${ts}.${rawBody}`, "utf8").digest("hex");
    const header = `t=${ts},v1=deadbeef0000,v1=${sig}`;

    expect(
      verifyStripeSignature({
        signatureHeader: header,
        rawBody,
        secret,
        nowEpochSec: nowEpoch,
      }),
    ).toBe(true);

    // Manipular 1 byte del payload
    expect(
      verifyStripeSignature({
        signatureHeader: header,
        rawBody: `${rawBody} `,
        secret,
        nowEpochSec: nowEpoch,
      }),
    ).toBe(false);

    // Ventana anti-replay vencida
    expect(
      verifyStripeSignature({
        signatureHeader: header,
        rawBody,
        secret,
        nowEpochSec: nowEpoch + 400,
      }),
    ).toBe(false);
  });

  it("resuelve planes SaaS autoritativos y valida schemas de webhooks de facturación", () => {
    const padelPlan = resolvePlanDefinition("SINGLE_SPORT", ["PADEL"]);
    expect(padelPlan.monthlyPriceCents).toBe(2_900_000);

    const multiPlan = resolvePlanDefinition("MULTI_SPORT", ["PADEL", "FUTBOL"]);
    expect(multiPlan.monthlyPriceCents).toBe(4_900_000);

    const validSub = billingWebhookPayloadSchema.safeParse({
      externalEventId: "mp_evt_001",
      eventType: "subscription.activated",
      data: {
        clubName: "Club Pádel Norte",
        desiredSlug: "Club Pádel Norte",
        planTier: "MULTI_SPORT",
        selectedSports: ["PADEL", "FUTBOL"],
        externalSubscriptionId: "sub_mp_123",
      },
    });
    expect(validSub.success).toBe(true);

    const validDeposit = billingWebhookPayloadSchema.safeParse({
      externalEventId: "mp_evt_002",
      eventType: "booking.deposit_paid",
      data: {
        organizationId: "org_club_padel_norte",
        bookingId: "bk_123",
        paidAmountCents: 930_000,
      },
    });
    expect(validDeposit.success).toBe(true);
  });
});
