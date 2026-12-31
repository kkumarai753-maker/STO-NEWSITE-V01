import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CalendarCheck,
  Cpu,
  GraduationCap,
  House,
  IdCard,
  Image as ImageIcon,
  Layers,
  Megaphone,
  MessageSquare,
  MonitorSmartphone,
  Package,
  Plug,
  ReceiptText,
  ShoppingCart,
  Sparkles,
  Store,
  TrendingUp,
  Users,
  Video,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import { getSetting } from "@/lib/server/content";
import { contactLinks } from "@/lib/business";
import type { ServiceCard, ServiceCategory, ServiceIcon } from "@/lib/content/types";
import { cn } from "@/lib/utils";

/**
 * Home page services section (approved design, Dec 2026). Every word, card and
 * picture comes from the admin panel ("Home services"), with the built-in
 * content in data/home-services.ts as the fallback.
 */

const ICONS: Record<ServiceIcon, LucideIcon> = {
  building: Building2,
  cart: ShoppingCart,
  image: ImageIcon,
  calendar: CalendarCheck,
  graduation: GraduationCap,
  home: House,
  users: Users,
  layers: Layers,
  badge: IdCard,
  receipt: ReceiptText,
  box: Package,
  monitor: MonitorSmartphone,
  message: MessageSquare,
  workflow: Workflow,
  plug: Plug,
  cpu: Cpu,
  sparkles: Sparkles,
  video: Video,
  megaphone: Megaphone,
  trending: TrendingUp,
};

/** Colourful icon tiles: [gradient, glow]. Each category uses its own order so neighbours differ. */
const PALETTE = [
  ["from-[#FFA14A] to-[#F06A1E]", "shadow-[0_8px_18px_rgba(240,106,30,.35)]"],
  ["from-[#5B8CFF] to-[#2F55E4]", "shadow-[0_8px_18px_rgba(47,85,228,.35)]"],
  ["from-[#A880FF] to-[#6F42E6]", "shadow-[0_8px_18px_rgba(111,66,230,.35)]"],
  ["from-[#34D6C1] to-[#0C9C8A]", "shadow-[0_8px_18px_rgba(12,156,138,.35)]"],
  ["from-[#FF7FA9] to-[#E3437B]", "shadow-[0_8px_18px_rgba(227,67,123,.35)]"],
  ["from-[#74D96F] to-[#2EA04C]", "shadow-[0_8px_18px_rgba(46,160,76,.35)]"],
] as const;
const ORDER = { website: [0, 1, 2, 3, 4, 5], software: [1, 3, 2, 0, 5, 4], marketing: [2, 4, 0, 3, 1, 5] };
const DOT = ["bg-[#F06A1E]", "bg-[#2F55E4]", "bg-[#6F42E6]", "bg-[#0C9C8A]", "bg-[#E3437B]", "bg-[#2EA04C]"];

const isExternal = (href: string) => /^https?:\/\//.test(href);

function SmartLink({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  return isExternal(href) ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  ) : (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

function DarkButton({ href, label }: { href: string; label: string }) {
  if (!href || !label) return null;
  return (
    <SmartLink
      href={href}
      className="mt-5 inline-flex min-h-11 items-center gap-2 self-start bg-[#0B1533] px-5 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F08A24]"
    >
      {label} <ArrowRight className="size-4" aria-hidden />
    </SmartLink>
  );
}

function IconTile({ icon, tone, size = "lg" }: { icon: ServiceIcon; tone: number; size?: "lg" | "sm" }) {
  const Icon = ICONS[icon] ?? Sparkles;
  const [gradient, glow] = PALETTE[tone % PALETTE.length];
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center bg-gradient-to-br text-white",
        gradient,
        glow,
        size === "lg" ? "size-12 rounded-[14px]" : "size-10 rounded-[11px]",
      )}
    >
      <Icon className={size === "lg" ? "size-6" : "size-5"} strokeWidth={1.9} aria-hidden />
    </span>
  );
}

function CardGrid({ items, order, label }: { items: ServiceCard[]; order: number[]; label: string }) {
  return (
    <>
      <p className="mt-4 text-[13px] font-medium text-[#4A5578] sm:hidden" aria-hidden>
        Swipe to see all {items.length} <span className="text-[#F08A24]">→</span>
      </p>
      {/* Phones: one swipeable row. Larger screens: a grid. */}
      <ul
        tabIndex={0}
        aria-label={label}
        className="-mx-6 mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-6 px-6 pb-2 [scrollbar-width:none] sm:mx-0 sm:mt-5 sm:grid sm:gap-3.5 sm:overflow-visible sm:px-0 sm:pb-0 sm:[grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]"
      >
      {items.map((item, index) => (
        <li
          key={`${item.name}-${index}`}
          className="flex w-[78%] shrink-0 snap-start flex-col gap-2.5 rounded-[18px] sm:w-auto border border-[#DCE6F7] bg-[#FAFCFF] p-[18px] transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-[3px] hover:border-[#F08A24] hover:shadow-[0_14px_30px_rgba(11,21,51,.08)] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
        >
          <IconTile icon={item.icon} tone={order[index % order.length]} />
          <h4 className="font-display text-lg font-bold text-[#0B1533]">{item.name}</h4>
          {item.text ? <p className="text-sm leading-relaxed text-[#4A5578]">{item.text}</p> : null}
          {item.href ? (
            <SmartLink href={item.href} className="mt-auto text-[13px] font-semibold text-[#B4600F] hover:text-[#F08A24]">
              Live demo <span aria-hidden>→</span>
              <span className="sr-only"> of {item.name}</span>
            </SmartLink>
          ) : null}
        </li>
      ))}
      </ul>
    </>
  );
}

function PhotoPanel({
  category,
  alt,
  children,
}: {
  category: ServiceCategory;
  alt: string;
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-[240px] flex-[1_1_340px] sm:min-h-[360px] overflow-hidden rounded-[20px] bg-[#0B1533]">
      {category.photo ? (
        <Image
          src={category.photo}
          alt={alt}
          fill
          // The panel is tall and the photos are landscape: with object-cover the
          // height decides how wide the image must be (up to ~800px tall → ~1440px wide).
          sizes="(min-width: 640px) 1440px, 640px"
          quality={90}
          className="object-cover"
          style={{ objectPosition: category.focus || "center" }}
        />
      ) : null}
      <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-[#0B1533]/0 from-45% to-[#0B1533]/90" />
      <div className="absolute inset-x-6 bottom-5 text-white">{children}</div>
    </div>
  );
}

export async function HomeServices() {
  const [content, business] = await Promise.all([getSetting("home_services"), getSetting("business")]);
  const { website, software, ai, marketing, partner } = content;
  const whatsapp = contactLinks(business).whatsapp();

  return (
    <section
      id="services"
      aria-labelledby="home-services-title"
      className="relative overflow-hidden bg-[#F5F8FD] py-16 text-[#0B1533] sm:py-20"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute top-[-460px] left-1/2 size-[900px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(240,138,36,.2)_0%,rgba(240,138,36,.05)_45%,rgba(245,248,253,0)_70%)]"
      />
      <div className="container-page relative">
        {/* Heading + guide */}
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-8">
          <div className="max-w-2xl">
            {content.kicker ? (
              <p className="text-[13px] font-semibold tracking-[0.14em] text-[#B4600F] uppercase">{content.kicker}</p>
            ) : null}
            <h2
              id="home-services-title"
              className="mt-3 font-display text-[clamp(2.5rem,5vw,4.25rem)] leading-[1.05] font-bold tracking-[-0.03em]"
            >
              {content.title}{" "}
              {content.title_accent ? <span className="text-[#F08A24]">{content.title_accent}</span> : null}
            </h2>
            {content.intro ? <p className="mt-4 text-lg leading-relaxed text-[#4A5578]">{content.intro}</p> : null}
          </div>
          {content.guide_text ? (
            <div className="flex max-w-[420px] flex-[1_1_300px] items-end gap-4">
              {content.guide_photo ? (
                <Image
                  src={content.guide_photo}
                  alt="Sunrise Tech Origin brand ambassador"
                  width={112}
                  height={140}
                  quality={90}
                  className="h-[140px] w-[112px] shrink-0 rounded-[20px] border-[3px] border-[#F08A24] object-cover object-[50%_20%]"
                />
              ) : null}
              <div>
                <p className="rounded-[18px_18px_18px_4px] border border-[#DCE6F7] bg-white px-4 py-3.5 text-[15px] leading-normal shadow-[0_10px_30px_rgba(11,21,51,.08)]">
                  {content.guide_text}
                </p>
                {whatsapp && content.guide_button ? (
                  <a
                    href={whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex min-h-11 items-center gap-2 bg-[#F08A24] px-5 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5"
                  >
                    {content.guide_button} <ArrowRight className="size-4" aria-hidden />
                  </a>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>

        {/* 01 Website */}
        <article className="mt-14 flex flex-wrap gap-x-8 gap-y-7 rounded-[28px] border border-[#DCE6F7] bg-white p-6">
          <PhotoPanel category={website} alt={`${website.title} at Sunrise Tech Origin`}>
            {website.label ? <p className="font-display text-sm font-bold text-[#FFB46B]">{website.label}</p> : null}
            <h3 className="mt-1.5 font-display text-[32px] leading-tight font-bold">{website.title}</h3>
            {website.badge ? (
              <span data-price={website.badge.includes("₹") ? "" : undefined} className="mt-2.5 inline-block bg-[#F08A24] px-3 py-1.5 text-sm font-semibold">{website.badge}</span>
            ) : null}
          </PhotoPanel>
          <div className="flex min-w-0 flex-[999_1_480px] flex-col py-2">
            {website.intro ? <p className="leading-relaxed text-[#4A5578]">{website.intro}</p> : null}
            <CardGrid items={website.items} order={ORDER.website} label={`${website.title}: types`} />
            <DarkButton href={website.href} label={website.button} />
          </div>
        </article>

        {/* 02 Software */}
        <article className="mt-6 flex flex-wrap-reverse gap-x-8 gap-y-7 rounded-[28px] border border-[#DCE6F7] bg-white p-6">
          <div className="flex min-w-0 flex-[999_1_480px] flex-col py-2 sm:pl-2">
            {software.label ? <p className="font-display text-sm font-bold text-[#B4600F]">{software.label}</p> : null}
            <h3 className="mt-1.5 font-display text-[32px] leading-tight font-bold">{software.title}</h3>
            {software.intro ? <p className="mt-2.5 leading-relaxed text-[#4A5578]">{software.intro}</p> : null}
            <CardGrid items={software.items} order={ORDER.software} label={`${software.title}: solutions`} />
            <DarkButton href={software.href} label={software.button} />
          </div>
          <PhotoPanel category={software} alt={`${software.title} team at Sunrise Tech Origin`}>
            {software.caption ? <p className="text-[15px] leading-normal font-medium">{software.caption}</p> : null}
          </PhotoPanel>
        </article>

        {/* 03 AI + 04 Marketing */}
        <div className="mt-6 grid gap-6 [grid-template-columns:repeat(auto-fit,minmax(min(100%,520px),1fr))]">
          <article className="flex flex-wrap justify-center gap-6 rounded-[28px] bg-gradient-to-br from-[#F08A24] to-[#C2560A] p-[clamp(22px,3vw,32px)] text-white">
            <div className="flex min-w-0 flex-[999_1_260px] flex-col">
              {ai.label ? <p className="font-display text-sm font-bold text-[#0B1533]">{ai.label}</p> : null}
              <h3 className="mt-1.5 font-display text-3xl leading-tight font-bold">{ai.title}</h3>
              {ai.intro ? <p className="mt-2.5 text-[15px] leading-relaxed text-[#FFF3E6]">{ai.intro}</p> : null}
              <ul className="mt-4 grid gap-2.5 [grid-template-columns:repeat(auto-fit,minmax(140px,1fr))]">
                {ai.items.map((item, index) => {
                  const Icon = ICONS[item.icon] ?? Sparkles;
                  return (
                    <li key={`${item.name}-${index}`} className="rounded-[14px] border border-white/30 bg-white/15 p-3">
                      <span className="grid size-10 place-items-center rounded-[11px] bg-white text-[#E0670F] shadow-[0_6px_14px_rgba(11,21,51,.18)]">
                        <Icon className="size-5" strokeWidth={2} aria-hidden />
                      </span>
                      <h4 className="mt-2 text-[15px] font-semibold">{item.name}</h4>
                      {item.text ? <p className="mt-0.5 text-[13px] leading-snug text-[#FFF3E6]">{item.text}</p> : null}
                    </li>
                  );
                })}
              </ul>
              <DarkButton href={ai.href} label={ai.button} />
            </div>
            <div
              aria-hidden
              className="hidden h-[420px] w-[210px] shrink-0 flex-col self-center overflow-hidden rounded-[30px] sm:flex border-[6px] border-[#0B1533] bg-white"
            >
              <div className="flex items-center gap-2 bg-[#0B1533] p-3">
                <span className="size-[26px] rounded-full bg-[#F08A24]" />
                <div>
                  <p className="text-xs font-semibold">Sunrise AI assistant</p>
                  <p className="text-[10px] text-[#8FE3B5]">● online</p>
                </div>
              </div>
              <div className="flex flex-1 flex-col gap-[7px] bg-[#F5F8FD] p-2.5 text-[11px] leading-snug text-[#0B1533]">
                <p className="self-start rounded-[12px_12px_12px_3px] border border-[#DCE6F7] bg-white px-2.5 py-2">Hi, I need a website for my salon.</p>
                <p data-price="Great! We'll send you a free quote." className="self-end rounded-[12px_12px_3px_12px] bg-[#0B1533] px-2.5 py-2 text-white">Great! A booking website starts at ₹7,000.</p>
                <p className="self-end rounded-[12px_12px_3px_12px] bg-[#0B1533] px-2.5 py-2 text-white">Shall I book a free call?</p>
                <p className="self-start rounded-[12px_12px_12px_3px] border border-[#DCE6F7] bg-white px-2.5 py-2">Yes, tomorrow 11 am.</p>
                <p className="rounded-[10px] border border-[#F7D9B8] bg-[#FFF1E3] p-2 font-semibold text-[#B4600F]">✓ Call booked · Lead added to CRM</p>
              </div>
            </div>
          </article>

          <article className="flex flex-wrap justify-center gap-6 rounded-[28px] border border-[#DCE6F7] bg-white p-[clamp(22px,3vw,32px)]">
            <div className="flex min-w-0 flex-[999_1_260px] flex-col">
              {marketing.label ? <p className="font-display text-sm font-bold text-[#B4600F]">{marketing.label}</p> : null}
              <h3 className="mt-1.5 font-display text-3xl leading-tight font-bold">{marketing.title}</h3>
              {marketing.intro ? <p className="mt-2.5 text-[15px] leading-relaxed text-[#4A5578]">{marketing.intro}</p> : null}
              <ul className="mt-4 grid gap-2.5 [grid-template-columns:repeat(auto-fit,minmax(140px,1fr))]">
                {marketing.items.map((item, index) => (
                  <li key={`${item.name}-${index}`} className="rounded-[14px] border border-[#DCE6F7] bg-[#FAFCFF] p-3">
                    <IconTile icon={item.icon} tone={ORDER.marketing[index % ORDER.marketing.length]} size="sm" />
                    <h4 className="mt-2 text-[15px] font-semibold">{item.name}</h4>
                    {item.text ? <p className="mt-0.5 text-[13px] leading-snug text-[#4A5578]">{item.text}</p> : null}
                  </li>
                ))}
              </ul>
              <DarkButton href={marketing.href} label={marketing.button} />
            </div>
            {marketing.photo || marketing.photo_2 ? (
              <div aria-hidden className="relative hidden h-[420px] w-[210px] shrink-0 self-center sm:block">
                {marketing.photo ? (
                  <div className="absolute top-10 left-0 h-[240px] w-[120px] -rotate-6 overflow-hidden rounded-[22px] border-[5px] border-[#0B1533]">
                    <Image src={marketing.photo} alt="" fill sizes="480px" quality={90} className="object-cover object-[60%_50%]" />
                  </div>
                ) : null}
                {marketing.photo_2 ? (
                  <div className="absolute top-[130px] right-0 h-[260px] w-[130px] rotate-[5deg] overflow-hidden rounded-[24px] border-[5px] border-[#F08A24] shadow-[0_20px_40px_rgba(240,138,36,.3)]">
                    <Image src={marketing.photo_2} alt="" fill sizes="480px" quality={90} className="object-cover object-[50%_30%]" />
                    <span className="absolute inset-x-2 bottom-2 rounded-lg bg-[#0B1533]/85 p-1 text-center text-[10px] text-white">♥ 2.4k · Reel</span>
                  </div>
                ) : null}
              </div>
            ) : null}
          </article>
        </div>

        {/* 05 Partner */}
        {partner.show && partner.title ? (
          <article className="relative mt-6 flex flex-wrap items-center gap-x-8 gap-y-6 overflow-hidden rounded-[28px] border border-[#F7D9B8] bg-gradient-to-r from-[#FFF6EC] to-white to-60% p-[clamp(22px,3vw,32px)]">
            <div aria-hidden className="pointer-events-none absolute -top-20 -right-20 size-[260px] rounded-full bg-[radial-gradient(circle,rgba(240,138,36,.18),rgba(240,138,36,0)_70%)]" />
            <span className="grid size-[72px] shrink-0 place-items-center rounded-[20px] bg-gradient-to-br from-[#FFA14A] to-[#F06A1E] text-white shadow-[0_12px_26px_rgba(240,106,30,.35)]">
              <Store className="size-9" strokeWidth={1.8} aria-hidden />
            </span>
            <div className="relative min-w-0 flex-[999_1_420px]">
              {partner.label ? <p className="font-display text-sm font-bold text-[#B4600F]">{partner.label}</p> : null}
              <h3 className="mt-1.5 font-display text-[28px] leading-tight font-bold">{partner.title}</h3>
              {partner.text ? <p className="mt-2 max-w-2xl leading-relaxed text-[#4A5578]">{partner.text}</p> : null}
              {partner.chips.length ? (
                <ul className="mt-3.5 flex flex-wrap gap-2">
                  {partner.chips.map((chip, index) => (
                    <li key={`${chip.label}-${index}`} className="inline-flex items-center gap-1.5 rounded-full border border-[#F7D9B8] bg-white px-3 py-1.5 text-[13px] font-medium">
                      <span aria-hidden className={cn("size-2 rounded-full", DOT[index % DOT.length])} />
                      {chip.label}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
            {partner.href && partner.button ? (
              <div className="relative flex flex-col items-start gap-2">
                <SmartLink
                  href={partner.href}
                  className="inline-flex min-h-12 items-center gap-2 bg-[#0B1533] px-6 text-[15px] font-semibold text-white transition-transform hover:-translate-y-0.5"
                >
                  {partner.button} <ArrowRight className="size-4" aria-hidden />
                </SmartLink>
                {partner.note ? <p className="text-[13px] text-[#4A5578]">{partner.note}</p> : null}
              </div>
            ) : null}
          </article>
        ) : null}
      </div>
    </section>
  );
}
