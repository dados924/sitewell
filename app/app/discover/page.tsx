import { requireMember } from "@/lib/auth/session";
import { DiscoverClient } from "@/components/app/DiscoverClient";
import { CATEGORIES } from "@/lib/discovery";
import { isDemo, providers } from "@/lib/env";

export const metadata = { title: "Find" };

export default async function Discover() {
  const m = await requireMember();
  return (
    <DiscoverClient
      lang={m.profile.locale}
      region={m.profile.region}
      demo={isDemo}
      categories={Object.entries(CATEGORIES).map(([k, v]) => ({ key: k, label: v.label }))}
      providers={Object.entries(providers).filter(([, on]) => on).map(([k]) => k)}
    />
  );
}
