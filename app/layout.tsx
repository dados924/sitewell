import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { env } from "@/lib/env";
import { getPrefs } from "@/lib/prefs";
import { dir } from "@/lib/i18n";
import { Analytics } from "@/components/ui/Analytics";
import "./globals.css";

const schibsted = localFont({
  src: [
    { path: "./fonts/schibsted-latin.woff2", weight: "400 900", style: "normal" },
    { path: "./fonts/schibsted-latin-ext.woff2", weight: "400 900", style: "normal" },
  ],
  variable: "--font-schibsted",
  display: "swap",
  preload: true,
});

const description = "Find local businesses with weak websites, send each a free plain-language report and a live redesign preview, and keep every client you sign. Free and invite-only.";

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: { default: `${env.appName} · Free website reports and redesign previews for local businesses`, template: `%s · ${env.appName}` },
  description,
  applicationName: env.appName,
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: env.appName, title: env.appName, description, url: "/" },
  twitter: { card: "summary_large_image", title: env.appName, description },
  appleWebApp: { capable: true, title: env.appName, statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }], apple: "/apple-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [{ media: "(prefers-color-scheme: dark)", color: "#000000" }, { media: "(prefers-color-scheme: light)", color: "#fbfaf7" }],
};

const themeScript = `(()=>{try{var d=document.documentElement;if(d.dataset.theme==='system'){d.dataset.theme=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'}}catch(e){}})()`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { lang, theme } = await getPrefs();
  return (
    <html lang={lang} dir={dir(lang)} data-theme={theme} className={schibsted.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="bg-bg text-ink antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[100] focus:rounded-control focus:bg-gold focus:px-4 focus:py-2 focus:text-on-gold">
          Skip to content
        </a>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
