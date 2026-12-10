// route.ts — src/app/api/stripe/webhook/route.ts
// Stripe calls this after a card payment. Marks the booking paid.
import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { BUSINESS } from "@/config/business";
import { stripe, supabase, sendSms } from "@/lib/server";
import { emailOwner } from "@/lib/email";
import type { BookingRow } from "@/lib/bookings";

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const sig = req.headers.get("stripe-signature");
  if (!secret || !sig) return NextResponse.json({ error: "not_configured" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await req.text(), sig, secret);
  } catch (e) {
    console.error("[webhook] bad signature", e);
    return NextResponse.json({ error: "bad_signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const s = event.data.object as Stripe.Checkout.Session;
    const id = s.metadata?.booking_id;
    if (id && s.payment_status === "paid") {
      const { data } = await supabase()
        .from("bookings")
        .update({ status: "paid", stripe_session_id: s.id, payment_method: "card" })
        .eq("id", id)
        .in("status", ["awaiting_payment", "quote_requested"])
        .select()
        .maybeSingle<BookingRow>();
      if (data) await emailOwner(`Đã thanh toán thẻ · Paid by card ${data.code}`, `${data.customer_name} paid by card for ${data.code} (${data.pickup_date} ${data.pickup_time}).\nConfirm the driver in /admin.`);
      if (data) await sendSms(process.env.OWNER_PHONE || BUSINESS.phone, `PAID by card: ${data.code} · ${data.customer_name}. Confirm the driver in /admin.`);
    }
  }
  return NextResponse.json({ received: true });
}
