// bookings.ts — src/lib/bookings.ts
// Server-side booking helpers: types, Stripe checkout, owner alerts.
import { BUSINESS } from "@/config/business";
import { vehicleLabel } from "@/config/fleet";
import { money } from "@/lib/pricing";
import { stripe } from "@/lib/server";
import { confirmMessage, quoteMessage } from "@/lib/messages";

export type BookingRow = {
  id: string;
  code: string;
  created_at: string;
  status: "quote_requested" | "awaiting_payment" | "paid" | "confirmed" | "completed" | "cancelled";
  lang: "vi" | "en";
  trip_type: "oneway" | "roundtrip" | "hourly";
  pickup: string;
  stops: string[];
  dropoff: string | null;
  destination_id: string | null;
  pickup_date: string;
  pickup_time: string;
  return_date: string | null;
  return_time: string | null;
  hours: number | null;
  flight: string | null;
  vehicle: "sedan" | "suv" | "van";
  passengers: number;
  bags: number;
  child_seat: boolean;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  notes: string | null;
  miles: number | null;
  loop_miles: number | null;
  price_cents: number | null;
  price_lines: unknown;
  payment_method: "card" | "zelle" | "venmo" | null;
  stripe_session_id: string | null;
  customer_says_paid: boolean;
  admin_note: string | null;
};

export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

export function vehicleName(id: string, lang: "vi" | "en" = "en") {
  return vehicleLabel(id, lang);
}

export function tripSummary(b: BookingRow): string {
  const route = b.trip_type === "hourly" ? `${b.pickup} (${b.hours}h)` : [b.pickup, ...b.stops, b.dropoff].filter(Boolean).join(" → ");
  const ret = b.trip_type === "roundtrip" && b.return_date ? ` · return ${b.return_date} ${b.return_time}` : "";
  return `${b.pickup_date} ${b.pickup_time}${ret} · ${route}`;
}

export async function createCheckout(b: BookingRow): Promise<string> {
  if (!b.price_cents) throw new Error("Booking has no price yet.");
  const desc = b.lang === "vi" ? `Mã ${b.code} · ${b.pickup_date} ${b.pickup_time}` : `Booking ${b.code} · ${b.pickup_date} ${b.pickup_time}`;
  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: b.price_cents,
          product_data: { name: `${BUSINESS.name} · ${vehicleName(b.vehicle, b.lang)}`, description: desc },
        },
      },
    ],
    customer_email: b.customer_email || undefined,
    client_reference_id: b.id,
    metadata: { booking_id: b.id, code: b.code },
    success_url: `${siteUrl()}/book/success?code=${encodeURIComponent(b.code)}&paid=1`,
    cancel_url: `${siteUrl()}/pay/${encodeURIComponent(b.code)}`,
    locale: b.lang === "vi" ? "vi" : "en",
  });
  return session.url!;
}

export function ownerAlert(b: BookingRow): string {
  const price = b.price_cents ? money(b.price_cents / 100) : "QUOTE NEEDED";
  return [
    `New ${b.status === "quote_requested" ? "QUOTE REQUEST" : "booking"} ${b.code}`,
    `${b.customer_name} ${b.customer_phone}`,
    tripSummary(b),
    `${vehicleName(b.vehicle)} · ${b.passengers} pax · ${b.bags} bags${b.child_seat ? " · child seat" : ""}`,
    `${price} · ${b.payment_method ?? "-"}`,
    `${siteUrl()}/admin`,
  ].join("\n");
}

export function customerConfirmText(b: BookingRow): string {
  return confirmMessage(b).text;
}

export function customerQuoteText(b: BookingRow): string {
  return quoteMessage(b, siteUrl()).text;
}
