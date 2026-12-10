// route.ts — src/app/api/payment-sent/route.ts
// Customer taps "I've sent the payment" (Zelle/Venmo). A.T. still checks the money before confirming.
import { NextResponse } from "next/server";
import { BUSINESS } from "@/config/business";
import { supabase, sendSms } from "@/lib/server";
import { emailOwner } from "@/lib/email";
import type { BookingRow } from "@/lib/bookings";
import { money } from "@/lib/pricing";

export async function POST(req: Request) {
  const { code, method } = (await req.json().catch(() => ({}))) as { code?: string; method?: string };
  if (!code) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const pm = method === "venmo" ? "venmo" : "zelle";
  const { data } = await supabase()
    .from("bookings")
    .update({ customer_says_paid: true, payment_method: pm })
    .eq("code", code)
    .eq("status", "awaiting_payment")
    .select()
    .maybeSingle<BookingRow>();
  if (data) {
    await emailOwner(
      `Khách báo đã chuyển tiền · Payment sent ${data.code}`,
      `${data.customer_name} says they sent ${money((data.price_cents ?? 0) / 100)} by ${pm.toUpperCase()} (note ${data.code}).\nCheck your ${pm === "venmo" ? "Venmo" : "bank"} app, then tap "Mark paid" in /admin.`
    );
    await sendSms(
      process.env.OWNER_PHONE || BUSINESS.phone,
      `${data.code}: ${data.customer_name} says they sent ${money((data.price_cents ?? 0) / 100)} by ${pm.toUpperCase()}. Check and confirm in /admin.`
    );
  }
  return NextResponse.json({ ok: true });
}
