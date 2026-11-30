"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { startRegistration } from "@simplewebauthn/browser";
import { Download, Fingerprint, Globe2, LogOut, Moon, Palette, ShieldCheck, Signature, Ticket, Trash2 } from "lucide-react";
import Link from "next/link";
import { Sheet } from "@/components/ui/Sheet";
import { Button, Field, Panel, cx } from "@/components/ui/primitives";
import { LANGS, LANG_NAMES, t } from "@/lib/i18n";
import { ImagePicker } from "./ImagePicker";

export interface Profile {
  email: string; display_name: string; business_name: string; postal_address: string; website: string; booking_url: string;
  brand_color: string; logo_media_id: string | null; locale: string; region: string; theme: string; show_via_sitewell: boolean; is_admin: boolean; passkeys: number;
}
const REGIONS = ["US", "CA", "GB", "AU", "NZ", "IE", "FR", "BE", "CH", "DE", "NL", "ES", "MX", "AR", "CO", "BR", "PT", "IT", "SE", "NO", "DK", "FI", "PL", "AE", "SA", "QA", "EG", "MA", "IL", "TR", "IN", "PK", "SG", "MY", "PH", "JP", "KR", "ZA", "NG", "KE", "GH", "ER", "ET"];

export function SettingsSheet({ open, onClose, profile }: { open: boolean; onClose: () => void; profile: Profile }) {
  const router = useRouter();
  const [p, setP] = useState(profile);
  const [msg, setMsg] = useState("");
  const [confirm, setConfirm] = useState("");
  const L = p.locale;
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setP((x) => ({ ...x, [k]: v }));
  const regionName = (c: string) => { try { return new Intl.DisplayNames([L], { type: "region" }).of(c) ?? c; } catch { return c; } };

  const save = async (patch: Partial<Profile> = p) => {
    setMsg("");
    const r = await fetch("/api/account", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(patch) });
    const j = await r.json();
    if (!r.ok) return setMsg(j.error);
    setMsg("Saved.");
    if ("locale" in patch || "theme" in patch) location.reload(); else router.refresh();
  };
  const addPasskey = async () => {
    setMsg("");
    try {
      const o = await fetch("/api/auth/passkey", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ step: "register-options" }) }).then((r) => r.json());
      if (o.error) throw new Error(o.error);
      const response = await startRegistration({ optionsJSON: o });
      const v = await fetch("/api/auth/passkey", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ step: "register", response }) }).then((r) => r.json());
      if (v.error) throw new Error(v.error);
      set("passkeys", p.passkeys + 1); setMsg("Passkey added.");
    } catch (e) { setMsg((e as Error).message); }
  };
  const signOut = async () => { await fetch("/api/auth/session", { method: "DELETE" }); location.href = "/"; };
  const del = async () => {
    const r = await fetch("/api/account", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ confirm }) });
    if (r.ok) location.href = "/"; else setMsg((await r.json()).error);
  };

  return (
    <Sheet open={open} onClose={onClose} title={t(L, "settings")}>
      <p className="mb-2 flex items-center gap-2 text-sm text-ink-2"><ShieldCheck aria-hidden className="size-4 text-ok" />{t(L, "never_phone")}</p>
      <Panel title={t(L, "brand")} icon={Palette} open>
        <div className="grid gap-4">
          <Field label="Your name" value={p.display_name} onChange={(e) => set("display_name", e.target.value)} autoComplete="name" />
          <Field label="Studio or business name" value={p.business_name} onChange={(e) => set("business_name", e.target.value)} autoComplete="organization" />
          <Field label="Booking link" hint="Cal.com, Calendly or your own page. Shown on reports." value={p.booking_url} onChange={(e) => set("booking_url", e.target.value)} inputMode="url" placeholder="https://" />
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-3 text-sm font-medium text-ink-2">
              <input type="color" value={p.brand_color} onChange={(e) => set("brand_color", e.target.value)} className="size-11 cursor-pointer rounded-control border border-line-strong bg-transparent" />
              Brand colour
            </label>
            <ImagePicker kind="logo" label="Logo" mediaId={p.logo_media_id} onChange={(id) => set("logo_media_id", id)} />
          </div>
          <label className="flex items-start gap-3 text-sm text-ink-2">
            <input type="checkbox" checked={p.show_via_sitewell} onChange={(e) => set("show_via_sitewell", e.target.checked)} className="mt-0.5 size-5 accent-[var(--gold)]" />
            Show a small "via Sitewell" link on reports and previews. It helps other freelancers find us.
          </label>
          <Button onClick={() => save()}>Save</Button>
        </div>
      </Panel>
      <Panel title={t(L, "sender")} icon={Signature}>
        <div className="grid gap-4">
          <p className="text-sm text-ink-2">Anti-spam laws (CAN-SPAM, CASL, UK PECR) require a real postal address in every commercial message. It appears at the bottom of drafts.</p>
          <Field label="Postal address" value={p.postal_address} onChange={(e) => set("postal_address", e.target.value)} autoComplete="street-address" placeholder="Street, city, postal code" />
          <Field label="Your website" value={p.website} onChange={(e) => set("website", e.target.value)} inputMode="url" />
          <Button onClick={() => save()}>Save</Button>
        </div>
      </Panel>
      <Panel title={`${t(L, "language")} & ${t(L, "region").toLowerCase()}`} icon={Globe2}>
        <div className="grid gap-4">
          <label className="block text-sm font-medium text-ink-2">{t(L, "language")}
            <select value={p.locale} onChange={(e) => save({ locale: e.target.value })} className="mt-1.5 h-12 w-full rounded-control border border-line-strong bg-bg px-3">
              {LANGS.map((l) => <option key={l} value={l}>{LANG_NAMES[l]}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium text-ink-2">{t(L, "region")}
            <select value={p.region} onChange={(e) => save({ region: e.target.value })} className="mt-1.5 h-12 w-full rounded-control border border-line-strong bg-bg px-3">
              {REGIONS.map((c) => <option key={c} value={c}>{regionName(c)}</option>)}
            </select>
          </label>
        </div>
      </Panel>
      <Panel title={t(L, "theme")} icon={Moon}>
        <div role="radiogroup" aria-label={t(L, "theme")} className="grid grid-cols-3 gap-1 rounded-chip border border-line p-1">
          {(["dark", "light", "system"] as const).map((th) => (
            <button key={th} role="radio" aria-checked={p.theme === th} onClick={() => save({ theme: th })}
              className={cx("h-10 rounded-chip text-sm font-semibold", p.theme === th ? "bg-gold text-on-gold" : "text-ink-2")}>{t(L, th)}</button>
          ))}
        </div>
      </Panel>
      <Panel title={t(L, "passkeys")} icon={Fingerprint} meta={<span className="tabular text-sm text-ink-3">{p.passkeys}</span>}>
        <p className="mb-3 text-sm text-ink-2">Sign in with Face ID or Touch ID next time. No password, no code.</p>
        <Button v="line" icon={Fingerprint} onClick={addPasskey}>{t(L, "add_passkey")}</Button>
      </Panel>
      <Panel title={t(L, "invites")} icon={Ticket}>
        <Link href="/app/invites" onClick={onClose} className="font-semibold text-gold underline-offset-4 hover:underline">Your three invites and referral links</Link>
      </Panel>
      <Panel title={t(L, "privacy")} icon={Download}>
        <div className="grid gap-4">
          <a href="/api/account" download className="inline-flex h-11 items-center gap-2 font-semibold text-gold"><Download aria-hidden className="size-[18px]" />{t(L, "export_data")}</a>
          <div className="rounded-panel border border-critical/40 p-4">
            <p className="text-sm text-ink-2">Deletes your account, leads, reports, demos and passkeys. Live previews go offline. Type DELETE to confirm.</p>
            <div className="mt-3 flex gap-2">
              <input aria-label="Type DELETE to confirm" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="h-11 min-w-0 flex-1 rounded-control border border-line-strong bg-transparent px-3" />
              <Button v="line" icon={Trash2} className="text-critical" disabled={confirm !== "DELETE"} onClick={del}>{t(L, "delete_account")}</Button>
            </div>
          </div>
        </div>
      </Panel>
      <div className="flex items-center justify-between py-5">
        <span className="truncate text-sm text-ink-3">{p.email}</span>
        <Button v="ghost" icon={LogOut} onClick={signOut}>{t(L, "sign_out")}</Button>
      </div>
      <p role="status" className="pb-4 text-sm text-violet">{msg}</p>
    </Sheet>
  );
}
