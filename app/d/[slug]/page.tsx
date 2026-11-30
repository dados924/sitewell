import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Clock3 } from "lucide-react";
import { getDemo, isLive } from "@/lib/public";
import { getSession } from "@/lib/auth/session";
import { asService } from "@/lib/db";
import { env } from "@/lib/env";
import { demoView } from "@/lib/demo-template";
import { newsreader } from "@/lib/fonts";
import { asLang, dir, fmtDate, t } from "@/lib/i18n";
import { DemoHero, DemoSite } from "@/components/demo/DemoSite";
import { BeforeAfter } from "@/components/demo/BeforeAfter";
import { ReplyForm } from "@/components/demo/ReplyForm";
import { RemovePreview } from "@/components/demo/RemovePreview";
import { ViaSitewell } from "@/components/demo/MemberBrand";
import { cx } from "@/components/ui/primitives";

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const d = await getDemo((await params).slug);
  if (!d || !isLive(d)) return { title: "Preview ended", robots: { index: false } };
  const v = demoView(d, d.config, null);
  const title = `${d.name}${d.city ? `, ${d.city}` : ""}`;
  const indexable = d.business_approved && !d.is_demo;
  return {
    title: { absolute: title }, description: v.tagline,
    alternates: { canonical: `/d/${d.slug}` },
    robots: indexable ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: { type: "website", title, description: v.tagline, url: `/d/${d.slug}` },
    twitter: { card: "summary_large_image", title, description: v.tagline },
  };
}

export default async function Demo({ params }: P) {
  const { slug } = await params;
  const d = await getDemo(slug);
  if (!d) notFound();
  const session = await getSession();
  const owner = session?.userId === d.owner;
  const L = asLang(d.language ?? "en");
  const member = d.display_name || d.business_name;

  if (!isLive(d) && !owner) {
    return (
      <main id="main" lang={L} dir={dir(L)} className="grid min-h-dvh place-items-center px-6 text-center">
        <div className="max-w-sm">
          <Clock3 aria-hidden className="mx-auto size-10 text-violet" />
          <h1 className="mt-4 text-2xl font-bold">{t(L, "preview_over")}</h1>
          <p className="mt-2 text-ink-2">{t(L, "preview_over_body")}</p>
        </div>
      </main>
    );
  }
  if (!owner) await asService((q) => q.q("update demos set views = views + 1 where id = $1", [d.id]));
  const hero = d.config.heroMediaId ? `/api/media/${d.config.heroMediaId}` : null;
  const v = demoView(d, d.config, hero);
  const before = d.config.beforeMediaId ? `/api/media/${d.config.beforeMediaId}` : d.shot_id ? `/api/media/${d.shot_id}` : d.shot_url ?? d.config.beforeUrl ?? null;
  const ld = d.business_approved && !d.is_demo ? {
    "@context": "https://schema.org", "@type": "LocalBusiness", name: d.name, url: `${env.siteUrl}/d/${d.slug}`, description: v.tagline,
    address: { "@type": "PostalAddress", streetAddress: d.address || undefined, addressLocality: d.city || undefined }, ...(hero ? { image: `${env.siteUrl}${hero}` } : {}),
  } : null;

  return (
    <div lang={L} dir={dir(L)} className={cx(newsreader.variable)}>
      <div className="glass sticky top-0 z-30 flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 text-sm" style={{ background: "var(--bg)" }}>
        <p className="min-w-0 flex-1">{owner && !isLive(d) ? "Not published. Only you can see this." : t(L, "preview_banner", { business: d.name, member })}{isLive(d) && <span className="text-ink-3"> {t(L, "preview_ends", { date: fmtDate(d.expires_at, L) })}</span>}</p>
        {!owner && <RemovePreview slug={slug} label={t(L, "remove_preview")} done={t(L, "unsub_done")} />}
      </div>
      <section className="bg-bg px-5 py-12">
        <BeforeAfter before={before} after={<div className="h-full overflow-hidden [&>section]:min-h-full"><DemoHero v={v} compact /></div>} name={d.name} noSite={!d.website}
          labels={{ before: t(L, "before"), after: t(L, "after"), drag: t(L, "drag") }} />
      </section>
      <main id="main"><DemoSite v={v} member={member} label={owner} /></main>
      <section className="bg-bg px-5 py-14">
        <div className="mx-auto max-w-md">
          <h2 className="text-2xl font-bold">{t(L, "reply")}: {member}</h2>
          <div className="mt-5"><ReplyForm slug={slug} type="demo" member={member} bookingUrl={d.booking_url || undefined}
            labels={{ reply: t(L, "reply"), book: t(L, "book"), your_name: t(L, "your_name"), your_email: t(L, "your_email"), message: t(L, "message"), send: t(L, "send"), sent: t(L, "reply_sent") }} /></div>
          <div className="mt-8 text-center"><ViaSitewell show={d.show_via_sitewell} text={t(L, "via")} /></div>
        </div>
      </section>
      {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />}
    </div>
  );
}
