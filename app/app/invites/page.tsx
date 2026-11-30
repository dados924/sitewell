import { BarChart3, Ticket, Users } from "lucide-react";
import { requireMember } from "@/lib/auth/session";
import { asService, asUser } from "@/lib/db";
import { env } from "@/lib/env";
import { CopyShare } from "@/components/app/CopyShare";
import { AdminInvite } from "@/components/app/AdminInvite";
import { t } from "@/lib/i18n";

export const metadata = { title: "Invites" };

export default async function Invites() {
  const m = await requireMember();
  const L = m.profile.locale;
  const codes = await asUser(m.userId, (q) => q.q<{ code: string; redeemed_at: string | null }>("select code, redeemed_at from invites where owner = auth.uid() order by created_at"));
  const admin = m.profile.is_admin
    ? await asService(async (q) => ({
        waitlist: await q.q<{ email: string; created_at: string }>("select email, created_at from waitlist where status = 'waiting' order by created_at limit 50"),
        views: await q.q<{ path: string; n: number; v: number }>("select path, count(*)::int as n, count(distinct visitor_hash)::int as v from page_views where day > current_date - 30 group by path order by n desc limit 8"),
      }))
    : null;
  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-bold">{t(L, "invites")}</h1>
        <p className="mt-1 text-ink-2">Three invites. Give them to people whose work you trust. Each link opens sign-up with the code filled in.</p>
        <ul className="mt-6 divide-y divide-line">
          {codes.map((c) => (
            <li key={c.code} className="flex items-center gap-4 py-4">
              <Ticket aria-hidden className={c.redeemed_at ? "size-5 text-ink-3" : "size-5 text-gold"} />
              <span className="min-w-0 flex-1">
                <span className="tabular block font-bold tracking-wider">{c.code}</span>
                <span className="text-sm text-ink-3">{c.redeemed_at ? "Used" : "Available"}</span>
              </span>
              {!c.redeemed_at && <CopyShare url={`${env.siteUrl}/join?code=${c.code}`} text="An invite to Sitewell: free website reports and redesign previews for local businesses." />}
            </li>
          ))}
        </ul>
      </div>
      {admin && (
        <>
          <section>
            <h2 className="flex items-center gap-2 text-lg font-bold"><Users aria-hidden className="size-5 text-violet" />Waitlist</h2>
            <ul className="mt-3 divide-y divide-line">
              {admin.waitlist.map((w) => <li key={w.email} className="flex items-center gap-3 py-3"><span className="min-w-0 flex-1 truncate">{w.email}</span><AdminInvite email={w.email} /></li>)}
              {!admin.waitlist.length && <li className="py-3 text-ink-3">Nobody waiting.</li>}
            </ul>
          </section>
          <section>
            <h2 className="flex items-center gap-2 text-lg font-bold"><BarChart3 aria-hidden className="size-5 text-violet" />Visits, last 30 days</h2>
            <p className="text-sm text-ink-3">Cookieless. Visitors are counted with a salted hash that changes daily.</p>
            <table className="mt-3 w-full text-sm">
              <thead className="text-start text-ink-3"><tr><th className="py-2 text-start font-medium">Page</th><th className="text-end font-medium">Views</th><th className="text-end font-medium">Visitors</th></tr></thead>
              <tbody className="tabular">{admin.views.map((v) => <tr key={v.path} className="border-t border-line"><td className="py-2">{v.path}</td><td className="text-end">{v.n}</td><td className="text-end">{v.v}</td></tr>)}</tbody>
            </table>
          </section>
        </>
      )}
    </div>
  );
}
