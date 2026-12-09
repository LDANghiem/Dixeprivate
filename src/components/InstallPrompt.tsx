// InstallPrompt.tsx — src/components/InstallPrompt.tsx
// Small card inviting customers to add DiXe to their home screen (Android: one tap; iPhone: Share → Add to Home Screen).
"use client";
import { useEffect, useState } from "react";
import { T, type Lang } from "@/lib/i18n";

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
const KEY = "dixe_install_dismissed";

export default function InstallPrompt({ lang }: { lang: Lang }) {
  const t = T[lang].install;
  const [mode, setMode] = useState<"none" | "android" | "ios">("none");
  const [evt, setEvt] = useState<BIPEvent | null>(null);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    let dismissed = false;
    try { dismissed = localStorage.getItem(KEY) === "1"; } catch { /* ignore */ }
    if (standalone || dismissed) return;

    const ua = navigator.userAgent;
    const isIOS = /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
    if (isIOS) setMode("ios");

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvt(e as BIPEvent);
      setMode("android");
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (mode === "none") return null;

  const close = () => {
    try { localStorage.setItem(KEY, "1"); } catch { /* ignore */ }
    setMode("none");
  };

  return (
    <aside className="install" aria-label={t.title}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icon-192.png" alt="" width={44} height={44} />
      <div className="install-txt">
        <b>{t.title}</b>
        <span>{mode === "ios" ? t.ios : t.android}</span>
      </div>
      {mode === "android" && evt ? (
        <button
          type="button"
          className="btn sm"
          onClick={async () => {
            await evt.prompt();
            await evt.userChoice.catch(() => null);
            close();
          }}
        >
          {t.button}
        </button>
      ) : null}
      <button type="button" className="install-x" aria-label={t.close} onClick={close}>×</button>
    </aside>
  );
}
