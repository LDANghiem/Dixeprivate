// SlotPicker.tsx — src/components/SlotPicker.tsx
// Pickup-time picker. Times already booked (or too soon) are greyed out and can't be chosen.
"use client";
import { useEffect, useState } from "react";
import { T, type Lang } from "@/lib/i18n";

type Slot = { time: string; available: boolean; booked: boolean };

const label = (t: string, lang: Lang) => {
  if (lang === "vi") return t;
  const h = Number(t.slice(0, 2)), m = t.slice(3, 5);
  return `${((h + 11) % 12) + 1}:${m} ${h < 12 ? "AM" : "PM"}`;
};

export default function SlotPicker({
  lang,
  date,
  vehicle,
  value,
  onChange,
  refreshKey = 0,
  tripMinutes = 60,
}: {
  lang: Lang;
  date: string;
  vehicle: string;
  value: string;
  onChange: (t: string) => void;
  refreshKey?: number;
  tripMinutes?: number;
}) {
  const t = T[lang].slots;
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [period, setPeriod] = useState<number | null>(null);

  useEffect(() => {
    if (!date) return;
    const ctrl = new AbortController();
    setSlots(null);
    setFailed(false);
    setPeriod(null);
    fetch(`/api/availability?date=${date}&vehicle=${vehicle}&minutes=${tripMinutes}`, { signal: ctrl.signal, cache: "no-store" })
      .then((r) => r.json())
      .then((d: { slots?: Slot[] }) => {
        if (!d.slots) throw new Error("no slots");
        setSlots(d.slots);
        if (value && !d.slots.some((s) => s.time === value && s.available)) onChange("");
      })
      .catch((e) => { if (e?.name !== "AbortError") setFailed(true); });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, vehicle, refreshKey, tripMinutes]);

  // If the times can't load, fall back to a plain time box so booking still works.
  if (failed) {
    return (
      <label className="f">
        <span>{T[lang].time}</span>
        <input className="in" type="time" value={value} onChange={(e) => onChange(e.target.value)} />
      </label>
    );
  }

  const groups: { name: string; from: number; to: number }[] = [
    { name: t.morning, from: 0, to: 12 },
    { name: t.afternoon, from: 12, to: 17 },
    { name: t.evening, from: 17, to: 24 },
  ];
  const anyOpen = slots?.some((s) => s.available);
  const hourOf = (x: string) => Number(x.slice(0, 2));
  const inGroup = (x: string, g: { from: number; to: number }) => hourOf(x) >= g.from && hourOf(x) < g.to;
  // Show one part of the day at a time: the chosen time's, else the first with an open time.
  const autoPeriod = (() => {
    if (!slots) return 0;
    const byValue = value ? groups.findIndex((g) => inGroup(value, g)) : -1;
    if (byValue >= 0) return byValue;
    const open = groups.findIndex((g) => slots.some((s) => s.available && inGroup(s.time, g)));
    return open >= 0 ? open : 0;
  })();
  const active = period ?? autoPeriod;

  return (
    <div className="slots" role="group" aria-label={T[lang].time}>
      <div className="slots-hd">
        <span className="lbl">{T[lang].time}</span>
        {value && <span className="slots-picked">{label(value, lang)}</span>}
      </div>
      {!slots ? (
        <p className="note">{t.loading}</p>
      ) : !anyOpen ? (
        <div className="warnbox">{t.full}</div>
      ) : (
        <>
          <div className="slot-tabs" role="tablist">
            {groups.map((g, i) => {
              const open = slots.filter((s) => s.available && inGroup(s.time, g)).length;
              return (
                <button key={g.name} type="button" role="tab" aria-selected={active === i} className={"slot-tab" + (active === i ? " on" : "")} onClick={() => setPeriod(i)}>
                  {g.name}<small>{open}</small>
                </button>
              );
            })}
          </div>
          <div className="slots-grid">
            {slots.filter((s) => inGroup(s.time, groups[active])).map((s) => (
              <button
                key={s.time}
                type="button"
                className={"slot" + (value === s.time ? " on" : "") + (s.booked ? " booked" : "")}
                disabled={!s.available}
                aria-pressed={value === s.time}
                title={s.booked ? t.booked : !s.available ? t.unavailable : undefined}
                onClick={() => onChange(s.time)}
              >
                {label(s.time, lang)}
              </button>
            ))}
          </div>
        </>
      )}
      {slots && anyOpen && <p className="note">{t.hint}</p>}
    </div>
  );
}
