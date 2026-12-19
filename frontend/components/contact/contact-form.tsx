import { connection } from "next/server";
import { isBackendConfigured } from "@/lib/server/backend";
import type { FormSource } from "@/lib/form-sources";
import { getSetting } from "@/lib/server/content";
import { ContactFormClient } from "./contact-form-client";

/** Choose a delivery flow on the server without exposing provider credentials. */
export async function ContactForm({ source = "contact" }: { source?: FormSource } = {}) {
  // Docker and other self-hosted deployments inject delivery settings at runtime.
  await connection();
  const deliveryAvailable =
    isBackendConfigured() ||
    Boolean(
      (process.env.RESEND_API_KEY && process.env.CONTACT_TO_EMAIL) ||
        process.env.CONTACT_WEBHOOK_URL,
    );
  const settings = await getSetting("forms");
  return <ContactFormClient deliveryAvailable={deliveryAvailable} source={source} settings={settings} />;
}
