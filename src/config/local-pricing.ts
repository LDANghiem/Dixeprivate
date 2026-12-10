// local-pricing.ts — src/config/local-pricing.ts
// Pricing for short trips (A.T. can edit these numbers).
import type { VehicleId } from "@/config/business";

export const LOCAL_PRICING = {
  // Trips up to this many miles use local pricing.
  localUpToMiles: 25,
  // Trips from this many miles use full garage-to-garage pricing. In between, the two are blended smoothly.
  longFromMiles: 35,
  // Local rate per trip mile (on top of the base fare in business.ts).
  perMile: { sedan: 2.5, suv: 3.1, van: 4.2 } as Record<VehicleId, number>,
  // Empty driving to the pickup and back home that is included in local prices.
  // Extra empty miles beyond this are charged at the normal per-mile rate in business.ts.
  includedEmptyMiles: 30,
  // Trips longer than this (one way) are quoted by A.T. instead of priced automatically.
  maxAutoPriceMiles: 450,
};
