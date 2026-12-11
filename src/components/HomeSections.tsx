// HomeSections.tsx — src/components/HomeSections.tsx
// Home page sections: hero, trust bar, fixed-fare panel, services, how it works, footer.
"use client";
import { BUSINESS, DESTINATIONS, PRICING } from "@/config/business";
import { BRAND } from "@/config/brand";
import { defaultVehicle } from "@/config/fleet";
import { T, type Lang } from "@/lib/i18n";
import { money, OTHER_DESTINATION } from "@/lib/pricing";

const Diamond = ({ size = 12 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden="true" className="dia"><path d="M7 0.5L13.5 7L7 13.5L0.5 7Z" fill="#C6A15B" /></svg>
);

/** Asks the booking form to select a destination, then scrolls to it. */
export function chooseDestination(id: string) {
  window.dispatchEvent(new CustomEvent("dixe:dest", { detail: id }));
  document.getElementById("book")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

/** Night-road artwork: light trails sweeping toward a warm horizon (vector, loads instantly). */
function HeroArt() {
  return (
    <svg className="hero-art" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="hx-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0d1211" />
          <stop offset="1" stopColor="#17201e" />
        </linearGradient>
        <radialGradient id="hx-glow" cx="0.78" cy="0.42" r="0.55">
          <stop offset="0" stopColor="#c6a15b" stopOpacity="0.22" />
          <stop offset="0.5" stopColor="#c6a15b" stopOpacity="0.06" />
          <stop offset="1" stopColor="#c6a15b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hx-trail" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#c6a15b" stopOpacity="0" />
          <stop offset="0.55" stopColor="#d9bb7f" stopOpacity="0.55" />
          <stop offset="1" stopColor="#f3e2bb" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id="hx-trail2" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#f6f2ea" stopOpacity="0" />
          <stop offset="1" stopColor="#f6f2ea" stopOpacity="0.55" />
        </linearGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#hx-bg)" />
      <rect width="1600" height="900" fill="url(#hx-glow)" />
      <path d="M0 610 C 520 590, 980 470, 1600 420" stroke="#c6a15b" strokeOpacity="0.18" strokeWidth="1" fill="none" />
      <g fill="none" strokeLinecap="round">
        <path d="M-40 900 C 420 760, 860 600, 1250 470 S 1520 400, 1640 380" stroke="url(#hx-trail)" strokeWidth="2.2" />
        <path d="M-40 940 C 460 790, 900 630, 1270 495 S 1530 420, 1640 402" stroke="url(#hx-trail)" strokeWidth="1.2" />
        <path d="M120 960 C 560 820, 960 660, 1300 520 S 1540 440, 1640 424" stroke="url(#hx-trail2)" strokeWidth="1" />
        <path d="M-80 860 C 380 730, 820 580, 1230 455 S 1500 392, 1640 366" stroke="url(#hx-trail2)" strokeWidth="0.8" />
      </g>
    </svg>
  );
}

export function Hero({ lang, hello }: { lang: Lang; hello?: string }) {
  const h = T[lang].home;
  const tagline = (lang === "vi" ? BUSINESS.taglineVi : BUSINESS.taglineEn).split(/(?<=\.)\s+/);
  return (
    <section className="hero">
      {BRAND.heroImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="hero-photo" src={BRAND.heroImage} alt={BRAND.heroImageAlt[lang]} fetchPriority="high" />
      ) : (
        <HeroArt />
      )}
      <div className="hero-in">
        {hello && <p className="hero-hello">{hello}</p>}
        <p className="hero-eyebrow">{h.heroEyebrow}</p>
        <h1 className="hero-title">{tagline.map((l) => <span key={l}>{l}</span>)}</h1>
        <p className="hero-lead">{h.heroLead}</p>
        <div className="hero-ctas">
          <a className="cta-primary" href="#book">{h.ctaBook}</a>
          <a className="cta-ghost" href={`tel:${BUSINESS.phone}`}>{h.call} {BUSINESS.phoneDisplay}</a>
        </div>
      </div>
    </section>
  );
}

export function TrustBar({ lang }: { lang: Lang }) {
  return (
    <section className="trust" aria-label="DiXe">
      <ul className="trust-in">
        {T[lang].home.trust.map((x) => (
          <li key={x.t}><Diamond /><div><b>{x.t}</b><span>{x.s}</span></div></li>
        ))}
      </ul>
    </section>
  );
}

export function FarePanel({ lang }: { lang: Lang }) {
  const h = T[lang].home;
  const p = T[lang].panel;
  const v = defaultVehicle();
  return (
    <aside className="fares" id="fares" aria-label={h.faresTitle}>
      <p className="sec-eyebrow">{h.faresEyebrow}</p>
      <h2 className="sec-title">{h.faresTitle}</h2>
      <p className="fares-note">{h.faresNote}</p>
      <ul className="fare-list">
        {DESTINATIONS.map((d) => (
          <li key={d.id}>
            <button type="button" onClick={() => chooseDestination(d.id)}>
              <span className="fare-name">{d[lang]}</span>
              <span className="fare-dots" aria-hidden="true" />
              <span className="fare-price">{money(d.prices[v])}</span>
            </button>
          </li>
        ))}
        <li>
          <button type="button" onClick={() => chooseDestination(OTHER_DESTINATION)}>
            <span className="fare-name">{h.fareOther}</span>
            <span className="fare-dots" aria-hidden="true" />
            <span className="fare-price fare-quote">{h.fareOtherPrice}</span>
          </button>
        </li>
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
    </aside>
  );
}

export function Services({ lang }: { lang: Lang }) {
  const h = T[lang].home;
  const v = defaultVehicle();
  const airportFrom = Math.min(...DESTINATIONS.filter((d) => ["sna", "lax", "lgb"].includes(d.id)).map((d) => d.prices[v]));
  const longFrom = Math.min(...DESTINATIONS.filter((d) => ["sandiego", "santabarbara", "lasvegas"].includes(d.id)).map((d) => d.prices[v]));
  const prices = [
    `${h.from} ${money(airportFrom)}`,
    `${money(PRICING.hourly.rate[v])}${h.perHour}`,
    `${h.from} ${money(longFrom)}`,
  ];
  return (
    <section className="band" id="services">
      <div className="band-in">
        <p className="sec-eyebrow">{h.servicesEyebrow}</p>
        <h2 className="sec-title">{h.servicesTitle}</h2>
        <div className="svc-grid">
          {h.services.map((s, i) => (
            <article className="svc" key={s.t}>
              <h3>{s.t}</h3>
              <p>{s.s}</p>
              <span className="svc-price">{prices[i]}</span>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Steps({ lang }: { lang: Lang }) {
  const h = T[lang].home;
  return (
    <section className="band band-alt">
      <div className="band-in">
        <p className="sec-eyebrow">{h.stepsEyebrow}</p>
        <h2 className="sec-title">{h.stepsTitle}</h2>
        <ol className="steps">
          {h.steps.map((s, i) => (
            <li key={s.t}>
              <span className="step-n">{String(i + 1).padStart(2, "0")}</span>
              <h3>{s.t}</h3>
              <p>{s.s}</p>
            </li>
          ))}
        </ol>
        <a className="cta-dark" href="#book">{h.ctaBook}</a>
      </div>
    </section>
  );
}

export function SiteFooter({ lang }: { lang: Lang }) {
  const h = T[lang].home;
  return (
    <footer className="site-foot">
      <div className="site-foot-in">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-dixe-light.svg" alt={BUSINESS.name} width={120} height={39} />
          <p>{h.footerLine}</p>
        </div>
        <div>
          <a className="foot-phone" href={`tel:${BUSINESS.phone}`}>{BUSINESS.phoneDisplay}</a>
          <p>{T[lang].panel.area}</p>
        </div>
        <nav aria-label="Footer">
          <a href="#book">{h.nav.book}</a>
          <a href="#fares">{h.nav.fares}</a>
          <a href="#services">{h.nav.services}</a>
        </nav>
      </div>
      <p className="site-foot-legal">© {new Date().getFullYear()} {BUSINESS.name} · {BUSINESS.domain} · {h.rights}</p>
    </footer>
  );
}
