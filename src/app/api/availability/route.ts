// route.ts — src/app/api/availability/route.ts
// Pickup times for a date, with booked ones marked (used to grey out times on the booking page).
import { NextResponse } from "next/server";
import { FLEET, allSlots } from "@/config/fleet";
import { slotsFor } from "@/lib/availability";
import { hasNotice } from "@/lib/time";
import { BUSINESS } from "@/config/business";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const date = sp.get("date") || "";
  const vehicle = sp.get("vehicle") || "";
  const minutes = Number(sp.get("minutes")) || 60;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  if (!FLEET.checkAvailability) {
    const slots = allSlots().map((time) => ({ time, available: hasNotice(date, time, BUSINESS.minNoticeHours), booked: false }));
    return NextResponse.json({ slots });
  }
  try {
    return NextResponse.json({ slots: await slotsFor(date, vehicle, minutes) });
  } catch (e) {
    console.error("[availability] failed", e);
    // Fail open: show every time rather than block bookings.
    const slots = allSlots().map((time) => ({ time, available: hasNotice(date, time, BUSINESS.minNoticeHours), booked: false }));
    return NextResponse.json({ slots });
  }
}
