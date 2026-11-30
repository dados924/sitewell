import "server-only";
import { asUser } from "@/lib/db";
import { env } from "@/lib/env";
import { getLeadQ, assertClaim, assertContactable, event } from "@/lib/leads";
import { UserError } from "@/lib/http";
import { domainOf } from "@/lib/discovery/key";

type Vars = { biz: string; site: string; member: string; studio: string; report: string; demo?: string; booking?: string; address: string; unsub: string; city: string };
const T: Record<string, (v: Vars) => { subject: string; body: string }> = {
  en: (v) => ({
    subject: `A free website check for ${v.biz}`,
    body: `Hi ${v.biz} team,\n\nI'm ${v.member}, a web designer${v.city ? ` working near ${v.city}` : ""}. I ran a free, passive check of ${v.site} and wrote up what I found in plain language:\n\n${v.report}\n${v.demo ? `\nI also made a preview of how your homepage could look:\n${v.demo}\n` : ""}\nThere's no cost and no obligation. If it's useful, reply here and I'll walk you through it${v.booking ? `, or pick a time: ${v.booking}` : ""}.\n\n${v.member}\n${v.studio}\n${v.address}\n\nYou're receiving this because ${v.biz}'s contact details are published for business enquiries. To stop hearing from me: ${v.unsub}`,
  }),
  fr: (v) => ({
    subject: `Un bilan gratuit du site de ${v.biz}`,
    body: `Bonjour l'équipe de ${v.biz},\n\nJe m'appelle ${v.member}, je conçois des sites web${v.city ? ` près de ${v.city}` : ""}. J'ai fait une vérification gratuite et passive de ${v.site} et j'ai résumé mes constats en mots simples :\n\n${v.report}\n${v.demo ? `\nJ'ai aussi préparé un aperçu de votre future page d'accueil :\n${v.demo}\n` : ""}\nC'est gratuit et sans engagement. Si c'est utile, répondez à ce courriel et je vous l'explique${v.booking ? `, ou choisissez un moment : ${v.booking}` : ""}.\n\n${v.member}\n${v.studio}\n${v.address}\n\nVous recevez ce message parce que les coordonnées de ${v.biz} sont publiées pour les demandes d'affaires. Pour ne plus recevoir de messages : ${v.unsub}`,
  }),
  es: (v) => ({
    subject: `Una revisión gratuita del sitio de ${v.biz}`,
    body: `Hola, equipo de ${v.biz}:\n\nSoy ${v.member}, diseñador web${v.city ? ` cerca de ${v.city}` : ""}. Hice una revisión gratuita y pasiva de ${v.site} y resumí lo que encontré en palabras sencillas:\n\n${v.report}\n${v.demo ? `\nTambién preparé una vista previa de cómo podría verse su página de inicio:\n${v.demo}\n` : ""}\nNo tiene costo ni compromiso. Si le sirve, responda este correo y se lo explico${v.booking ? `, o elija una hora: ${v.booking}` : ""}.\n\n${v.member}\n${v.studio}\n${v.address}\n\nRecibe este mensaje porque los datos de contacto de ${v.biz} están publicados para consultas comerciales. Para no recibir más mensajes: ${v.unsub}`,
  }),
  ar: (v) => ({
    subject: `فحص مجاني لموقع ${v.biz}`,
    body: `مرحباً فريق ${v.biz}،\n\nأنا ${v.member}، مصمم مواقع${v.city ? ` بالقرب من ${v.city}` : ""}. أجريت فحصاً مجانياً وسلبياً لموقع ${v.site} ولخّصت ما وجدته بلغة بسيطة:\n\n${v.report}\n${v.demo ? `\nأعددت أيضاً معاينة لشكل صفحتكم الرئيسية:\n${v.demo}\n` : ""}\nلا تكلفة ولا التزام. إن كان مفيداً، ردّوا على هذه الرسالة وسأشرحه لكم${v.booking ? `، أو اختاروا موعداً: ${v.booking}` : ""}.\n\n${v.member}\n${v.studio}\n${v.address}\n\nتصلكم هذه الرسالة لأن بيانات تواصل ${v.biz} منشورة للاستفسارات التجارية. لإيقاف رسائلي: ${v.unsub}`,
  }),
};

export async function draftOutreach(userId: string, leadId: string, toEmail = "") {
  return asUser(userId, async (q) => {
    const lead = await getLeadQ(q, leadId);
    await assertClaim(q, lead);
    await assertContactable(q, lead);
    if (toEmail) {
      const blocked = await q.one("select 1 from opted_out('{}', '{}', $1)", [[toEmail]]);
      if (blocked) throw new UserError("That address asked not to be contacted.");
    }
    const p = await q.one<any>("select * from profiles where id = auth.uid()");
    if (!p.postal_address) throw new UserError("Add your postal address in Settings > Sender identity first. Anti-spam laws require it.");
    const report = await q.one<{ slug: string; language: string }>("select slug, language from reports where lead_id = $1 order by created_at desc limit 1", [leadId]);
    if (!report) throw new UserError("Make the report first.");
    const demo = await q.one<{ slug: string }>("select slug from demos where lead_id = $1 and published_at is not null and expires_at > now()", [leadId]);
    const o = await q.one<{ id: string; unsub_token: string }>("insert into outreach(lead_id, to_email, subject, body, language) values ($1, lower($2), '', '', $3) returning id, unsub_token", [leadId, toEmail, report.language]);
    const v: Vars = {
      biz: lead.name, site: lead.website ? domainOf(lead.website) : "your listing", member: p.display_name || p.email.split("@")[0], studio: p.business_name,
      report: `${env.siteUrl}/r/${report.slug}`, demo: demo ? `${env.siteUrl}/d/${demo.slug}` : undefined, booking: p.booking_url || undefined,
      address: p.postal_address, unsub: `${env.siteUrl}/u/${o!.unsub_token}`, city: lead.city,
    };
    const { subject, body } = (T[report.language] ?? T.en)(v);
    await q.q("update outreach set subject = $1, body = $2 where id = $3", [subject, body, o!.id]);
    return { id: o!.id, subject, body, language: report.language, to: toEmail };
  });
}

export async function markSent(userId: string, leadId: string, outreachId: string) {
  return asUser(userId, async (q) => {
    await q.q("update outreach set sent_at = now() where id = $1 and lead_id = $2", [outreachId, leadId]);
    await event(q, leadId, "sent");
  });
}
