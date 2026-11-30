import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { ButtonLink } from "@/components/ui/primitives";

export function SiteHeader() {
  return (
    <header className="fixed inset-x-0 top-0 z-40 pt-safe">
      <nav aria-label="Main" className="glass mx-3 mt-2 flex h-14 items-center gap-2 rounded-chip px-3 ps-4 sm:mx-auto sm:max-w-5xl">
        <Link href="/" aria-label="Sitewell home" className="me-auto"><Logo size={26} /></Link>
        <Link href="/#walk" className="hidden px-3 text-sm text-ink-2 hover:text-ink sm:block">Walk-in mode</Link>
        <Link href="/#fair" className="hidden px-3 text-sm text-ink-2 hover:text-ink sm:block">How we stay fair</Link>
        <Link href="/signin" className="px-3 text-sm font-semibold text-ink-2 hover:text-ink">Sign in</Link>
        <ButtonLink href="/join" s="sm">Join</ButtonLink>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-12 sm:grid-cols-[1fr_auto]">
        <div className="space-y-3">
          <Logo size={26} />
          <p className="max-w-[40ch] text-sm text-ink-3">Free for invited members. No commissions, no middleman. You set your prices and bill your clients directly.</p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-10 gap-y-2 text-sm text-ink-2">
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/outreach-rules">Outreach rules</Link>
          <Link href="/security">How scans work</Link>
          <Link href="/opt-out">Businesses: opt out</Link>
          <Link href="/join">Join</Link>
        </nav>
      </div>
    </footer>
  );
}
