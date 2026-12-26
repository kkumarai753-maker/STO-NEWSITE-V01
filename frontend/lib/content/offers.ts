import type { Entry } from "./types";

/** Today's date in India (YYYY-MM-DD), the business's time zone. */
export function todayInIndia(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
}

/** Offers switched on in the admin whose dates include today (an empty date means no limit). */
export function activeOffers(offers: Entry<"offers">[], today: string = todayInIndia()): Entry<"offers">[] {
  return offers.filter((o) => (!o.start_date || o.start_date <= today) && (!o.end_date || today <= o.end_date));
}

const fmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

/** "1 Nov – 15 Nov", "Till 15 Nov", "From 1 Nov" or "". */
export function offerDates(o: { start_date: string | null; end_date: string | null }): string {
  const d = (v: string) => fmt.format(new Date(`${v}T00:00:00Z`));
  if (o.start_date && o.end_date) return o.start_date === o.end_date ? d(o.start_date) : `${d(o.start_date)} – ${d(o.end_date)}`;
  if (o.end_date) return `Till ${d(o.end_date)}`;
  if (o.start_date) return `From ${d(o.start_date)}`;
  return "";
}
