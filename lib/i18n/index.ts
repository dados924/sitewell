export const LANGS = ["en", "fr", "es", "ar"] as const;
export type UiLang = (typeof LANGS)[number];
export const LANG_NAMES: Record<UiLang, string> = { en: "English", fr: "Français", es: "Español", ar: "العربية" };
export const RTL = new Set(["ar", "he", "fa", "ur"]);
export const dir = (l: string) => (RTL.has(l.slice(0, 2)) ? "rtl" : "ltr");
export const asLang = (l?: string | null): UiLang => (LANGS as readonly string[]).includes((l ?? "").slice(0, 2)) ? ((l ?? "").slice(0, 2) as UiLang) : "en";

const en = {
  home: "Home", discover: "Find", walk: "Walk-in", pipeline: "Pipeline", inbox: "Inbox", invites: "Invites", settings: "Settings",
  found: "Found", reported: "Reported", replied: "Replied", demo_sent: "Demo sent", signed: "Signed", archived: "Archived",
  security: "Security", speed: "Speed & mobile", access: "Accessibility", seo: "Search", health: "Site health",
  critical: "Urgent", high: "Important", medium: "Worth fixing", low: "Small",
  g_healthy: "Healthy", g_solid: "Solid", g_grow: "Room to grow", g_care: "Needs care",
  score: "Score", findings: "What we found", what_it_means: "What it means for your customers", how_we_fix: "How we'd fix it",
  passive_note: "Passive check. We only read what any visitor's browser sees. Nothing was tested or probed.",
  report_for: "Website check for", prepared_by: "Prepared by", checked_on: "Checked", checks_passed: "checks passed",
  download_pdf: "Download PDF", reply: "Reply", book: "Book a time", see_demo: "See your new homepage",
  reply_sent: "Sent. {name} will get back to you.", your_name: "Your name", your_email: "Your email", message: "Message",
  send: "Send", stop_messages: "Stop messages", via: "via Sitewell",
  preview_banner: "Preview made for {business} by {member}. Not the official site.", preview_ends: "Ends {date}",
  remove_preview: "Remove this preview", preview_over: "This preview has ended", preview_over_body: "Ask your web person for a fresh link.",
  before: "Today", after: "Redesign", drag: "Drag to compare",
  unsub_title: "You won't hear from {member} again", unsub_all: "Also stop every Sitewell member from contacting {business}",
  unsub_done: "Done. Your choice is saved.", optout_title: "Stop all Sitewell outreach", optout_body: "Enter your website or business name. Every Sitewell member will stop contacting you.",
  proof_title: "Verified before and after", proof_seal: "Both scans run by Sitewell's servers. Seal checks out.", proof_bad: "Seal does not match.",
  scan: "Scan", scanning: "Scanning", run_audit: "Run check", make_report: "Make report", copy_link: "Copy link", copied: "Copied",
  share: "Share", make_demo: "Make demo", publish: "Publish", unpublish: "Take down", record_video: "Make video",
  draft: "Draft message", open_mail: "Open in Mail", mark_sent: "Mark as sent", next_stage: "Move to next stage", archive: "Archive",
  save_leads: "Save {n} leads", search: "Search", sign_in: "Sign in", sign_out: "Sign out", continue: "Continue",
  send_code: "Email me a code", verify: "Verify", add_passkey: "Add a passkey", use_passkey: "Sign in with a passkey",
  export_data: "Export my data", delete_account: "Delete my account", load_demo: "Load demo data", clear_demo: "Clear demo data",
  approve: "Business approved it", make_proof: "Re-scan and make proof", start_walk: "Start walking", stop_walk: "Stop",
  show_card: "Show card", print_cards: "Print cards",
  never_phone: "We never ask for your number.", demo_badge: "Demo", locked: "Another member is talking to this business until {date}.",
  language: "Language", region: "Region", theme: "Appearance", dark: "Dark", light: "Light", system: "System",
  brand: "Your brand", sender: "Sender identity", passkeys: "Passkeys", privacy: "Your data",
  empty_leads: "No leads yet. Find businesses nearby or by city.", empty_inbox: "Replies and report views land here.",
  nearby: "Nearby", weak_only: "Weak sites only", no_site: "No website", allow_location: "Allow location to see businesses around you.",
};
type Dict = Record<keyof typeof en, string>;

const fr: Dict = {
  home: "Accueil", discover: "Trouver", walk: "Sur place", pipeline: "Suivi", inbox: "Boîte", invites: "Invitations", settings: "Réglages",
  found: "Trouvé", reported: "Rapport envoyé", replied: "A répondu", demo_sent: "Démo envoyée", signed: "Signé", archived: "Archivé",
  security: "Sécurité", speed: "Vitesse et mobile", access: "Accessibilité", seo: "Recherche", health: "État du site",
  critical: "Urgent", high: "Important", medium: "À corriger", low: "Mineur",
  g_healthy: "En forme", g_solid: "Solide", g_grow: "À améliorer", g_care: "À soigner",
  score: "Score", findings: "Ce que nous avons trouvé", what_it_means: "Ce que ça change pour vos clients", how_we_fix: "Comment nous le corrigerions",
  passive_note: "Vérification passive. Nous lisons seulement ce que voit le navigateur d'un visiteur. Rien n'a été testé ni sondé.",
  report_for: "Bilan du site de", prepared_by: "Préparé par", checked_on: "Vérifié le", checks_passed: "vérifications réussies",
  download_pdf: "Télécharger le PDF", reply: "Répondre", book: "Prendre rendez-vous", see_demo: "Voir votre nouvelle page d'accueil",
  reply_sent: "Envoyé. {name} vous répondra.", your_name: "Votre nom", your_email: "Votre courriel", message: "Message",
  send: "Envoyer", stop_messages: "Ne plus recevoir de messages", via: "via Sitewell",
  preview_banner: "Aperçu créé pour {business} par {member}. Ce n'est pas le site officiel.", preview_ends: "Prend fin le {date}",
  remove_preview: "Retirer cet aperçu", preview_over: "Cet aperçu est terminé", preview_over_body: "Demandez un nouveau lien à votre spécialiste web.",
  before: "Aujourd'hui", after: "Nouvelle version", drag: "Glisser pour comparer",
  unsub_title: "{member} ne vous contactera plus", unsub_all: "Empêcher aussi tous les membres Sitewell de contacter {business}",
  unsub_done: "C'est fait. Votre choix est enregistré.", optout_title: "Arrêter toute prospection Sitewell", optout_body: "Indiquez votre site ou le nom de votre entreprise. Aucun membre Sitewell ne vous contactera.",
  proof_title: "Avant et après vérifiés", proof_seal: "Les deux analyses viennent des serveurs Sitewell. Le sceau est valide.", proof_bad: "Le sceau ne correspond pas.",
  scan: "Analyser", scanning: "Analyse", run_audit: "Lancer la vérification", make_report: "Créer le rapport", copy_link: "Copier le lien", copied: "Copié",
  share: "Partager", make_demo: "Créer la démo", publish: "Publier", unpublish: "Retirer", record_video: "Créer la vidéo",
  draft: "Rédiger le message", open_mail: "Ouvrir dans Mail", mark_sent: "Marquer comme envoyé", next_stage: "Étape suivante", archive: "Archiver",
  save_leads: "Enregistrer {n} pistes", search: "Rechercher", sign_in: "Se connecter", sign_out: "Se déconnecter", continue: "Continuer",
  send_code: "M'envoyer un code", verify: "Vérifier", add_passkey: "Ajouter une clé d'accès", use_passkey: "Se connecter avec une clé d'accès",
  export_data: "Exporter mes données", delete_account: "Supprimer mon compte", load_demo: "Charger la démo", clear_demo: "Effacer la démo",
  approve: "L'entreprise a approuvé", make_proof: "Réanalyser et créer la preuve", start_walk: "Commencer", stop_walk: "Arrêter",
  show_card: "Afficher la carte", print_cards: "Imprimer les cartes",
  never_phone: "Nous ne demandons jamais votre numéro.", demo_badge: "Démo", locked: "Un autre membre est en contact avec cette entreprise jusqu'au {date}.",
  language: "Langue", region: "Région", theme: "Apparence", dark: "Sombre", light: "Clair", system: "Système",
  brand: "Votre marque", sender: "Identité de l'expéditeur", passkeys: "Clés d'accès", privacy: "Vos données",
  empty_leads: "Aucune piste. Cherchez des entreprises à proximité ou par ville.", empty_inbox: "Les réponses et consultations arrivent ici.",
  nearby: "À proximité", weak_only: "Sites faibles seulement", no_site: "Pas de site", allow_location: "Autorisez la localisation pour voir les entreprises autour de vous.",
};

const es: Dict = {
  home: "Inicio", discover: "Buscar", walk: "En persona", pipeline: "Seguimiento", inbox: "Bandeja", invites: "Invitaciones", settings: "Ajustes",
  found: "Encontrado", reported: "Informe enviado", replied: "Respondió", demo_sent: "Demo enviada", signed: "Firmado", archived: "Archivado",
  security: "Seguridad", speed: "Velocidad y móvil", access: "Accesibilidad", seo: "Búsqueda", health: "Estado del sitio",
  critical: "Urgente", high: "Importante", medium: "Conviene arreglar", low: "Menor",
  g_healthy: "Saludable", g_solid: "Sólido", g_grow: "Puede mejorar", g_care: "Necesita atención",
  score: "Puntaje", findings: "Lo que encontramos", what_it_means: "Qué significa para sus clientes", how_we_fix: "Cómo lo arreglaríamos",
  passive_note: "Revisión pasiva. Solo leemos lo que ve el navegador de cualquier visitante. No se probó ni se sondeó nada.",
  report_for: "Revisión del sitio de", prepared_by: "Preparado por", checked_on: "Revisado", checks_passed: "revisiones superadas",
  download_pdf: "Descargar PDF", reply: "Responder", book: "Reservar una hora", see_demo: "Ver su nueva página de inicio",
  reply_sent: "Enviado. {name} le responderá.", your_name: "Su nombre", your_email: "Su correo", message: "Mensaje",
  send: "Enviar", stop_messages: "No recibir más mensajes", via: "vía Sitewell",
  preview_banner: "Vista previa hecha para {business} por {member}. No es el sitio oficial.", preview_ends: "Termina el {date}",
  remove_preview: "Quitar esta vista previa", preview_over: "Esta vista previa terminó", preview_over_body: "Pida un enlace nuevo a su persona de confianza en web.",
  before: "Hoy", after: "Rediseño", drag: "Arrastre para comparar",
  unsub_title: "{member} no volverá a escribirle", unsub_all: "Evitar también que cualquier miembro de Sitewell contacte a {business}",
  unsub_done: "Listo. Su elección quedó guardada.", optout_title: "Detener todo contacto de Sitewell", optout_body: "Escriba su sitio o el nombre de su negocio. Ningún miembro de Sitewell le contactará.",
  proof_title: "Antes y después verificados", proof_seal: "Ambos análisis los hicieron los servidores de Sitewell. El sello es válido.", proof_bad: "El sello no coincide.",
  scan: "Analizar", scanning: "Analizando", run_audit: "Ejecutar revisión", make_report: "Crear informe", copy_link: "Copiar enlace", copied: "Copiado",
  share: "Compartir", make_demo: "Crear demo", publish: "Publicar", unpublish: "Retirar", record_video: "Crear video",
  draft: "Redactar mensaje", open_mail: "Abrir en Mail", mark_sent: "Marcar como enviado", next_stage: "Siguiente etapa", archive: "Archivar",
  save_leads: "Guardar {n} contactos", search: "Buscar", sign_in: "Iniciar sesión", sign_out: "Cerrar sesión", continue: "Continuar",
  send_code: "Enviarme un código", verify: "Verificar", add_passkey: "Agregar una llave de acceso", use_passkey: "Entrar con llave de acceso",
  export_data: "Exportar mis datos", delete_account: "Eliminar mi cuenta", load_demo: "Cargar demo", clear_demo: "Borrar demo",
  approve: "El negocio lo aprobó", make_proof: "Reanalizar y crear prueba", start_walk: "Empezar", stop_walk: "Detener",
  show_card: "Mostrar tarjeta", print_cards: "Imprimir tarjetas",
  never_phone: "Nunca pedimos su número.", demo_badge: "Demo", locked: "Otro miembro está en contacto con este negocio hasta el {date}.",
  language: "Idioma", region: "Región", theme: "Apariencia", dark: "Oscuro", light: "Claro", system: "Sistema",
  brand: "Su marca", sender: "Identidad del remitente", passkeys: "Llaves de acceso", privacy: "Sus datos",
  empty_leads: "Aún no hay contactos. Busque negocios cerca o por ciudad.", empty_inbox: "Las respuestas y vistas llegan aquí.",
  nearby: "Cerca", weak_only: "Solo sitios débiles", no_site: "Sin sitio web", allow_location: "Permita la ubicación para ver negocios a su alrededor.",
};

const ar: Dict = {
  home: "الرئيسية", discover: "بحث", walk: "ميدانياً", pipeline: "المتابعة", inbox: "الوارد", invites: "الدعوات", settings: "الإعدادات",
  found: "تم العثور", reported: "أُرسل التقرير", replied: "ردّ", demo_sent: "أُرسل العرض", signed: "تم التعاقد", archived: "مؤرشف",
  security: "الأمان", speed: "السرعة والجوال", access: "سهولة الوصول", seo: "البحث", health: "صحة الموقع",
  critical: "عاجل", high: "مهم", medium: "يستحق الإصلاح", low: "بسيط",
  g_healthy: "سليم", g_solid: "جيد", g_grow: "قابل للتحسين", g_care: "يحتاج عناية",
  score: "النتيجة", findings: "ما وجدناه", what_it_means: "ماذا يعني لعملائك", how_we_fix: "كيف سنصلحه",
  passive_note: "فحص سلبي. نقرأ فقط ما يراه متصفح أي زائر. لم نختبر أو نفحص أي شيء آخر.",
  report_for: "فحص موقع", prepared_by: "إعداد", checked_on: "تاريخ الفحص", checks_passed: "فحوصات ناجحة",
  download_pdf: "تنزيل PDF", reply: "رد", book: "احجز موعداً", see_demo: "شاهد صفحتك الرئيسية الجديدة",
  reply_sent: "تم الإرسال. سيرد عليك {name}.", your_name: "اسمك", your_email: "بريدك الإلكتروني", message: "الرسالة",
  send: "إرسال", stop_messages: "إيقاف الرسائل", via: "عبر Sitewell",
  preview_banner: "معاينة أعدّها {member} لـ {business}. ليس الموقع الرسمي.", preview_ends: "تنتهي في {date}",
  remove_preview: "إزالة هذه المعاينة", preview_over: "انتهت هذه المعاينة", preview_over_body: "اطلب رابطاً جديداً من مصمم موقعك.",
  before: "اليوم", after: "التصميم الجديد", drag: "اسحب للمقارنة",
  unsub_title: "لن يتواصل معك {member} مجدداً", unsub_all: "امنع أيضاً كل أعضاء Sitewell من التواصل مع {business}",
  unsub_done: "تم. حُفظ اختيارك.", optout_title: "إيقاف كل تواصل من Sitewell", optout_body: "أدخل موقعك أو اسم نشاطك. لن يتواصل معك أي عضو في Sitewell.",
  proof_title: "قبل وبعد موثّقان", proof_seal: "أجرت خوادم Sitewell الفحصين. الختم صحيح.", proof_bad: "الختم غير مطابق.",
  scan: "افحص", scanning: "جارٍ الفحص", run_audit: "ابدأ الفحص", make_report: "أنشئ التقرير", copy_link: "انسخ الرابط", copied: "تم النسخ",
  share: "مشاركة", make_demo: "أنشئ العرض", publish: "انشر", unpublish: "أزل", record_video: "أنشئ الفيديو",
  draft: "صغ الرسالة", open_mail: "افتح في البريد", mark_sent: "علّم كمرسل", next_stage: "المرحلة التالية", archive: "أرشفة",
  save_leads: "احفظ {n} عملاء محتملين", search: "بحث", sign_in: "تسجيل الدخول", sign_out: "تسجيل الخروج", continue: "متابعة",
  send_code: "أرسل لي رمزاً", verify: "تحقق", add_passkey: "أضف مفتاح مرور", use_passkey: "ادخل بمفتاح مرور",
  export_data: "صدّر بياناتي", delete_account: "احذف حسابي", load_demo: "حمّل بيانات تجريبية", clear_demo: "امسح البيانات التجريبية",
  approve: "وافق صاحب النشاط", make_proof: "أعد الفحص وأنشئ الإثبات", start_walk: "ابدأ", stop_walk: "إيقاف",
  show_card: "اعرض البطاقة", print_cards: "اطبع البطاقات",
  never_phone: "لا نطلب رقم هاتفك أبداً.", demo_badge: "تجريبي", locked: "عضو آخر يتواصل مع هذا النشاط حتى {date}.",
  language: "اللغة", region: "المنطقة", theme: "المظهر", dark: "داكن", light: "فاتح", system: "النظام",
  brand: "علامتك", sender: "هوية المرسل", passkeys: "مفاتيح المرور", privacy: "بياناتك",
  empty_leads: "لا يوجد عملاء محتملون بعد. ابحث عن أنشطة قريبة أو حسب المدينة.", empty_inbox: "تصل الردود ومشاهدات التقارير هنا.",
  nearby: "قريب", weak_only: "المواقع الضعيفة فقط", no_site: "بلا موقع", allow_location: "اسمح بالموقع لرؤية الأنشطة من حولك.",
};

const DICTS: Record<UiLang, Dict> = { en, fr, es, ar };
export type Key = keyof typeof en;
export function t(lang: string, key: Key, params?: Record<string, string | number>): string {
  const s = DICTS[asLang(lang)][key] ?? en[key];
  return params ? s.replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? "")) : s;
}
export const translator = (lang: string) => (key: Key, params?: Record<string, string | number>) => t(lang, key, params);

export function grade(score: number): Key {
  return score >= 90 ? "g_healthy" : score >= 70 ? "g_solid" : score >= 45 ? "g_grow" : "g_care";
}

export function fmtDate(d: string | Date, lang: string, region = "CA") {
  return new Intl.DateTimeFormat(`${asLang(lang)}-${region}`, { dateStyle: "medium" }).format(new Date(d));
}
export function fmtNum(n: number, lang: string, region = "CA") {
  return new Intl.NumberFormat(`${asLang(lang)}-${region}`).format(n);
}
/** Walking distance in the units people use in that region. */
export function fmtDistance(m: number, lang: string, region = "CA") {
  const imperial = region === "US";
  const unit = imperial ? (m < 300 ? "foot" : "mile") : m < 1000 ? "meter" : "kilometer";
  const v = imperial ? (m < 300 ? m * 3.281 : m / 1609.34) : m < 1000 ? m : m / 1000;
  return new Intl.NumberFormat(`${asLang(lang)}-${region}`, { style: "unit", unit, maximumFractionDigits: v < 10 ? 1 : 0 }).format(Math.round(v * 10) / 10);
}
