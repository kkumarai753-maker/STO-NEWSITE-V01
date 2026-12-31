"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import { REGIONS, readVisitorChoice, saveVisitorChoice, type LangCode, type RegionCode } from "@/lib/region";

/**
 * Country & language switcher in the header. The country is first picked from
 * the visitor's location (proxy.ts); a choice here is kept for a year.
 */
export function RegionSwitcher({ arabicEnabled, transparent }: { arabicEnabled: boolean; transparent: boolean }) {
  const [choice, setChoice] = useState<{ region: RegionCode; lang: LangCode } | null>(null);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const read = readVisitorChoice();
    // The cookies only exist in the browser, so the button fills in after loading.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setChoice({ region: read.region, lang: arabicEnabled ? read.lang : "en" });
  }, [arabicEnabled]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const choose = (region: RegionCode, lang: LangCode) => {
    if (choice && region === choice.region && lang === choice.lang) return setOpen(false);
    saveVisitorChoice(region, lang);
    location.reload();
  };

  const current = REGIONS.find((r) => r.code === choice?.region) ?? REGIONS[0];
  const button = transparent
    ? "border-white/25 bg-white/10 text-white hover:bg-white/20"
    : "border-line bg-white text-text hover:bg-bg";

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="Change country and language"
        onClick={() => setOpen((o) => !o)}
        className={`flex h-11 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold backdrop-blur transition-colors sm:px-4 ${button} ${choice ? "" : "invisible"}`}
      >
        <Globe className="size-4 opacity-80" aria-hidden />
        <span aria-hidden>{current.flag}</span>
        <span className="hidden sm:inline">
          {current.short} · {choice?.lang === "ar" ? "العربية" : "English"}
        </span>
        <ChevronDown className="size-3.5 opacity-70" aria-hidden />
      </button>

      {open && choice ? (
        <div
          role="dialog"
          aria-label="Country and language"
          className="absolute end-0 top-13 z-60 w-[min(19rem,calc(100vw-2rem))] rounded-2xl border border-[#DCE6F7] bg-white p-4 text-start text-[#0B1533] shadow-[0_18px_40px_rgba(11,21,51,.16)]"
        >
          <p className="mb-2 text-[11px] font-bold tracking-[0.08em] text-[#6B7896] uppercase">Country · prices</p>
          <div className="grid gap-1.5">
            {REGIONS.map((r) => {
              const on = r.code === choice.region;
              return (
                <button
                  key={r.code}
                  type="button"
                  onClick={() => choose(r.code, choice.lang)}
                  aria-pressed={on}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-start text-sm transition-colors ${on ? "border-[#2563EB] bg-[#EAF3FF] font-semibold" : "border-[#E4EBF6] hover:bg-[#F5F8FD]"}`}
                >
                  <span aria-hidden>{r.flag}</span>
                  <span className="flex-1">{r.name}</span>
                  {on ? <Check className="size-4 text-[#2563EB]" aria-hidden /> : r.code === "IN" ? <span className="text-xs text-[#6B7896]">₹ prices</span> : null}
                </button>
              );
            })}
          </div>
          {arabicEnabled ? (
            <>
              <p className="mt-4 mb-2 text-[11px] font-bold tracking-[0.08em] text-[#6B7896] uppercase">Language</p>
              <div className="flex gap-1.5">
                {(["en", "ar"] as const).map((l) => (
                  <button
                    key={l}
                    type="button"
                    lang={l}
                    data-no-translate
                    onClick={() => choose(choice.region, l)}
                    aria-pressed={choice.lang === l}
                    className={`flex-1 rounded-full px-3 py-2 text-sm font-semibold transition-colors ${choice.lang === l ? "bg-[#0B1533] text-white" : "border border-[#CFD9EA] hover:bg-[#F5F8FD]"}`}
                  >
                    {l === "ar" ? "العربية" : "English"}
                  </button>
                ))}
              </div>
            </>
          ) : null}
          <p className="mt-3 text-xs leading-relaxed text-[#6B7896]">Chosen from your location. You can change it any time.</p>
        </div>
      ) : null}
    </div>
  );
}
