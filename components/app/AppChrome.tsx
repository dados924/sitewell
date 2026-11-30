"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { Footprints, Home, Inbox, KanbanSquare, Search } from "lucide-react";
import { Mark } from "@/components/ui/Logo";
import { cx } from "@/components/ui/primitives";
import { SettingsSheet, type Profile } from "./SettingsSheet";
import { dir, t, type Key } from "@/lib/i18n";

const Ctx = createContext<{ profile: Profile; lang: string; demo: boolean; openSettings: () => void }>(null!);
export const useApp = () => useContext(Ctx);

const TABS: { href: string; key: Key; icon: typeof Home }[] = [
  { href: "/app", key: "home", icon: Home },
  { href: "/app/discover", key: "discover", icon: Search },
  { href: "/app/walk", key: "walk", icon: Footprints },
  { href: "/app/pipeline", key: "pipeline", icon: KanbanSquare },
  { href: "/app/inbox", key: "inbox", icon: Inbox },
];

export function AppChrome({ profile, demo, unread, children }: { profile: Profile; demo: boolean; unread: number; children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const lang = profile.locale;
  useEffect(() => {
    const d = document.documentElement;
    d.lang = lang; d.dir = dir(lang);
    if (!document.cookie.includes("sw_theme=")) d.dataset.theme = profile.theme === "system" ? (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark") : profile.theme;
  }, [lang, profile.theme]);
  const initials = (profile.display_name || profile.email).slice(0, 2).toUpperCase();
  return (
    <Ctx.Provider value={{ profile, lang, demo, openSettings: () => setOpen(true) }}>
      <header className="sticky top-0 z-30 pt-safe">
        <div className="glass mx-3 mt-2 flex h-14 items-center gap-3 rounded-chip px-3 ps-4 sm:mx-auto sm:max-w-3xl" style={{ background: "var(--bg)" }}>
          <Link href="/app" aria-label="Home"><Mark size={26} /></Link>
          {demo && <span className="rounded-chip border border-violet/50 px-2 py-0.5 text-xs font-semibold text-violet">Demo mode</span>}
          <span className="flex-1" />
          <button onClick={() => setOpen(true)} aria-label={t(lang, "settings")} aria-haspopup="dialog"
            className="grid size-10 place-items-center rounded-full text-sm font-bold text-on-gold" style={{ background: profile.brand_color }}>
            {initials}
          </button>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-3xl px-4 pb-48 pt-6 sm:px-6">{children}</main>
      <nav aria-label="App" className="fixed inset-x-0 bottom-0 z-30 pb-safe">
        <ul className="glass-heavy rim mx-3 flex h-[68px] items-stretch justify-around rounded-sheet px-1 sm:mx-auto sm:max-w-md" style={{ background: "var(--bg)" }}>
          {TABS.map(({ href, key, icon: Icon }) => {
            const active = href === "/app" ? path === "/app" : path.startsWith(href) || (href === "/app/pipeline" && path.startsWith("/app/leads"));
            return (
              <li key={href} className="flex-1">
                <Link href={href} aria-current={active ? "page" : undefined}
                  className={cx("relative flex h-full flex-col items-center justify-center gap-1 rounded-panel text-[11px] font-semibold transition-colors", active ? "text-gold" : "text-ink-3 hover:text-ink-2")}>
                  <Icon aria-hidden className="size-[22px]" strokeWidth={active ? 2.4 : 1.9} />
                  {t(lang, key)}
                  {key === "inbox" && unread > 0 && <span className="tabular absolute top-2 end-[calc(50%-20px)] grid min-w-[18px] place-items-center rounded-chip bg-violet px-1 text-[10px] font-bold text-on-violet">{unread}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <SettingsSheet open={open} onClose={() => setOpen(false)} profile={profile} />
    </Ctx.Provider>
  );
}
