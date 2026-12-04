# Sitewell

**Show local businesses their website, fixed.**

Sitewell helps freelancers and small studios find local businesses whose websites are missing, broken, slow or insecure. It sends each one a free plain-language report and a live preview of their redesigned homepage. When they say yes, you build it. You own the client, set your price and bill them directly. No fees, no commissions, no middleman.

Free and invite-only. Mobile-first PWA, installable on iPhone.

<p>
<img src="docs/screens/landing.png" width="200" alt="Landing page with the 3D healing-browser hero">
<img src="docs/screens/walk.png" width="200" alt="Walk-in mode radar">
<img src="docs/screens/report.png" width="200" alt="Free report for a business">
<img src="docs/screens/demo.png" width="200" alt="Live preview with before and after slider">
</p>

## How it works

1. **Find.** Search a city and a trade, or open **Walk-in mode** and walk a street. Official map APIs only (OpenStreetMap needs no key; Google Places, Apple Maps and Azure Maps turn on with keys). Sitewell flags no website, dead links, no HTTPS, desktop-only layouts, slow servers and outdated software.
2. **Report.** A passive check produces a score out of 100 and findings in plain language: what it means for their customers and how you'd fix it. It's written in the language of their site (English, French, Spanish, Arabic built in), with yours one tap away. Shareable link, branded PDF, and a QR card for handing over in person.
3. **Preview.** One tap publishes a live redesign of their homepage, with their name, category and colours. It opens on a before/after drag slider against a real screenshot of today's site. Sitewell also makes a 24-second vertical scroll video on your phone, ready to text. Previews expire on the date you set (default 7 days).
4. **Close.** Sitewell drafts the message. You send it from your own email. Replies, booking requests and report opens land in your inbox. Mark them signed, launch their site, then seal a **Proof-of-Fix**.

## What's different

- **Walk-in Mode.** A radar of businesses within a few blocks, weakest sites glowing gold. Tap one and it's scanned before you reach the door. Show a QR card on screen, AirDrop it, or print a sheet of leave-behind cards.
- **Fair-Pitch Lock.** The member who reports on a business gets 30 days. Nobody else in the network can pitch it. Businesses can opt out of the whole network from one page, and every unsubscribe offers it.
- **Proof-of-Fix.** After launch, a re-scan seals the before and after with a server signature. The result is a verifiable case-study page for your portfolio.
- **Honest previews.** No AI imagery. Use your own iPhone photos, which get a natural-light, fine-grain treatment. Stock photos are labelled as stock. Every preview says it's a preview, and the business can take it down with one tap.

## Try it in two minutes (no keys)

```bash
npm install
npm run dev
# open http://localhost:3000 and choose "Try the demo account"
```

With nothing configured, Sitewell runs in **demo mode**. Postgres runs locally (PGlite) with the same schema and row-level security as production. Sign-in uses the demo account or a 6-digit code shown on screen. The labelled demo data covers six fictional businesses on `.example` domains. OpenStreetMap discovery works for real.

## Deploy for free (Vercel + Supabase)

1. **Supabase:** create a free project. In the SQL editor, run `supabase/migrations/0001_init.sql`.
2. **Auth providers** (Supabase > Authentication):
   - Email: enable. Edit the "Magic Link" template to include `{{ .Token }}`, so members get a 6-digit code.
   - Phone: leave **disabled**. Sitewell never collects phone numbers.
   - Google: add an OAuth client from Google Cloud and request the `email` scope.
   - Apple: needs an Apple Developer account. Create a Services ID and a Sign in with Apple key. Hide My Email works out of the box. To email private-relay addresses from your own domain later, register that domain under Apple's Private Email Relay settings.
   - Redirect URL: `https://YOUR_DOMAIN/auth/callback`.
3. **Vercel:** import the repo and set the environment variables from `.env.example`. At minimum: `NEXT_PUBLIC_SITE_URL`, `SESSION_SECRET` (32+ random characters), `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL` (the **Transaction pooler** string, port 6543), `ADMIN_EMAILS` (your email) and `CRON_SECRET`.
4. Sign in with your admin email. Admins don't need an invite. You get three invites, a waitlist view and cookieless visit stats under Invites.

> Vercel's Hobby plan is for non-commercial use. If members use Sitewell for paid client work, use Vercel Pro or Cloudflare (below).

### Optional keys

| Key | Turns on |
|---|---|
| `GOOGLE_PLACES_API_KEY` | Google Places (New) text and nearby search. Only place IDs are kept indefinitely; other fields expire after 30 days (daily cron). |
| `APPLE_TEAM_ID`, `APPLE_MAPS_KEY_ID`, `APPLE_MAPS_PRIVATE_KEY` | Apple Maps Server API search. Apple doesn't return websites, so these results are cross-matched with other sources. |
| `AZURE_MAPS_KEY` | Azure Maps POI search. This replaces Bing Maps for Enterprise, which is retired for free accounts. |
| `PAGESPEED_API_KEY` | Google PageSpeed data plus a real screenshot of the current site for the slider. |
| `OSM_CONTACT_EMAIL` | Contact address in the User-Agent, as OpenStreetMap's usage policy asks. |
| `INDEXNOW_KEY` | Fixed IndexNow key. If unset, one is derived from `SESSION_SECRET`. |

### Cloudflare instead of Vercel

Deploy with [OpenNext for Cloudflare](https://opennext.js.org/cloudflare) and enable `nodejs_compat`. Supabase is required there, because PGlite demo mode is Node-only. The TLS-expiry check needs Node sockets; on Workers it's skipped and the rest of the audit runs. Schedule `GET /api/cron` with a Cron Trigger and the `Authorization: Bearer CRON_SECRET` header.

## SEO and indexing

- `sitemap.xml`, `robots.txt`, canonical URLs, Open Graph and Twitter cards, and schema.org (`Organization`, `WebSite`, `SoftwareApplication`, plus `LocalBusiness` on approved previews).
- A preview is indexable only after you tick **"The business approved this preview"**. Before that it's `noindex`, so a preview never outranks a business's real site without its OK. Reports, unsubscribe pages and the app are always `noindex`.
- **Google Search Console:** add a Domain property, verify with the DNS TXT record, then submit `https://YOUR_DOMAIN/sitemap.xml`.
- **Bing Webmaster Tools:** import the site from Search Console, or verify with DNS, then submit the sitemap. IndexNow is built in. The key is served at `/api/indexnow`, approved previews and proofs are pinged automatically, and `POST /api/indexnow` with the cron secret resubmits everything.

## Email deliverability (for members)

Members send from their own address. Before sending, set up SPF, DKIM and DMARC on that domain. See [docs/DELIVERABILITY.md](docs/DELIVERABILITY.md).

## Quality gates

- `npm test` runs the row-level-security tests (members can't read each other's data, can't grant themselves admin, and Fair-Pitch Lock holds) and the passive audit engine against local fixture sites, including private-network refusal.
- `npm run build` runs a WCAG AA contrast check on every gold and violet token pair, builds the app, then fails if the landing page's initial JavaScript exceeds **200 KB gzipped** (currently about 188 KB). The three.js scene loads afterwards, on idle.
- Measured LCP on the landing page is **0.74 s** on throttled 4G (1.6 Mbps, 150 ms RTT, 4x CPU slowdown).

## Backups

`.github/workflows/backup.yml` makes a nightly `pg_dump`, encrypts it with AES-256 (gpg) and keeps it as a 30-day artifact. Set `DATABASE_URL_DIRECT` and `BACKUP_PASSPHRASE` as repository secrets. To restore, run `BACKUP_PASSPHRASE=... ./scripts/restore.sh FILE.dump.gpg TARGET_URL`.

## Project layout

```
app/                 routes: landing, app (member), r/ report, d/ preview, p/ proof, u/ unsubscribe, api/
components/          ui (tokens, glass sheet), landing (3D scene), app (workspace, walk-in), demo (preview, slider, video)
lib/audit/           passive audit engine, SSRF-safe fetcher, translated findings catalog
lib/discovery/       OpenStreetMap, Google Places, Apple Maps, Azure Maps
lib/db/              one SQL layer: PGlite locally, Supabase Postgres in production, RLS in both
supabase/migrations/ schema, policies, Fair-Pitch functions
scripts/             contrast gate, JS budget gate, restore
tests/               RLS and audit tests, fixture sites
```

## Security

See [SECURITY.md](SECURITY.md) for the checklist and how to report a vulnerability.

## License

Add the license you want (MIT is a common choice for open tools).

## License

Licensed under the Apache License 2.0. See [LICENSE](LICENSE).
