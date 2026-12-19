import type { BusinessInfo } from "@/lib/content/types";

/** Contact links built from the business info (safe on server and client). */
export function contactLinks(b: BusinessInfo) {
  return {
    whatsapp: (message: string = b.whatsapp_message) =>
      b.whatsapp_number ? `https://wa.me/${b.whatsapp_number}?text=${encodeURIComponent(message)}` : null,
    phone: b.phone ? `tel:${b.phone.replace(/[^\d+]/g, "")}` : null,
    email: (subject?: string) => `mailto:${b.email}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`,
  };
}
