import { Legal } from "@/components/landing/Legal";

export const metadata = { title: "Privacy", alternates: { canonical: "/privacy" } };

export default function Privacy() {
  return (
    <Legal title="Privacy" updated="November 30, 2026">
      <section><h2>The short version</h2>
        <ul>
          <li>We never ask for, collect or store phone numbers. Not yours, not your leads'.</li>
          <li>No advertising trackers, no third-party analytics, no cookies used for tracking.</li>
          <li>You can export everything we hold about you, or delete your account, from Settings at any time.</li>
        </ul>
      </section>
      <section><h2>What we keep about members</h2>
        <p>Your email (or the private relay address Apple gives us if you use Hide My Email), the name, studio name, brand colour, logo, booking link and postal address you choose to add, your language and region, and your passkey public keys. Passkeys never leave your device; we only store the public half.</p>
      </section>
      <section><h2>What we keep about businesses</h2>
        <p>Public business information from official map APIs (name, category, address, website, map link), the results of passive scans of their public website, and replies they choose to send through a report or preview page. Google-sourced details are refreshed or removed on the schedule Google's terms require. We don't store business phone numbers.</p>
      </section>
      <section><h2>Analytics</h2>
        <p>We count page views on public pages without cookies. Each visit is grouped with a salted hash that changes every day, so we can't recognise you tomorrow, and we never store IP addresses. If your browser sends Do Not Track or Global Privacy Control, we don't count you at all.</p>
      </section>
      <section><h2>Cookies</h2>
        <p>Only functional ones: your sign-in session, your language and theme, and short-lived security cookies during sign-in.</p>
      </section>
      <section><h2>Where data lives</h2>
        <p>In a Postgres database run by Supabase, with row-level security so each member can only reach their own records. Backups are encrypted.</p>
      </section>
      <section><h2>Your rights</h2>
        <p>Under GDPR, UK GDPR, PIPEDA, CCPA and similar laws you can access, correct, export and delete your data. Use Settings, or write to the contact address on this site. Businesses can stop all outreach from our members on the <a href="/opt-out">opt-out page</a>.</p>
      </section>
    </Legal>
  );
}
