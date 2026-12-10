// fleet.ts — src/config/fleet.ts
// Which vehicles DiXe offers right now, and how booked times are blocked. A.T. edits this file.
import { VEHICLES, type VehicleId } from "@/config/business";

export const FLEET = {
  // How many cars of each type are available. 0 = hidden from customers.
  // Example later: { sedan: 1, suv: 2, van: 0 }
  count: { sedan: 0, suv: 1, van: 0 } as Record<VehicleId, number>,

  // Names shown to customers (overrides business.ts).
  labels: {
    suv: { vi: "SUV hạng sang", en: "Luxury SUV" },
  } as Partial<Record<VehicleId, { vi: string; en: string }>>,

  // Grey out times that are already booked. Set to false to turn off.
  checkAvailability: true,
  // Time blocked before and after each booking (getting there, cleaning, traffic).
  bufferMinutes: 45,
  // Average speed used to estimate how long a trip keeps the car busy.
  averageMph: 40,
  // When a trip's length is unknown (quote requests), block this long.
  unknownTripMinutes: 180,
  // Bookings in these statuses hold the car.
  holdingStatuses: ["quote_requested", "awaiting_payment", "paid", "confirmed"],

  // Pickup times customers can choose from.
  slotMinutes: 30,
  firstSlot: "05:00",
  lastSlot: "23:30",
};

export const activeVehicles = () => VEHICLES.filter((v) => (FLEET.count[v.id] ?? 0) > 0);
export const isActiveVehicle = (id: string) => activeVehicles().some((v) => v.id === id);
export const defaultVehicle = (): VehicleId => activeVehicles()[0]?.id ?? "suv";

export function vehicleLabel(id: string, lang: "vi" | "en"): string {
  const o = FLEET.labels[id as VehicleId];
  if (o) return o[lang];
  const v = VEHICLES.find((x) => x.id === id);
  return v ? v[lang] : id;
}

/** All pickup times as "HH:MM". */
export function allSlots(): string[] {
  const toMin = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
  const out: string[] = [];
  for (let m = toMin(FLEET.firstSlot); m <= toMin(FLEET.lastSlot); m += FLEET.slotMinutes) {
    out.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
  }
  return out;
}
