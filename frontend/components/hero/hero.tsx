import { Mail, Phone } from "lucide-react";
import { HeroSlides } from "./hero-slides";
import { contactLinks } from "@/lib/business";
import { getSetting } from "@/lib/server/content";

/**
 * Home hero (Server Component): five team photos, each with its own
 * message, cross-fading behind a navy fade, and the ways to reach us (phone, WhatsApp, email,
 * hours) right in the hero. The hours card tilts toward the pointer
 * (off for reduced motion). The h1 is
 * static text and the first photo is preloaded, so both paint immediately (LCP).
 */
export async function Hero() {
  const [business, hero] = await Promise.all([getSetting("business"), getSetting("hero")]);
  const links = contactLinks(business);
  const whatsapp = links.whatsapp(
    "Hi Sunrise Tech Origin, I'd like to talk about a project.",
  );
  const phone = links.phone;
  const { email, hours, location } = business;
  const [days, time] = hours.split(" · ");

  return (
    <section
      aria-label="Introduction"
      className="home-hero relative isolate overflow-hidden bg-[#0b1533] text-white"
    >
      <div className="container-page flex flex-col pt-[calc(var(--nav-height)+10rem)] pb-28 sm:pt-[calc(var(--nav-height)+18rem)] lg:min-h-[min(56rem,100svh)] lg:pt-[calc(var(--nav-height)+clamp(2.5rem,1.5rem+4vw,6rem))] lg:pb-[clamp(2.5rem,2rem+2vw,4rem)]">
        <HeroSlides slides={hero.slides} seconds={hero.seconds} />

        <div className="mt-auto flex flex-col gap-4 pt-10 lg:gap-8 lg:pt-14 lg:flex-row lg:items-end lg:justify-between">
          <dl className="grid gap-3 sm:grid-cols-2 text-sm text-[#c9d3ea] lg:flex lg:flex-wrap lg:gap-x-11 lg:gap-y-5">
            {phone ? (
              <div className="flex items-center gap-3.5 rounded-2xl border border-white/12 bg-white/[0.06] px-4 py-3 lg:block lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0">
                <span
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-white/10 text-[#ffb15c] lg:hidden"
                  aria-hidden
                >
                  <Phone className="size-4.5" />
                </span>
                <div>
                  <dt className="text-xs lg:text-sm">WhatsApp or call</dt>
                  <dd className="mt-0.5 lg:mt-1">
                    <a
                      href={whatsapp ?? phone}
                      target={whatsapp ? "_blank" : undefined}
                      rel={whatsapp ? "noopener noreferrer" : undefined}
                      dir="ltr"
                      className="text-base font-semibold text-white hover:underline lg:text-xl"
                    >
                      {business.phone}
                    </a>
                  </dd>
                </div>
              </div>
            ) : null}
            <div className="flex items-center gap-3.5 rounded-2xl border border-white/12 bg-white/[0.06] px-4 py-3 lg:block lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0">
              <span
                className="grid size-10 shrink-0 place-items-center rounded-full bg-white/10 text-[#ffb15c] lg:hidden"
                aria-hidden
              >
                <Mail className="size-4.5" />
              </span>
              <div className="min-w-0">
                <dt className="text-xs lg:text-sm">Email</dt>
                <dd className="mt-0.5 lg:mt-1">
                  <a
                    href={links.email("Project enquiry")}
                    className="text-base font-semibold break-all text-white hover:underline lg:text-xl"
                  >
                    {email}
                  </a>
                </dd>
              </div>
            </div>
          </dl>

          <div
            data-tilt=""
            className="tilt-3d w-full rounded-[18px] bg-white px-5 py-4 lg:max-w-[21rem] lg:px-6 lg:py-5 text-[#0b1533] shadow-[0_30px_60px_-20px_rgba(0,0,0,.5)]"
          >
            <p className="text-xs font-semibold tracking-[0.12em] text-primary uppercase">
              {days} · {time}
            </p>
            <p className="mt-1.5 text-base leading-snug lg:mt-2 lg:text-[17px] font-semibold">
              Tell us what you need. We call you back.
            </p>
            <p className="mt-2 text-sm text-text-muted">
              {location.split(",").slice(0, 2).join(",")}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
