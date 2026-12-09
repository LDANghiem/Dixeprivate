// Shell.tsx — src/components/Shell.tsx
// Page frame: full-width header band, brand panel on wide screens, content column, footer.
"use client";
import { BUSINESS } from "@/config/business";
import { T, type Lang } from "@/lib/i18n";
import Header from "./Header";
import InstallPrompt from "./InstallPrompt";

const Diamond = () => (
  <svg className="dia" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 0.5L13.5 7L7 13.5L0.5 7Z" fill="#C6A15B" /></svg>
);

function BrandPanel({ lang }: { lang: Lang }) {
  const p = T[lang].panel;
  return (
    <aside className="brandpanel" aria-label={p.aria}>
      <p className="bp-eyebrow">{p.eyebrow}</p>
      <h2 className="bp-title">
        {(lang === "vi" ? BUSINESS.taglineVi : BUSINESS.taglineEn)
          .split(/(?<=\.)\s+/)
          .map((line) => <span key={line} style={{ display: "block" }}>{line}</span>)}
      </h2>
      <p className="bp-lead">{p.lead}</p>
      <ul className="bp-list">
        {p.points.map((pt) => (
          <li key={pt.title}>
            <Diamond />
            <div><b>{pt.title}</b><span>{pt.text}</span></div>
          </li>
        ))}
      </ul>
      <div className="bp-contact">
        <p className="bp-label">{p.contact}</p>
        <a className="bp-phone" href={`tel:${BUSINESS.phone}`}>{BUSINESS.phoneDisplay}</a>
        <div className="bp-actions">
          <a href={`tel:${BUSINESS.phone}`}>{p.call}</a>
          <a href={`sms:${BUSINESS.phone}`}>{p.text}</a>
          {BUSINESS.zaloPhone ? <a href={`https://zalo.me/${BUSINESS.zaloPhone}`} target="_blank" rel="noopener">Zalo</a> : null}
        </div>
      </div>
      <p className="bp-area">{p.area}</p>
    </aside>
  );
}

export default function Shell({
  lang,
  onLang,
  title,
  hello,
  children,
}: {
  lang: Lang;
  onLang: (l: Lang) => void;
  title: string;
  hello?: string;
  children: React.ReactNode;
}) {
  const t = T[lang];
  return (
    <div className="shell">
      <Header lang={lang} onLang={onLang} title={title} hello={hello} />
      <div className="layout">
        <BrandPanel lang={lang} />
        <div className="col">
          <h1 className="col-title">{title}</h1>
          <main className="body">{children}</main>
          <div className="install-wrap"><InstallPrompt lang={lang} /></div>
          <footer className="foot">
            {BUSINESS.name} · {t.help} <a href={`tel:${BUSINESS.phone}`}>{BUSINESS.phoneDisplay}</a>
            {BUSINESS.zaloPhone ? <> · <a href={`https://zalo.me/${BUSINESS.zaloPhone}`} target="_blank" rel="noopener">Zalo</a></> : null}
          </footer>
        </div>
      </div>
    </div>
  );
}
