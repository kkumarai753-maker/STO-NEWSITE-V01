import Link from "next/link";
import { getCollection, getSetting } from "@/lib/server/content";
import { ReelsBrowser } from "./reels-browser";

/** Home page: the newest reels marked "home page", in a sideways row. Hidden when there are none. */
export async function ReelsRow() {
  const [copy, all] = await Promise.all([getSetting("reels_section"), getCollection("reels")]);
  const reels = all.filter((r) => r.home).slice(0, copy.home_count);
  if (!reels.length) return null;
  return (
    <section id="reels" aria-labelledby="reels-title" className="overflow-hidden bg-[#F5F8FD] py-[clamp(3.5rem,7vw,5.5rem)]">
      <div className="container-page flex flex-col gap-8">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-[640px]">
            {copy.kicker ? (
              <p className="text-[13px] font-semibold tracking-[0.14em] text-[#B4600F] uppercase">{copy.kicker}</p>
            ) : null}
            <h2 id="reels-title" className="mt-2.5 font-display text-[clamp(2rem,4.5vw,2.875rem)] leading-[1.05] font-bold tracking-[-0.03em] text-[#0B1533]">
              {copy.title}
            </h2>
            {copy.intro ? <p className="mt-3 text-[17px] text-[#4A5578]">{copy.intro}</p> : null}
          </div>
          {copy.home_button ? (
            <Link href="/reels" className="text-[15px] font-semibold text-[#B4600F] hover:text-[#8A4A0B]">
              {copy.home_button} →
            </Link>
          ) : null}
        </div>
        <ReelsBrowser reels={reels} layout="row" />
      </div>
    </section>
  );
}
