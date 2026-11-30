import { Legal } from "@/components/landing/Legal";

export const metadata = { title: "Outreach rules: CAN-SPAM, CASL, GDPR", alternates: { canonical: "/outreach-rules" } };

export default function OutreachRules() {
  return (
    <Legal title="Outreach rules" updated="November 30, 2026">
      <section><h2>What Sitewell does for you</h2>
        <ul>
          <li>Drafts one message at a time. You review and send it from your own email. No bulk sending, no sequences, no automated follow-ups.</li>
          <li>Adds your name, business and postal address to every draft.</li>
          <li>Adds a one-tap unsubscribe link. It works instantly and offers the business a network-wide opt-out.</li>
          <li>Blocks drafts to anyone on your do-not-contact list or the network opt-out list.</li>
          <li>Counts report link opens only. No hidden tracking pixels.</li>
        </ul>
      </section>
      <section><h2>United States: CAN-SPAM</h2>
        <p>Commercial email to businesses is allowed without prior consent, but it must not be misleading, must identify you, include a valid postal address and a working opt-out, and you must honour opt-outs within 10 business days. Sitewell honours them immediately.</p>
      </section>
      <section><h2>Canada: CASL</h2>
        <p>CASL needs consent. Implied consent can apply when a business has conspicuously published its email address, hasn't said it doesn't want messages, and your message is relevant to its business. Keep a note of where you found the address. Every message must identify you, include your mailing address and an unsubscribe mechanism that works within 10 business days.</p>
      </section>
      <section><h2>UK and EU: PECR and GDPR</h2>
        <p>In the UK, emailing a corporate address (like info@ a limited company) is generally allowed under PECR; sole traders and some partnerships are treated like individuals and need consent. Under GDPR you need a legitimate interest, must tell people how you got their details, and must stop when asked. Rules vary across EU countries; some require consent for all B2B email.</p>
      </section>
      <section><h2>Good practice that also works</h2>
        <ul>
          <li>One message, then wait. If there's no reply, let it go.</li>
          <li>Lead with their report, not your pitch. Be kind about what you found.</li>
          <li>Walk in. A card with a QR code handed over in person beats any email.</li>
        </ul>
        <p>This page is a plain-language overview, not legal advice. When in doubt, ask a lawyer where you work.</p>
      </section>
    </Legal>
  );
}
