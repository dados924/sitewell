import Link from "next/link";
import { BadgeCheck, Ban, FileText, Footprints, HandCoins, Lock, MapPin, MonitorSmartphone, PenLine, QrCode, ShieldCheck, Ticket } from "lucide-react";
import { HeroStage } from "@/components/landing/HeroStage";
import { FreeScan } from "@/components/landing/FreeScan";
import { SiteFooter, SiteHeader } from "@/components/landing/SiteChrome";
import { ButtonLink } from "@/components/ui/primitives";
import { env } from "@/lib/env";

const STEPS = [
  { icon: MapPin, title: "Find", body: "Search a city and a trade. Sitewell flags businesses with no site, a dead link, no HTTPS, a desktop-only layout or old software." },
  { icon: FileText, title: "Report", body: "A free report in the owner's language. Plain words, a score out of 100, what it means for their customers and how you'd fix it." },
  { icon: MonitorSmartphone, title: "Preview", body: "A live redesign of their homepage with their name and colours, a before-and-after slider and a short vertical video to text." },
  { icon: PenLine, title: "Close", body: "You send it from your own email. Replies and bookings land in your inbox. You sign them and bill them yourself." },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", name: env.appName, url: env.siteUrl, logo: `${env.siteUrl}/icon.svg` },
    { "@type": "WebSite", name: env.appName, url: env.siteUrl },
    { "@type": "SoftwareApplication", name: env.appName, applicationCategory: "BusinessApplication", operatingSystem: "Web, iOS", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } },
  ],
};

export default function Landing() {
  return (
    <>
      <SiteHeader />
      <main id="main">
        <HeroStage />

        <section id="scan" aria-labelledby="scan-title" className="scroll-mt-20 px-6 py-24">
          <div className="mx-auto max-w-2xl text-center">
            <h2 id="scan-title" className="text-3xl font-extrabold">Try it on any site</h2>
            <p className="mx-auto mt-3 max-w-[44ch] text-ink-2">A real scan, in seconds. You'll see the score and the three findings that matter most.</p>
          </div>
          <div className="mt-10"><FreeScan /></div>
        </section>

        <section aria-labelledby="flow-title" className="px-6 py-24">
          <div className="mx-auto max-w-6xl">
            <h2 id="flow-title" className="max-w-[22ch] text-3xl font-extrabold">From a map pin to a signed client, in four steps</h2>
            <ol className="mt-12 grid gap-x-10 gap-y-12 md:grid-cols-4">
              {STEPS.map((s, i) => (
                <li key={s.title} className="relative border-t border-line pt-6">
                  <span aria-hidden className="tabular absolute -top-3 start-0 bg-bg pe-3 text-sm font-bold text-ink-3">{i + 1}</span>
                  <s.icon aria-hidden className="size-6 text-gold" strokeWidth={1.8} />
                  <h3 className="mt-4 text-xl font-bold">{s.title}</h3>
                  <p className="mt-2 text-ink-2">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="walk" aria-labelledby="walk-title" className="scroll-mt-20 px-6 py-24">
          <div className="mx-auto grid max-w-6xl items-center gap-12 md:grid-cols-2">
            <div className="order-2 md:order-1">
              <Footprints aria-hidden className="size-7 text-violet" />
              <h2 id="walk-title" className="mt-4 text-3xl font-extrabold">Walk a street. See which shops need help.</h2>
              <p className="mt-4 max-w-[46ch] text-lg text-ink-2">Open Walk-in mode on your iPhone. Businesses within a few blocks appear on a radar, weakest sites first. Tap one, and Sitewell scans it while you walk to the door.</p>
              <p className="mt-4 max-w-[46ch] text-ink-2">Hand the owner a card. Their QR code opens their own free report. No cold email, no spam folder, just a conversation.</p>
              <ul className="mt-6 space-y-3 text-ink-2">
                <li className="flex gap-3"><QrCode aria-hidden className="size-5 shrink-0 text-gold" />Show the card on screen, AirDrop it, or print a sheet.</li>
                <li className="flex gap-3"><MapPin aria-hidden className="size-5 shrink-0 text-gold" />Location stays on your phone. Only the search area is sent.</li>
              </ul>
            </div>
            <div className="order-1 md:order-2"><RadarArt /></div>
          </div>
        </section>

        <section id="fair" aria-labelledby="fair-title" className="scroll-mt-20 px-6 py-24">
          <div className="mx-auto max-w-6xl">
            <h2 id="fair-title" className="max-w-[24ch] text-3xl font-extrabold">Free, invite-only, and fair to the businesses you contact</h2>
            <div className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              <Principle icon={Lock} title="One member per business">Fair-Pitch Lock gives the member who found a business 30 days. Nobody else in the network can pitch them.</Principle>
              <Principle icon={Ban} title="Opt out once, everywhere">Any business can stop all Sitewell outreach from one page. Every unsubscribe link offers it.</Principle>
              <Principle icon={ShieldCheck} title="Passive scans only">We read what a visitor's browser sees. No probing, no login attempts, no exploit tests.</Principle>
              <Principle icon={HandCoins} title="No commissions">You own every client, set your own prices and bill them directly. Sitewell never takes a cut.</Principle>
              <Principle icon={PenLine} title="You press send">Sitewell drafts the message. You review it and send it from your own email. No bulk sending.</Principle>
              <Principle icon={BadgeCheck} title="Proof of fix">After launch, a re-scan seals a verified before and after you can show future clients.</Principle>
            </div>
          </div>
        </section>

        <section aria-labelledby="join-title" className="px-6 pb-28 pt-12">
          <div className="glass-heavy rim mx-auto max-w-3xl rounded-sheet px-6 py-14 text-center sm:px-14">
            <Ticket aria-hidden className="mx-auto size-8 text-gold" />
            <h2 id="join-title" className="mt-4 text-3xl font-extrabold">Free for invited members</h2>
            <p className="mx-auto mt-3 max-w-[42ch] text-ink-2">Every member gets three invites. Have a code? Use it. No code yet? Join the waitlist. We never ask for your number.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <ButtonLink href="/join" s="lg" icon={Ticket}>Use an invite</ButtonLink>
              <ButtonLink href="/join" s="lg" v="line">Join the waitlist</ButtonLink>
            </div>
            <p className="mt-6 text-sm text-ink-3">Already a member? <Link href="/signin" className="font-semibold text-ink underline-offset-4 hover:underline">Sign in</Link></p>
          </div>
        </section>
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}

function Principle({ icon: Icon, title, children }: { icon: typeof Lock; title: string; children: React.ReactNode }) {
  return (
    <div>
      <Icon aria-hidden className="size-6 text-violet" strokeWidth={1.8} />
      <h3 className="mt-3 text-lg font-bold">{title}</h3>
      <p className="mt-1.5 text-ink-2">{children}</p>
    </div>
  );
}

function RadarArt() {
  const blips = [
    { x: 62, y: 38, weak: true, label: "No HTTPS" }, { x: 30, y: 58, weak: true, label: "No site" }, { x: 72, y: 70, weak: false, label: "" },
    { x: 44, y: 26, weak: false, label: "" }, { x: 22, y: 34, weak: true, label: "Desktop only" }, { x: 58, y: 82, weak: false, label: "" },
  ];
  return (
    <div className="relative mx-auto aspect-square w-full max-w-md" role="img" aria-label="Radar showing six nearby businesses, three with weak websites highlighted in gold">
      <svg viewBox="0 0 100 100" className="absolute inset-0" aria-hidden>
        <defs><radialGradient id="rg"><stop offset="0" stopColor="#5b3fe0" stopOpacity=".35" /><stop offset="1" stopColor="#5b3fe0" stopOpacity="0" /></radialGradient>
          <linearGradient id="sweep" x1="0" x2="1"><stop offset="0" stopColor="#a594ff" stopOpacity="0" /><stop offset="1" stopColor="#a594ff" stopOpacity=".35" /></linearGradient></defs>
        <circle cx="50" cy="50" r="48" fill="url(#rg)" />
        {[16, 32, 48].map((r) => <circle key={r} cx="50" cy="50" r={r} fill="none" stroke="var(--line-strong)" strokeWidth=".3" />)}
        <path d="M50 50 L50 2 A48 48 0 0 1 91.6 26 Z" fill="url(#sweep)" className="origin-center motion-safe:animate-[spin_6s_linear_infinite]" style={{ transformBox: "view-box" }} />
        <circle cx="50" cy="50" r="1.6" fill="var(--text)" />
      </svg>
      {blips.map((b, i) => (
        <span key={i} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${b.x}%`, top: `${b.y}%` }}>
          <span className={`relative block size-3 rounded-full ${b.weak ? "bg-gold shadow-gold" : "bg-ink-3"}`}>
            {b.weak && <span className="absolute inset-0 rounded-full bg-gold motion-safe:animate-pulse-ring" />}
          </span>
          {b.label && <span className="glass absolute start-4 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-chip px-2.5 py-1 text-xs font-semibold">{b.label}</span>}
        </span>
      ))}
    </div>
  );
}
