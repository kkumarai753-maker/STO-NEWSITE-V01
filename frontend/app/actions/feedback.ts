"use server";

import { headers } from "next/headers";
import * as z from "zod/mini";
import { siteConfig } from "@/config/site";
import { isBackendConfigured, saveContactSubmission } from "@/lib/server/backend";
import { clientKeyFromHeaders, createRateLimiter } from "@/lib/server/rate-limit";
import { HONEYPOT_FIELD, STARTED_AT_FIELD } from "@/lib/validation/contact";

export type FeedbackField = "name" | "email" | "business" | "website" | "liked" | "improve" | "rating";

export type FeedbackState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Partial<Record<FeedbackField, string>>;
  /** First name, for the thank-you screen. */
  firstName?: string;
};

const limiter = createRateLimiter({ limit: 5, windowMs: 10 * 60 * 1000 });

const text = (max: number) => z.string().check(z.maxLength(max, `Please keep this under ${max} characters.`));

const schema = z.object({
  name: z.string().check(z.minLength(2, "Please enter your name."), z.maxLength(100, "Name is too long.")),
  email: z
    .string()
    .check(z.maxLength(254, "Email is too long."), z.regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "Please enter a valid email address.")),
  business: text(150),
  website: z.string().check(z.maxLength(300, "Link is too long."), z.regex(/^$|^https?:\/\/\S+$/, "Start the link with https://")),
  service: text(100),
  liked: text(1500),
  improve: text(1500),
  rating: z.number().check(z.int(), z.gte(1, "Please choose a star rating."), z.lte(5, "Please choose a star rating.")),
  nps: z.number().check(z.int(), z.gte(-1), z.lte(10)),
  consent: z.boolean(),
});

export async function submitFeedback(_prev: FeedbackState, formData: FormData): Promise<FeedbackState> {
  const requestHeaders = await headers();
  const str = (key: string) => {
    const v = formData.get(key);
    return typeof v === "string" ? v.trim() : "";
  };

  const startedAt = Number(formData.get(STARTED_AT_FIELD));
  if (Number.isFinite(startedAt) && startedAt > 0 && Date.now() - startedAt < 2500) {
    return { status: "error", message: "That was quick! Please review your answers and send again." };
  }
  const rate = limiter(clientKeyFromHeaders(requestHeaders));
  if (!rate.allowed) {
    return { status: "error", message: `Too many submissions. Please try again in ${Math.ceil(rate.retryAfterSeconds / 60)} minute(s).` };
  }

  const website = str("website");
  const parsed = schema.safeParse({
    name: str("name"),
    email: str("email"),
    business: str("business"),
    website: website && !/^https?:\/\//i.test(website) ? `https://${website}` : website,
    service: str("service"),
    liked: str("liked"),
    improve: str("improve"),
    rating: Number(str("rating") || 0),
    nps: str("nps") === "" ? -1 : Number(str("nps")),
    consent: formData.get("consent") === "on",
  });
  if (!parsed.success) {
    const fieldErrors: FeedbackState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as FeedbackField;
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { status: "error", message: "Please correct the highlighted fields.", fieldErrors };
  }
  const d = parsed.data;
  if (!d.liked && !d.improve) {
    return {
      status: "error",
      message: "Please tell us a little about your experience.",
      fieldErrors: { liked: "Please write a line about what you liked, or what we could do better." },
    };
  }

  const message = [
    `Rating: ${"★".repeat(d.rating)}${"☆".repeat(5 - d.rating)} (${d.rating}/5)`,
    d.nps >= 0 ? `Would recommend us: ${d.nps}/10` : "",
    d.service ? `Service: ${d.service}` : "",
    d.business ? `Business: ${d.business}` : "",
    d.website ? `Website: ${d.website}` : "",
    d.liked ? `\nLiked most:\n${d.liked}` : "",
    d.improve ? `\nCould do better:\n${d.improve}` : "",
    `\nMay show this feedback on the website: ${d.consent ? "Yes" : "No"}`,
  ]
    .filter(Boolean)
    .join("\n");

  if (!isBackendConfigured()) {
    return { status: "error", message: `We couldn't send your feedback right now. Please email us at ${siteConfig.contact.email}.` };
  }
  const honeypot = formData.get(HONEYPOT_FIELD);
  const clientKey = clientKeyFromHeaders(requestHeaders);
  const saved = await saveContactSubmission(
    { name: d.name, email: d.email, phone: "", message },
    {
      source: "feedback",
      ipAddress: clientKey === "anonymous" ? undefined : clientKey,
      userAgent: requestHeaders.get("user-agent") ?? undefined,
      suspectedSpam: typeof honeypot === "string" && honeypot.trim() !== "",
      details: {
        rating: d.rating,
        ...(d.nps >= 0 ? { nps: d.nps } : {}),
        service: d.service,
        business: d.business,
        website: d.website,
        liked: d.liked,
        improve: d.improve,
        consent: d.consent,
      },
    },
  );
  if (!saved.ok) {
    return { status: "error", message: `We couldn't send your feedback right now. Please email us at ${siteConfig.contact.email}.` };
  }
  return { status: "success", firstName: d.name.split(/\s+/)[0] };
}
