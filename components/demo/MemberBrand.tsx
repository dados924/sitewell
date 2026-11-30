import Link from "next/link";

/** The member's brand leads every business-facing page. A small "via Sitewell" link follows if they allow it. */
export function MemberBrand({ m, label }: { m: { display_name: string; business_name: string; brand_color: string; logo_media_id: string | null }; label: string }) {
  const name = m.business_name || m.display_name;
  return (
    <div className="flex items-center gap-3">
      {m.logo_media_id ? <img src={`/api/media/${m.logo_media_id}`} alt="" className="size-10 rounded-full object-cover" />
        : <span className="grid size-10 place-items-center rounded-full font-bold text-white" style={{ background: m.brand_color }}>{name.slice(0, 1).toUpperCase()}</span>}
      <span className="leading-tight"><span className="block text-xs text-ink-3">{label}</span><span className="font-semibold">{name}</span></span>
    </div>
  );
}

export function ViaSitewell({ show, text }: { show: boolean; text: string }) {
  if (!show) return null;
  return <Link href="/" className="text-xs text-ink-3 underline-offset-4 hover:underline">{text}</Link>;
}
