import { Legal } from "@/components/landing/Legal";

export const metadata = { title: "Terms", alternates: { canonical: "/terms" } };

export default function Terms() {
  return (
    <Legal title="Terms" updated="November 30, 2026">
      <section><h2>Free, invite-only</h2>
        <p>Sitewell is free for invited members. There is no fee to join, no commission and no middleman. You own every client relationship, set your own prices and bill clients directly.</p>
      </section>
      <section><h2>Scanning</h2>
        <p>Scans are passive: they read what any visitor's browser receives. You agree not to use Sitewell to probe, attack, overload or test the security of any website, and not to try to work around our limits.</p>
      </section>
      <section><h2>Outreach</h2>
        <p>You send every message yourself, from your own email, and you're responsible for following the anti-spam laws where you and the business are. Read our <a href="/outreach-rules">outreach rules</a>. Respect every unsubscribe and network opt-out; Sitewell enforces them and so must you.</p>
      </section>
      <section><h2>Previews</h2>
        <p>Previews are clearly labelled as previews made by you, not the business's official site. Use only photos you took or have rights to, and mark stock photos as stock. No AI-generated images. A business can take its preview down at any time with one tap, and previews expire on the date you set.</p>
      </section>
      <section><h2>Fair-Pitch Lock</h2>
        <p>When you make a report, that business is yours to contact for 30 days. Other members can't pitch it during that time. Archiving a lead releases it.</p>
      </section>
      <section><h2>Invites</h2>
        <p>Each member gets three invites. Invite people whose work you'd vouch for. We may remove members who spam, mislead businesses or abuse the service.</p>
      </section>
      <section><h2>No warranty</h2>
        <p>Sitewell is provided as is. Scan results are a helpful snapshot, not a guarantee of a site's security or performance.</p>
      </section>
    </Legal>
  );
}
