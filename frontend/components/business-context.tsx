"use client";

/**
 * Business info (email, phone, WhatsApp, socials) for client components, as
 * saved in the admin panel. The root layout reads it on the server and
 * provides it here. Why client: React context.
 */
import { createContext, useContext, type ReactNode } from "react";
import { builtInSettings } from "@/lib/content/defaults";
import type { BusinessInfo } from "@/lib/content/types";

const BusinessContext = createContext<BusinessInfo>(builtInSettings.business);

export function BusinessProvider({ value, children }: { value: BusinessInfo; children: ReactNode }) {
  return <BusinessContext.Provider value={value}>{children}</BusinessContext.Provider>;
}

export function useBusiness() {
  return useContext(BusinessContext);
}
