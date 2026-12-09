// route.ts — src/app/api/checkout/route.ts
// Starts a Stripe card payment for an existing booking (used on the /pay/[code] page).
import { NextResponse } from "next/server";
import { supabase, cardEnabled } from "@/lib/server";
import { createCheckout, type BookingRow } from "@/lib/bookings";

export async function POST(req: Request) {
  if (!cardEnabled()) return NextResponse.json({ error: "card_disabled" }, { status: 422 });
  const { code } = (await req.json().catch(() => ({}))) as { code?: string };
  if (!code) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const { data } = await supabase().from("bookings").select("*").eq("code", code).maybeSingle<BookingRow>();
  if (!data || data.status !== "awaiting_payment" || !data.price_cents)
    return NextResponse.json({ error: "not_payable" }, { status: 422 });
  try {
    const url = await createCheckout(data);
    await supabase().from("bookings").update({ payment_method: "card" }).eq("id", data.id);
    return NextResponse.json({ url });
  } catch (e) {
    console.error("[checkout] failed", e);
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
