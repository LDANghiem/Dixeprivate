// route.ts — src/app/api/places/route.ts
// Address suggestions while the customer types (Google Places, server-side so the key stays private).
import { NextResponse } from "next/server";
import { placeSuggestions } from "@/lib/server";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").slice(0, 120);
  const lang = searchParams.get("lang") || "vi";
  const suggestions = await placeSuggestions(q, lang);
  return NextResponse.json({ suggestions });
}
