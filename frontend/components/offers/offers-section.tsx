import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { activeOffers, offerDates } from "@/lib/content/offers";
import { getCollection, getSetting } from "@/lib/server/content";

const TINT = { Offer: "bg-[#FFE9D2]", Festival: "bg-[#E4ECFB]", Event: "bg-[#E3F5EA]" } as const;

/** Offers, festivals and events switched on in the admin. Hidden when none is running today. */
export async function OffersSection() {
  const [items, heading] = await Promise.all([getCollection("offers"), getSetting("offers_section")]);
  const offers = activeOffers(items);
  if (!offers.length) return null;

  return (
    <section id="offers" aria-labelledby="offers-title" className="bg-[#F5F8FD] py-16 text-[#0B1533] sm:py-20">
      <div className="container-page">
        {heading.kicker ? (
          <p className="text-[13px] font-semibold tracking-[0.14em] text-[#B4600F] uppercase">{heading.kicker}</p>
        ) : null}
        <h2 id="offers-title" className="mt-3 font-display text-[clamp(2.25rem,4.5vw,3.25rem)] leading-[1.05] font-bold tracking-[-0.03em]">
          {heading.title}
        </h2>
        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {offers.map((o) => {
            const dates = offerDates(o);
            const external = /^https?:/.test(o.button_link);
            return (
              <li key={o.id} className="flex flex-col overflow-hidden rounded-3xl border border-[#DCE6F7] bg-white">
                <div className={`relative ${o.image ? "aspect-[4/3]" : "aspect-[16/5]"} ${TINT[o.kind] ?? TINT.Offer}`}>
                  {o.image ? (
                    <Image src={o.image} alt="" fill sizes="(min-width:1024px) 400px,(min-width:640px) 50vw,100vw" quality={90} className="object-cover" />
                  ) : null}
                  <span className="absolute top-3.5 left-3.5 rounded-full bg-[#0B1533] px-3 py-1.5 text-xs font-semibold text-white">{o.kind}</span>
                </div>
                <div className="flex flex-1 flex-col gap-2.5 p-6">
                  {dates ? <p className="text-[13px] font-semibold text-[#B4600F]">{dates}</p> : null}
                  <h3 className="font-display text-[1.375rem] leading-tight font-bold">{o.title}</h3>
                  {o.text ? <p className="text-[0.9375rem] leading-relaxed whitespace-pre-line text-[#4A5578]">{o.text}</p> : null}
                  {o.button_link && o.button_label ? (
                    external ? (
                      <a href={o.button_link} target="_blank" rel="noopener noreferrer" className="mt-auto inline-flex items-center gap-1.5 pt-2 font-semibold text-[#B4600F] hover:text-[#8A4A0B]">
                        {o.button_label} <ArrowRight className="size-4" aria-hidden />
                      </a>
                    ) : (
                      <Link href={o.button_link} className="mt-auto inline-flex items-center gap-1.5 pt-2 font-semibold text-[#B4600F] hover:text-[#8A4A0B]">
                        {o.button_label} <ArrowRight className="size-4" aria-hidden />
                      </Link>
                    )
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
