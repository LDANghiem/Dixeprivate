// availability.ts — src/lib/availability.ts
// Server-side: works out which pickup times are already taken by existing bookings.
import { DESTINATIONS } from "@/config/business";
import { FLEET, allSlots } from "@/config/fleet";
import { supabase } from "@/lib/server";
import { hasNotice } from "@/lib/time";
import { BUSINESS } from "@/config/business";

type TripShape = {
  trip_type: string;
  pickup_date: string;
  pickup_time: string;
  return_date?: string | null;
  return_time?: string | null;
  hours?: number | null;
  miles?: number | null;
  loop_miles?: number | null;
  destination_id?: string | null;
};

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const dayDiff = (a: string, b: string) => Math.round((Date.parse(a + "T00:00:00Z") - Date.parse(b + "T00:00:00Z")) / 864e5);
const prevDay = (d: string) => new Date(Date.parse(d + "T00:00:00Z") - 864e5).toISOString().slice(0, 10);

/** How many minutes one leg keeps the car busy (driving there, the trip, and back home). */
export function legMinutes(b: TripShape): number {
  if (b.trip_type === "hourly" && b.hours) return b.hours * 60;
  const dest = DESTINATIONS.find((d) => d.id === b.destination_id);
  const loop = Number(b.loop_miles) || (Number(b.miles) ? Number(b.miles) * 2 : dest ? dest.miles * 2 : 0);
  if (!loop) return FLEET.unknownTripMinutes;
  return Math.max(60, Math.round((loop / FLEET.averageMph) * 60));
}

/** Busy windows [start, end] in minutes from midnight of `date` (can be negative or past 1440). */
export function windowsOn(b: TripShape, date: string): [number, number][] {
  const legs: { date: string; time: string }[] = [{ date: b.pickup_date, time: b.pickup_time }];
  if (b.trip_type === "roundtrip" && b.return_date && b.return_time) legs.push({ date: b.return_date, time: b.return_time });
  const dur = legMinutes(b);
  return legs.map((l) => {
    const start = dayDiff(l.date, date) * 1440 + toMin(l.time);
    return [start - FLEET.bufferMinutes, start + dur + FLEET.bufferMinutes] as [number, number];
  });
}

/** Busy windows for one vehicle type on a date, from bookings that hold the car. */
export async function busyWindows(date: string, vehicle: string, excludeId?: string): Promise<[number, number][]> {
  const days = `(${prevDay(date)},${date})`;
  const { data, error } = await supabase()
    .from("bookings")
    .select("id,trip_type,pickup_date,pickup_time,return_date,return_time,hours,miles,loop_miles,destination_id,status,vehicle")
    .eq("vehicle", vehicle)
    .in("status", FLEET.holdingStatuses)
    .or(`pickup_date.in.${days},return_date.in.${days}`);
  if (error || !data) return [];
  return data.filter((b) => b.id !== excludeId).flatMap((b) => windowsOn(b as TripShape, date));
}

const overlaps = (a: [number, number], b: [number, number]) => a[0] < b[1] && b[0] < a[1];

/** Pickup slots for a date: taken when every car of this type is busy at that time. */
export async function slotsFor(date: string, vehicle: string, tripMinutes = 60) {
  const cars = FLEET.count[vehicle as keyof typeof FLEET.count] ?? 0;
  const busy = cars > 0 ? await busyWindows(date, vehicle) : [];
  const dur = Math.max(30, Math.min(tripMinutes, 24 * 60));
  return allSlots().map((time) => {
    const m = toMin(time);
    // This trip would keep the car busy from (m - buffer) to (m + dur + buffer).
    const mine: [number, number] = [m - FLEET.bufferMinutes, m + dur + FLEET.bufferMinutes];
    const inUse = busy.filter((w) => overlaps(mine, w)).length;
    const tooSoon = !hasNotice(date, time, BUSINESS.minNoticeHours);
    return { time, available: cars > 0 && inUse < cars && !tooSoon, booked: inUse >= cars && cars > 0 };
  });
}

/** True when a new booking fits: on each leg's date, fewer overlapping trips than cars. */
export async function fits(b: TripShape, vehicle: string): Promise<boolean> {
  const cars = FLEET.count[vehicle as keyof typeof FLEET.count] ?? 0;
  if (cars <= 0) return false;
  const dates = new Set([b.pickup_date, ...(b.trip_type === "roundtrip" && b.return_date ? [b.return_date] : [])]);
  for (const d of dates) {
    const mine = windowsOn(b, d).filter(([s, e]) => e > 0 && s < 1440);
    const busy = await busyWindows(d, vehicle);
    for (const w of mine) {
      if (busy.filter((x) => overlaps(w, x)).length >= cars) return false;
    }
  }
  return true;
}
