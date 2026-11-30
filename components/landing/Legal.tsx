import { SiteFooter, SiteHeader } from "./SiteChrome";

export function Legal({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="mx-auto max-w-[68ch] px-5 pb-24 pt-32">
        <h1 className="text-3xl font-extrabold">{title}</h1>
        <p className="mt-2 text-sm text-ink-3">Last updated {updated}. Plain-language summary, not legal advice.</p>
        <div className="mt-10 space-y-8 text-ink-2 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-ink [&_li]:mt-2 [&_p]:mt-3 [&_ul]:list-disc [&_ul]:ps-5 [&_a]:font-semibold [&_a]:text-gold">
          {children}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
