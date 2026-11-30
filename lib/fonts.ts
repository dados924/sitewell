import localFont from "next/font/local";

/** Serif for business-facing pages (reports, previews). Not preloaded, so the landing page never pays for it. */
export const newsreader = localFont({
  src: [
    { path: "../app/fonts/newsreader-latin.woff2", weight: "200 800", style: "normal" },
    { path: "../app/fonts/newsreader-latin-italic.woff2", weight: "200 800", style: "italic" },
  ],
  variable: "--font-newsreader",
  display: "swap",
  preload: false,
});
