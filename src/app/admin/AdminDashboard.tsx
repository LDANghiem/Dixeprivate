// AdminDashboard.tsx — src/app/admin/AdminDashboard.tsx
// Lists bookings and lets A.T. quote, mark paid, confirm, complete or cancel.
// Without Twilio, "Send price" and "Confirm & text" open A.T.'s own Messages app with the text written for him.
"use client";
import { useCallback, useEffect, useState } from "react";
import { DESTINATIONS, VEHICLES } from "@/config/business";
import { money } from "@/lib/pricing";
import type { BookingRow } from "@/lib/bookings";
import { confirmMessage, quoteMessage, smsLink } from "@/lib/messages";
import { vehicleLabel } from "@/config/fleet";
import QRCode from "qrcode";

const STATUS_LABEL: Record<BookingRow["status"], string> = {
  quote_requested: "Cần báo giá · Quote needed",
  awaiting_payment: "Chờ thanh toán · Awaiting payment",
  paid: "Đã trả · Paid",
  confirmed: "Đã xác nhận · Confirmed",
  completed: "Hoàn tất · Completed",
  cancelled: "Đã huỷ · Cancelled",
};

export default function AdminDashboard({ smsAuto = false }: { smsAuto?: boolean }) {
  const [view, setView] = useState<"upcoming" | "all">("upcoming");
  const [rows, setRows] = useState<BookingRow[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    const r = await fetch(`/api/admin/bookings?view=${view}`, { cache: "no-store" });
    if (r.status === 401) { window.location.reload(); return; }
    const d = await r.json();
    if (!r.ok) { setError("Không tải được dữ liệu · Could not load bookings"); return; }
    setRows(d.bookings);
  }, [view]);

  useEffect(() => { load(); }, [load]);

  async function update(id: string, body: Record<string, unknown>) {
    const r = await fetch("/api/admin/bookings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, ...body }) });
    if (!r.ok) { setError("Cập nhật thất bại · Update failed"); return; }
    await load();
  }

  return (
    <div className="admin">
      <div className="abar">
        <h1>DiXe · Admin</h1>
        <div className="acts">
          <button className={"chip" + (view === "upcoming" ? " on" : "")} onClick={() => setView("upcoming")}>Sắp tới · Upcoming</button>
          <button className={"chip" + (view === "all" ? " on" : "")} onClick={() => setView("all")}>Tất cả · All</button>
          <button className="btn ghost sm" onClick={load}>Tải lại · Refresh</button>
          <button className="btn ghost sm" onClick={async () => { await fetch("/api/admin/login", { method: "DELETE" }); window.location.reload(); }}>Đăng xuất · Sign out</button>
        </div>
      </div>
      <LinkMaker />
      {error && <p className="err" role="alert">{error}</p>}
      {!rows ? <p className="note">Đang tải… · Loading…</p> : rows.length === 0 ? <p className="note">Chưa có chuyến nào · No bookings yet.</p> : (
        <div className="blist">{rows.map((b) => <BookingCard key={b.id} b={b} onUpdate={update} onReload={load} smsAuto={smsAuto} />)}</div>
      )}
    </div>
  );
}

function BookingCard({
  b,
  onUpdate,
  onReload,
  smsAuto,
}: {
  b: BookingRow;
  onUpdate: (id: string, body: Record<string, unknown>) => Promise<void>;
  onReload: () => void;
  smsAuto: boolean;
}) {
  const [price, setPrice] = useState("");
  const [note, setNote] = useState(b.admin_note ?? "");
  const [busy, setBusy] = useState(false);
  const run = async (body: Record<string, unknown>) => { setBusy(true); await onUpdate(b.id, body); setBusy(false); };
  // Save in the background while the phone switches to the Messages app (keepalive lets it finish).
  const saveThenText = (body: Record<string, unknown>) => {
    fetch("/api/admin/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: b.id, ...body }),
      keepalive: true,
    }).finally(() => setTimeout(onReload, 800));
  };
  const [origin, setOrigin] = useState("");
  useEffect(() => { setOrigin(window.location.origin); }, []);
  const priceNum = Number(price);
  const quoteSms = smsLink(b.customer_phone, quoteMessage({ ...b, status: "awaiting_payment", price_cents: Math.round(priceNum * 100) }, origin).text);
  const confirmSms = smsLink(b.customer_phone, confirmMessage({ ...b, status: "confirmed", admin_note: note }).text);
  const vehicle = vehicleLabel(b.vehicle, "en");
  const route = b.trip_type === "hourly" ? `${b.pickup} · ${b.hours}h` : [b.pickup, ...(b.stops ?? []), b.dropoff].filter(Boolean).join(" → ");

  return (
    <article className="bk">
      <div className="hd">
        <b style={{ fontSize: 17 }}>{b.pickup_date} · {b.pickup_time}{b.trip_type === "roundtrip" && b.return_date ? `  ↩ ${b.return_date} ${b.return_time}` : ""}</b>
        <span className={"badge " + b.status}>{STATUS_LABEL[b.status]}</span>
      </div>
      <div style={{ fontSize: 15 }}>{route}</div>
      <div className="note" style={{ fontSize: 14 }}>
        <b style={{ color: "var(--ink)" }}>{b.code}</b> · {vehicle} · {b.passengers} pax · {b.bags} bags{b.child_seat ? " · child seat" : ""}{b.flight ? ` · ✈ ${b.flight}` : ""}{b.miles ? ` · ${Math.round(Number(b.miles))} mi` : ""}{b.loop_miles ? ` (${Math.round(Number(b.loop_miles))} mi garage-to-garage)` : ""}
      </div>
      <div style={{ fontSize: 15 }}>
        {b.customer_name} · <a href={`tel:${b.customer_phone}`}>{b.customer_phone}</a>{b.customer_email ? ` · ${b.customer_email}` : ""} · {b.lang.toUpperCase()}
      </div>
      {b.notes && <div className="warnbox">{b.notes}</div>}
      <div style={{ fontSize: 15 }}>
        <b>{b.price_cents ? money(b.price_cents / 100) : "—"}</b> · {b.payment_method ?? "—"}
        {b.customer_says_paid && b.status === "awaiting_payment" ? <span className="badge paid" style={{ marginLeft: 8 }}>Khách báo đã chuyển · Customer says paid</span> : null}
      </div>
      <div className="acts">
        {b.status === "quote_requested" && (
          <>
            <input className="in" type="number" inputMode="decimal" placeholder="Giá $ · Price" value={price} onChange={(e) => setPrice(e.target.value)} />
            {smsAuto || !(priceNum > 0) ? (
              <button className="btn sm" disabled={busy || !(priceNum > 0)} onClick={() => run({ price: priceNum, notifyCustomer: true })}>Gửi giá · Send price</button>
            ) : (
              <a className="btn sm" href={quoteSms} onClick={() => saveThenText({ price: priceNum, notifyCustomer: true })}>Gửi giá qua tin nhắn · Text price</a>
            )}
          </>
        )}
        {b.status === "awaiting_payment" && (
          <button className="btn sm" disabled={busy} onClick={() => run({ status: "paid" })}>Đã nhận tiền · Mark paid</button>
        )}
        {(b.status === "paid" || b.status === "awaiting_payment") && (
          <>
            <input className="in" style={{ width: 260 }} placeholder="Chauffeur, số ĐT · Driver, phone" value={note} onChange={(e) => setNote(e.target.value)} />
            {smsAuto ? (
              <button className="btn sm" disabled={busy} onClick={() => run({ status: "confirmed", adminNote: note, notifyCustomer: true })}>Xác nhận & nhắn khách · Confirm & text</button>
            ) : (
              <a className="btn sm" href={confirmSms} onClick={() => saveThenText({ status: "confirmed", adminNote: note, notifyCustomer: true })}>Xác nhận & nhắn khách · Confirm & text</a>
            )}
          </>
        )}
        {b.status === "confirmed" && <button className="btn ghost sm" disabled={busy} onClick={() => run({ status: "completed" })}>Hoàn tất · Complete</button>}
        {b.status === "confirmed" && !smsAuto && (
          <a className="btn ghost sm" href={smsLink(b.customer_phone, confirmMessage(b).text)}>Nhắn lại xác nhận · Text confirmation again</a>
        )}
        {!["cancelled", "completed"].includes(b.status) && (
          <button className="btn ghost sm" disabled={busy} onClick={() => { if (window.confirm(`Huỷ ${b.code}? · Cancel ${b.code}?`)) run({ status: "cancelled" }); }}>Huỷ · Cancel</button>
        )}
        {b.status === "awaiting_payment" && (
          <a className="btn ghost sm" href={`/pay/${b.code}`} target="_blank" rel="noopener">Link thanh toán · Pay link</a>
        )}
      </div>
    </article>
  );
}

/** Builds a personal booking link for a client: copy it, text it, or show/download a QR code. */
function LinkMaker() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [lang, setLang] = useState("vi");
  const [dest, setDest] = useState("");
  const [car, setCar] = useState("sedan");
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");
  const [qr, setQr] = useState("");
  useEffect(() => { setOrigin(window.location.origin); }, []);

  const qs = new URLSearchParams();
  if (name) qs.set("name", name);
  if (lang === "en") qs.set("lang", "en");
  if (dest) qs.set("dest", dest);
  if (car !== "sedan") qs.set("car", car);
  const url = `${origin}/${qs.toString() ? "?" + qs.toString() : ""}`;

  useEffect(() => {
    if (!origin) return;
    QRCode.toDataURL(url, { width: 600, margin: 2, color: { dark: "#0d1b1e", light: "#ffffff" } }).then(setQr).catch(() => setQr(""));
  }, [url, origin]);

  const greeting = name ? (lang === "en" ? `Hi ${name}, ` : `Chào ${name}, `) : "";
  const message =
    lang === "en"
      ? `${greeting}book your private ride with DiXe here: ${url}\nTip: add it to your home screen to book faster next time.`
      : `${greeting}anh/chị đặt xe riêng DiXe tại đây: ${url}\nMẹo: thêm vào màn hình chính để lần sau đặt nhanh hơn.`;
  const digits = phone.replace(/\D/g, "");
  const smsTo = digits.length === 10 ? "+1" + digits : digits ? "+" + digits : "";
  const smsHref = `sms:${smsTo}?&body=${encodeURIComponent(message)}`;

  return (
    <details className="card" style={{ marginBottom: 16 }}>
      <summary style={{ fontWeight: 700, cursor: "pointer" }}>Gửi link / QR cho khách · Send a client link or QR</summary>
      <div className="acts">
        <input className="in" placeholder="Tên khách · Name" value={name} onChange={(e) => setName(e.target.value)} />
        <input className="in" type="tel" placeholder="SĐT khách · Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <select className="in" value={lang} onChange={(e) => setLang(e.target.value)}><option value="vi">Tiếng Việt</option><option value="en">English</option></select>
        <select className="in" style={{ width: 180 }} value={dest} onChange={(e) => setDest(e.target.value)}>
          <option value="">— Điểm đến · Destination —</option>
          {DESTINATIONS.map((d) => <option key={d.id} value={d.id}>{d.en}</option>)}
        </select>
        <select className="in" value={car} onChange={(e) => setCar(e.target.value)}>{VEHICLES.map((v) => <option key={v.id} value={v.id}>{v.en}</option>)}</select>
      </div>
      <code style={{ overflowWrap: "anywhere", fontSize: 13 }}>{url}</code>
      <div className="acts">
        <a className="btn sm" href={smsHref}>Nhắn tin cho khách · Text this link</a>
        <button className="btn ghost sm" onClick={async () => { try { await navigator.clipboard.writeText(message); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ } }}>
          {copied ? "Đã chép · Copied" : "Chép tin nhắn · Copy message"}
        </button>
      </div>
      {qr && (
        <div className="qrbox">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt="QR code for this booking link" />
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <p className="note" style={{ maxWidth: 320 }}>Khách quét mã bằng camera điện thoại để mở trang đặt xe. · The client scans this with their phone camera to open the booking page.</p>
            <a className="btn ghost sm" href={qr} download={`dixe-qr${name ? "-" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-") : ""}.png`}>Tải mã QR · Download QR</a>
          </div>
        </div>
      )}
    </details>
  );
}