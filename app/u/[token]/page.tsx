import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { asService } from "@/lib/db";
import { asLang, dir, t } from "@/lib/i18n";
import { UnsubscribeForm } from "@/components/demo/UnsubscribeForm";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false } };

export default async function Unsub({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[a-f0-9]{24,40}$/.test(token)) notFound();
  const o = await asService((q) => q.one<{ language: string; name: string; member: string }>(
    `select o.language, l.name, coalesce(nullif(p.business_name, ''), p.display_name) as member
     from outreach o join leads l on l.id = o.lead_id join profiles p on p.id = o.owner where o.unsub_token = $1`, [token]));
  if (!o) notFound();
  const L = asLang(o.language);
  return (
    <main id="main" lang={L} dir={dir(L)} className="grid min-h-dvh place-items-center px-5">
      <div className="glass-heavy rim w-full max-w-md rounded-sheet p-7">
        <h1 className="text-2xl font-bold">{t(L, "unsub_title", { member: o.member })}</h1>
        <UnsubscribeForm token={token} labels={{ all: t(L, "unsub_all", { business: o.name }), button: t(L, "stop_messages"), done: t(L, "unsub_done") }} />
      </div>
    </main>
  );
}
