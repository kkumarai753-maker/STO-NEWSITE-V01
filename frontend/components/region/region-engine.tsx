"use client";

import { useEffect } from "react";
import { REGIONS, readVisitorChoice, type LangCode, type RegionCode } from "@/lib/region";

type Props = {
  arabicEnabled: boolean;
  quoteLabel: string;
  quoteLabelAr: string;
};

const SKIP = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "CODE", "PRE"]);
const HOURS = /(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})\s*IST/g;
/** "starting at ₹7,000" and the like, dropped from sentences outside India. */
const PRICE_IN_SENTENCE = /\s*(?:—\s*)?(?:starting at|starts at|starting from|from|at just|only)\s*₹\s?[\d,]+(?:\/-)?/gi;
const DAYS: [RegExp, string][] = [[/Mon–Sat/g, "الإثنين–السبت"]];

const norm = (text: string) => text.split(/\s+/).join(" ").trim();

/** 9:00–19:00 IST shown in another time zone, e.g. "7:30–17:30 UAE time". */
function convertHours(region: RegionCode, lang: LangCode) {
  const info = REGIONS.find((r) => r.code === region) ?? REGIONS[0];
  const timeZone = info.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const label = lang === "ar" ? info.timeLabelAr : info.timeLabel;
  const fmt = new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hourCycle: "h23", timeZone });
  const now = new Date();
  const at = (h: string, m: string) =>
    fmt
      .format(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), Number(h), Number(m)) - 330 * 60_000))
      .replace(/^0(\d)/, "$1");
  return (_: string, h1: string, m1: string, h2: string, m2: string) => `${at(h1, m1)}–${at(h2, m2)} ${label}`;
}

/**
 * Applies the visitor's country and language to the page after it loads, and
 * to anything that appears later (slides, menus, forms):
 * - outside India, prices are replaced by "Get a quote" and opening hours are
 *   shown in the visitor's time;
 * - in Arabic, every text found in the dictionary is replaced.
 * The page itself stays English on the server, so search engines and the admin
 * are unaffected.
 */
export function RegionEngine({ arabicEnabled, quoteLabel, quoteLabelAr }: Props) {
  useEffect(() => {
    if (location.pathname.startsWith("/admin")) return;
    const { region, lang: chosen } = readVisitorChoice();
    const lang: LangCode = arabicEnabled && chosen === "ar" ? "ar" : "en";
    const abroad = region !== "IN";
    const html = document.documentElement;
    if (!abroad && lang === "en") {
      html.classList.remove("i18n-wait");
      return;
    }

    let dictionary: Record<string, string> = {};
    const hours = convertHours(region, lang);
    const quote = lang === "ar" ? quoteLabelAr : quoteLabel;

    const fixText = (node: Text) => {
      const parent = node.parentElement;
      if (!parent || SKIP.has(parent.tagName) || parent.closest("[data-no-translate],[contenteditable]")) return;
      const before = node.nodeValue ?? "";
      if (!before.trim()) return;
      let text = before;
      if (abroad && text.includes("₹")) text = text.replace(PRICE_IN_SENTENCE, "");
      if (lang === "ar") {
        const key = norm(text);
        const arabic = dictionary[key];
        if (arabic) {
          const lead = text.match(/^\s*/)?.[0] ?? "";
          const trail = text.match(/\s*$/)?.[0] ?? "";
          text = `${lead}${arabic}${trail}`;
        } else {
          for (const [re, ar] of DAYS) text = text.replace(re, ar);
        }
      }
      if ((abroad || lang === "ar") && text.includes("IST")) text = text.replace(HOURS, hours);
      if (text !== before) node.nodeValue = text;
    };

    const fixElement = (el: Element) => {
      if (abroad && el.hasAttribute("data-price")) {
        const wanted = el.getAttribute("data-price") || quote;
        if (el.textContent !== wanted) el.textContent = wanted;
      }
      if (el.hasAttribute("data-price")) el.setAttribute("data-price-done", "");
      if (lang === "ar") {
        for (const attr of ["placeholder", "aria-label", "title"]) {
          const value = el.getAttribute(attr);
          const arabic = value ? dictionary[norm(value)] : undefined;
          if (arabic && arabic !== value) el.setAttribute(attr, arabic);
        }
      }
    };

    const fixTree = (root: Node) => {
      if (root.nodeType === Node.TEXT_NODE) return fixText(root as Text);
      if (root.nodeType !== Node.ELEMENT_NODE) return;
      const el = root as Element;
      fixElement(el);
      el.querySelectorAll("[data-price],[placeholder],[aria-label],[title]").forEach(fixElement);
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) fixText(n as Text);
    };

    const pending = new Set<Node>();
    let queued = false;
    const observer = new MutationObserver((records) => {
      for (const r of records) {
        if (r.type === "characterData") pending.add(r.target);
        else r.addedNodes.forEach((n) => pending.add(n));
      }
      if (queued) return;
      queued = true;
      queueMicrotask(() => {
        queued = false;
        const nodes = [...pending];
        pending.clear();
        nodes.forEach((n) => n.isConnected && fixTree(n));
      });
    });

    let stopped = false;
    const start = () => {
      if (stopped) return;
      fixTree(document.body);
      html.classList.remove("i18n-wait");
      observer.observe(document.body, { subtree: true, childList: true, characterData: true });
    };

    if (lang === "ar") {
      fetch("/api/i18n")
        .then((res) => (res.ok ? res.json() : {}))
        .then((d: Record<string, string>) => {
          dictionary = d;
        })
        .catch(() => {})
        .finally(start);
    } else {
      start();
    }

    return () => {
      stopped = true;
      observer.disconnect();
    };
  }, [arabicEnabled, quoteLabel, quoteLabelAr]);

  return null;
}
