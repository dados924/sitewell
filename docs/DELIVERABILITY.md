# Email deliverability for members

Sitewell never sends outreach for you. You send each message from your own address, so your domain's reputation is what gets it delivered. Set these three DNS records on the domain you send from. They take about ten minutes.

## 1. SPF: who may send for your domain

Add one TXT record at the root (`@`). Include only the services you actually send through:

```
v=spf1 include:_spf.google.com ~all          # Google Workspace
v=spf1 include:spf.protection.outlook.com ~all   # Microsoft 365
v=spf1 include:icloud.com ~all               # iCloud+ custom domain
```

There must be one SPF record per domain. If you use two providers, combine them into one record (`include:a include:b ~all`).

## 2. DKIM: a signature on every message

Turn it on in your mail provider. It gives you a record to publish:

- **Google Workspace:** Admin > Apps > Gmail > Authenticate email > Generate new record. Publish the TXT at `google._domainkey`, then click Start authentication.
- **Microsoft 365:** Defender portal > Email authentication > DKIM. Publish the two CNAMEs (`selector1._domainkey`, `selector2._domainkey`), then enable.
- **iCloud+:** Apple adds DKIM when you set up the custom domain. Publish the CNAME it shows (`sig1._domainkey`).

## 3. DMARC: what receivers do when checks fail

Start in monitoring mode. Add a TXT record at `_dmarc`:

```
v=DMARC1; p=none; rua=mailto:dmarc@yourdomain.com; adkim=s; aspf=s
```

After two to four weeks of clean reports, move to `p=quarantine`, then `p=reject`.

## Check it

Send a message to a Gmail address, open it, and use **Show original**. SPF, DKIM and DMARC should all say `PASS`. You can also use any free SPF/DKIM/DMARC checker.

## Habits that keep you out of spam

- One personal message per business. No sequences, no bulk sends.
- Plain text, one link to their report, and at most one more to their preview. No tracking pixels (Sitewell doesn't add any).
- Keep your real postal address and the unsubscribe link Sitewell adds. CAN-SPAM, CASL and PECR require both, and they also help deliverability.
- Send from a domain that's been in use for a while. New domains should start slowly.
