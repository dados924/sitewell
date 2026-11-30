"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Briefcase, Car, Coffee, Croissant, Dumbbell, MapPin, Scissors, Search, ShoppingBag, Smile, Store, Utensils, Wrench } from "lucide-react";
import { Button, Empty, cx } from "@/components/ui/primitives";
import { PlaceList, weakness, type PlaceUI } from "./PlaceList";
import { t } from "@/lib/i18n";

const ICONS: Record<string, typeof Store> = { any: Store, restaurant: Utensils, cafe: Coffee, bakery: Croissant, salon: Scissors, dentist: Smile, car_repair: Car, trades: Wrench, retail: ShoppingBag, fitness: Dumbbell, professional: Briefcase };
const COUNTRIES = ["US", "CA", "GB", "AU", "IE", "NZ", "FR", "DE", "ES", "MX", "AE", "IN", "ZA", "NG", "ER"];

export function DiscoverClient({ lang, region, demo, categories, providers }: { lang: string; region: string; demo: boolean; categories: { key: string; label: string }[]; providers: string[] }) {
  const router = useRouter();
  const [cat, setCat] = useState("bakery");
  const [place, setPlace] = useState("");
  const [country, setCountry] = useState(region);
  const [radius, setRadius] = useState(2500);
  const [useDemo, setUseDemo] = useState(false);
  const [res, setRes] = useState<{ places: PlaceUI[]; attribution: string[]; errors: string[] } | null>(null);
  const [weakOnly, setWeakOnly] = useState(true);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const names = useMemo(() => { try { return new Intl.DisplayNames([lang], { type: "region" }); } catch { return null; } }, [lang]);

  const go = async () => {
    setBusy(true); setErr(""); setRes(null); setSel(new Set());
    try {
      const r = await fetch("/api/discover", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ category: cat, place, country, radius, demo: useDemo || undefined }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setRes(j);
      setSel(new Set(j.places.filter((p: PlaceUI) => !p.locked && !p.mine && weakness(p) >= 2).map((p: PlaceUI) => p.key)));
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  const save = async () => {
    if (!res) return;
    setBusy(true);
    const places = res.places.filter((p) => sel.has(p.key));
    const r = await fetch("/api/leads", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ places }) });
    setBusy(false);
    if (r.ok) router.push("/app/pipeline?stage=found"); else setErr((await r.json()).error);
  };
  const shown = (res?.places ?? []).filter((p) => !weakOnly || weakness(p) > 0).sort((a, b) => weakness(b) - weakness(a));

  return (
    <div>
      <h1 className="text-2xl font-bold">{t(lang, "discover")}</h1>
      <form onSubmit={(e) => { e.preventDefault(); go(); }} className="mt-5 space-y-5">
        <fieldset>
          <legend className="sr-only">Category</legend>
          <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none]">
            <div className="flex w-max gap-2">
              {categories.map((c) => {
                const I = ICONS[c.key] ?? Store;
                return (
                  <button type="button" key={c.key} aria-pressed={cat === c.key} onClick={() => setCat(c.key)}
                    className={cx("inline-flex h-11 items-center gap-2 rounded-chip border px-4 text-sm font-semibold", cat === c.key ? "border-violet bg-violet text-on-violet" : "border-line-strong text-ink-2")}>
                    <I aria-hidden className="size-4" />{c.label}
                  </button>
                );
              })}
            </div>
          </div>
        </fieldset>
        <div className="flex gap-2">
          <label className="glass rim flex h-14 min-w-0 flex-1 items-center gap-2 rounded-chip px-4">
            <MapPin aria-hidden className="size-5 shrink-0 text-ink-3" />
            <span className="sr-only">City or neighbourhood</span>
            <input value={place} onChange={(e) => setPlace(e.target.value)} required={!useDemo} placeholder="Leslieville, Toronto" className="h-full min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-ink-3" />
          </label>
          <Button type="submit" s="iconLg" icon={Search} disabled={busy} aria-label={t(lang, "search")} />
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <select aria-label="Country" value={country} onChange={(e) => setCountry(e.target.value)} className="h-10 rounded-chip border border-line-strong bg-bg px-3">
            {[...new Set([region, ...COUNTRIES])].map((c) => <option key={c} value={c}>{names?.of(c) ?? c}</option>)}
          </select>
          <select aria-label="Search radius" value={radius} onChange={(e) => setRadius(+e.target.value)} className="h-10 rounded-chip border border-line-strong bg-bg px-3">
            {[1000, 2500, 5000, 10000].map((r) => <option key={r} value={r}>{r / 1000} km</option>)}
          </select>
          {demo && (
            <label className="inline-flex items-center gap-2 text-ink-2"><input type="checkbox" checked={useDemo} onChange={(e) => setUseDemo(e.target.checked)} className="size-5 accent-[var(--violet)]" />Use demo places</label>
          )}
        </div>
      </form>

      <div aria-live="polite">
        {busy && !res && <p className="mt-8 animate-pulse text-violet">Searching and taking a quick look at each site</p>}
        {err && <p role="alert" className="mt-6 text-critical">{err}</p>}
        {res && (
          <div className="mt-6">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-ink-2"><span className="tabular font-semibold text-ink">{shown.length}</span> of {res.places.length} {weakOnly ? "need help" : "found"}</p>
              <label className="inline-flex items-center gap-2 text-sm text-ink-2"><input type="checkbox" checked={weakOnly} onChange={(e) => setWeakOnly(e.target.checked)} className="size-5 accent-[var(--violet)]" />{t(lang, "weak_only")}</label>
            </div>
            {shown.length ? (
              <PlaceList places={shown} selected={sel} lang={lang} region={region}
                onToggle={(k) => setSel((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; })} />
            ) : <Empty icon={Search} title="No weak sites here. Try another category or a wider radius." />}
            <p className="mt-4 text-xs text-ink-3">{res.attribution.join(". ")}{res.errors.length ? `. Unavailable right now: ${res.errors.join(", ")}` : ""}</p>
            <p className="mt-1 text-xs text-ink-3">Sources on: {providers.join(", ")}. Locked businesses are being contacted by another member (Fair-Pitch Lock).</p>
          </div>
        )}
      </div>

      {sel.size > 0 && (
        <div className="fixed inset-x-0 bottom-[96px] z-20 px-4">
          <Button s="lg" className="mx-auto flex w-full max-w-md" onClick={save} disabled={busy}>{t(lang, "save_leads", { n: sel.size })}</Button>
        </div>
      )}
    </div>
  );
}
