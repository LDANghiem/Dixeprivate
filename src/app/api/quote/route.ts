// route.ts — src/app/api/quote/route.ts
// Live price preview: measures the route (if Google Maps is set up) and prices it.
import { NextResponse } from "next/server";
import { calculatePrice, type TripType } from "@/lib/pricing";
import { routeMiles, mapsEnabled } from "@/lib/server";
import { BUSINESS, type VehicleId } from "@/config/business";

export async function POST(req: Request) {
  try {
    const b = (await req.json()) as {
      tripType: TripType;
      vehicle: VehicleId;
      pickup?: string;
      stops?: string[];
      dropoff?: string;
      destinationId?: string | null;
      hours?: number;
      childSeat?: boolean;
    };
    let miles: number | null = null, loopMiles: number | null = null;
    if (b.tripType !== "hourly" && b.pickup && b.dropoff) {
      ({ miles, loopMiles } = await routeMiles(BUSINESS.baseAddress, [b.pickup, ...(b.stops ?? []), b.dropoff]));
    }
    const price = calculatePrice({
      tripType: b.tripType,
      vehicle: b.vehicle,
      destinationId: b.destinationId,
      miles,
      loopMiles,
      hours: b.hours,
      childSeat: b.childSeat,
    });
    return NextResponse.json({ miles, loopMiles, price, mapsEnabled: mapsEnabled() });
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
}
