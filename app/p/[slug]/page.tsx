import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BadgeCheck, ShieldAlert } from "lucide-react";
import { getProof } from "@/lib/public";
import { checkSeal } from "@/lib/proof";
import { fmtDate, t, type UiLang } from "@/lib/i18n";
import { MemberBrand, ViaSitewell } from "@/components/demo/MemberBrand";
import { newsreader } from "@/lib/fonts";
import type { Category } from "@/lib/audit/catalog";

type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await getProof((await params).slug);
  if (!p) return { robots: { index: false } };
  return {
    title: `${p.name}: website score ${p.before_score} to ${p.after_score}`,
    description: `A verified before and after for ${p.name}, by ${p.business_name || p.display_name}.`,
    alternates: { canonical: `/p/${p.slug}` }, robots: p.indexable ? { index: true } : { index: false },
  };
}

export default async function Proof({ params }: P) {
  const p = await getProof((await params).slug);
  if (!p) notFound();
  const L: UiLang = "en";
  const ok = checkSeal(p.seal, p.before_audit_id, p.after_audit_id, p.before_score, p.after_score);
  const cats: Category[] = ["security", "speed", "access", "seo", "health"];
  return (
    <main id="main" className={`${newsreader.variable} mx-auto max-w-2xl px-5 py-10`}>
      <MemberBrand m={p} label="Work by" />
      <h1 className="mt-12 font-serif text-[clamp(2.2rem,8vw,3.4rem)] font-medium leading-tight">{p.name}</h1>
      <p className="mt-2 text-ink-3">{t(L, "proof_title")}</p>
      <div className="mt-10 grid grid-cols-[1fr_auto_1fr] items-end gap-4">
        <div><p className="text-sm text-ink-3">{fmtDate(p.before_at, L)}</p><p className="tabular text-score font-extrabold text-violet">{p.before_score}</p></div>
        <svg aria-hidden viewBox="0 0 40 16" className="mb-8 w-12 text-ink-3 rtl:rotate-180"><path d="M0 8h36m-6-6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
        <div className="text-end"><p className="text-sm text-ink-3">{fmtDate(p.after_at, L)}</p><p className="tabular text-score font-extrabold text-gold">{p.after_score}</p></div>
      </div>
      <table className="mt-10 w-full text-sm">
        <caption className="sr-only">Category scores before and after</caption>
        <tbody className="tabular">
          {cats.map((c) => (
            <tr key={c} className="border-t border-line">
              <th scope="row" className="py-3 text-start font-medium text-ink-2">{t(L, c)}</th>
              <td className="text-end text-ink-3">{p.before_cats?.[c] ?? 0}</td>
              <td className="w-16 text-end font-bold text-gold">{p.after_cats?.[c] ?? 0}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={`mt-8 flex items-start gap-2 rounded-panel border p-4 text-sm ${ok ? "border-ok/40 text-ok" : "border-critical/40 text-critical"}`}>
        {ok ? <BadgeCheck aria-hidden className="size-5 shrink-0" /> : <ShieldAlert aria-hidden className="size-5 shrink-0" />}
        <span>{ok ? t(L, "proof_seal") : t(L, "proof_bad")} <span className="tabular block opacity-70">Seal {p.seal.slice(0, 16)}</span></span>
      </p>
      <p className="mt-4 text-sm text-ink-3">{t(L, "passive_note")}</p>
      <div className="mt-10"><ViaSitewell show={p.show_via_sitewell} text={t(L, "via")} /></div>
    </main>
  );
}
