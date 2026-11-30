// Every finding a report can contain, in plain language, in each built-in report language.
// [title, what it means for your customers, how we'd fix it]. {param} placeholders are filled per site.
export type Category = "security" | "speed" | "access" | "seo" | "health";
export type Severity = "critical" | "high" | "medium" | "low";
export type Lang = "en" | "fr" | "es" | "ar";
export const REPORT_LANGS: Lang[] = ["en", "fr", "es", "ar"];
type T = [string, string, string];
interface Def { cat: Category; sev: Severity; t: Record<Lang, T> }

export const CATALOG: Record<string, Def> = {
  site_down: { cat: "health", sev: "critical", t: {
    en: ["The site isn't loading", "Visitors see an error instead of your business (code {status}).", "Find why the server fails and get the homepage loading again."],
    fr: ["Le site ne s'affiche pas", "Les visiteurs voient une erreur au lieu de votre entreprise (code {status}).", "Trouver la cause de la panne et remettre la page d'accueil en ligne."],
    es: ["El sitio no carga", "Los visitantes ven un error en lugar de su negocio (código {status}).", "Encontrar la causa del fallo y volver a poner la página en línea."],
    ar: ["الموقع لا يعمل", "يرى الزوار رسالة خطأ بدلاً من نشاطك التجاري (الرمز {status}).", "نحدد سبب العطل ونعيد تشغيل الصفحة الرئيسية."] } },
  no_website: { cat: "health", sev: "critical", t: {
    en: ["No website found", "People searching for you only find a map pin, with no menu, prices or hours they can trust.", "Build a fast, simple site with the basics customers look for."],
    fr: ["Aucun site web trouvé", "On ne trouve qu'une épingle sur la carte, sans menu, prix ni horaires fiables.", "Créer un site simple et rapide avec l'essentiel que cherchent vos clients."],
    es: ["No se encontró sitio web", "Quien le busca solo ve un punto en el mapa, sin menú, precios ni horarios confiables.", "Crear un sitio simple y rápido con lo básico que buscan sus clientes."],
    ar: ["لا يوجد موقع إلكتروني", "من يبحث عنك يجد علامة على الخريطة فقط، دون قائمة أو أسعار أو مواعيد موثوقة.", "ننشئ موقعاً بسيطاً وسريعاً يضم ما يبحث عنه عملاؤك."] } },
  no_https: { cat: "security", sev: "critical", t: {
    en: ["The site isn't secure", "Browsers show a 'Not secure' warning, and many people leave before the page loads.", "Install a free HTTPS certificate and send every visitor to the secure version."],
    fr: ["Le site n'est pas sécurisé", "Les navigateurs affichent « Non sécurisé » et beaucoup partent avant le chargement.", "Installer un certificat HTTPS gratuit et rediriger tout le monde vers la version sécurisée."],
    es: ["El sitio no es seguro", "Los navegadores muestran «No seguro» y muchos se van antes de que cargue.", "Instalar un certificado HTTPS gratuito y enviar a todos a la versión segura."],
    ar: ["الموقع غير آمن", "تعرض المتصفحات تحذير «غير آمن»، ويغادر كثيرون قبل تحميل الصفحة.", "نثبّت شهادة HTTPS مجانية ونوجّه جميع الزوار إلى النسخة الآمنة."] } },
  http_no_redirect: { cat: "security", sev: "high", t: {
    en: ["The insecure version still opens", "Old links and typed addresses can land on the 'Not secure' version.", "Redirect every http:// address to https:// automatically."],
    fr: ["La version non sécurisée s'ouvre encore", "Les anciens liens peuvent mener à la version « Non sécurisé ».", "Rediriger automatiquement chaque adresse http:// vers https://."],
    es: ["La versión insegura todavía abre", "Los enlaces antiguos pueden llevar a la versión «No seguro».", "Redirigir automáticamente cada dirección http:// a https://."],
    ar: ["النسخة غير الآمنة ما زالت تفتح", "قد تقود الروابط القديمة إلى النسخة «غير الآمنة».", "نحوّل كل عنوان http:// تلقائياً إلى https://."] } },
  cert_expired: { cat: "security", sev: "critical", t: {
    en: ["The security certificate has expired", "Browsers block the site with a full-page warning.", "Renew the certificate and turn on automatic renewal."],
    fr: ["Le certificat de sécurité a expiré", "Les navigateurs bloquent le site avec un avertissement plein écran.", "Renouveler le certificat et activer le renouvellement automatique."],
    es: ["El certificado de seguridad venció", "Los navegadores bloquean el sitio con una advertencia a pantalla completa.", "Renovar el certificado y activar la renovación automática."],
    ar: ["انتهت صلاحية شهادة الأمان", "تحجب المتصفحات الموقع بتحذير يملأ الشاشة.", "نجدد الشهادة ونفعّل التجديد التلقائي."] } },
  cert_expiring: { cat: "security", sev: "medium", t: {
    en: ["Certificate expires in {days} days", "If it lapses, browsers will block the site.", "Turn on automatic renewal so this never becomes an outage."],
    fr: ["Le certificat expire dans {days} jours", "S'il expire, les navigateurs bloqueront le site.", "Activer le renouvellement automatique pour éviter toute coupure."],
    es: ["El certificado vence en {days} días", "Si vence, los navegadores bloquearán el sitio.", "Activar la renovación automática para evitar cortes."],
    ar: ["تنتهي الشهادة خلال {days} يوماً", "إذا انتهت، ستحجب المتصفحات الموقع.", "نفعّل التجديد التلقائي حتى لا يتوقف الموقع."] } },
  cert_invalid: { cat: "security", sev: "high", t: {
    en: ["The certificate doesn't match", "Some browsers warn that the connection isn't private.", "Issue a certificate that covers this exact address."],
    fr: ["Le certificat ne correspond pas", "Certains navigateurs signalent une connexion non privée.", "Émettre un certificat qui couvre cette adresse exacte."],
    es: ["El certificado no coincide", "Algunos navegadores avisan que la conexión no es privada.", "Emitir un certificado que cubra esta dirección exacta."],
    ar: ["الشهادة غير مطابقة", "تحذّر بعض المتصفحات من أن الاتصال ليس خاصاً.", "نصدر شهادة تغطي هذا العنوان بالضبط."] } },
  mixed_content: { cat: "security", sev: "high", t: {
    en: ["{count} items load insecurely", "Images or scripts arrive over plain http, which can break the padlock or the page.", "Serve every image, script and font over https."],
    fr: ["{count} éléments se chargent sans sécurité", "Des images ou scripts passent par http, ce qui peut casser le cadenas ou la page.", "Servir chaque image, script et police en https."],
    es: ["{count} elementos cargan sin seguridad", "Imágenes o scripts llegan por http, lo que puede romper el candado o la página.", "Servir cada imagen, script y fuente por https."],
    ar: ["{count} عناصر تُحمَّل بشكل غير آمن", "صور أو نصوص برمجية تصل عبر http، ما قد يكسر القفل أو الصفحة.", "نقدّم كل الصور والنصوص البرمجية والخطوط عبر https."] } },
  missing_headers: { cat: "security", sev: "low", t: {
    en: ["Browser protections are off", "Missing: {list}. These settings help stop look-alike pages and injected scripts.", "Add the standard security headers on the server. It takes minutes."],
    fr: ["Protections du navigateur désactivées", "Manquant : {list}. Ces réglages aident à bloquer les fausses pages et les scripts injectés.", "Ajouter les en-têtes de sécurité standard sur le serveur. Quelques minutes suffisent."],
    es: ["Protecciones del navegador desactivadas", "Faltan: {list}. Ayudan a frenar páginas falsas y scripts inyectados.", "Agregar los encabezados de seguridad estándar en el servidor. Toma minutos."],
    ar: ["حمايات المتصفح غير مفعّلة", "مفقود: {list}. تساعد هذه الإعدادات في منع الصفحات المزيفة والنصوص المحقونة.", "نضيف ترويسات الأمان القياسية على الخادم في دقائق."] } },
  version_exposed: { cat: "security", sev: "medium", t: {
    en: ["Software versions are visible", "The server announces '{value}', which tells attackers what to look for.", "Hide version numbers in server responses."],
    fr: ["Les versions logicielles sont visibles", "Le serveur annonce « {value} », ce qui guide les attaquants.", "Masquer les numéros de version dans les réponses du serveur."],
    es: ["Las versiones del software son visibles", "El servidor anuncia «{value}», lo que orienta a los atacantes.", "Ocultar los números de versión en las respuestas del servidor."],
    ar: ["إصدارات البرامج ظاهرة", "يُعلن الخادم «{value}»، ما يدلّ المهاجمين على ما يبحثون عنه.", "نخفي أرقام الإصدارات في ردود الخادم."] } },
  outdated_software: { cat: "health", sev: "high", t: {
    en: ["{name} {version} is out of date", "Older versions stop getting security fixes and are a common way sites get hacked.", "Update to a supported version and keep updates on."],
    fr: ["{name} {version} n'est plus à jour", "Les anciennes versions ne reçoivent plus de correctifs et sont une cause fréquente de piratage.", "Passer à une version prise en charge et garder les mises à jour actives."],
    es: ["{name} {version} está desactualizado", "Las versiones antiguas ya no reciben parches y son una vía común de hackeo.", "Actualizar a una versión con soporte y mantener las actualizaciones."],
    ar: ["{name} {version} قديم", "الإصدارات القديمة لا تتلقى إصلاحات أمنية وهي طريق شائع لاختراق المواقع.", "نحدّث إلى إصدار مدعوم ونبقي التحديثات مفعّلة."] } },
  broken_links: { cat: "health", sev: "medium", t: {
    en: ["{count} links lead nowhere", "Customers tap and hit a dead end, often on menu, booking or contact pages.", "Fix or remove each broken link."],
    fr: ["{count} liens ne mènent nulle part", "Les clients tombent sur une impasse, souvent au menu, à la réservation ou au contact.", "Corriger ou retirer chaque lien brisé."],
    es: ["{count} enlaces no llevan a nada", "Los clientes llegan a un callejón sin salida, a menudo en menú, reservas o contacto.", "Arreglar o quitar cada enlace roto."],
    ar: ["{count} روابط لا تؤدي إلى أي صفحة", "ينقر العملاء فيصلون إلى طريق مسدود، غالباً في القائمة أو الحجز أو التواصل.", "نصلح كل رابط معطل أو نزيله."] } },
  slow_server: { cat: "speed", sev: "medium", t: {
    en: ["The server is slow to answer", "It took {seconds}s before anything arrived. On a phone, many visitors give up.", "Add caching or move to faster hosting."],
    fr: ["Le serveur répond lentement", "Il a fallu {seconds} s avant la première réponse. Sur mobile, beaucoup abandonnent.", "Ajouter de la mise en cache ou passer à un hébergement plus rapide."],
    es: ["El servidor tarda en responder", "Pasaron {seconds} s antes de recibir algo. En el móvil, muchos se rinden.", "Agregar caché o pasar a un hosting más rápido."],
    ar: ["الخادم بطيء في الاستجابة", "استغرق الأمر {seconds} ثانية قبل وصول أي شيء. على الهاتف يستسلم كثيرون.", "نضيف التخزين المؤقت أو ننتقل إلى استضافة أسرع."] } },
  slow_lcp: { cat: "speed", sev: "high", t: {
    en: ["Main content appears after {seconds}s", "On a typical phone, the page looks empty for too long.", "Compress images and load the main photo first."],
    fr: ["Le contenu principal apparaît après {seconds} s", "Sur un téléphone ordinaire, la page reste vide trop longtemps.", "Compresser les images et charger d'abord la photo principale."],
    es: ["El contenido principal aparece tras {seconds} s", "En un teléfono común, la página se ve vacía demasiado tiempo.", "Comprimir imágenes y cargar primero la foto principal."],
    ar: ["يظهر المحتوى الرئيسي بعد {seconds} ثانية", "على هاتف عادي، تبدو الصفحة فارغة لوقت طويل.", "نضغط الصور ونحمّل الصورة الرئيسية أولاً."] } },
  poor_performance: { cat: "speed", sev: "medium", t: {
    en: ["Google rates mobile speed {score}/100", "Slow pages rank lower and lose visitors.", "Trim heavy scripts and images until the score is green."],
    fr: ["Google note la vitesse mobile {score}/100", "Les pages lentes sont moins bien classées et perdent des visiteurs.", "Alléger scripts et images jusqu'à un score vert."],
    es: ["Google califica la velocidad móvil con {score}/100", "Las páginas lentas posicionan peor y pierden visitas.", "Aligerar scripts e imágenes hasta lograr un puntaje verde."],
    ar: ["تقيّم Google سرعة الجوال بـ {score}/100", "الصفحات البطيئة تتراجع في الترتيب وتخسر الزوار.", "نخفف النصوص البرمجية والصور حتى تصبح النتيجة خضراء."] } },
  layout_shift: { cat: "speed", sev: "medium", t: {
    en: ["The page jumps while loading", "Buttons move as things load, so people tap the wrong thing.", "Reserve space for images, ads and fonts."],
    fr: ["La page saute pendant le chargement", "Les boutons bougent et les gens appuient au mauvais endroit.", "Réserver l'espace des images, publicités et polices."],
    es: ["La página salta al cargar", "Los botones se mueven y la gente toca lo que no quería.", "Reservar espacio para imágenes, anuncios y fuentes."],
    ar: ["تقفز الصفحة أثناء التحميل", "تتحرك الأزرار فينقر الناس على الشيء الخطأ.", "نحجز مساحة للصور والإعلانات والخطوط."] } },
  no_viewport: { cat: "speed", sev: "critical", t: {
    en: ["Not set up for phones", "On a phone the page shows tiny desktop text people have to pinch to read.", "Make the layout responsive so it fits any screen."],
    fr: ["Pas adapté aux téléphones", "Sur mobile, la page affiche un texte minuscule qu'il faut agrandir.", "Rendre la mise en page adaptée à tous les écrans."],
    es: ["No está hecho para teléfonos", "En el móvil se ve texto diminuto que hay que ampliar.", "Hacer el diseño adaptable a cualquier pantalla."],
    ar: ["غير مهيأ للهواتف", "على الهاتف تظهر نصوص صغيرة جداً يجب تكبيرها لقراءتها.", "نجعل التصميم متجاوباً مع أي شاشة."] } },
  heavy_scripts: { cat: "speed", sev: "low", t: {
    en: ["{count} scripts load on the homepage", "Each one adds wait time, especially on mobile data.", "Remove unused plugins and trackers."],
    fr: ["{count} scripts se chargent sur l'accueil", "Chacun ajoute de l'attente, surtout en données mobiles.", "Retirer les extensions et traceurs inutilisés."],
    es: ["{count} scripts cargan en la portada", "Cada uno suma espera, sobre todo con datos móviles.", "Quitar plugins y rastreadores que no se usan."],
    ar: ["يُحمَّل {count} نصاً برمجياً في الصفحة الرئيسية", "كل واحد يزيد وقت الانتظار، خاصة على بيانات الجوال.", "نزيل الإضافات والمتتبعات غير المستخدمة."] } },
  zoom_disabled: { cat: "access", sev: "medium", t: {
    en: ["Zoom is turned off", "People with low vision can't enlarge text on their phone.", "Allow pinch-to-zoom."],
    fr: ["Le zoom est désactivé", "Les personnes malvoyantes ne peuvent pas agrandir le texte.", "Autoriser le zoom à deux doigts."],
    es: ["El zoom está desactivado", "Las personas con baja visión no pueden ampliar el texto.", "Permitir el zoom con los dedos."],
    ar: ["التكبير معطّل", "لا يستطيع ضعاف البصر تكبير النص على هواتفهم.", "نسمح بالتكبير بإصبعين."] } },
  missing_alt: { cat: "access", sev: "medium", t: {
    en: ["{count} images have no description", "Screen readers announce them as 'image', so blind customers miss what they show.", "Add short alt text to each image."],
    fr: ["{count} images sans description", "Les lecteurs d'écran disent « image » et les clients aveugles manquent l'information.", "Ajouter un court texte alternatif à chaque image."],
    es: ["{count} imágenes sin descripción", "Los lectores de pantalla dicen «imagen» y los clientes ciegos pierden la información.", "Agregar un texto alternativo breve a cada imagen."],
    ar: ["{count} صور بلا وصف", "تقرأها برامج قراءة الشاشة كـ«صورة» فيفوت العملاء المكفوفين محتواها.", "نضيف نصاً بديلاً قصيراً لكل صورة."] } },
  unlabeled_fields: { cat: "access", sev: "medium", t: {
    en: ["{count} form fields have no label", "Some customers can't tell what to type, so they abandon the form.", "Give every field a visible label."],
    fr: ["{count} champs sans étiquette", "Certains clients ne savent pas quoi saisir et abandonnent.", "Donner une étiquette visible à chaque champ."],
    es: ["{count} campos sin etiqueta", "Algunos clientes no saben qué escribir y abandonan.", "Dar a cada campo una etiqueta visible."],
    ar: ["{count} حقول بلا تسمية", "لا يعرف بعض العملاء ماذا يكتبون فيتركون النموذج.", "نضع تسمية واضحة لكل حقل."] } },
  empty_links: { cat: "access", sev: "low", t: {
    en: ["{count} buttons or links have no name", "Assistive tech reads them as 'link' with no clue where they go.", "Add text or an accessible name to each."],
    fr: ["{count} boutons ou liens sans nom", "Les aides techniques lisent « lien » sans indiquer la destination.", "Ajouter un texte ou un nom accessible à chacun."],
    es: ["{count} botones o enlaces sin nombre", "La tecnología de asistencia lee «enlace» sin decir a dónde va.", "Agregar texto o un nombre accesible a cada uno."],
    ar: ["{count} أزرار أو روابط بلا اسم", "تقرؤها التقنيات المساعدة كـ«رابط» دون توضيح وجهته.", "نضيف نصاً أو اسماً واضحاً لكل منها."] } },
  no_lang: { cat: "access", sev: "low", t: {
    en: ["Page language isn't set", "Screen readers may read the page in the wrong accent.", "Declare the page language in the HTML."],
    fr: ["La langue de la page n'est pas définie", "Les lecteurs d'écran risquent de lire avec le mauvais accent.", "Déclarer la langue de la page dans le HTML."],
    es: ["El idioma de la página no está definido", "Los lectores de pantalla pueden leer con el acento equivocado.", "Declarar el idioma de la página en el HTML."],
    ar: ["لغة الصفحة غير محددة", "قد تقرأ برامج قراءة الشاشة الصفحة بلغة خاطئة.", "نحدد لغة الصفحة في كود HTML."] } },
  low_accessibility: { cat: "access", sev: "medium", t: {
    en: ["Accessibility checks score {score}/100", "Some customers with disabilities will struggle to use the site.", "Fix contrast, labels and focus order to WCAG AA."],
    fr: ["Accessibilité notée {score}/100", "Certains clients en situation de handicap auront du mal à utiliser le site.", "Corriger contrastes, étiquettes et ordre de focus selon WCAG AA."],
    es: ["Accesibilidad con {score}/100", "Algunos clientes con discapacidad tendrán dificultades.", "Corregir contraste, etiquetas y orden de foco según WCAG AA."],
    ar: ["نتيجة سهولة الوصول {score}/100", "سيجد بعض العملاء ذوي الإعاقة صعوبة في استخدام الموقع.", "نصلح التباين والتسميات وترتيب التركيز وفق WCAG AA."] } },
  no_title: { cat: "seo", sev: "high", t: {
    en: ["The page has no title", "Google and browser tabs show a blank or generic name.", "Write a clear title with your name, what you do and where."],
    fr: ["La page n'a pas de titre", "Google et les onglets affichent un nom vide ou générique.", "Écrire un titre clair : votre nom, votre métier, votre ville."],
    es: ["La página no tiene título", "Google y las pestañas muestran un nombre vacío o genérico.", "Escribir un título claro con su nombre, qué hace y dónde."],
    ar: ["الصفحة بلا عنوان", "تعرض Google وعلامات التبويب اسماً فارغاً أو عاماً.", "نكتب عنواناً واضحاً باسمك ونشاطك ومدينتك."] } },
  no_description: { cat: "seo", sev: "medium", t: {
    en: ["No search description", "Google guesses a snippet, often a random line from the page.", "Write a one-sentence description that makes people click."],
    fr: ["Pas de description pour la recherche", "Google devine un extrait, souvent une ligne au hasard.", "Écrire une description d'une phrase qui donne envie de cliquer."],
    es: ["Sin descripción para buscadores", "Google adivina un fragmento, a menudo una línea al azar.", "Escribir una descripción de una frase que invite a hacer clic."],
    ar: ["لا يوجد وصف لمحركات البحث", "تخمّن Google مقتطفاً، غالباً سطراً عشوائياً.", "نكتب وصفاً من جملة واحدة يشجع على النقر."] } },
  no_h1: { cat: "seo", sev: "medium", t: {
    en: ["No main heading", "Search engines and screen readers can't tell what the page is about.", "Add one clear headline at the top."],
    fr: ["Pas de titre principal", "Moteurs et lecteurs d'écran ne savent pas de quoi parle la page.", "Ajouter un titre principal clair en haut."],
    es: ["Sin encabezado principal", "Buscadores y lectores de pantalla no saben de qué trata la página.", "Agregar un titular claro arriba."],
    ar: ["لا يوجد عنوان رئيسي", "لا تعرف محركات البحث وبرامج القراءة موضوع الصفحة.", "نضيف عنواناً رئيسياً واضحاً في الأعلى."] } },
  noindex: { cat: "seo", sev: "high", t: {
    en: ["Hidden from Google", "The page tells search engines not to list it.", "Remove the noindex setting."],
    fr: ["Caché de Google", "La page demande aux moteurs de ne pas l'afficher.", "Retirer le réglage noindex."],
    es: ["Oculto para Google", "La página pide a los buscadores no mostrarla.", "Quitar la configuración noindex."],
    ar: ["مخفي عن Google", "تطلب الصفحة من محركات البحث عدم إدراجها.", "نزيل إعداد noindex."] } },
  no_local_schema: { cat: "seo", sev: "low", t: {
    en: ["Google lacks your business details", "Hours, address and category aren't marked up, so rich results are less likely.", "Add LocalBusiness structured data."],
    fr: ["Google n'a pas vos coordonnées", "Horaires, adresse et catégorie ne sont pas balisés, donc moins de résultats enrichis.", "Ajouter les données structurées LocalBusiness."],
    es: ["Google no tiene sus datos", "Horario, dirección y categoría no están marcados, así que hay menos resultados enriquecidos.", "Agregar datos estructurados LocalBusiness."],
    ar: ["Google لا تملك تفاصيل نشاطك", "المواعيد والعنوان والفئة غير موسومة، فتقل فرص النتائج المميزة.", "نضيف بيانات LocalBusiness المنظمة."] } },
  no_social_preview: { cat: "seo", sev: "low", t: {
    en: ["Shared links look plain", "When someone texts your link, no photo or title shows.", "Add Open Graph tags with a real photo."],
    fr: ["Les liens partagés sont ternes", "Quand on envoie votre lien, aucune photo ni titre n'apparaît.", "Ajouter des balises Open Graph avec une vraie photo."],
    es: ["Los enlaces compartidos se ven simples", "Al enviar su enlace no aparece foto ni título.", "Agregar etiquetas Open Graph con una foto real."],
    ar: ["تبدو الروابط المشاركة باهتة", "عند إرسال رابطك لا تظهر صورة أو عنوان.", "نضيف وسوم Open Graph مع صورة حقيقية."] } },
  no_sitemap: { cat: "seo", sev: "low", t: {
    en: ["No sitemap", "Search engines may miss some of your pages.", "Publish a sitemap.xml and list it in robots.txt."],
    fr: ["Pas de plan du site", "Les moteurs peuvent manquer certaines pages.", "Publier un sitemap.xml et l'indiquer dans robots.txt."],
    es: ["Sin mapa del sitio", "Los buscadores pueden pasar por alto algunas páginas.", "Publicar un sitemap.xml e indicarlo en robots.txt."],
    ar: ["لا توجد خريطة للموقع", "قد تفوت محركات البحث بعض صفحاتك.", "ننشر ملف sitemap.xml ونذكره في robots.txt."] } },
  no_canonical: { cat: "seo", sev: "low", t: {
    en: ["No preferred address set", "Google may split your ranking across duplicate versions of the page.", "Add a canonical link tag."],
    fr: ["Aucune adresse préférée", "Google peut répartir votre classement entre des doublons.", "Ajouter une balise canonical."],
    es: ["Sin dirección preferida", "Google puede repartir su posición entre versiones duplicadas.", "Agregar una etiqueta canonical."],
    ar: ["لا يوجد عنوان مفضّل", "قد توزّع Google ترتيبك بين نسخ مكررة من الصفحة.", "نضيف وسم canonical."] } },
};

export const SEV_WEIGHT: Record<Severity, number> = { critical: 30, high: 15, medium: 7, low: 3 };
export const CAT_WEIGHT: Record<Category, number> = { security: 0.25, speed: 0.25, access: 0.2, seo: 0.15, health: 0.15 };

export function fill(s: string, params: Record<string, string | number> = {}): string {
  return s.replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? ""));
}

export function describe(id: string, lang: string, params?: Record<string, string | number>) {
  const def = CATALOG[id];
  if (!def) return { title: id, impact: "", fix: "" };
  const t = def.t[(REPORT_LANGS as string[]).includes(lang) ? (lang as Lang) : "en"];
  return { title: fill(t[0], params), impact: fill(t[1], params), fix: fill(t[2], params) };
}
