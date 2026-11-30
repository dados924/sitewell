"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { startAuthentication } from "@simplewebauthn/browser";
import { ArrowLeft, Fingerprint, Mail, ShieldCheck, Sparkles, Ticket } from "lucide-react";
import { Button, Field } from "@/components/ui/primitives";

type Step = "choose" | "code" | "invite" | "waitlisted" | "joined";

async function post(url: string, data: unknown) {
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error ?? "Something went wrong.");
  return j;
}

function AppleLogo() {
  return <svg aria-hidden viewBox="0 0 24 24" className="size-[18px]" fill="currentColor"><path d="M16.37 12.6c.02 2.4 2.1 3.2 2.13 3.21-.02.06-.33 1.14-1.1 2.26-.66.97-1.35 1.93-2.43 1.95-1.06.02-1.4-.63-2.62-.63-1.21 0-1.6.61-2.6.65-1.05.04-1.85-1.05-2.51-2.01-1.37-1.97-2.41-5.57-1.01-8 .7-1.21 1.94-1.97 3.28-1.99 1.03-.02 2 .69 2.62.69.63 0 1.8-.86 3.04-.73.52.02 1.97.21 2.9 1.58-.08.05-1.73 1.01-1.7 3.02zM14.37 5.5c.55-.67.93-1.6.82-2.53-.8.03-1.77.53-2.34 1.2-.51.6-.96 1.55-.84 2.46.89.07 1.8-.45 2.36-1.13z"/></svg>;
}
function GoogleLogo() {
  return <svg aria-hidden viewBox="0 0 24 24" className="size-[18px]"><path fill="#4285F4" d="M22.5 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.9a5.04 5.04 0 0 1-2.19 3.31v2.75h3.55c2.08-1.92 3.24-4.74 3.24-8.07z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.55-2.75c-.99.66-2.25 1.06-3.73 1.06-2.87 0-5.3-1.94-6.17-4.54H2.16v2.84A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.83 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.16a11 11 0 0 0 0 9.88l3.67-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.07.56 4.21 1.64l3.15-3.15A10.6 10.6 0 0 0 12 1 11 11 0 0 0 2.16 7.06l3.67 2.84C6.7 7.32 9.13 5.38 12 5.38z"/></svg>;
}

export function AuthPanel({ mode, initialInvite = "", demo, oauthNote }: { mode: "signin" | "join"; initialInvite?: string; demo: boolean; oauthNote?: string }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("choose");
  const [email, setEmail] = useState("");
  const [invite, setInvite] = useState(initialInvite);
  const [code, setCode] = useState("");
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(oauthNote ?? "");
  const codeRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (step === "code") codeRef.current?.focus(); }, [step]);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setErr("");
    try { await fn(); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  const sendCode = () => run(async () => {
    const j = await post("/api/auth/email/start", { email, invite: invite || undefined });
    if (j.needInvite) return setStep("invite");
    setDemoCode(j.demoCode ?? null);
    setStep("code");
  });
  const verify = () => run(async () => {
    const j = await post("/api/auth/email/verify", { email, code });
    if (j.waitlisted) return setStep("waitlisted");
    router.push(j.next ?? "/app");
    router.refresh();
  });
  const passkey = () => run(async () => {
    const opts = await post("/api/auth/passkey", { step: "login-options" });
    const response = await startAuthentication({ optionsJSON: opts });
    const j = await post("/api/auth/passkey", { step: "login", response });
    router.push(j.next ?? "/app");
    router.refresh();
  });
  const tryDemo = () => run(async () => {
    const j = await post("/api/auth/session", {});
    router.push(j.next);
    router.refresh();
  });
  const waitlist = () => run(async () => { await post("/api/waitlist", { email, ref: invite || undefined }); setStep("joined"); });
  const oauth = (p: "apple" | "google") => { location.href = `/api/auth/oauth/${p}${invite ? `?invite=${encodeURIComponent(invite)}` : ""}`; };

  return (
    <div className="glass-heavy rim w-full max-w-md rounded-sheet p-6 sm:p-8">
      <div aria-live="polite">
        {step === "choose" && (
          <div className="space-y-5">
            <h1 className="text-2xl font-bold">{mode === "join" ? "Join with your invite" : "Welcome back"}</h1>
            {mode === "join" && (
              <Field label="Invite code" value={invite} onChange={(e) => setInvite(e.target.value.toUpperCase())} placeholder="SW-XXXXXX" autoCapitalize="characters" spellCheck={false} />
            )}
            <div className="grid gap-2.5">
              <Button v="solid" s="lg" onClick={() => oauth("apple")} disabled={busy}>
                <AppleLogo /> Continue with Apple
              </Button>
              <Button v="line" s="lg" onClick={() => oauth("google")} disabled={busy}><GoogleLogo /> Continue with Google</Button>
              {mode === "signin" && <Button v="line" s="lg" icon={Fingerprint} onClick={passkey} disabled={busy}>Sign in with a passkey</Button>}
            </div>
            <div className="flex items-center gap-3 text-xs text-ink-3"><span className="h-px flex-1 bg-line" />or a code by email<span className="h-px flex-1 bg-line" /></div>
            <form onSubmit={(e) => { e.preventDefault(); sendCode(); }} className="space-y-3">
              <Field label="Email" type="email" autoComplete="email" inputMode="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@studio.com" />
              <Button type="submit" s="lg" icon={Mail} className="w-full" disabled={busy || !email}>Email me a code</Button>
            </form>
            {demo && (
              <Button v="glass" s="lg" icon={Sparkles} className="w-full" onClick={tryDemo} disabled={busy}>Try the demo account</Button>
            )}
          </div>
        )}

        {step === "code" && (
          <form onSubmit={(e) => { e.preventDefault(); verify(); }} className="space-y-5">
            <button type="button" onClick={() => setStep("choose")} className="inline-flex items-center gap-1 text-sm text-ink-2"><ArrowLeft className="size-4 rtl:rotate-180" />Back</button>
            <h1 className="text-2xl font-bold">Check your email</h1>
            <p className="text-ink-2">We sent a 6-digit code to <span className="font-semibold text-ink">{email}</span>.</p>
            {demoCode && (
              <p className="rounded-control border border-violet/40 px-4 py-3 text-sm text-ink-2">
                Demo mode has no email service, so here is your code: <span className="tabular font-bold tracking-[0.2em] text-violet">{demoCode}</span>
              </p>
            )}
            <input ref={codeRef} aria-label="6-digit code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}"
              className="tabular h-16 w-full rounded-control border border-line-strong bg-transparent text-center text-3xl font-bold tracking-[0.4em] outline-none focus:border-violet" />
            <Button type="submit" s="lg" className="w-full" disabled={busy || code.length !== 6}>Verify</Button>
          </form>
        )}

        {step === "invite" && (
          <div className="space-y-5">
            <Ticket aria-hidden className="size-8 text-gold" />
            <h1 className="text-2xl font-bold">Sitewell is invite-only</h1>
            <p className="text-ink-2">Every member gets three invites. Enter one, or join the waitlist and we'll email you when a spot opens.</p>
            <Field label="Invite code" value={invite} onChange={(e) => setInvite(e.target.value.toUpperCase())} placeholder="SW-XXXXXX" />
            <div className="grid gap-2.5">
              <Button s="lg" onClick={sendCode} disabled={busy || !invite}>Use invite</Button>
              <Button v="line" s="lg" onClick={waitlist} disabled={busy}>Join the waitlist</Button>
            </div>
          </div>
        )}

        {(step === "waitlisted" || step === "joined") && (
          <div className="space-y-4 text-center">
            <Ticket aria-hidden className="mx-auto size-10 text-gold" />
            <h1 className="text-2xl font-bold">You're on the waitlist</h1>
            <p className="text-ink-2">We'll email {email || "you"} when an invite opens. Know a member? Ask them for one of their three codes.</p>
          </div>
        )}

        {err && <p role="alert" className="mt-4 text-sm font-medium text-critical">{err}</p>}
      </div>
      <p className="mt-6 flex items-center gap-2 text-sm text-ink-2"><ShieldCheck aria-hidden className="size-4 text-ok" />We never ask for your number.</p>
    </div>
  );
}
