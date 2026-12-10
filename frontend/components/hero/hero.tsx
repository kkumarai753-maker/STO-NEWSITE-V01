import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Mail, Phone } from "lucide-react";
import { emailHref, phoneHref, siteConfig, whatsappHref } from "@/config/site";

/**
 * Home hero (Server Component): the team photo full width behind a navy
 * fade, one statement, and the ways to reach us (phone, WhatsApp, email,
 * hours) right in the hero. The photo drifts in very slowly and the hours
 * card tilts toward the pointer (both off for reduced motion). The h1 is
 * static text and the photo is preloaded, so both paint immediately (LCP).
 */
export function Hero() {
  const whatsapp = whatsappHref(
    "Hi Sunrise Tech Origin, I'd like to talk about a project.",
  );
  const phone = phoneHref();
  const { email, hours, location } = siteConfig.contact;
  const [days, time] = hours.split(" · ");

  return (
    <section
      aria-labelledby="hero-title"
      className="home-hero relative isolate overflow-hidden bg-[#0b1533] text-white"
    >
      <div
        className="absolute inset-x-0 top-0 -z-10 h-[23rem] overflow-hidden sm:h-[32rem] lg:inset-0 lg:h-auto"
        aria-hidden
      >
        <Image
          src="/banners/ai-collaboration-1.webp"
          alt=""
          fill
          preload
          sizes="100vw"
          className="home-hero-photo object-cover object-[64%_22%] lg:object-[70%_center]"
        />
        <div className="home-hero-shade absolute inset-0" />
      </div>

      <div className="container-page relative flex flex-col pt-[calc(var(--nav-height)+10rem)] pb-28 sm:pt-[calc(var(--nav-height)+18rem)] lg:min-h-[min(56rem,100svh)] lg:pt-[calc(var(--nav-height)+clamp(2.5rem,1.5rem+4vw,6rem))] lg:pb-[clamp(2.5rem,2rem+2vw,4rem)]">
        <div className="max-w-[40rem]">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#ffb15c] sm:text-[13px]">
            People first, then technology
          </p>
          <h1
            id="hero-title"
            className="mt-4 text-[clamp(2.05rem,1.1rem+4.2vw,4.15rem)] lg:mt-5 font-semibold leading-[1.04] tracking-[-0.045em] [text-wrap:balance]"
          >
            A Nagpur team that builds and looks after your technology.
          </h1>
          <p className="mt-5 max-w-[34rem] text-[15px] lg:mt-6 lg:text-base leading-relaxed text-[#c9d3ea] sm:text-lg">
            Websites, software and AI tools, with real people you can call
            before, during and after launch.
          </p>
          <div className="mt-8 grid gap-3 sm:flex sm:flex-wrap lg:mt-9">
            <Link
              href="/build-your-proposal"
              className="inline-flex min-h-13 items-center justify-center gap-3 rounded-full bg-[#f08a24] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#d9761a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              Book a free consultation{" "}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link
              href="/templates"
              className="inline-flex min-h-13 items-center justify-center rounded-full border border-white/35 px-6 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              See our work
            </Link>
          </div>
        </div>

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
                      className="text-base font-semibold text-white hover:underline lg:text-xl"
                    >
                      {siteConfig.contact.phone}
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
                    href={emailHref("Project enquiry")}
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
