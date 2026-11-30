import QRCode from "qrcode";
import { requireMember } from "@/lib/auth/session";
import { asUser } from "@/lib/db";
import { env } from "@/lib/env";
import { PrintButton } from "@/components/app/PrintButton";

export const metadata = { title: "Print cards" };

/** Printable leave-behind cards: four per page, each with a QR to that business's report. */
export default async function Cards({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const m = await requireMember();
  const slugs = ((await searchParams).s ?? "").split(",").filter((s) => /^[a-z0-9]{8,40}$/i.test(s)).slice(0, 24);
  const rows = await asUser(m.userId, (q) => q.q<{ slug: string; name: string; score: number }>(
    "select r.slug, l.name, a.score from reports r join leads l on l.id = r.lead_id join audits a on a.id = r.audit_id where r.slug = any($1)", [slugs]));
  const cards = await Promise.all(rows.map(async (r) => ({ ...r, svg: await QRCode.toString(`${env.siteUrl}/r/${r.slug}`, { type: "svg", margin: 0 }) })));
  const p = m.profile;
  return (
    <div>
      <style>{`@media print { header, nav, .no-print { display: none !important } main { padding: 0 !important; max-width: none !important } @page { size: letter; margin: 10mm } }`}</style>
      <div className="no-print mb-6 flex items-center justify-between"><h1 className="text-2xl font-bold">Leave-behind cards</h1><PrintButton /></div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 print:grid-cols-2 print:gap-0">
        {cards.map((c) => (
          <div key={c.slug} className="flex break-inside-avoid gap-4 rounded-panel border border-line-strong p-5 print:h-[120mm] print:rounded-none print:border-dashed print:border-black print:text-black">
            <div className="flex flex-1 flex-col">
              <p className="text-sm opacity-70">Your free website report</p>
              <p className="mt-1 text-xl font-bold">{c.name}</p>
              <p className="tabular mt-auto text-4xl font-extrabold">{c.score}<span className="text-base font-medium opacity-60"> / 100</span></p>
              <p className="mt-3 text-sm">{p.display_name}{p.business_name ? `, ${p.business_name}` : ""}</p>
            </div>
            <div className="size-32 shrink-0 bg-white p-1.5" dangerouslySetInnerHTML={{ __html: c.svg }} />
          </div>
        ))}
      </div>
      {!cards.length && <p className="text-ink-2">No cards selected. Make some in Walk-in mode first.</p>}
    </div>
  );
}
