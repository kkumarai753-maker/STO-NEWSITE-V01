/**
 * Which website form a submission came from. Saved with every record so the
 * admin panel can separate enquiries, proposals, callbacks and feedback.
 * "website" is what records saved before this existed carry.
 */
export const FORM_SOURCES = ["contact", "home", "proposal", "callback", "feedback"] as const;
export type FormSource = (typeof FORM_SOURCES)[number];

export const FORM_SOURCE_FIELD = "formSource";

export const formSourceLabels: Record<string, string> = {
  contact: "Contact page",
  home: "Home page form",
  proposal: "Proposal builder",
  callback: "Callback request",
  feedback: "Feedback",
  website: "Website (older)",
};

export function readFormSource(value: unknown): FormSource {
  return FORM_SOURCES.includes(value as FormSource) ? (value as FormSource) : "contact";
}
