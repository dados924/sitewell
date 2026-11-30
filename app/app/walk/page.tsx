import { requireMember } from "@/lib/auth/session";
import { WalkClient } from "@/components/app/WalkClient";
import { isDemo } from "@/lib/env";

export const metadata = { title: "Walk-in mode" };

export default async function Walk() {
  const m = await requireMember();
  const p = m.profile;
  return <WalkClient lang={p.locale} region={p.region} demo={isDemo} member={{ name: p.display_name || p.email.split("@")[0], studio: p.business_name, color: p.brand_color }} />;
}
