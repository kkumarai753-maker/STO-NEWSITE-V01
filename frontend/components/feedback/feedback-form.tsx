"use client";

/**
 * Client feedback form: star rating, service, what they liked, what we could do
 * better, recommend score and permission to show it on the website. After
 * sending, a thank-you screen with the client's name and our social links.
 * Why client: interactive rating/choices and the pending/thank-you states.
 * The Server Action validates again and saves through the backend.
 */
import { useActionState, useEffect, useId, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, Globe, LoaderCircle, Mail, Star } from "lucide-react";
import { submitFeedback, type FeedbackState } from "@/app/actions/feedback";
import { useBusiness } from "@/components/business-context";
import { BrandIcon } from "@/components/ui/brand-icon";
import { contactLinks } from "@/lib/business";
import type { FeedbackPageSettings } from "@/lib/content/types";
import { HONEYPOT_FIELD, STARTED_AT_FIELD } from "@/lib/validation/contact";
import { cn } from "@/lib/utils";

const INITIAL: FeedbackState = { status: "idle" };
const RATING_WORDS = ["", "Poor", "Okay", "Good", "Very good", "Excellent"];
const input =
  "h-[50px] w-full rounded-[14px] border border-[#CBD7EC] bg-white px-4 text-[15px] text-[#0B1533] placeholder:text-[#7A86A3] focus:border-[#0B1533] focus:outline-none focus:ring-2 focus:ring-[#F08A24]/40";
const label = "flex flex-col gap-2 text-sm font-semibold text-[#0B1533]";

function FieldError({ id, text }: { id: string; text?: string }) {
  return text ? (
    <p id={id} className="text-[13px] font-medium text-[#B42318]">
      {text}
    </p>
  ) : null;
}

export function FeedbackForm({ copy }: { copy: FeedbackPageSettings }) {
  const [state, action, pending] = useActionState(submitFeedback, INITIAL);
  const [rating, setRating] = useState(0);
  const [service, setService] = useState("");
  const [nps, setNps] = useState<number | null>(null);
  const [startedAt, setStartedAt] = useState(0);
  const uid = useId();
  const err = state.fieldErrors ?? {};

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the time the form became usable (spam guard)
    setStartedAt(Date.now());
  }, []);

  if (state.status === "success")
    return <FeedbackThanks copy={copy} firstName={state.firstName ?? ""} />;

  return (
    <div className="flex flex-col gap-10 lg:gap-14">
      {copy.banner_image ? (
        <a href="#feedback-form" aria-label="Go to the feedback form" className="relative block aspect-[16/9] w-full overflow-hidden rounded-[28px] border border-[#DCE6F7] bg-white shadow-[0_20px_50px_rgba(11,21,51,.08)]">
          <Image
            src={copy.banner_image}
            alt={copy.banner_alt}
            fill
            priority
            quality={90}
            sizes="(min-width: 1280px) 1216px, 100vw"
            className="object-cover"
          />
        </a>
      ) : null}
      <div className="grid gap-10 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:gap-14">
        <div className="flex flex-col gap-5 lg:pt-3">
          {copy.kicker ? (
            <p className="text-[13px] font-semibold tracking-[0.14em] text-[#B4600F] uppercase">
              {copy.kicker}
            </p>
          ) : null}
          <h1 className="font-display text-[clamp(2.5rem,5vw,3rem)] leading-[1.05] font-bold tracking-[-0.03em] text-[#0B1533]">
            {copy.title}
          </h1>
          {copy.intro ? (
            <p className="text-[17px] leading-relaxed text-[#4A5578]">
              {copy.intro}
            </p>
          ) : null}
          {copy.box_title || copy.box_text ? (
            <div className="mt-2 rounded-[22px] bg-[#0B1533] p-6 text-white">
              {copy.box_title ? (
                <p className="font-display text-xl font-bold">
                  {copy.box_title}
                </p>
              ) : null}
              {copy.box_text ? (
                <p className="mt-2 text-[15px] leading-relaxed text-[#C9D3EA]">
                  {copy.box_text}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        <form
          id="feedback-form"
          action={action}
          aria-busy={pending}
          className="flex flex-col gap-7 rounded-[28px] border border-[#DCE6F7] bg-white p-6 shadow-[0_20px_50px_rgba(11,21,51,.07)] sm:p-10"
        >
          {state.status === "error" && state.message && !pending ? (
            <p
              role="alert"
              className="rounded-2xl border border-[#F5C2BD] bg-[#FEF3F2] px-4 py-3 text-sm font-medium text-[#B42318]"
            >
              {state.message}
            </p>
          ) : null}
          <input
            type="hidden"
            name={STARTED_AT_FIELD}
            value={startedAt || ""}
          />
          <input type="hidden" name="rating" value={rating || ""} />
          <input type="hidden" name="service" value={service} />
          <input type="hidden" name="nps" value={nps ?? ""} />
          <div
            aria-hidden
            className="absolute -left-[9999px] h-px w-px overflow-hidden"
          >
            <label htmlFor={`${uid}-hp`}>Leave this field empty</label>
            <input
              id={`${uid}-hp`}
              name={HONEYPOT_FIELD}
              tabIndex={-1}
              autoComplete="off"
            />
          </div>

          <fieldset className="flex flex-col gap-3">
            <legend className="mb-3 text-base font-semibold text-[#0B1533]">
              {copy.rating_label}
            </legend>
            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
              {[1, 2, 3, 4, 5].map((k) => {
                const on = k <= rating;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setRating(k)}
                    aria-label={`${k} star${k > 1 ? "s" : ""}`}
                    aria-pressed={k === rating}
                    className={cn(
                      "grid size-12 place-items-center rounded-2xl border transition-colors sm:size-14",
                      on
                        ? "border-[#F08A24] bg-[#FFF4E8] text-[#F08A24]"
                        : "border-[#DCE6F7] bg-white text-[#B7C3DA] hover:border-[#F08A24]",
                    )}
                  >
                    <Star
                      className={cn(
                        "size-6 sm:size-[26px]",
                        on && "fill-current",
                      )}
                      aria-hidden
                    />
                  </button>
                );
              })}
              <span
                className="ml-1 font-semibold text-[#B4600F] sm:ml-2"
                aria-live="polite"
              >
                {RATING_WORDS[rating]}
              </span>
            </div>
            <FieldError id={`${uid}-rating`} text={err.rating} />
          </fieldset>

          <div className="grid gap-5 sm:grid-cols-2">
            <label className={label}>
              Your name
              <input
                name="name"
                required
                autoComplete="name"
                placeholder="Full name"
                aria-invalid={!!err.name}
                className={input}
              />
              <FieldError id={`${uid}-name`} text={err.name} />
            </label>
            <label className={label}>
              Business name
              <input
                name="business"
                autoComplete="organization"
                placeholder="Your company or shop"
                className={input}
              />
              <FieldError id={`${uid}-business`} text={err.business} />
            </label>
            <label className={label}>
              Email
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                inputMode="email"
                placeholder="you@company.com"
                aria-invalid={!!err.email}
                className={input}
              />
              <FieldError id={`${uid}-email`} text={err.email} />
            </label>
            <label className={label}>
              Your website (optional)
              <input
                name="website"
                type="text"
                inputMode="url"
                autoComplete="url"
                placeholder="https://"
                aria-invalid={!!err.website}
                className={input}
              />
              <FieldError id={`${uid}-website`} text={err.website} />
            </label>
          </div>

          <fieldset>
            <legend className="mb-3 text-sm font-semibold text-[#0B1533]">
              {copy.services_label}
            </legend>
            <div className="flex flex-wrap gap-2.5">
              {copy.services.map(({ value }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setService(service === value ? "" : value)}
                  aria-pressed={service === value}
                  className={cn(
                    "min-h-11 rounded-full border px-[18px] text-sm font-semibold transition-colors",
                    service === value
                      ? "border-[#0B1533] bg-[#0B1533] text-white"
                      : "border-[#CBD7EC] bg-white text-[#24304F] hover:border-[#0B1533]",
                  )}
                >
                  {value}
                </button>
              ))}
            </div>
          </fieldset>

          <label className={label}>
            {copy.liked_label}
            <textarea
              name="liked"
              rows={3}
              maxLength={1500}
              placeholder="The design, speed, support, results…"
              aria-invalid={!!err.liked}
              className={cn(input, "h-auto resize-y py-3.5")}
            />
            <FieldError id={`${uid}-liked`} text={err.liked} />
          </label>
          <label className={label}>
            {copy.improve_label}
            <textarea
              name="improve"
              rows={2}
              maxLength={1500}
              placeholder="Be honest, it helps us improve"
              className={cn(input, "h-auto resize-y py-3.5")}
            />
            <FieldError id={`${uid}-improve`} text={err.improve} />
          </label>

          <fieldset>
            <legend className="mb-3 text-sm font-semibold text-[#0B1533]">
              {copy.recommend_label}
            </legend>
            <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-11">
              {Array.from({ length: 11 }, (_, v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setNps(v)}
                  aria-pressed={nps === v}
                  className={cn(
                    "h-11 rounded-[10px] border font-semibold transition-colors",
                    nps === v
                      ? "border-[#0B1533] bg-[#0B1533] text-white"
                      : "border-[#CBD7EC] bg-white text-[#24304F] hover:border-[#0B1533]",
                  )}
                >
                  {v}
                </button>
              ))}
            </div>
          </fieldset>

          <label className="flex items-start gap-3 text-sm leading-relaxed text-[#24304F]">
            <input
              type="checkbox"
              name="consent"
              defaultChecked
              className="mt-0.5 size-5 shrink-0 accent-[#F08A24]"
            />
            <span>{copy.consent_label}</span>
          </label>

          <button
            type="submit"
            disabled={pending}
            className="inline-flex h-[54px] items-center justify-center gap-2 rounded-full bg-[#F08A24] text-base font-semibold text-[#0B1533] transition-[background-color,transform] hover:-translate-y-0.5 hover:bg-[#F59A3E] disabled:cursor-wait disabled:opacity-80"
          >
            {pending ? (
              <>
                <LoaderCircle className="size-4 animate-spin" aria-hidden />{" "}
                Sending…
              </>
            ) : (
              copy.button
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

const TILE: Record<string, string> = {
  instagram: "bg-[#FCE7F3] text-[#BE185D]",
  facebook: "bg-[#E0ECFF] text-[#1D4ED8]",
  linkedin: "bg-[#E0F2FE] text-[#0369A1]",
  whatsapp: "bg-[#DCFCE7] text-[#15803D]",
  youtube: "bg-[#FEE2E2] text-[#B91C1C]",
};

function FeedbackThanks({
  copy,
  firstName,
}: {
  copy: FeedbackPageSettings;
  firstName: string;
}) {
  const business = useBusiness();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  const whatsapp = contactLinks(business).whatsapp();
  const links = business.socials.filter((s) => s.href && s.icon !== "email");
  if (whatsapp && !links.some((s) => s.icon === "whatsapp"))
    links.push({ label: "WhatsApp", icon: "whatsapp", href: whatsapp });

  return (
    <div className="mx-auto flex max-w-[720px] flex-col items-center gap-5 rounded-[32px] border border-[#DCE6F7] bg-white p-8 text-center shadow-[0_24px_60px_rgba(11,21,51,.08)] sm:p-14">
      <span className="grid size-[88px] place-items-center rounded-full bg-[#FFF0E0] text-[#F08A24]">
        <Check className="size-11" strokeWidth={2.4} aria-hidden />
      </span>
      <h1
        role="status"
        className="font-display text-[clamp(2.25rem,5vw,2.75rem)] leading-[1.05] font-bold tracking-[-0.03em] text-[#0B1533]"
      >
        {copy.thanks_title.replace("{name}", firstName || "friend")}
      </h1>
      {copy.thanks_text ? (
        <p className="max-w-[520px] text-[17px] leading-relaxed text-[#4A5578]">
          {copy.thanks_text}
        </p>
      ) : null}
      {links.length ? (
        <>
          <div className="my-2 h-px w-full bg-[#EDF2FA]" />
          {copy.social_title ? (
            <h2 className="font-display text-[22px] font-bold text-[#0B1533]">
              {copy.social_title}
            </h2>
          ) : null}
          {copy.social_text ? (
            <p className="-mt-2 text-[15px] text-[#4A5578]">
              {copy.social_text}
            </p>
          ) : null}
          <ul className="grid w-full gap-3.5 sm:grid-cols-2">
            {links.map((s) => (
              <li key={s.href}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3.5 rounded-[18px] border border-[#DCE6F7] p-4 text-left text-[#0B1533] transition-[border-color,transform] hover:-translate-y-0.5 hover:border-[#F08A24]"
                >
                  <span
                    className={cn(
                      "grid size-11 shrink-0 place-items-center rounded-xl",
                      TILE[s.icon] ?? "bg-[#EEF3FB] text-[#0B1533]",
                    )}
                  >
                    {s.icon === "website" ? (
                      <Globe className="size-[22px]" aria-hidden />
                    ) : s.icon === "email" ? (
                      <Mail className="size-[22px]" aria-hidden />
                    ) : (
                      <BrandIcon slug={s.icon} className="size-[22px]" />
                    )}
                  </span>
                  <span className="text-[15px] font-semibold">
                    {s.label}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      <Link
        href="/"
        className="mt-2 text-[15px] font-semibold text-[#B4600F] hover:text-[#8A4A0B]"
      >
        ← Back to home page
      </Link>
    </div>
  );
}
