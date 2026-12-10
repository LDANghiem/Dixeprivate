// route.ts — src/app/api/admin/bookings/route.ts
// Admin: list bookings (GET) and update one (PATCH): set a quote price, mark paid, confirm, cancel.
import { NextResponse } from "next/server";
import { isAdmin, supabase, sendSms } from "@/lib/server";
import { customerConfirmText, customerQuoteText, siteUrl, type BookingRow } from "@/lib/bookings";
import { sendEmail } from "@/lib/email";
import { confirmMessage, quoteMessage } from "@/lib/messages";
import { localNow } from "@/lib/time";

const STATUSES = ["quote_requested", "awaiting_payment", "paid", "confirmed", "completed", "cancelled"] as const;

export async function GET(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const view = new URL(req.url).searchParams.get("view") || "upcoming";
  let q = supabase().from("bookings").select("*");
  const today = localNow().slice(0, 10);
  if (view === "upcoming") q = q.gte("pickup_date", today).not("status", "in", "(cancelled,completed)").order("pickup_date").order("pickup_time");
  else q = q.order("created_at", { ascending: false }).limit(200);
  const { data, error } = await q;
  if (error) return NextResponse.json({ error: "server" }, { status: 500 });
  return NextResponse.json({ bookings: data });
}

export async function PATCH(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as {
    id?: string;
    status?: (typeof STATUSES)[number];
    price?: number; // dollars, for quotes
    adminNote?: string;
    notifyCustomer?: boolean;
  };
  if (!b.id) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const patch: Record<string, unknown> = {};
  if (b.status && STATUSES.includes(b.status)) patch.status = b.status;
  if (typeof b.adminNote === "string") patch.admin_note = b.adminNote.slice(0, 500);
  if (typeof b.price === "number" && b.price > 0) {
    patch.price_cents = Math.round(b.price * 100);
    patch.price_lines = [{ key: "leg1", amount: b.price }];
    if (!b.status) patch.status = "awaiting_payment";
  }

  const { data, error } = await supabase().from("bookings").update(patch).eq("id", b.id).select().single<BookingRow>();
  if (error || !data) return NextResponse.json({ error: "server" }, { status: 500 });

  if (b.notifyCustomer) {
    // Email goes out automatically; text only when Twilio is connected (otherwise A.T. sends it from his phone).
    if (patch.price_cents && data.status === "awaiting_payment") {
      await sendEmail(data.customer_email, quoteMessage(data, siteUrl()));
      await sendSms(data.customer_phone, customerQuoteText(data));
    } else if (data.status === "confirmed") {
      await sendEmail(data.customer_email, confirmMessage(data));
      await sendSms(data.customer_phone, customerConfirmText(data));
    }
  }
  return NextResponse.json({ booking: data });
}
