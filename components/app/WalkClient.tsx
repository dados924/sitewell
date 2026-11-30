"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Footprints, LocateFixed, Printer, QrCode, ScanLine, Square } from "lucide-react";
import { Button, ButtonLink, Empty, cx } from "@/components/ui/primitives";
import { Sheet } from "@/components/ui/Sheet";
import { PlaceList, weakness, type PlaceUI } from "./PlaceList";
import { Flags } from "./LeadRow";
import { QrCard } from "./QrCard";
import { fmtDistance, t } from "@/lib/i18n";

const RADIUS = 400;
type Card = { slug: string; name: string; score: number; leadId: string };

function Radar({ places, onPick, scanning }: { places: PlaceUI[]; onPick: (p: PlaceUI) => void; scanning: boolean }) {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-sm">
      <svg viewBox="0 0 100 100" className="absolute inset-0" aria-hidden>
        <defs><radialGradient id="wr"><stop offset="0" stopColor="var(--violet-deep)" stopOpacity=".35" /><stop offset="1" stopColor="var(--violet-deep)" stopOpacity="0" /></radialGradient>
          <linearGradient id="ws" x1="0" x2="1"><stop offset="0" stopColor="var(--violet)" stopOpacity="0" /><stop offset="1" stopColor="var(--violet)" stopOpacity=".35" /></linearGradient></defs>
        <circle cx="50" cy="50" r="48" fill="url(#wr)" />
        {[12, 24, 48].map((r) => <circle key={r} cx="50" cy="50" r={r} fill="none" stroke="var(--line-strong)" strokeWidth=".3" />)}
        {scanning && <path d="M50 50 L50 2 A48 48 0 0 1 91.6 26 Z" fill="url(#ws)" className="origin-center motion-safe:animate-[spin_4s_linear_infinite]" style={{ transformBox: "view-box" }} />}
        <text x="50" y="6.5" textAnchor="middle" fontSize="3.4" fill="var(--text-3)">N</text>
        <circle cx="50" cy="50" r="1.8" fill="var(--text)" />
      </svg>
      {places.map((p) => {
        const d = Math.min(1, (p.distance ?? 0) / RADIUS) * 46, a = ((p.bearing ?? 0) - 90) * (Math.PI / 180);
        const weak = weakness(p) > 0;
        return (
          <button key={p.key} onClick={() => onPick(p)} aria-label={`${p.name}, ${p.flags.length ? "weak site" : "healthy site"}`}
            className="absolute grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center" style={{ left: `${50 + Math.cos(a) * d}%`, top: `${50 + Math.sin(a) * d}%` }}>
            <span className={cx("relative block rounded-full", weak ? "size-3.5 bg-gold shadow-gold" : "size-2.5 bg-ink-3", p.locked && "opacity-40")}>
              {weak && !p.locked && <span className="absolute inset-0 rounded-full bg-gold motion-safe:animate-pulse-ring" />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function WalkClient({ lang, region, demo, member }: { lang: string; region: string; demo: boolean; member: { name: string; studio: string; color: string } }) {
  const [on, setOn] = useState(false);
  const [places, setPlaces] = useState<PlaceUI[]>([]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [pick, setPick] = useState<PlaceUI | null>(null);
  const [card, setCard] = useState<Card | null>(null);
  const [cards, setCards] = useState<Card[]>([]);
  const [useDemo, setUseDemo] = useState(false);
  const watch = useRef<number | null>(null);
  const last = useRef<{ lat: number; lng: number; at: number } | null>(null);

  const load = useCallback(async (lat: number, lng: number) => {
    setBusy(true);
    try {
      const r = await fetch("/api/discover", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ category: "any", lat, lng, radius: RADIUS, demo: useDemo || undefined }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setPlaces(j.places); setErr("");
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }, [useDemo]);

  const start = () => {
    setErr("");
    if (useDemo) { setOn(true); load(43.6629, -79.3957); return; }
    if (!("geolocation" in navigator)) return setErr(t(lang, "allow_location"));
    setOn(true);
    watch.current = navigator.geolocation.watchPosition((pos) => {
      const { latitude: lat, longitude: lng } = pos.coords;
      const l = last.current;
      const moved = l ? Math.hypot((lat - l.lat) * 111320, (lng - l.lng) * 111320 * Math.cos((lat * Math.PI) / 180)) : Infinity;
      if (moved > 60 || (l && Date.now() - l.at > 90000)) { last.current = { lat, lng, at: Date.now() }; load(lat, lng); }
    }, () => { setErr(t(lang, "allow_location")); setOn(false); }, { enableHighAccuracy: true, maximumAge: 15000, timeout: 20000 });
  };
  const stop = () => { if (watch.current != null) navigator.geolocation.clearWatch(watch.current); watch.current = null; setOn(false); };
  useEffect(() => () => { if (watch.current != null) navigator.geolocation.clearWatch(watch.current); }, []);

  const makeCard = async (p: PlaceUI) => {
    setBusy(true); setErr("");
    try {
      const s = await fetch("/api/leads", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ places: [p] }) }).then((r) => r.json());
      const saved = s.saved?.[0];
      if (!saved) throw new Error(s.error ?? "This business opted out of contact.");
      if (saved.locked) throw new Error("Another member is already talking to this business.");
      const rep = await fetch(`/api/leads/${saved.id}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "report" }) }).then((r) => r.json());
      if (rep.error) throw new Error(rep.error);
      const lead = await fetch(`/api/leads/${saved.id}/summary`).then((r) => r.json());
      const c = { slug: rep.slug, name: p.name, score: lead.score ?? 0, leadId: saved.id };
      setCards((cs) => [...cs.filter((x) => x.slug !== c.slug), c]);
      setPick(null); setCard(c);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };

  const sorted = [...places].sort((a, b) => weakness(b) - weakness(a) || (a.distance ?? 0) - (b.distance ?? 0));
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t(lang, "walk")}</h1>
        {on ? <Button v="line" icon={Square} onClick={stop}>{t(lang, "stop_walk")}</Button> : <Button icon={Footprints} onClick={start}>{t(lang, "start_walk")}</Button>}
      </div>
      <p className="mt-1 text-sm text-ink-2">Businesses within {fmtDistance(RADIUS, lang, region)}. Gold means the site needs help. Your location is used for this search only and never stored.</p>
      {demo && !on && <label className="mt-3 inline-flex items-center gap-2 text-sm text-ink-2"><input type="checkbox" checked={useDemo} onChange={(e) => setUseDemo(e.target.checked)} className="size-5 accent-[var(--violet)]" />Use a demo street</label>}

      <div className="mt-6">
        {on || places.length ? <Radar places={places} onPick={setPick} scanning={on && busy} /> : (
          <Empty icon={LocateFixed} title="Start walking and nearby businesses appear on the radar, weakest sites first." />
        )}
      </div>
      {err && <p role="alert" className="mt-4 text-critical">{err}</p>}
      {sorted.length > 0 && <div className="mt-6"><PlaceList places={sorted} lang={lang} region={region} onOpen={setPick} /></div>}
      {cards.length > 0 && (
        <div className="glass rim fixed inset-x-3 bottom-[96px] z-20 mx-auto flex max-w-md items-center gap-3 rounded-chip p-2 ps-5">
          <QrCode aria-hidden className="size-5 text-gold" /><span className="tabular flex-1 text-sm font-semibold">{cards.length} card{cards.length > 1 ? "s" : ""} ready</span>
          <ButtonLink href={`/app/walk/cards?s=${cards.map((c) => c.slug).join(",")}`} v="line" s="sm" icon={Printer}>{t(lang, "print_cards")}</ButtonLink>
        </div>
      )}

      <Sheet open={!!pick} onClose={() => setPick(null)} title={pick?.name ?? ""}>
        {pick && (
          <div className="space-y-5 pb-6">
            <p className="text-ink-2">{[pick.address, pick.distance != null ? fmtDistance(pick.distance, lang, region) : ""].filter(Boolean).join(", ")}</p>
            {pick.flags.length ? <Flags flags={pick.flags} max={6} /> : <p className="text-ok">Looks healthy at a glance.</p>}
            {pick.website && <p className="truncate text-sm text-ink-3">{pick.website}</p>}
            {pick.locked ? <p className="text-ink-2">Another member is talking to this business. Fair-Pitch Lock keeps it to one at a time.</p> : (
              <Button s="lg" icon={ScanLine} className="w-full" onClick={() => makeCard(pick)} disabled={busy}>{busy ? "Scanning while you walk" : "Scan and make a card"}</Button>
            )}
          </div>
        )}
      </Sheet>
      {card && <QrCard {...card} member={member} onClose={() => setCard(null)} />}
      <p className="mt-8 text-sm text-ink-3"><Link href="/app/pipeline" className="underline underline-offset-4">Everything you save lands in your pipeline.</Link></p>
    </div>
  );
}
