// server.ts — src/lib/server.ts
// Server-only helpers: Supabase, Stripe, Google Maps, SMS, admin login.
import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import Stripe from "stripe";
import crypto from "node:crypto";
import { cookies } from "next/headers";

/* ---------- Supabase ---------- */
let _sb: SupabaseClient | null = null;
export function supabase(): SupabaseClient {
  if (!_sb) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) throw new Error("Supabase is not configured (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).");
    _sb = createClient(url, key, { auth: { persistSession: false } });
  }
  return _sb;
}

/* ---------- Stripe ---------- */
export const cardEnabled = () => Boolean(process.env.STRIPE_SECRET_KEY);
let _stripe: Stripe | null = null;
export function stripe(): Stripe {
  if (!_stripe) {
    if (!process.env.STRIPE_SECRET_KEY) throw new Error("Stripe is not configured.");
    _stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  }
  return _stripe;
}

/* ---------- Google Maps (Places API New + Routes API) ---------- */
const GKEY = () => process.env.GOOGLE_MAPS_API_KEY || "";
export const mapsEnabled = () => Boolean(GKEY());

export async function placeSuggestions(input: string, lang: string): Promise<string[]> {
  if (!mapsEnabled() || input.trim().length < 3) return [];
  try {
    const res = await fetch("https://places.googleapis.com/v1/places:autocomplete", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": GKEY() },
      body: JSON.stringify({
        input,
        includedRegionCodes: ["us"],
        languageCode: lang === "vi" ? "vi" : "en",
        // Bias toward Southern California
        locationBias: { circle: { center: { latitude: 33.75, longitude: -117.95 }, radius: 50000 } },
      }),
      cache: "no-store",
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { suggestions?: { placePrediction?: { text?: { text?: string } } }[] };
    return (data.suggestions ?? [])
      .map((s) => s.placePrediction?.text?.text)
      .filter((s): s is string => Boolean(s))
      .slice(0, 5);
  } catch {
    return [];
  }
}

/** Driving miles through the given addresses (pickup, stops…, drop-off). Null if unknown. */
export async function drivingMiles(addresses: string[]): Promise<number | null> {
  const list = addresses.map((a) => a.trim()).filter(Boolean);
  if (!mapsEnabled() || list.length < 2) return null;
  try {
    const res = await fetch("https://routes.googleapis.com/directions/v2:computeRoutes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": GKEY(),
        "X-Goog-FieldMask": "routes.distanceMeters",
      },
      body: JSON.stringify({
        origin: { address: list[0] },
        destination: { address: list[list.length - 1] },
        intermediates: list.slice(1, -1).map((address) => ({ address })),
        travelMode: "DRIVE",
      }),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { routes?: { distanceMeters?: number }[] };
    const m = data.routes?.[0]?.distanceMeters;
    return m ? Math.round((m / 1609.344) * 10) / 10 : null;
  } catch {
    return null;
  }
}

/** Trip miles and garage-to-garage loop miles, measured in parallel. */
export async function routeMiles(base: string, addresses: string[]): Promise<{ miles: number | null; loopMiles: number | null }> {
  const list = addresses.map((a) => a.trim()).filter(Boolean);
  if (list.length < 2) return { miles: null, loopMiles: null };
  const [miles, loopMiles] = await Promise.all([
    drivingMiles(list),
    base ? drivingMiles([base, ...list, base]) : Promise.resolve(null),
  ]);
  return { miles, loopMiles };
}

/* ---------- SMS via Twilio (fail-open: never blocks a booking) ---------- */
export const twilioEnabled = () =>
  Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM_NUMBER);
export async function sendSms(to: string, body: string): Promise<void> {
  const sid = process.env.TWILIO_ACCOUNT_SID, token = process.env.TWILIO_AUTH_TOKEN, from = process.env.TWILIO_FROM_NUMBER;
  if (!sid || !token || !from || !to) return;
  try {
    await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: "Basic " + Buffer.from(`${sid}:${token}`).toString("base64"),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ To: to, From: from, Body: body }),
    });
  } catch (e) {
    console.error("[sms] failed", e);
  }
}

/** Normalizes a US phone number to +1XXXXXXXXXX when possible. */
export function toE164(phone: string): string {
  const d = phone.replace(/\D/g, "");
  if (d.length === 10) return "+1" + d;
  if (d.length === 11 && d.startsWith("1")) return "+" + d;
  return phone.trim().startsWith("+") ? "+" + d : d;
}

/* ---------- Admin login (single password, signed cookie) ---------- */
const COOKIE = "dx_admin";
function adminToken(): string {
  const pw = process.env.ADMIN_PASSWORD || "";
  const secret = process.env.ADMIN_COOKIE_SECRET || "";
  return crypto.createHmac("sha256", secret).update("admin:" + pw).digest("hex");
}
export function checkPassword(pw: string): boolean {
  const real = process.env.ADMIN_PASSWORD || "";
  if (!real || !process.env.ADMIN_COOKIE_SECRET) return false;
  const a = Buffer.from(pw), b = Buffer.from(real);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
export async function setAdminCookie(): Promise<void> {
  (await cookies()).set(COOKIE, adminToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}
export async function clearAdminCookie(): Promise<void> {
  (await cookies()).delete(COOKIE);
}
export async function isAdmin(): Promise<boolean> {
  if (!process.env.ADMIN_PASSWORD || !process.env.ADMIN_COOKIE_SECRET) return false;
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return false;
  const expected = adminToken();
  return v.length === expected.length && crypto.timingSafeEqual(Buffer.from(v), Buffer.from(expected));
}

/* ---------- Booking codes ---------- */
export function newBookingCode(prefix: string): string {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let s = "";
  for (const b of crypto.randomBytes(5)) s += alphabet[b % alphabet.length];
  return `${prefix}-${s}`;
}
