// PaymentPanel.tsx — src/components/PaymentPanel.tsx
// Shows how to pay a booking: card (Stripe), Zelle (QR + handle) or Venmo (QR + deep link).
"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { PAYMENTS } from "@/config/business";
import { T, type Lang } from "@/lib/i18n";
import { money } from "@/lib/pricing";

type Method = "card" | "zelle" | "venmo";

function Qr({ src, text, fallback }: { src?: string; text?: string; fallback: string }) {
  const [url, setUrl] = useState<string | null>(src ?? null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!src && text) QRCode.toDataURL(text, { width: 400, margin: 1 }).then(setUrl).catch(() => setFailed(true));
  }, [src, text]);
  if (failed || !url) return <div className="qr"><span className="note" style={{ padding: 16 }}>{fallback}</span></div>;
  // eslint-disable-next-line @next/next/no-img-element
  return <div className="qr"><img src={url} alt="QR" onError={() => setFailed(true)} /></div>;
}

export default function PaymentPanel({
  lang,
  code,
  total,
  initial,
  cardEnabled,
}: {
  lang: Lang;
  code: string;
  total: number;
  initial: Method;
  cardEnabled: boolean;
}) {
  const t = T[lang];
  const methods: Method[] = [...(cardEnabled ? (["card"] as Method[]) : []), "zelle", "venmo"];
  const [m, setM] = useState<Method>(methods.includes(initial) ? initial : methods[0]);
  const [copied, setCopied] = useState(false);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const venmoLink = `https://venmo.com/${encodeURIComponent(PAYMENTS.venmo.username)}?txn=pay&amount=${total}&note=${encodeURIComponent(code)}`;

  async function payCard() {
    setBusy(true);
    try {
      const r = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
      const d = await r.json();
      if (d.url) window.location.href = d.url;
      else setBusy(false);
    } catch {
      setBusy(false);
    }
  }
  async function markSent() {
    setBusy(true);
    await fetch("/api/payment-sent", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, method: m }) }).catch(() => {});
    setSent(true);
    setBusy(false);
  }

  if (sent) {
    return (
      <section className="card done">
        <span className="tick" aria-hidden="true">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#0F5E57" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5 9-10" /></svg>
        </span>
        <h2 style={{ fontSize: 22, justifyContent: "center" }}>{t.doneTitle}</h2>
        <p className="note" style={{ fontSize: 15 }}>{t.doneText}</p>
        <p className="note">{t.code}: <b>{code}</b></p>
      </section>
    );
  }

  return (
    <section className="card">
      <h2>{t.payTitle}</h2>
      <p className="note">{t.payIntro}</p>
      <div className="seg" role="group" style={{ gridTemplateColumns: `repeat(${methods.length}, minmax(0, 1fr))` }}>
        {methods.map((id) => (
          <button key={id} type="button" className={"chip" + (m === id ? " on" : "")} aria-pressed={m === id} onClick={() => setM(id)}>
            {id === "card" ? t.card : id === "zelle" ? t.zelle : t.venmo}
          </button>
        ))}
      </div>
      <div className="paybox">
        <div className="amt">{t.amount}: <b>{money(total)}</b></div>
        <div className="memo">{t.memo}: <b>{code}</b></div>
        {m === "card" && (
          <button type="button" className="btn" onClick={payCard} disabled={busy}>
            {busy ? t.submitting : `${t.card} · ${money(total)}`}
          </button>
        )}
        {m === "zelle" && (
          <>
            <Qr src={PAYMENTS.zelle.qrImage} fallback={t.noQr} />
            <p className="note" style={{ fontSize: 14 }}>{t.zelleHow}</p>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", justifyContent: "center" }}>
              <b>{PAYMENTS.zelle.name} · {PAYMENTS.zelle.handle}</b>
              <button
                type="button"
                className="btn ghost sm"
                onClick={async () => {
                  try { await navigator.clipboard.writeText(PAYMENTS.zelle.handle); setCopied(true); } catch { /* ignore */ }
                }}
              >
                {copied ? t.copied : t.copy}
              </button>
            </div>
          </>
        )}
        {m === "venmo" && (
          <>
            <Qr text={venmoLink} fallback={t.noQr} />
            <p className="note" style={{ fontSize: 14 }}>{t.venmoHow}</p>
            <a className="btn" href={venmoLink} target="_blank" rel="noopener">{t.openVenmo} · @{PAYMENTS.venmo.username}</a>
          </>
        )}
      </div>
      {m !== "card" && (
        <button type="button" className="btn ghost" onClick={markSent} disabled={busy}>{t.paidDone}</button>
      )}
    </section>
  );
}
