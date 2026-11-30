import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/landing/SiteChrome";
import { OptOutForm } from "@/components/demo/OptOutForm";

export const metadata: Metadata = {
  title: "Stop all Sitewell outreach",
  description: "Business owners: enter your website or business name once, and no Sitewell member will contact you.",
  alternates: { canonical: "/opt-out" },
};

export default async function OptOut({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const d = (await searchParams).d ?? "";
  return (
    <>
      <SiteHeader />
      <main id="main" className="mx-auto max-w-xl px-5 pb-24 pt-32">
        <h1 className="text-3xl font-extrabold">Stop all Sitewell outreach</h1>
        <p className="mt-3 text-lg text-ink-2">Enter your website or business name. Every Sitewell member will stop contacting you, and your business won't appear in their searches. It takes effect immediately and costs nothing.</p>
        <div className="mt-8"><OptOutForm initial={d} /></div>
        <p className="mt-8 text-sm text-ink-3">We keep only what's needed to honour this: the domain or name, the city, and the date. No account needed.</p>
      </main>
      <SiteFooter />
    </>
  );
}
