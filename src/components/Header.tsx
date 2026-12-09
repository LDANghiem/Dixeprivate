// Header.tsx — src/components/Header.tsx
"use client";
import { BUSINESS } from "@/config/business";
import type { Lang } from "@/lib/i18n";

export default function Header({
  lang,
  onLang,
  title,
  hello,
}: {
  lang: Lang;
  onLang: (l: Lang) => void;
  title: string;
  hello?: string;
}) {
  return (
    <header className="hdr">
      <div className="hdr-in">
        <div className="top">
          <a className="brand" href="/" aria-label={BUSINESS.name}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-dixe-light.svg" alt={BUSINESS.name} width={120} height={39} />
          </a>
          <div className="lang" role="group" aria-label="Language / Ngôn ngữ">
            <button type="button" className={lang === "vi" ? "on" : ""} aria-pressed={lang === "vi"} onClick={() => onLang("vi")}>VI</button>
            <button type="button" className={lang === "en" ? "on" : ""} aria-pressed={lang === "en"} onClick={() => onLang("en")}>EN</button>
          </div>
        </div>
        <div className="hdr-title">
          {hello ? <p className="hello">{hello}</p> : <div style={{ height: 18 }} />}
          <h1>{title}</h1>
          <p className="sub">{lang === "vi" ? BUSINESS.taglineVi : BUSINESS.taglineEn}</p>
        </div>
      </div>
    </header>
  );
}
