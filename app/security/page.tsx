import { Legal } from "@/components/landing/Legal";

export const metadata = { title: "How scans work", alternates: { canonical: "/security" } };

export default function Security() {
  return (
    <Legal title="How scans work" updated="November 30, 2026">
      <section><h2>Passive only</h2>
        <p>A Sitewell scan reads what any visitor's browser receives. We request the homepage, its response headers, the TLS certificate it presents, robots.txt, sitemap.xml, one stylesheet, and up to a dozen of the site's own links to see if they load. Optionally we ask Google's PageSpeed Insights API for speed and accessibility data.</p>
      </section>
      <section><h2>What we never do</h2>
        <ul>
          <li>No port scans, no login attempts, no form submissions, no exploit tests.</li>
          <li>No requests to private networks. Every address is checked before we connect, including after redirects.</li>
          <li>No more than a handful of requests per scan, with timeouts, and rate limits per member and per visitor.</li>
        </ul>
      </section>
      <section><h2>Our user agent</h2>
        <p>Scans identify themselves as <code>SitewellAudit/1.0</code>. If you run a site and want us to stop scanning it, use the <a href="/opt-out">opt-out page</a>.</p>
      </section>
      <section><h2>Reporting a vulnerability in Sitewell</h2>
        <p>Email the security contact listed in our <code>SECURITY.md</code> on GitHub. Please don't test against other members' data.</p>
      </section>
    </Legal>
  );
}
