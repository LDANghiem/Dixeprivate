// page.tsx — src/app/page.tsx
// Booking page. Personal links prefill it, e.g. /?name=Minh&lang=en&dest=lax&car=suv&date=2027-02-03&time=14:30
import BookingForm, { type Prefill } from "@/components/BookingForm";
import { cardEnabled, mapsEnabled } from "@/lib/server";

export const dynamic = "force-dynamic";

const pick = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.slice(0, 200);

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const trip = pick(sp.trip);
  const car = pick(sp.car);
  const prefill: Prefill = {
    lang: pick(sp.lang) === "en" ? "en" : "vi",
    name: pick(sp.name),
    phone: pick(sp.phone),
    trip: trip === "roundtrip" || trip === "hourly" ? trip : trip === "oneway" ? "oneway" : undefined,
    pickup: pick(sp.pickup),
    dropoff: pick(sp.dropoff),
    dest: pick(sp.dest),
    date: /^\d{4}-\d{2}-\d{2}$/.test(pick(sp.date) ?? "") ? pick(sp.date) : undefined,
    time: /^\d{2}:\d{2}$/.test(pick(sp.time) ?? "") ? pick(sp.time) : undefined,
    car: car === "suv" || car === "van" || car === "sedan" ? car : undefined,
    flight: pick(sp.flight),
    hours: pick(sp.hours),
  };
  return <BookingForm prefill={prefill} cardEnabled={cardEnabled()} mapsEnabled={mapsEnabled()} />;
}
