import Link from "next/link";
import { notFound } from "next/navigation";
import { LogoFull } from "@/components/brand/logo";
import { ReelsBrowser } from "@/components/reels/reels-browser";
import { getCollection, getSetting } from "@/lib/server/content";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("/reels");

export default async function ReelsPage({ searchParams }: { searchParams: Promise<{ r?: string; c?: string }> }) {
  const [{ r, c }, copy, business, reels] = await Promise.all([
    searchParams,
    getSetting("reels_section"),
    getSetting("business"),
    getCollection("reels"),
  ]);
  if (!reels.length) notFound();
  const categories = [...new Set(reels.map((x) => x.category))];
  const active = c && categories.includes(c as (typeof categories)[number]) ? c : "";
  const shown = active ? reels.filter((x) => x.category === active) : reels;
  const instagram = business.socials.find((s) => s.icon === "instagram")?.href;
  const chip = "inline-flex h-10 items-center rounded-full border px-4 text-sm font-semibold transition-colors";

  return (
    <section className="bg-white pt-[calc(var(--nav-height)+clamp(1.5rem,4vw,3rem))] pb-20">
      <div className="container-page max-w-[1120px]">
        <header className="flex flex-col items-center gap-6 border-b border-[#EDF2FA] pb-8 text-center sm:flex-row sm:items-center sm:gap-10 sm:text-left">
          <div className="size-[112px] shrink-0 rounded-full bg-[conic-gradient(#F08A24,#DB2777,#7C3AED,#F08A24)] p-1 sm:size-[132px]">
            <div className="relative grid size-full place-items-center overflow-hidden rounded-full border-4 border-white bg-white">
              <LogoFull className="h-auto w-[80%]" />
            </div>
          </div>
          <div className="flex min-w-0 flex-col gap-3">
            <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-start">
              <h1 className="font-display text-[28px] font-bold tracking-[-0.02em] text-[#0B1533]">{copy.page_name}</h1>
              {instagram && copy.follow_label ? (
                <a href={instagram} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center rounded-full bg-[#F08A24] px-5 text-sm font-semibold text-[#0B1533] hover:bg-[#F59A3E]">
                  {copy.follow_label}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              ) : null}
              {copy.quote_label && copy.quote_link ? (
                <Link href={copy.quote_link} className="inline-flex h-10 items-center rounded-full border border-[#CBD7EC] px-5 text-sm font-semibold text-[#0B1533] hover:border-[#0B1533]">
                  {copy.quote_label}
                </Link>
              ) : null}
            </div>
            <p className="text-[15px] text-[#24304F]">
              <strong>{reels.length}</strong> reels
            </p>
            {copy.page_bio ? <p className="text-[15px] text-[#4A5578]">{copy.page_bio}</p> : null}
          </div>
        </header>

        {categories.length > 1 ? (
          <nav aria-label="Reel categories" className="flex gap-2.5 overflow-x-auto py-6 [scrollbar-width:none]">
            <Link href="/reels" aria-current={!active ? "page" : undefined} className={`${chip} ${!active ? "border-[#0B1533] bg-[#0B1533] text-white" : "border-[#CBD7EC] text-[#24304F] hover:border-[#0B1533]"}`}>
              All
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat}
                href={`/reels?c=${encodeURIComponent(cat)}`}
                aria-current={active === cat ? "page" : undefined}
                className={`${chip} shrink-0 ${active === cat ? "border-[#0B1533] bg-[#0B1533] text-white" : "border-[#CBD7EC] text-[#24304F] hover:border-[#0B1533]"}`}
              >
                {cat}
              </Link>
            ))}
          </nav>
        ) : (
          <div className="h-6" />
        )}

        <h2 className="sr-only">{copy.title}</h2>
        <ReelsBrowser key={active} reels={shown} layout="grid" openId={r} />
      </div>
    </section>
  );
}
