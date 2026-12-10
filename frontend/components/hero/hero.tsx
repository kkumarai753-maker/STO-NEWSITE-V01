import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { emailHref, phoneHref, siteConfig, whatsappHref } from "@/config/site";

/**
 * Home hero (Server Component): the team photo full width behind a navy
 * fade, one statement, and the ways to reach us (phone, WhatsApp, email,
 * hours) right in the hero. The photo drifts in very slowly and the hours
 * card tilts toward the pointer (both off for reduced motion). The h1 is
 * static text and the photo is preloaded, so both paint immediately (LCP).
 */
export function Hero() {
  const whatsapp = whatsappHref("Hi Sunrise Tech Origin, I'd like to talk about a project.");
  const phone = phoneHref();
  const { email, hours, location } = siteConfig.contact;
  const [days, time] = hours.split(" · ");

  return (
    <section aria-labelledby="hero-title" className="home-hero relative isolate overflow-hidden bg-[#0b1533] text-white">
      <div className="absolute inset-0 -z-10" aria-hidden>
        <Image
          src="/banners/ai-collaboration-1.webp"
          alt=""
          fill
          preload
          sizes="100vw"
          className="home-hero-photo object-cover object-[70%_center]"
        />
        <div className="home-hero-shade absolute inset-0" />
      </div>

      <div className="container-page relative flex min-h-[min(56rem,100svh)] flex-col pt-[calc(var(--nav-height)+clamp(2.5rem,1.5rem+4vw,6rem))] pb-[clamp(2.5rem,2rem+2vw,4rem)]">
        <div className="max-w-[40rem]">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#ffb15c] sm:text-[13px]">People first, then technology</p>
          <h1 id="hero-title" className="mt-5 text-[clamp(2.4rem,1.3rem+4.2vw,4.15rem)] font-semibold leading-[1.04] tracking-[-0.045em] [text-wrap:balance]">
            A Nagpur team that builds and looks after your technology.
          </h1>
          <p className="mt-6 max-w-[34rem] text-base leading-relaxed text-[#c9d3ea] sm:text-lg">
            Websites, software and AI tools, with real people you can call before, during and after launch.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/build-your-proposal" className="inline-flex min-h-13 items-center gap-3 rounded-full bg-[#f08a24] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#d9761a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
              Book a free consultation <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link href="/templates" className="inline-flex min-h-13 items-center rounded-full border border-white/35 px-6 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
              See our work
            </Link>
          </div>
        </div>

        <div className="mt-auto flex flex-col gap-8 pt-14 lg:flex-row lg:items-end lg:justify-between">
          <dl className="flex flex-wrap gap-x-11 gap-y-5 text-sm text-[#c9d3ea]">
            {phone ? (
              <div>
                <dt>WhatsApp or call</dt>
                <dd className="mt-1">
                  <a href={whatsapp ?? phone} target={whatsapp ? "_blank" : undefined} rel={whatsapp ? "noopener noreferrer" : undefined} className="text-lg font-semibold text-white hover:underline sm:text-xl">
                    {siteConfig.contact.phone}
                  </a>
                </dd>
              </div>
            ) : null}
            <div>
              <dt>Email</dt>
              <dd className="mt-1">
                <a href={emailHref("Project enquiry")} className="text-lg font-semibold break-all text-white hover:underline sm:text-xl">{email}</a>
              </dd>
            </div>
          </dl>

          <div data-tilt="" className="tilt-3d w-full max-w-[21rem] rounded-[18px] bg-white px-6 py-5 text-[#0b1533] shadow-[0_30px_60px_-20px_rgba(0,0,0,.5)]">
            <p className="text-xs font-semibold tracking-[0.12em] text-primary uppercase">{days} · {time}</p>
            <p className="mt-2 text-[17px] leading-snug font-semibold">Tell us what you need. We call you back.</p>
            <p className="mt-2 text-sm text-text-muted">{location.split(",").slice(0, 2).join(",")}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
