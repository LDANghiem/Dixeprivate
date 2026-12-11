// BookingForm.tsx — src/components/BookingForm.tsx
// The customer booking page: trip, vehicle, contact, live price, payment.
"use client";
import { useEffect, useMemo, useState } from "react";
import { BUSINESS, DESTINATIONS, POLICY, PRICING, type VehicleId } from "@/config/business";
import { FLEET, activeVehicles, defaultVehicle, isActiveVehicle, vehicleLabel } from "@/config/fleet";
import { T, type Lang } from "@/lib/i18n";
import { calculatePrice, money, OTHER_DESTINATION, type PriceResult, type TripType } from "@/lib/pricing";
import SlotPicker from "./SlotPicker";
import { hasNotice, localNow } from "@/lib/time";
import Shell from "./Shell";
import AddressInput from "./AddressInput";
import PaymentPanel from "./PaymentPanel";

export type Prefill = Partial<{
  lang: Lang; name: string; phone: string; trip: TripType; pickup: string; dropoff: string; dest: string;
  date: string; time: string; car: VehicleId; flight: string; hours: string;
}>;

type Result = { code: string; status: string; total: number | null; payment: "card" | "zelle" | "venmo" };

export default function BookingForm({ prefill, cardEnabled, mapsEnabled }: { prefill: Prefill; cardEnabled: boolean; mapsEnabled: boolean }) {
  const [lang, setLang] = useState<Lang>(prefill.lang === "en" ? "en" : "vi");
  const t = T[lang];
  const tomorrow = localNow(24).slice(0, 10);
  const initDest = DESTINATIONS.find((d) => d.id === prefill.dest);

  const [trip, setTrip] = useState<TripType>(prefill.trip ?? "oneway");
  const [destId, setDestId] = useState<string | null>(initDest?.id ?? null);
  const [pickup, setPickup] = useState(prefill.pickup ?? "");
  const [stops, setStops] = useState<string[]>([]);
  const [dropoff, setDropoff] = useState(initDest?.address ?? prefill.dropoff ?? "");
  const [hours, setHours] = useState(Math.max(PRICING.hourly.minHours, Number(prefill.hours) || PRICING.hourly.minHours));
  const [date, setDate] = useState(prefill.date ?? tomorrow);
  const [time, setTime] = useState(prefill.time ?? "");
  const [rDate, setRDate] = useState("");
  const [rTime, setRTime] = useState("");
  const [flight, setFlight] = useState(prefill.flight ?? "");
  const [car, setCar] = useState<VehicleId>(prefill.car && isActiveVehicle(prefill.car) ? prefill.car : defaultVehicle());
  const [pax, setPax] = useState(2);
  const [bags, setBags] = useState(2);
  const [seat, setSeat] = useState(false);
  const [name, setName] = useState(prefill.name ?? "");
  const [phone, setPhone] = useState(prefill.phone ?? "");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [hp, setHp] = useState("");
  const [pay, setPay] = useState<"card" | "zelle" | "venmo">(cardEnabled ? "card" : "zelle");

  const [miles, setMiles] = useState<number | null>(null);
  const [loopMiles, setLoopMiles] = useState<number | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [slotKey, setSlotKey] = useState(0);

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  // Measure the route on the server (Google Maps) whenever the addresses change.
  const routeKey = trip === "hourly" ? "" : [pickup, ...stops, dropoff].join("|");
  useEffect(() => {
    setMiles(null);
    setLoopMiles(null);
    if (!mapsEnabled || trip === "hourly" || pickup.trim().length < 5 || dropoff.trim().length < 5) return;
    const ctrl = new AbortController();
    setLoadingQuote(true);
    const tm = setTimeout(async () => {
      try {
        const r = await fetch("/api/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tripType: trip, vehicle: car, pickup, stops, dropoff, destinationId: destId }),
          signal: ctrl.signal,
        });
        const d = await r.json();
        setMiles(typeof d.miles === "number" ? d.miles : null);
        setLoopMiles(typeof d.loopMiles === "number" ? d.loopMiles : null);
      } catch { /* ignore */ }
      setLoadingQuote(false);
    }, 600);
    return () => { clearTimeout(tm); ctrl.abort(); setLoadingQuote(false); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey, mapsEnabled]);

  const priceFor = (v: VehicleId, withSeat = seat): PriceResult =>
    calculatePrice({ tripType: trip, vehicle: v, destinationId: destId, miles, loopMiles, hours, childSeat: withSeat });
  const price = useMemo(() => priceFor(car), [trip, car, destId, miles, loopMiles, hours, seat]); // eslint-disable-line react-hooks/exhaustive-deps

  // Roughly how long this trip keeps the car busy, so the time list only offers times that fit.
  const tripMinutes = useMemo(() => {
    if (trip === "hourly") return Math.max(PRICING.hourly.minHours, hours) * 60;
    const dest = DESTINATIONS.find((d) => d.id === destId);
    const loop = loopMiles ?? (miles ? miles * 2 : dest ? dest.miles * 2 : null);
    if (destId === OTHER_DESTINATION && !loop) return 180;
    return loop ? Math.max(60, Math.round((loop / FLEET.averageMph) * 60)) : 60;
  }, [trip, hours, destId, loopMiles, miles]);

  // The fixed-fare list on the home page asks the form to select a destination.
  useEffect(() => {
    const onDest = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (!id) return;
      setDestId(id);
      if (trip === "hourly") setTrip("oneway");
      if (id === OTHER_DESTINATION) { setDropoff(""); return; }
      const d = DESTINATIONS.find((x) => x.id === id);
      if (d) setDropoff(d.address);
    };
    window.addEventListener("dixe:dest", onDest);
    return () => window.removeEventListener("dixe:dest", onDest);
  }, [trip]);

  function pickDest(id: string) {
    if (destId === id) { setDestId(null); setDropoff(""); return; }
    setDestId(id);
    if (id === OTHER_DESTINATION) { setDropoff(""); if (trip === "hourly") setTrip("oneway"); return; }
    const d = DESTINATIONS.find((x) => x.id === id)!;
    setDropoff(d.address);
    if (trip === "hourly") setTrip("oneway");
  }

  function validate(): string {
    if (!pickup.trim() || (trip !== "hourly" && !dropoff.trim())) return t.errAddr;
    if (!date) return t.errDate;
    if (!time) return t.errTime;
    if (!hasNotice(date, time, BUSINESS.minNoticeHours)) return t.errSoon(BUSINESS.minNoticeHours);
    if (trip === "roundtrip" && (!rDate || !rTime)) return t.errReturn;
    if (!name.trim() || phone.replace(/\D/g, "").length < 10) return t.errContact;
    return "";
  }

  async function submit() {
    const e = validate();
    setErr(e);
    if (e) return;
    setBusy(true);
    try {
      const r = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lang, tripType: trip, pickup, stops, dropoff, destinationId: destId, date, time,
          returnDate: rDate, returnTime: rTime, hours, flight, vehicle: car, passengers: pax, bags,
          childSeat: seat, name, phone, email, notes, payment: pay, website: hp,
        }),
      });
      const d = await r.json();
      if (!r.ok) {
        const map: Record<string, string> = { slot_taken: t.errTaken, address: t.errAddr, date: t.errDate, too_soon: t.errSoon(BUSINESS.minNoticeHours), return: t.errReturn, contact: t.errContact };
        setErr(map[d.error] ?? t.errServer);
        if (d.error === "slot_taken") { setTime(""); setSlotKey((k) => k + 1); }
        setBusy(false);
        return;
      }
      if (d.checkoutUrl) { window.location.href = d.checkoutUrl; return; }
      setResult(d);
      window.scrollTo(0, 0);
    } catch {
      setErr(t.errServer);
    }
    setBusy(false);
  }

  const hello = prefill.name ? t.hello(prefill.name) : undefined;

  if (result) {
    return (
      <Shell lang={lang} onLang={setLang} title={result.status === "quote_requested" ? t.quoteTitle : t.payTitle} hello={hello}>
          {result.status === "quote_requested" ? (
            <section className="card done">
              <span className="tick" aria-hidden="true"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#0F5E57" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5 9-10" /></svg></span>
              <h2 style={{ fontSize: 22, justifyContent: "center" }}>{t.quoteTitle}</h2>
              <p className="note" style={{ fontSize: 15 }}>{t.quoteText}</p>
              <p className="note">{t.code}: <b>{result.code}</b></p>
            </section>
          ) : (
            <PaymentPanel lang={lang} code={result.code} total={result.total ?? 0} initial={result.payment} cardEnabled={cardEnabled} />
          )}
          <a className="btn ghost" href="/">{t.newBooking}</a>
      </Shell>
    );
  }

  return (
    <Shell lang={lang} onLang={setLang} title={t.title} hello={hello} home>
        {/* 1 · Trip */}
        <section className="card">
          <h2><span className="num">1</span>{t.s1}</h2>
          <div className="seg" role="group" aria-label={t.s1}>
            {(["oneway", "roundtrip", "hourly"] as TripType[]).map((k) => (
              <button key={k} type="button" className={"chip" + (trip === k ? " on" : "")} aria-pressed={trip === k} onClick={() => setTrip(k)}>{t[k]}</button>
            ))}
          </div>
          {trip !== "hourly" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <p className="lbl">{t.popular}</p>
              <div className="chips">
                {DESTINATIONS.map((d) => (
                  <button key={d.id} type="button" className={"chip" + (destId === d.id ? " on" : "")} aria-pressed={destId === d.id} onClick={() => pickDest(d.id)}>{d[lang]}</button>
                ))}
                <button type="button" className={"chip chip-other" + (destId === OTHER_DESTINATION ? " on" : "")} aria-pressed={destId === OTHER_DESTINATION} onClick={() => pickDest(OTHER_DESTINATION)}>{t.other}</button>
              </div>
              {destId === OTHER_DESTINATION && <p className="note">{t.otherNote}</p>}
            </div>
          )}
          <AddressInput id="pickup" label={t.pickup} value={pickup} onChange={setPickup} placeholder={t.addrPh} lang={lang} suggest={mapsEnabled} />
          {trip !== "hourly" && stops.map((s, i) => (
            <div key={i} style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <AddressInput id={`stop${i}`} label={`${t.stop} ${i + 1}`} value={s} onChange={(v) => setStops(stops.map((x, j) => (j === i ? v : x)))} placeholder={t.addrPh} lang={lang} suggest={mapsEnabled} />
              </div>
              <button type="button" className="btn ghost sm" style={{ height: 48 }} onClick={() => setStops(stops.filter((_, j) => j !== i))}>{t.removeStop}</button>
            </div>
          ))}
          {trip !== "hourly" && stops.length < 3 && (
            <button type="button" className="link" onClick={() => setStops([...stops, ""])}>{t.addStop}</button>
          )}
          {trip !== "hourly" && (
            <AddressInput
              id="dropoff"
              label={t.dropoff}
              value={dropoff}
              onChange={(v) => { setDropoff(v); const d = DESTINATIONS.find((x) => x.id === destId); if (d && v !== d.address) setDestId(null); }}
              placeholder={destId === OTHER_DESTINATION ? t.otherPh : t.addrPh}
              lang={lang}
              suggest={mapsEnabled}
            />
          )}
          {trip === "hourly" && (
            <label className="f">
              <span>{t.hours}</span>
              <input className="in" type="number" inputMode="numeric" min={PRICING.hourly.minHours} max={16} value={hours} onChange={(e) => setHours(Math.max(PRICING.hourly.minHours, Number(e.target.value) || PRICING.hourly.minHours))} />
            </label>
          )}
          <label className="f"><span>{t.date}</span><input className="in" type="date" min={localNow().slice(0, 10)} value={date} onChange={(e) => setDate(e.target.value)} /></label>
          <SlotPicker lang={lang} date={date} vehicle={car} value={time} onChange={setTime} refreshKey={slotKey} tripMinutes={tripMinutes} />
          {trip === "roundtrip" && (
            <div className="row2">
              <label className="f"><span>{t.returnDate}</span><input className="in" type="date" min={date} value={rDate} onChange={(e) => setRDate(e.target.value)} /></label>
              <label className="f"><span>{t.returnTime}</span><input className="in" type="time" value={rTime} onChange={(e) => setRTime(e.target.value)} /></label>
            </div>
          )}
          <label className="f"><span>{t.flight}</span><input className="in" value={flight} onChange={(e) => setFlight(e.target.value)} placeholder="VN 98" /></label>
        </section>

        {/* 2 · Vehicle */}
        <section className="card">
          <h2><span className="num">2</span>{t.s2}</h2>
          {activeVehicles().map((v) => {
            const p = priceFor(v.id, false);
            const label = trip === "hourly" ? `${money(PRICING.hourly.rate[v.id])}/${lang === "vi" ? "giờ" : "hr"}` : p.kind === "price" ? money(p.total) : "";
            return (
              <button key={v.id} type="button" className={"opt" + (car === v.id ? " on" : "")} aria-pressed={car === v.id} onClick={() => setCar(v.id)}>
                <span><b>{vehicleLabel(v.id, lang)}</b><small>{lang === "vi" ? v.seatsVi : v.seatsEn}</small></span>
                <span className="p">{label}</span>
              </button>
            );
          })}
          <div className="row2">
            <label className="f"><span>{t.pax}</span><input className="in" type="number" inputMode="numeric" min={1} max={15} value={pax} onChange={(e) => setPax(Number(e.target.value) || 1)} /></label>
            <label className="f"><span>{t.bags}</span><input className="in" type="number" inputMode="numeric" min={0} max={30} value={bags} onChange={(e) => setBags(Number(e.target.value) || 0)} /></label>
          </div>
          <label className="check"><span>{t.childSeat(PRICING.childSeat)}</span><input type="checkbox" checked={seat} onChange={(e) => setSeat(e.target.checked)} /></label>
        </section>

        {/* 3 · Contact */}
        <section className="card">
          <h2><span className="num">3</span>{t.s3}</h2>
          <label className="f"><span>{t.name}</span><input className="in" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="f"><span>{t.phone}</span><input className="in" type="tel" autoComplete="tel" placeholder="(714) 555-0123" value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
          <label className="f"><span>{t.email}</span><input className="in" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label className="f"><span>{t.notes}</span><textarea className="in" value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
          <div className="hp" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} /></label></div>
        </section>

        {/* 4 · Price */}
        <section className="card">
          <h2><span className="num">4</span>{t.s4}</h2>
          {loadingQuote && price.kind === "quote" ? (
            <p className="note">{t.calculating}</p>
          ) : price.kind === "quote" ? (
            <div className="warnbox">{price.reason === "custom_trip" ? t.customQuote : t.quoteNeeded}</div>
          ) : (
            <>
              {price.lines.map((l) => (
                <div className="line" key={l.key}><span>{t.lines[l.key] ?? l.key}</span><span>{l.amount < 0 ? "−" + money(-l.amount) : money(l.amount)}</span></div>
              ))}
              {miles != null && trip !== "hourly" && <p className="note">{t.miles(Math.round(miles))}{price.method === "flat" ? ` · ${t.flatNote}` : ` · ${t.distanceNote}`}</p>}
              {miles == null && price.method === "flat" && <p className="note">{t.flatNote}</p>}
              <div className="total"><b>{t.total}</b><span>{money(price.total)}</span></div>
            </>
          )}
          <p className="note">{POLICY[lang]}</p>
        </section>

        {/* 5 · Payment method */}
        {price.kind === "price" && (
          <section className="card">
            <h2><span className="num">5</span>{t.s5}</h2>
            {([...(cardEnabled ? ["card"] : []), "zelle", "venmo"] as const).map((id) => (
              <button key={id} type="button" className={"opt" + (pay === id ? " on" : "")} aria-pressed={pay === id} onClick={() => setPay(id as typeof pay)} style={{ minHeight: 56 }}>
                <span><b style={{ fontSize: 15 }}>{id === "card" ? t.card : id === "zelle" ? t.zelle : t.venmo}</b><small>{id === "card" ? t.cardDesc : id === "zelle" ? t.zelleDesc : t.venmoDesc}</small></span>
              </button>
            ))}
          </section>
        )}

        {err && <p className="err" role="alert">{err}</p>}
        <button type="button" className="btn" onClick={submit} disabled={busy}>
          {busy ? t.submitting : price.kind === "price" ? t.submitPay(money(price.total)) : t.submitQuote}
        </button>
    </Shell>
  );
}

