// page.tsx — src/app/pay/[code]/page.tsx
// Payment page for one booking (the link A.T. texts after quoting a price).
import { notFound } from "next/navigation";
import { supabase, cardEnabled } from "@/lib/server";
import type { BookingRow } from "@/lib/bookings";
import PayView from "./PayView";

export const dynamic = "force-dynamic";

export default async function PayPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const { data } = await supabase().from("bookings").select("*").eq("code", decodeURIComponent(code).toUpperCase()).maybeSingle<BookingRow>();
  if (!data) notFound();
  return (
    <PayView
      code={data.code}
      lang={data.lang}
      status={data.status}
      total={data.price_cents ? data.price_cents / 100 : null}
      method={data.payment_method ?? "zelle"}
      summary={`${data.pickup_date} · ${data.pickup_time} · ${data.trip_type === "hourly" ? data.pickup : `${data.pickup} → ${data.dropoff ?? ""}`}`}
      cardEnabled={cardEnabled()}
    />
  );
}
