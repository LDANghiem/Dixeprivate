// messages.ts — src/lib/messages.ts
// Customer messages (text and email), in Vietnamese or English. Safe to use in the browser and on the server.
import { BUSINESS } from "@/config/business";
import { vehicleLabel } from "@/config/fleet";
import { money } from "@/lib/pricing";

export type MsgBooking = {
  code: string;
  lang: "vi" | "en";
  status: string;
  trip_type: string;
  pickup: string;
  stops?: string[] | null;
  dropoff: string | null;
  pickup_date: string;
  pickup_time: string;
  return_date?: string | null;
  return_time?: string | null;
  hours?: number | null;
  vehicle: string;
  customer_name: string;
  price_cents: number | null;
  payment_method?: string | null;
  admin_note?: string | null;
};

const fmtDate = (d: string, vi: boolean) => {
  const [y, m, day] = d.split("-");
  return vi ? `${day}/${m}/${y}` : `${m}/${day}/${y}`;
};
const fmtTime = (t: string, vi: boolean) => {
  if (vi) return t;
  const h = Number(t.slice(0, 2));
  return `${((h + 11) % 12) + 1}:${t.slice(3, 5)} ${h < 12 ? "AM" : "PM"}`;
};
// Vietnamese names put the given name last ("Nguyễn Văn Minh" → Minh); English names put it first ("Lan Tran" → Lan).
const firstName = (n: string, lang: "vi" | "en") => {
  const parts = n.trim().split(/\s+/);
  return (lang === "vi" ? parts[parts.length - 1] : parts[0]) || n;
};

/** The trip details as short lines, used in every message. */
export function tripLines(b: MsgBooking): string[] {
  const vi = b.lang === "vi";
  const route =
    b.trip_type === "hourly"
      ? `${b.pickup} (${b.hours} ${vi ? "giờ" : "hrs"})`
      : [b.pickup, ...(b.stops ?? []), b.dropoff].filter(Boolean).join(" → ");
  const lines = [
    `${vi ? "Mã" : "Booking"}: ${b.code}`,
    `${vi ? "Đón" : "Pickup"}: ${fmtDate(b.pickup_date, vi)} · ${fmtTime(b.pickup_time, vi)}`,
    `${vi ? "Chuyến" : "Trip"}: ${route}`,
  ];
  if (b.trip_type === "roundtrip" && b.return_date && b.return_time)
    lines.push(`${vi ? "Chiều về" : "Return"}: ${fmtDate(b.return_date, vi)} · ${fmtTime(b.return_time, vi)}`);
  lines.push(`${vi ? "Xe" : "Vehicle"}: ${vehicleLabel(b.vehicle, b.lang)}`);
  if (b.price_cents) lines.push(`${vi ? "Tổng" : "Total"}: ${money(b.price_cents / 100)}`);
  return lines;
}

/** Sent when A.T. confirms the ride (driver details in admin_note). */
export function confirmMessage(b: MsgBooking): { subject: string; text: string } {
  const vi = b.lang === "vi";
  const hi = vi ? `Chào anh/chị ${firstName(b.customer_name, b.lang)},` : `Hi ${firstName(b.customer_name, b.lang)},`;
  const lead = vi ? `${BUSINESS.name} xác nhận chuyến xe của anh/chị:` : `${BUSINESS.name} has confirmed your ride:`;
  const driver = b.admin_note ? [`${vi ? "Tài xế" : "Driver"}: ${b.admin_note}`] : [];
  const end = vi
    ? `Cần thay đổi gì, gọi hoặc nhắn ${BUSINESS.phoneDisplay}. Cảm ơn anh/chị!`
    : `Need to change anything? Call or text ${BUSINESS.phoneDisplay}. Thank you!`;
  return {
    subject: vi ? `Đã xác nhận chuyến ${b.code} · ${BUSINESS.name}` : `Your ride ${b.code} is confirmed · ${BUSINESS.name}`,
    text: [hi, lead, ...tripLines(b), ...driver, end].join("\n"),
  };
}

/** Sent when A.T. prices a quote request. */
export function quoteMessage(b: MsgBooking, siteUrl: string): { subject: string; text: string } {
  const vi = b.lang === "vi";
  const link = `${siteUrl.replace(/\/$/, "")}/pay/${b.code}`;
  const hi = vi ? `Chào anh/chị ${firstName(b.customer_name, b.lang)},` : `Hi ${firstName(b.customer_name, b.lang)},`;
  const lead = vi
    ? `Giá trọn gói cho chuyến ${b.code} là ${money((b.price_cents ?? 0) / 100)}.`
    : `Your all-in price for ${b.code} is ${money((b.price_cents ?? 0) / 100)}.`;
  const pay = vi ? `Thanh toán để giữ chỗ: ${link}` : `Pay here to hold your ride: ${link}`;
  return {
    subject: vi ? `Báo giá chuyến ${b.code} · ${BUSINESS.name}` : `Your price for ${b.code} · ${BUSINESS.name}`,
    text: [hi, lead, ...tripLines(b), pay, vi ? `Cần giúp: ${BUSINESS.phoneDisplay}` : `Questions: ${BUSINESS.phoneDisplay}`].join("\n"),
  };
}

/** Sent right after the customer books. */
export function receivedMessage(b: MsgBooking, siteUrl: string): { subject: string; text: string } {
  const vi = b.lang === "vi";
  const hi = vi ? `Chào anh/chị ${firstName(b.customer_name, b.lang)},` : `Hi ${firstName(b.customer_name, b.lang)},`;
  const link = `${siteUrl.replace(/\/$/, "")}/pay/${b.code}`;
  let next: string;
  if (b.status === "quote_requested")
    next = vi ? "Chúng tôi sẽ nhắn giá trọn gói trong vòng 1 giờ." : "We'll send your all-in price within 1 hour.";
  else if (b.status === "paid" || b.status === "confirmed")
    next = vi ? "Đã nhận thanh toán. Chúng tôi sẽ gửi thông tin tài xế trước chuyến đi." : "Payment received. We'll send your driver's details before the trip.";
  else
    next = vi
      ? `Chuyến xe được giữ khi chúng tôi nhận được tiền. Thanh toán tại: ${link}`
      : `Your ride is held once we receive payment. Pay here: ${link}`;
  return {
    subject: vi ? `Đã nhận yêu cầu đặt xe ${b.code} · ${BUSINESS.name}` : `We received your booking ${b.code} · ${BUSINESS.name}`,
    text: [hi, vi ? `Cảm ơn anh/chị đã đặt xe với ${BUSINESS.name}.` : `Thank you for booking with ${BUSINESS.name}.`, ...tripLines(b), next, vi ? `Cần giúp: ${BUSINESS.phoneDisplay}` : `Questions: ${BUSINESS.phoneDisplay}`].join("\n"),
  };
}

/** A tap-to-send link that opens the phone's Messages app with the text filled in. */
export function smsLink(phone: string, body: string): string {
  return `sms:${phone}?&body=${encodeURIComponent(body)}`;
}
