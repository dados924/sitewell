import "server-only";
import { cookies, headers } from "next/headers";
import { asLang, type UiLang } from "@/lib/i18n";

export type Theme = "dark" | "light" | "system";

/** Functional preference cookies only (language, theme). No tracking cookies exist in Sitewell. */
export async function getPrefs(): Promise<{ lang: UiLang; theme: Theme; region: string }> {
  const c = await cookies();
  const h = await headers();
  const cookieLang = c.get("sw_lang")?.value;
  const accept = h.get("accept-language")?.split(",")[0];
  const theme = (c.get("sw_theme")?.value as Theme) || "dark";
  const geo = h.get("x-vercel-ip-country") || h.get("cf-ipcountry") || "";
  return {
    lang: asLang(cookieLang || accept),
    theme: ["dark", "light", "system"].includes(theme) ? theme : "dark",
    region: (c.get("sw_region")?.value || geo || "CA").toUpperCase().slice(0, 2),
  };
}
