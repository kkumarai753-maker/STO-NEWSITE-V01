import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Star } from "lucide-react";
import { getCollection, getSetting } from "@/lib/server/content";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

/** Client feedback cards (admin: Happy clients). Hidden until at least one card is published. */
export async function HappyClients() {
  const [items, heading] = await Promise.all([getCollection("testimonials"), getSetting("happy_clients")]);
  const cards = items.slice(0, heading.max_items || 6);
  if (!cards.length) return null;

  return (
    <section id="happy-clients" aria-labelledby="happy-clients-title" className="bg-[#F5F8FD] py-16 text-[#0B1533] sm:py-20">
      <div className="container-page">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            {heading.kicker ? (
              <p className="text-[13px] font-semibold tracking-[0.14em] text-[#B4600F] uppercase">{heading.kicker}</p>
            ) : null}
            <h2 id="happy-clients-title" className="mt-3 font-display text-[clamp(2.25rem,4.5vw,3.25rem)] leading-[1.05] font-bold tracking-[-0.03em]">
              {heading.title} {heading.title_accent ? <span className="text-[#C2610C]">{heading.title_accent}</span> : null}
            </h2>
          </div>
          {heading.button_label && heading.button_link ? (
            <Link
              href={heading.button_link}
              className="inline-flex min-h-12 items-center rounded-full bg-[#0B1533] px-6 text-[15px] font-semibold text-white transition-transform hover:-translate-y-0.5"
            >
              {heading.button_label}
            </Link>
          ) : null}
        </div>
        <ul className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {cards.map((c) => {
            const rating = Math.min(5, Math.max(1, c.rating || 5));
            return (
              <li
                key={c.id}
                className="flex flex-col gap-5 rounded-[22px] border border-[#DCE6F7] bg-white p-7 shadow-[0_14px_34px_rgba(11,21,51,.06)]"
              >
                <div className="flex gap-0.5 text-[#F08A24]" role="img" aria-label={`${rating} out of 5 stars`}>
                  {Array.from({ length: rating }, (_, i) => (
                    <Star key={i} className="size-[18px] fill-current" aria-hidden />
                  ))}
                </div>
                <blockquote className="text-[17px] leading-relaxed whitespace-pre-line text-[#24304F]">“{c.quote}”</blockquote>
                <div className="mt-auto flex items-center gap-3.5 border-t border-[#EDF2FA] pt-5">
                  {c.photo ? (
                    <Image src={c.photo} alt="" width={52} height={52} className="size-[52px] shrink-0 rounded-full object-cover" />
                  ) : (
                    <span aria-hidden className="grid size-[52px] shrink-0 place-items-center rounded-full bg-[#E8EEF9] font-display font-bold">
                      {initials(c.name)}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold">{c.name}</p>
                    {c.role || c.company ? (
                      <p className="mt-0.5 text-[13px] text-[#4A5578]">{[c.role, c.company].filter(Boolean).join(", ")}</p>
                    ) : null}
                    {c.website ? (
                      <a href={c.website} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-[13px] font-semibold text-[#B4600F] hover:text-[#8A4A0B]">
                        Visit website <ArrowUpRight className="size-3.5" aria-hidden />
                      </a>
                    ) : null}
                  </div>
                  {c.project ? (
                    <span className="ml-auto self-start rounded-full bg-[#EAF2FF] px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-[#1F5FBF]">
                      {c.project}
                    </span>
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
