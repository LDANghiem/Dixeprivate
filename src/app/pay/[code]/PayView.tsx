// PayView.tsx — src/app/pay/[code]/PayView.tsx
"use client";
import { useState } from "react";
import Header from "@/components/Header";
import PaymentPanel from "@/components/PaymentPanel";
import { BUSINESS } from "@/config/business";
import { T, type Lang } from "@/lib/i18n";

export default function PayView(props: {
  code: string;
  lang: Lang;
  status: string;
  total: number | null;
  method: "card" | "zelle" | "venmo";
  summary: string;
  cardEnabled: boolean;
}) {
  const [lang, setLang] = useState<Lang>(props.lang);
  const t = T[lang];
  const payable = props.status === "awaiting_payment" && props.total;
  const paid = ["paid", "confirmed", "completed"].includes(props.status);
  return (
    <div className="wrap">
      <Header lang={lang} onLang={setLang} title={paid ? t.paidTitle : t.payTitle} />
      <main className="body">
        <section className="card">
          <div className="line"><span>{t.code}</span><b style={{ color: "var(--ink)" }}>{props.code}</b></div>
          <p className="note">{props.summary}</p>
        </section>
        {payable ? (
          <PaymentPanel lang={lang} code={props.code} total={props.total!} initial={props.method} cardEnabled={props.cardEnabled} />
        ) : (
          <section className="card done">
            <h2 style={{ fontSize: 20, justifyContent: "center" }}>{paid ? t.paidTitle : t.quoteTitle}</h2>
            <p className="note" style={{ fontSize: 15 }}>{paid ? t.paidText : t.quoteText}</p>
          </section>
        )}
      </main>
      <footer className="foot">{BUSINESS.name} · {t.help} <a href={`tel:${BUSINESS.phone}`}>{BUSINESS.phoneDisplay}</a></footer>
    </div>
  );
}
