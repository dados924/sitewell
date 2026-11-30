import type { Metadata } from "next";
import { requireMember } from "@/lib/auth/session";
import { AppChrome } from "@/components/app/AppChrome";
import { isDemo } from "@/lib/env";
import { asUser } from "@/lib/db";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const m = await requireMember();
  const [unread, passkeys] = await asUser(m.userId, (q) => Promise.all([
    q.one<{ n: number }>("select count(*)::int as n from inbox where not read and kind <> 'view'"),
    q.one<{ n: number }>("select count(*)::int as n from passkeys"),
  ]));
  const p = m.profile;
  return (
    <AppChrome
      demo={isDemo}
      unread={unread?.n ?? 0}
      profile={{
        email: p.email, display_name: p.display_name, business_name: p.business_name, postal_address: p.postal_address, website: p.website,
        booking_url: p.booking_url, brand_color: p.brand_color, logo_media_id: p.logo_media_id, locale: p.locale, region: p.region, theme: p.theme,
        show_via_sitewell: p.show_via_sitewell, is_admin: p.is_admin, passkeys: passkeys?.n ?? 0,
      }}
    >
      {children}
    </AppChrome>
  );
}
