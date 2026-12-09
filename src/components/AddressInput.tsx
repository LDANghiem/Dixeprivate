// AddressInput.tsx — src/components/AddressInput.tsx
"use client";
import { useEffect, useRef, useState } from "react";

export default function AddressInput({
  id,
  label,
  value,
  onChange,
  placeholder,
  lang,
  suggest,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  lang: string;
  suggest: boolean; // only when Google Maps is set up
}) {
  const [items, setItems] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const typed = useRef(false);

  useEffect(() => {
    if (!suggest || !typed.current || value.trim().length < 3) {
      setItems([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/places?q=${encodeURIComponent(value)}&lang=${lang}`, { signal: ctrl.signal });
        const d = (await r.json()) as { suggestions: string[] };
        setItems(d.suggestions || []);
        setOpen(true);
      } catch {
        /* ignore */
      }
    }, 300);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [value, lang, suggest]);

  return (
    <label className="f" htmlFor={id}>
      <span>{label}</span>
      <input
        id={id}
        className="in"
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        onChange={(e) => {
          typed.current = true;
          onChange(e.target.value);
        }}
        onFocus={() => items.length && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {open && items.length > 0 && (
        <ul className="sugg" role="listbox">
          {items.map((s) => (
            <li key={s}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  typed.current = false;
                  onChange(s);
                  setOpen(false);
                  setItems([]);
                }}
              >
                {s}
              </button>
            </li>
          ))}
        </ul>
      )}
    </label>
  );
}
