/**
 * Visitor country (for prices and opening hours) and language. Shared by the
 * proxy, which picks the country from the visitor's location on the first
 * visit, and the browser code that applies it (components/region).
 */
export const REGION_COOKIE = "sto_region";
export const LANG_COOKIE = "sto_lang";
export const REGION_MAX_AGE = 60 * 60 * 24 * 365;

export type RegionCode = "IN" | "AE" | "GB" | "XX";
export type LangCode = "en" | "ar";

export type Region = {
  code: RegionCode;
  flag: string;
  /** Full name in the switcher. */
  name: string;
  /** Short name on the switcher button. */
  short: string;
  /** Time zone for opening hours; empty = the visitor's own. */
  timeZone: string;
  timeLabel: string;
  timeLabelAr: string;
};

export const REGIONS: Region[] = [
  { code: "IN", flag: "🇮🇳", name: "India", short: "India", timeZone: "Asia/Kolkata", timeLabel: "IST", timeLabelAr: "بتوقيت الهند" },
  { code: "AE", flag: "🇦🇪", name: "United Arab Emirates", short: "UAE", timeZone: "Asia/Dubai", timeLabel: "UAE time", timeLabelAr: "بتوقيت الإمارات" },
  { code: "GB", flag: "🇬🇧", name: "United Kingdom", short: "UK", timeZone: "Europe/London", timeLabel: "UK time", timeLabelAr: "بتوقيت المملكة المتحدة" },
  { code: "XX", flag: "🌍", name: "Other countries", short: "Global", timeZone: "", timeLabel: "your time", timeLabelAr: "بتوقيتك" },
];

export function regionFromCountry(country: string | null | undefined): RegionCode {
  const c = (country ?? "").toUpperCase();
  if (c === "AE" || c === "GB") return c;
  if (c === "" || c === "IN") return "IN";
  return "XX";
}

export function isRegion(value: string | undefined): value is RegionCode {
  return value === "IN" || value === "AE" || value === "GB" || value === "XX";
}

/** Reads the two cookies in the browser. */
export function readVisitorChoice(): { region: RegionCode; lang: LangCode } {
  const get = (name: string) => document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`))?.[1];
  const region = get(REGION_COOKIE);
  return { region: isRegion(region) ? region : "IN", lang: get(LANG_COOKIE) === "ar" ? "ar" : "en" };
}

export function saveVisitorChoice(region: RegionCode, lang: LangCode) {
  const opts = `; path=/; max-age=${REGION_MAX_AGE}; samesite=lax`;
  document.cookie = `${REGION_COOKIE}=${region}${opts}`;
  document.cookie = `${LANG_COOKIE}=${lang}${opts}`;
}

/**
 * Runs in <head> before first paint: marks the page with the visitor's country
 * (prices are hidden until replaced, see globals.css) and, for Arabic, turns the
 * page right-to-left and keeps it hidden until the translation is applied
 * (at most 2.5 seconds).
 */
export function regionInitScript(arabicEnabled: boolean) {
  return `(function(){try{var c=document.cookie,h=document.documentElement;if(location.pathname.indexOf("/admin")===0)return;var r=(c.match(/(?:^|; )${REGION_COOKIE}=(IN|AE|GB|XX)/)||[])[1]||"IN";h.setAttribute("data-region",r);if(${arabicEnabled ? "true" : "false"}&&/(?:^|; )${LANG_COOKIE}=ar/.test(c)){h.dir="rtl";h.lang="ar";h.classList.add("i18n-wait");setTimeout(function(){h.classList.remove("i18n-wait")},2500)}}catch(e){}})()`;
}
