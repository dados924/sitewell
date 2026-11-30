import Link from "next/link";
import { BellOff, CalendarClock, Eye, Inbox as InboxIcon, MessageSquareReply, Trash } from "lucide-react";
import { requireMember } from "@/lib/auth/session";
import { asUser } from "@/lib/db";
import { Empty, cx } from "@/components/ui/primitives";
import { t } from "@/lib/i18n";

export const metadata = { title: "Inbox" };
const ICON = { reply: MessageSquareReply, booking: CalendarClock, view: Eye, unsubscribe: BellOff, removal: Trash };
const LABEL = { reply: "Replied", booking: "Asked for a time", view: "Opened", unsubscribe: "Unsubscribed", removal: "Asked to remove the preview" };

export default async function InboxPage() {
  const m = await requireMember();
  const L = m.profile.locale;
  const items = await asUser(m.userId, async (q) => {
    const rows = await q.q<any>("select i.*, l.name from inbox i left join leads l on l.id = i.lead_id order by i.created_at desc limit 100");
    await q.q("update inbox set read = true where not read");
    return rows;
  });
  const rel = new Intl.RelativeTimeFormat(L, { numeric: "auto" });
  const ago = (d: string) => {
    const s = (new Date(d).getTime() - Date.now()) / 1000;
    const [v, u] = Math.abs(s) < 3600 ? [s / 60, "minute"] : Math.abs(s) < 86400 ? [s / 3600, "hour"] : [s / 86400, "day"];
    return rel.format(Math.round(v), u as Intl.RelativeTimeFormatUnit);
  };
  return (
    <div>
      <h1 className="text-2xl font-bold">{t(L, "inbox")}</h1>
      <p className="mt-1 text-sm text-ink-3">Replies and bookings from report and preview pages, plus report opens. No email tracking pixels.</p>
      {items.length ? (
        <ul className="mt-4 divide-y divide-line">
          {items.map((i) => {
            const I = ICON[i.kind as keyof typeof ICON];
            return (
              <li key={i.id}>
                <Link href={`/app/leads/${i.lead_id}`} className="flex gap-4 py-4">
                  <I aria-hidden className={cx("mt-0.5 size-5 shrink-0", i.kind === "reply" || i.kind === "booking" ? "text-gold" : "text-ink-3")} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-2"><span className="truncate font-semibold">{i.name ?? "Business"}</span><span className="text-xs text-ink-3">{ago(i.created_at)}</span></span>
                    <span className="block text-sm text-ink-2">{LABEL[i.kind as keyof typeof LABEL]}{i.from_name ? `: ${i.from_name}` : ""}</span>
                    {i.message && i.kind !== "view" && <span className="mt-1 block text-ink">{i.message}</span>}
                    {i.from_email && <span className="mt-1 block text-sm text-violet">{i.from_email}</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : <Empty icon={InboxIcon} title={t(L, "empty_inbox")} />}
    </div>
  );
}
