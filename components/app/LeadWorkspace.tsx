"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive, ArrowLeft, BadgeCheck, Check, CheckCircle2, ExternalLink, FileText, History, Lock, Mail, Map, MonitorSmartphone, PenLine, QrCode, ScanLine, Send, Unlock,
} from "lucide-react";
import { Button, DemoBadge, Field, Panel, ScoreRing, Sev, cx } from "@/components/ui/primitives";
import { CopyShare } from "./CopyShare";
import { ImagePicker } from "./ImagePicker";
import { QrCard } from "./QrCard";
import { Flags } from "./LeadRow";
import { VideoMaker } from "@/components/demo/VideoMaker";
import { useApp } from "./AppChrome";
import { fmtDate, t, type Key } from "@/lib/i18n";
import type { DemoView } from "@/lib/demo-template";

type Props = {
  lead: any; audit: any; firstAudit: any; report: any; demo: any; outreach: any; proof: any; events: any[]; claim: any; inbox: any[];
  findings: any[]; lang: string; reportLang: string; siteUrl: string; view: DemoView; member: string; hasAddress: boolean;
};
const CATS = ["security", "speed", "access", "seo", "health"] as const;
const EVENT: Record<string, string> = {
  found: "Found", audited: "Checked", reported: "Report made", demo_published: "Preview published", demo_unpublished: "Preview taken down", sent: "Message sent",
  replied: "They replied", stage: "Stage changed", archived: "Archived", proof: "Proof of fix sealed", signed: "Signed", demo_removed_by_business: "Business removed the preview",
};

export function LeadWorkspace(p: Props) {
  const router = useRouter();
  const { profile } = useApp();
  const L = p.lang;
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [draft, setDraft] = useState(p.outreach && !p.outreach.sent_at ? p.outreach : null);
  const [to, setTo] = useState(p.outreach?.to_email ?? "");
  const [cfg, setCfg] = useState({ layout: p.view.layout, brand: p.view.brand, accent: p.view.accent, tagline: p.demo?.config?.tagline ?? "", services: (p.demo?.config?.services ?? []).join(", "), cta: p.demo?.config?.cta ?? "", heroMediaId: p.demo?.config?.heroMediaId ?? null, heroIsStock: !!p.demo?.config?.heroIsStock, heroCredit: p.demo?.config?.heroCredit ?? "", beforeMediaId: p.demo?.config?.beforeMediaId ?? null });
  const [days, setDays] = useState(7);
  const [card, setCard] = useState(false);
  const live = p.demo?.published_at && new Date(p.demo.expires_at) > new Date();
  const lockedByOther = p.claim?.locked;

  const act = async (action: string, extra: Record<string, unknown> = {}, key = action) => {
    setBusy(key); setErr("");
    try {
      const r = await fetch(`/api/leads/${p.lead.id}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action, ...extra }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      router.refresh();
      return j;
    } catch (e) { setErr((e as Error).message); } finally { setBusy(null); }
  };
  const saveDemo = () => act("demo", { config: { ...cfg, services: cfg.services.split(",").map((s: string) => s.trim()).filter(Boolean).slice(0, 4), tagline: cfg.tagline || undefined, cta: cfg.cta || undefined } }, "saveDemo");
  const stepOpen = p.lead.stage === "signed" ? 5 : !p.audit ? 1 : !p.report ? 2 : !live ? 3 : 4;
  const mailto = draft ? `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.body)}` : "";

  return (
    <div>
      <Link href="/app/pipeline" className="inline-flex items-center gap-1 text-sm text-ink-2"><ArrowLeft className="size-4 rtl:rotate-180" />{t(L, "pipeline")}</Link>
      <header className="mt-4 flex items-start gap-5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-bold">{p.lead.name}</h1>{p.lead.is_demo && <DemoBadge />}</div>
          <p className="mt-1 text-ink-3">{[p.lead.category.replace(/_/g, " "), p.lead.city].filter(Boolean).join(", ")}</p>
          <div className="mt-3 flex flex-wrap gap-3 text-sm">
            {p.lead.website && <a href={p.lead.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-violet"><ExternalLink className="size-4" />{p.lead.website.replace(/^https?:\/\//, "")}</a>}
            {p.lead.maps_url && <a href={p.lead.maps_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-ink-2"><Map className="size-4" />Listing</a>}
          </div>
        </div>
        <ScoreRing score={p.audit?.score ?? p.lead.score ?? 0} size={84} />
      </header>
      <p className={cx("mt-4 flex items-center gap-2 text-sm", lockedByOther ? "text-high" : "text-ink-2")}>
        {lockedByOther ? <Lock aria-hidden className="size-4" /> : <Unlock aria-hidden className="size-4 text-gold" />}
        {lockedByOther ? t(L, "locked", { date: fmtDate(p.claim.expires_at, L) }) : p.claim?.mine ? `Fair-Pitch Lock: yours until ${fmtDate(p.claim.expires_at, L)}.` : "Not claimed yet. Making a report claims it for 30 days."}
      </p>
      <div className="mt-3"><Flags flags={p.lead.flags} max={6} /></div>
      {err && <p role="alert" className="mt-4 rounded-control border border-critical/40 p-3 text-sm text-critical">{err}</p>}

      <div className="mt-6 border-t border-line">
        <Panel icon={ScanLine} title={<StepTitle n={1} label="Check the site" done={!!p.audit} />} open={stepOpen === 1}
          meta={p.audit && <span className="tabular text-sm text-ink-3">{fmtDate(p.audit.created_at, L)}</span>}>
          {p.audit ? (
            <div className="space-y-5">
              <ul className="space-y-2">
                {CATS.map((c) => (
                  <li key={c} className="grid grid-cols-[8.5rem_1fr_2rem] items-center gap-3 text-sm">
                    <span className="text-ink-2">{t(L, c)}</span>
                    <span className="h-2 overflow-hidden rounded-chip bg-line"><span className="block h-full rounded-chip bg-gold" style={{ width: `${p.audit.categories?.[c] ?? 0}%` }} /></span>
                    <span className="tabular text-end font-semibold">{p.audit.categories?.[c] ?? 0}</span>
                  </li>
                ))}
              </ul>
              <ul className="divide-y divide-line rounded-panel border border-line">
                {p.findings.map((f, i) => (
                  <li key={i} className="p-4">
                    <Sev sev={f.sev} label={t(L, f.sev as Key)} />
                    <p className="mt-1 font-semibold">{f.title}</p>
                    <p className="mt-1 text-sm text-ink-2">{f.impact}</p>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-ink-3">{p.audit.meta?.psi ? "Includes Google PageSpeed data. " : ""}{t(L, "passive_note")}</p>
            </div>
          ) : <p className="text-ink-2">A passive check takes about 20 seconds. It reads only what a visitor's browser sees.</p>}
          <Button className="mt-4" v={p.audit ? "line" : "gold"} icon={ScanLine} onClick={() => act("audit")} disabled={!!busy || !p.lead.website && !!p.audit}>
            {busy === "audit" ? t(L, "scanning") : p.audit ? "Check again" : t(L, "run_audit")}
          </Button>
        </Panel>

        <Panel icon={FileText} title={<StepTitle n={2} label="Free report" done={!!p.report} />} open={stepOpen === 2}
          meta={p.report && <span className="tabular text-sm text-ink-3">{p.report.views} views</span>}>
          {p.report ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <a href={`/r/${p.report.slug}`} target="_blank" className="min-w-0 flex-1 truncate font-semibold text-violet">{p.siteUrl.replace(/^https?:\/\//, "")}/r/{p.report.slug}</a>
                <CopyShare url={`${p.siteUrl}/r/${p.report.slug}`} title={`Website report for ${p.lead.name}`} />
              </div>
              <p className="text-sm text-ink-2">Written in {new Intl.DisplayNames([L], { type: "language" }).of(p.reportLang)}, the language of their site. They can switch to yours.</p>
              <div className="flex flex-wrap gap-2">
                <a href={`/r/${p.report.slug}/pdf`} className="inline-flex h-11 items-center gap-2 rounded-chip border border-line-strong px-4 font-semibold"><FileText className="size-[18px]" />PDF</a>
                <Button v="line" icon={QrCode} onClick={() => setCard(true)}>{t(L, "show_card")}</Button>
              </div>
            </div>
          ) : <p className="mb-4 text-ink-2">Plain language, a score out of 100, and what each finding means for their customers. Making it claims this business for you for 30 days.</p>}
          {!p.report && <Button icon={FileText} onClick={() => act("report")} disabled={!!busy || lockedByOther}>{busy === "report" ? t(L, "scanning") : t(L, "make_report")}</Button>}
        </Panel>

        <Panel icon={MonitorSmartphone} title={<StepTitle n={3} label="Redesign preview" done={!!live} />} open={stepOpen === 3}
          meta={live && <span className="text-sm text-ok">Live</span>}>
          <div className="space-y-5">
            <div role="radiogroup" aria-label="Layout" className="grid grid-cols-3 gap-1 rounded-chip border border-line p-1">
              {(["editorial", "split", "centered"] as const).map((l) => (
                <button key={l} role="radio" aria-checked={cfg.layout === l} onClick={() => setCfg({ ...cfg, layout: l })}
                  className={cx("h-10 rounded-chip text-sm font-semibold capitalize", cfg.layout === l ? "bg-violet text-on-violet" : "text-ink-2")}>{l}</button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-5">
              {(["brand", "accent"] as const).map((k) => (
                <label key={k} className="flex items-center gap-2 text-sm font-medium capitalize text-ink-2">
                  <input type="color" value={cfg[k]} onChange={(e) => setCfg({ ...cfg, [k]: e.target.value })} className="size-11 rounded-control border border-line-strong bg-transparent" />{k}
                </label>
              ))}
            </div>
            <p className="-mt-2 text-xs text-ink-3">Colours start from their current site.</p>
            <Field label="Tagline" value={cfg.tagline} placeholder={p.view.tagline} onChange={(e) => setCfg({ ...cfg, tagline: e.target.value })} maxLength={140} />
            <Field label="Services, separated by commas" value={cfg.services} placeholder={p.view.services.join(", ")} onChange={(e) => setCfg({ ...cfg, services: e.target.value })} />
            <Field label="Main button" value={cfg.cta} placeholder={p.view.cta} onChange={(e) => setCfg({ ...cfg, cta: e.target.value })} maxLength={30} />
            <div className="space-y-3 rounded-panel border border-line p-4">
              <ImagePicker kind="photo" label="Hero photo: one you took (no AI images)" mediaId={cfg.heroMediaId} stock={cfg.heroIsStock} onChange={(id) => setCfg({ ...cfg, heroMediaId: id })} />
              <label className="flex items-center gap-2 text-sm text-ink-2"><input type="checkbox" checked={cfg.heroIsStock} onChange={(e) => setCfg({ ...cfg, heroIsStock: e.target.checked })} className="size-5 accent-[var(--violet)]" />This is a stock photo (it gets a visible label)</label>
              {cfg.heroIsStock && <Field label="Photo credit" value={cfg.heroCredit} onChange={(e) => setCfg({ ...cfg, heroCredit: e.target.value })} />}
              <ImagePicker kind="screenshot" label="Today's site (screenshot) for the slider" mediaId={cfg.beforeMediaId ?? p.audit?.screenshot_media_id ?? null} onChange={(id) => setCfg({ ...cfg, beforeMediaId: id })} />
              {!p.audit?.screenshot_media_id && !cfg.beforeMediaId && <p className="text-xs text-ink-3">Tip: in Safari, take a full-page screenshot of their site and add it here.</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button v="line" onClick={saveDemo} disabled={!!busy || lockedByOther}>{busy === "saveDemo" ? "Saving" : p.demo ? "Save changes" : t(L, "make_demo")}</Button>
              {p.demo && <a href={`/d/${p.demo.slug}`} target="_blank" className="inline-flex h-11 items-center gap-2 rounded-chip px-4 font-semibold text-violet"><ExternalLink className="size-[18px]" />Preview</a>}
            </div>
            {p.demo && (
              <div className="space-y-4 border-t border-line pt-5">
                {live ? (
                  <>
                    <div className="flex items-center gap-2"><a href={`/d/${p.demo.slug}`} target="_blank" className="min-w-0 flex-1 truncate font-semibold text-violet">/d/{p.demo.slug}</a><CopyShare url={`${p.siteUrl}/d/${p.demo.slug}`} /></div>
                    <p className="text-sm text-ink-2">Live until {fmtDate(p.demo.expires_at, L)}. {p.demo.views} views. Then it shows a friendly "ask your web person" page.</p>
                    <label className="flex items-start gap-3 text-sm text-ink-2">
                      <input type="checkbox" checked={p.demo.business_approved} onChange={(e) => act("approve", { approved: e.target.checked })} className="mt-0.5 size-5 accent-[var(--gold)]" />
                      The business approved this preview. Let search engines index it (sitemap, schema and IndexNow turn on).
                    </label>
                    <Button v="ghost" onClick={() => act("unpublish")} disabled={!!busy}>{t(L, "unpublish")}</Button>
                  </>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <select aria-label="Trial window" value={days} onChange={(e) => setDays(+e.target.value)} className="h-11 rounded-chip border border-line-strong bg-bg px-3">
                      {[3, 7, 14, 30].map((d) => <option key={d} value={d}>{d} days</option>)}
                    </select>
                    <Button icon={Send} onClick={() => act("publish", { days })} disabled={!!busy || lockedByOther}>{t(L, "publish")}</Button>
                  </div>
                )}
                <VideoMaker v={{ ...p.view, layout: cfg.layout, brand: cfg.brand, accent: cfg.accent }} liveUrl={`${p.siteUrl}/d/${p.demo.slug}`} member={p.member} />
              </div>
            )}
          </div>
        </Panel>

        <Panel icon={Mail} title={<StepTitle n={4} label="Reach out" done={!!p.outreach?.sent_at} />} open={stepOpen === 4}>
          <div className="space-y-4">
            <p className="text-sm text-ink-2">Sitewell drafts it. You review it and send it from your own email. No bulk sending, ever.</p>
            {!p.hasAddress && <button onClick={() => document.querySelector<HTMLButtonElement>('[aria-haspopup="dialog"]')?.click()} className="text-sm font-semibold text-high underline underline-offset-4">Add your postal address in Settings first. Anti-spam laws require it.</button>}
            <Field label="Their business email (published on their site or listing)" type="email" value={to} onChange={(e) => setTo(e.target.value)} />
            <Button v="line" icon={PenLine} onClick={async () => { const j = await act("draft", { to: to || undefined }, "draft"); if (j) setDraft(j); }} disabled={!!busy || !p.report || lockedByOther}>{t(L, "draft")}</Button>
            {draft && (
              <div className="space-y-3 rounded-panel border border-line p-4">
                <Field label="Subject" value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} />
                <label className="block"><span className="mb-1.5 block text-sm font-medium text-ink-2">Message</span>
                  <textarea value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} rows={12} className="w-full rounded-control border border-line-strong bg-transparent p-4 text-sm leading-relaxed outline-none focus:border-violet" /></label>
                <div className="flex flex-wrap gap-2">
                  <a href={mailto} className="inline-flex h-11 items-center gap-2 rounded-chip bg-gold px-4 font-semibold text-on-gold"><Mail className="size-[18px]" />{t(L, "open_mail")}</a>
                  <CopyShare url={`${draft.subject}\n\n${draft.body}`} />
                  <Button v="ghost" icon={CheckCircle2} onClick={() => act("sent", { outreachId: draft.id }).then(() => setDraft(null))}>{t(L, "mark_sent")}</Button>
                </div>
                <p className="text-xs text-ink-3">Includes your identity, postal address and a one-tap unsubscribe link (CAN-SPAM, CASL, GDPR/PECR). See <Link href="/outreach-rules" className="underline">outreach rules</Link>.</p>
              </div>
            )}
            {p.outreach?.sent_at && <p className="text-sm text-ok">Sent {fmtDate(p.outreach.sent_at, L)}.</p>}
            {p.inbox.map((i, k) => <blockquote key={k} className="border-s-2 border-gold ps-4"><p>{i.message}</p><footer className="mt-1 text-sm text-ink-3">{i.from_name} {i.from_email}</footer></blockquote>)}
          </div>
        </Panel>

        <Panel icon={BadgeCheck} title={<StepTitle n={5} label="Close and prove it" done={!!p.proof} />} open={stepOpen === 5}>
          <div className="space-y-4">
            {p.lead.stage !== "signed" ? (
              <>
                <p className="text-ink-2">Signed them? You bill them directly. Sitewell never takes a cut.</p>
                <Button icon={BadgeCheck} onClick={() => act("stage", { stage: "signed" })} disabled={!!busy}>Mark as signed</Button>
              </>
            ) : (
              <>
                <p className="text-ink-2">After you launch their new site, re-scan it. Sitewell seals the before and after so it can't be edited, and gives you a page to show future clients.</p>
                <Button icon={ScanLine} onClick={() => act("proof")} disabled={!!busy}>{busy === "proof" ? t(L, "scanning") : t(L, "make_proof")}</Button>
                {p.proof && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2"><a href={`/p/${p.proof.slug}`} target="_blank" className="min-w-0 flex-1 truncate font-semibold text-violet">/p/{p.proof.slug}</a><CopyShare url={`${p.siteUrl}/p/${p.proof.slug}`} /></div>
                    <label className="flex items-start gap-3 text-sm text-ink-2"><input type="checkbox" checked={p.proof.indexable} onChange={(e) => act("proof_index", { indexable: e.target.checked })} className="mt-0.5 size-5 accent-[var(--gold)]" />The client is happy for this to appear in search results.</label>
                  </div>
                )}
              </>
            )}
          </div>
        </Panel>

        <Panel icon={History} title="History">
          <ol className="space-y-3 border-s border-line ps-5">
            {p.events.map((e, i) => (
              <li key={i} className="relative"><span className="absolute -start-[25px] top-1.5 size-2 rounded-full bg-violet" />
                <p className="font-medium">{EVENT[e.type] ?? e.type}{e.data?.score != null ? `: ${e.data.score}` : ""}{e.data?.after != null ? `: ${e.data.before} to ${e.data.after}` : ""}</p>
                <p className="text-sm text-ink-3">{fmtDate(e.created_at, L)}</p></li>
            ))}
          </ol>
        </Panel>
      </div>

      <label className="mt-8 block"><span className="mb-1.5 block text-sm font-medium text-ink-2">Notes, only you see these</span>
        <textarea defaultValue={p.lead.notes} rows={3} onBlur={(e) => e.target.value !== p.lead.notes && act("update", { notes: e.target.value }, "notes")}
          className="w-full rounded-control border border-line-strong bg-transparent p-4 outline-none focus:border-violet" /></label>
      {p.lead.stage !== "archived" && <Button v="ghost" icon={Archive} className="mt-6" onClick={() => act("stage", { stage: "archived" }).then(() => router.push("/app/pipeline"))}>{t(L, "archive")}</Button>}
      {card && p.report && <QrCard slug={p.report.slug} name={p.lead.name} score={p.audit?.score ?? 0} member={{ name: p.member, studio: profile.business_name, color: profile.brand_color }} onClose={() => setCard(false)} />}
    </div>
  );
}

function StepTitle({ n, label, done }: { n: number; label: string; done: boolean }) {
  return (
    <span className="flex items-center gap-3">
      <span className={cx("tabular grid size-7 place-items-center rounded-full text-sm font-bold", done ? "bg-gold text-on-gold" : "border border-line-strong text-ink-3")}>{done ? <Check aria-label="done" className="size-4" strokeWidth={3} /> : n}</span>
      {label}
    </span>
  );
}
