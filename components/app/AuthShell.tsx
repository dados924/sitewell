import Link from "next/link";
import { Logo } from "@/components/ui/Logo";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <main id="main" className="relative grid min-h-dvh place-items-center overflow-hidden px-4 py-10">
      <div aria-hidden className="pointer-events-none absolute -top-40 start-1/2 size-[640px] -translate-x-1/2 rounded-full opacity-40 blur-3xl rtl:translate-x-1/2" style={{ background: "radial-gradient(closest-side, var(--violet-deep), transparent)" }} />
      <div aria-hidden className="pointer-events-none absolute -bottom-56 end-[-120px] size-[520px] rounded-full opacity-25 blur-3xl" style={{ background: "radial-gradient(closest-side, var(--gold), transparent)" }} />
      <div className="relative flex w-full flex-col items-center gap-8">
        <Link href="/" aria-label="Sitewell home"><Logo size={34} /></Link>
        {children}
        <nav className="flex gap-5 text-sm text-ink-3"><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/join">Have an invite?</Link></nav>
      </div>
    </main>
  );
}
