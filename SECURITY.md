# Security

## Reporting

Email security@YOUR_DOMAIN (replace before launch). Please don't test against other members' data or run load tests against production.

## What's built in

**Data access**
- Row-level security on every table. Member queries run as Postgres role `authenticated` with `request.jwt.claims` set, so `auth.uid()` scoping is enforced by the database, not by app code. This is tested in `tests/rls.test.ts`.
- Public pages (reports, previews, proofs) read one row by an unguessable slug through narrow server queries. Nothing public lists or searches.
- A trigger stops members from changing `is_admin`. Admin status comes only from `ADMIN_EMAILS`.
- Fair-Pitch functions are `security definer` and only answer "is this locked, and until when". They never say by whom.

**Auth**
- No passwords. Supabase Auth handles email OTP, Google and Apple. Passkeys use WebAuthn via SimpleWebAuthn; only public keys and counters are stored.
- Passkey challenges are kept in short-lived signed, httpOnly, SameSite=strict cookies.
- Invite codes are single-use. New accounts without an invite go to the waitlist, and their OAuth account is deleted.
- No phone numbers anywhere: phone auth is off and there's no phone column. Phone-like strings are stripped from inbound messages and rejected in profile fields.

**Scanning (outbound requests)**
- GET and HEAD only, ports 80 and 443 only, and no credentials in URLs.
- DNS answers are checked at connect time (undici `lookup`), so private, loopback, link-local, CGNAT, metadata and IPv4-mapped IPv6 ranges are refused, including after redirects and DNS rebinding.
- Each scan has a body size cap, per-request and total timeouts, and a cap on links checked.
- Rate limits: 5 public scans per visitor per hour plus a global cap, and 60 member checks per hour.

**Web**
- CSP (no `unsafe-eval` in production; `frame-ancestors 'self'`, `object-src 'none'`), HSTS, nosniff, Referrer-Policy, Permissions-Policy and COOP.
- Same-origin checks on public POST endpoints. A honeypot field is on reply forms.
- Uploads are re-encoded on the device, then checked by magic bytes and size, and served with `content-security-policy: default-src 'none'`.
- Errors shown to users come only from an allow-listed `UserError` class. Everything else is logged and shown as a generic message.

**Privacy and logs**
- Structured JSON logs redact secrets, emails, IPs, names, codes and message bodies by key and pattern.
- Analytics are cookieless. They use a daily-rotating salted hash, store no IPs and honour DNT and GPC.
- Account export and deletion (cascading) are in Settings.

## Launch checklist

- [ ] `SESSION_SECRET` is 32+ random characters (`openssl rand -base64 48`) and differs from staging.
- [ ] `AUDIT_ALLOW_PRIVATE` is **unset** in production. It's also ignored when `NODE_ENV=production`.
- [ ] Supabase: phone auth disabled, email OTP template uses `{{ .Token }}`, redirect URLs restricted to your domain.
- [ ] Supabase: the anon key is used only for auth. All data access goes through the server with RLS.
- [ ] `SUPABASE_SERVICE_ROLE_KEY` and `DATABASE_URL` are server-only. They are never `NEXT_PUBLIC_`.
- [ ] `CRON_SECRET` is set, and the cron is scheduled (`vercel.json` or a Cloudflare Cron Trigger).
- [ ] Backup workflow secrets are set, and a test restore has been run into a scratch project.
- [ ] `ADMIN_EMAILS` contains only you.
- [ ] Google Maps Platform: API key restricted to Places API (New) and to your server. Billing alerts are on.
- [ ] The security contact above is replaced.
- [ ] Rotate keys if they were ever pasted into chat, an issue or a commit.
