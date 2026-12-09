// time.ts — src/lib/time.ts
// Booking times are local to Southern California.
import { BUSINESS } from "@/config/business";

/** Current local time in the business time zone as "YYYY-MM-DDTHH:mm". */
export function localNow(offsetHours = 0): string {
  const d = new Date(Date.now() + offsetHours * 3600e3);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: BUSINESS.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

/** True when date + time is at least `hours` from now (string compare works for this format). */
export function hasNotice(date: string, time: string, hours: number): boolean {
  return `${date}T${time}` >= localNow(hours);
}
