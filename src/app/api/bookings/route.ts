// route.ts — src/app/api/bookings/route.ts
// Creates a booking. The price is recalculated here; the browser's number is never trusted.
import { NextResponse } from "next/server";
import { BUSINESS, DESTINATIONS, type VehicleId } from "@/config/business";
import { calculatePrice, OTHER_DESTINATION, type TripType } from "@/lib/pricing";
import { FLEET, isActiveVehicle } from "@/config/fleet";
import { fits } from "@/lib/availability";
import { hasNotice } from "@/lib/time";
import { supabase, routeMiles, cardEnabled, sendSms, toE164, newBookingCode } from "@/lib/server";
import { createCheckout, ownerAlert, siteUrl, type BookingRow } from "@/lib/bookings";
import { sendEmail, emailOwner } from "@/lib/email";
import { receivedMessage } from "@/lib/messages";

type Body = {
  lang?: "vi" | "en";
  tripType: TripType;
  pickup: string;
  stops?: string[];
  dropoff?: string;
  destinationId?: string | null;
  date: string;
  time: string;
  returnDate?: string;
  returnTime?: string;
  hours?: number;
  flight?: string;
  vehicle: VehicleId;
  passengers?: number;
  bags?: number;
  childSeat?: boolean;
  name: string;
  phone: string;
  email?: string;
  notes?: string;
  payment: "card" | "zelle" | "venmo";
  website?: string; // honeypot: real people leave this empty
};

const clip = (s: unknown, n = 200) => (typeof s === "string" ? s.trim().slice(0, n) : "");
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
const isTime = (s: string) => /^\d{2}:\d{2}$/.test(s);

export async function POST(req: Request) {
  let b: Body;
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  if (b.website) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const lang = b.lang === "en" ? "en" : "vi";
  const tripType: TripType = ["oneway", "roundtrip", "hourly"].includes(b.tripType) ? b.tripType : "oneway";
  const vehicle = b.vehicle as VehicleId;
  const pickup = clip(b.pickup);
  const dropoff = clip(b.dropoff);
  const stops = (Array.isArray(b.stops) ? b.stops : []).map((s) => clip(s)).filter(Boolean).slice(0, 3);
  const destinationId =
    b.destinationId === OTHER_DESTINATION || DESTINATIONS.some((d) => d.id === b.destinationId) ? b.destinationId! : null;
  const date = clip(b.date, 10), time = clip(b.time, 5);
  const name = clip(b.name, 120), phone = clip(b.phone, 30);
  const payment = (["card", "zelle", "venmo"] as const).includes(b.payment) ? b.payment : "zelle";

  // Validation
  if (!pickup || (tripType !== "hourly" && !dropoff)) return NextResponse.json({ error: "address" }, { status: 422 });
  if (!isDate(date) || !isTime(time)) return NextResponse.json({ error: "date" }, { status: 422 });
  if (!hasNotice(date, time, BUSINESS.minNoticeHours)) return NextResponse.json({ error: "too_soon" }, { status: 422 });
  if (tripType === "roundtrip" && (!isDate(clip(b.returnDate, 10)) || !isTime(clip(b.returnTime, 5))))
    return NextResponse.json({ error: "return" }, { status: 422 });
  if (!name || phone.replace(/\D/g, "").length < 10) return NextResponse.json({ error: "contact" }, { status: 422 });
  if (payment === "card" && !cardEnabled()) return NextResponse.json({ error: "card_disabled" }, { status: 422 });
  if (!isActiveVehicle(vehicle)) return NextResponse.json({ error: "vehicle" }, { status: 422 });

  // Price (server-side)
  const { miles, loopMiles } = tripType === "hourly" ? { miles: null, loopMiles: null } : await routeMiles(BUSINESS.baseAddress, [pickup, ...stops, dropoff]);
  const price = calculatePrice({
    tripType,
    vehicle,
    destinationId,
    miles,
    loopMiles,
    hours: Number(b.hours) || null,
    childSeat: Boolean(b.childSeat),
  });

  const row = {
    code: newBookingCode(BUSINESS.bookingPrefix),
    status: price.kind === "price" ? "awaiting_payment" : "quote_requested",
    lang,
    trip_type: tripType,
    pickup,
    stops,
    dropoff: dropoff || null,
    destination_id: destinationId,
    pickup_date: date,
    pickup_time: time,
    return_date: tripType === "roundtrip" ? clip(b.returnDate, 10) : null,
    return_time: tripType === "roundtrip" ? clip(b.returnTime, 5) : null,
    hours: tripType === "hourly" ? Math.max(3, Math.ceil(Number(b.hours) || 3)) : null,
    flight: clip(b.flight, 20) || null,
    vehicle,
    passengers: Math.min(15, Math.max(1, Number(b.passengers) || 1)),
    bags: Math.min(30, Math.max(0, Number(b.bags) || 0)),
    child_seat: Boolean(b.childSeat),
    customer_name: name,
    customer_phone: toE164(phone),
    customer_email: clip(b.email, 120) || null,
    notes: clip(b.notes, 600) || null,
    miles,
    loop_miles: loopMiles,
    price_cents: price.kind === "price" ? price.total * 100 : null,
    price_lines: price.kind === "price" ? price.lines : null,
    payment_method: payment,
  };

  // Is the car free? (fails open if the check itself errors)
  if (FLEET.checkAvailability) {
    let ok = true;
    try {
      ok = await fits(row, vehicle);
    } catch (e) {
      console.error("[bookings] availability check failed", e);
    }
    if (!ok) return NextResponse.json({ error: "slot_taken" }, { status: 409 });
  }

  const { data, error } = await supabase().from("bookings").insert(row).select().single<BookingRow>();
  if (error || !data) {
    console.error("[bookings] insert failed", error);
    return NextResponse.json({ error: "server" }, { status: 500 });
  }

  // Tell A.T. (fail-open)
  await sendSms(process.env.OWNER_PHONE || BUSINESS.phone, ownerAlert(data));
  // Email A.T. about the new booking (fail-open)
  await emailOwner(
    `${data.status === "quote_requested" ? "Cần báo giá · Quote needed" : "Đặt xe mới · New booking"} ${data.code} · ${data.pickup_date} ${data.pickup_time}`,
    ownerAlert(data)
  );
  // Email the customer a booking receipt (fail-open)
  await sendEmail(data.customer_email, receivedMessage(data, siteUrl()));

  let checkoutUrl: string | null = null;
  if (data.status === "awaiting_payment" && payment === "card") {
    try {
      checkoutUrl = await createCheckout(data);
    } catch (e) {
      console.error("[bookings] stripe checkout failed", e);
    }
  }

  return NextResponse.json({
    code: data.code,
    status: data.status,
    total: data.price_cents ? data.price_cents / 100 : null,
    payment,
    checkoutUrl,
  });
}
