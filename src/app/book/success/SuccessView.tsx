// SuccessView.tsx — src/app/book/success/SuccessView.tsx
"use client";
import { useState } from "react";
import Header from "@/components/Header";
import { BUSINESS } from "@/config/business";
import { T, type Lang } from "@/lib/i18n";

export default function SuccessView({ code }: { code: string }) {
  const [lang, setLang] = useState<Lang>("vi");
  const t = T[lang];
  return (
    <div className="wrap">
      <Header lang={lang} onLang={setLang} title={t.paidTitle} />
      <main className="body">
        <section className="card done">
          <span className="tick" aria-hidden="true">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#0F5E57" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5 9-10" /></svg>
          </span>
          <h2 style={{ fontSize: 22, justifyContent: "center" }}>{t.paidTitle}</h2>
          <p className="note" style={{ fontSize: 15 }}>{t.paidText}</p>
          {code && <p className="note">{t.code}: <b>{code}</b></p>}
        </section>
        <a className="btn ghost" href="/">{t.newBooking}</a>
      </main>
      <footer className="foot">{BUSINESS.name} · {t.help} <a href={`tel:${BUSINESS.phone}`}>{BUSINESS.phoneDisplay}</a></footer>
    </div>
  );
}
