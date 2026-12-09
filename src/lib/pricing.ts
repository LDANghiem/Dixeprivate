// pricing.ts — src/lib/pricing.ts
// Pure pricing logic, used by the booking page (preview) and the server (final price).
import { DESTINATIONS, PRICING, type VehicleId } from "@/config/business";

export type TripType = "oneway" | "roundtrip" | "hourly";

export type PriceInput = {
  tripType: TripType;
  vehicle: VehicleId;
  destinationId?: string | null; // a popular destination chosen as drop-off
  miles?: number | null; // driving distance pickup → (stops) → drop-off, if known
  loopMiles?: number | null; // garage → pickup → (stops) → drop-off → garage, if known
  hours?: number | null;
  childSeat?: boolean;
};

export type PriceLine = { key: string; amount: number; detail?: string };

export type PriceResult =
  | { kind: "price"; total: number; lines: PriceLine[]; method: "flat" | "distance" | "hourly" }
  | { kind: "quote"; reason: "unknown_distance" };

const round = (n: number) => Math.round(n / PRICING.roundTo) * PRICING.roundTo;
const ok = (n: number | null | undefined): n is number => typeof n === "number" && Number.isFinite(n) && n > 0;

export function oneWayPrice(
  vehicle: VehicleId,
  miles: number | null | undefined,
  destinationId?: string | null,
  loopMiles?: number | null
) {
  const dest = DESTINATIONS.find((d) => d.id === destinationId);
  // Billable miles: the full garage-to-garage loop when known, otherwise trip miles × 2.
  const billable = ok(loopMiles) ? loopMiles : ok(miles) ? miles * 2 : null;

  // Flat price for popular destinations when the pickup is near home base.
  if (dest && (billable == null || billable <= dest.miles * 2 * 1.25)) {
    return { amount: dest.prices[vehicle], method: "flat" as const };
  }
  if (billable == null) return null;
  const raw = PRICING.base[vehicle] + billable * PRICING.perMile[vehicle];
  return { amount: Math.max(PRICING.minimumFare[vehicle], round(raw)), method: "distance" as const };
}

export function calculatePrice(input: PriceInput): PriceResult {
  const lines: PriceLine[] = [];
  let method: "flat" | "distance" | "hourly";

  if (input.tripType === "hourly") {
    const hours = Math.max(PRICING.hourly.minHours, Math.ceil(input.hours || PRICING.hourly.minHours));
    const rate = PRICING.hourly.rate[input.vehicle];
    lines.push({ key: "hourly", amount: hours * rate, detail: `${hours}×${rate}` });
    method = "hourly";
  } else {
    const leg = oneWayPrice(input.vehicle, input.miles, input.destinationId, input.loopMiles);
    if (!leg) return { kind: "quote", reason: "unknown_distance" };
    method = leg.method;
    lines.push({ key: "leg1", amount: leg.amount });
    if (input.tripType === "roundtrip") {
      lines.push({ key: "leg2", amount: leg.amount });
      const discount = round(leg.amount * 2 * PRICING.roundTripDiscount);
      if (discount > 0) lines.push({ key: "discount", amount: -discount });
    }
  }
  if (input.childSeat) lines.push({ key: "childSeat", amount: PRICING.childSeat });
  const total = lines.reduce((s, l) => s + l.amount, 0);
  return { kind: "price", total, lines, method };
}

export const money = (n: number) => "$" + n.toLocaleString("en-US");
