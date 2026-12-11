// Header.tsx — src/components/Header.tsx
"use client";
import { BUSINESS } from "@/config/business";
import { T, type Lang } from "@/lib/i18n";

export default function Header({
  lang,
  onLang,
  title,
  hello,
  home = false,
}: {
  lang: Lang;
  onLang: (l: Lang) => void;
  title: string;
  hello?: string;
  home?: boolean;
}) {
  const h = T[lang].home;
  return (
    <header className={"hdr" + (home ? " hdr-home" : "")}>
      <div className="hdr-in">
        <div className="top">
          <a className="brand" href="/" aria-label={BUSINESS.name}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-dixe-light.svg" alt={BUSINESS.name} width={120} height={39} />
          </a>
          {home && (
            <nav className="hdr-nav" aria-label="Main">
              <a href="#services">{h.nav.services}</a>
              <a href="#fares">{h.nav.fares}</a>
              <a href="#book">{h.nav.book}</a>
            </nav>
          )}
          <div className="hdr-right">
            {home && (
              <a className="hdr-call" href={`tel:${BUSINESS.phone}`} aria-label={`${h.call} ${BUSINESS.phoneDisplay}`}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" /></svg>
                <span>{BUSINESS.phoneDisplay}</span>
              </a>
            )}
            <div className="lang" role="group" aria-label="Language / Ngôn ngữ">
              <button type="button" className={lang === "vi" ? "on" : ""} aria-pressed={lang === "vi"} onClick={() => onLang("vi")}>VI</button>
              <button type="button" className={lang === "en" ? "on" : ""} aria-pressed={lang === "en"} onClick={() => onLang("en")}>EN</button>
            </div>
          </div>
        </div>
        {!home && (
          <div className="hdr-title">
            {hello ? <p className="hello">{hello}</p> : <div style={{ height: 18 }} />}
            <h1>{title}</h1>
            <p className="sub">{lang === "vi" ? BUSINESS.taglineVi : BUSINESS.taglineEn}</p>
          </div>
        )}
      </div>
    </header>
  );
}
