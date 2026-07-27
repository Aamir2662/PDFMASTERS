/*!
 * PDFMaster Pro — i18n.js
 * A static, offline UI translation system — no translation API, no
 * backend. Every string below was written directly (the same way
 * the blog posts and legal pages were), not machine-translated at
 * runtime. Covers the shared site chrome (nav, footer, common
 * buttons/labels) and every tool's page title, on every page,
 * via a small floating language-switcher button.
 *
 * Scope, disclosed honestly: full paragraph-length body copy (blog
 * posts, legal pages, each tool's longer description) stays in
 * English — translating those too would mean maintaining thousands
 * of long-form strings by hand. Chrome, buttons, labels, and every
 * tool's title/name are translated in full.
 */
window.PDFI18N = (function () {
  'use strict';

  const LANGS = {
    en: { label: 'English', dir: 'ltr' },
    es: { label: 'Español', dir: 'ltr' },
    fr: { label: 'Français', dir: 'ltr' },
    de: { label: 'Deutsch', dir: 'ltr' },
    pt: { label: 'Português', dir: 'ltr' },
    ar: { label: 'العربية', dir: 'rtl' },
    hi: { label: 'हिन्दी', dir: 'ltr' }
  };

  const T = {
    en: {
      nav: { tools: 'Tools', pricing: 'Pricing', blog: 'Blog', about: 'About', contact: 'Contact', search: 'Search tools…', startFree: 'Start Free', allTools: 'All Tools', viewAll: 'View all 39 tools →' },
      categories: { organize: 'Organize', optimize: 'Optimize', convertTo: 'Convert to PDF', convertFrom: 'Convert from PDF', edit: 'Edit', security: 'Security', view: 'View', intelligence: 'PDF Intelligence' },
      common: {
        startOver: 'Start Over', reset: 'Reset', download: 'Download Result', dragDrop: 'Drag & drop', orBrowse: 'or click to browse from your device',
        privateTitle: 'Private by default', privateDesc: 'Everything is processed locally in your browser — nothing is uploaded to a server.',
        fastTitle: 'Fast', fastDesc: 'Results in seconds, even for larger documents.',
        freeTitle: 'Free', freeDesc: 'No signup, no watermark, no artificial limits.'
      },
      footer: { tagline: 'Free, private, browser-based PDF tools. Your files never leave your device — everything runs locally.', popularTools: 'Popular Tools', company: 'Company', legal: 'Legal', aboutUs: 'About Us', contactUs: 'Contact', sitemap: 'Sitemap', privacyPolicy: 'Privacy Policy', termsOfService: 'Terms of Service', cookiePolicy: 'Cookie Policy', builtWith: 'Built with pdf-lib, PDF.js & Tailwind CSS. 100% client-side — no files ever uploaded to a server.' },
      home: { heroLine1: 'Every PDF tool you need,', heroLine2: 'in one place.', heroSub: 'Merge, split, compress, convert, protect and edit PDF files for free — no uploads, no signup, no watermarks. Everything runs locally in your browser.', browseAll: 'Browse all tools', tryMerge: 'Try Merge PDF →', noCard: 'No credit card. No installation. Works offline once loaded.', popular: 'Popular tools', toolsHeading: '39 tools, zero uploads', toolsSub: 'Pick a tool to get started — every one of them runs entirely on your device.' },
      langPicker: 'Language'
    },
    es: {
      categories: { organize: 'Organizar', optimize: 'Optimizar', convertTo: 'Convertir a PDF', convertFrom: 'Convertir desde PDF', edit: 'Editar', security: 'Seguridad', view: 'Ver', intelligence: 'Inteligencia PDF' },
      nav: { tools: 'Herramientas', pricing: 'Precios', blog: 'Blog', about: 'Nosotros', contact: 'Contacto', search: 'Buscar herramientas…', startFree: 'Empezar gratis', allTools: 'Todas las herramientas', viewAll: 'Ver las 39 herramientas →' },
      common: {
        startOver: 'Empezar de nuevo', reset: 'Restablecer', download: 'Descargar resultado', dragDrop: 'Arrastra y suelta', orBrowse: 'o haz clic para elegir desde tu dispositivo',
        privateTitle: 'Privado por defecto', privateDesc: 'Todo se procesa localmente en tu navegador — nada se sube a un servidor.',
        fastTitle: 'Rápido', fastDesc: 'Resultados en segundos, incluso con documentos grandes.',
        freeTitle: 'Gratis', freeDesc: 'Sin registro, sin marca de agua, sin límites artificiales.'
      },
      footer: { tagline: 'Herramientas PDF gratuitas, privadas y basadas en el navegador. Tus archivos nunca salen de tu dispositivo.', popularTools: 'Herramientas populares', company: 'Empresa', legal: 'Legal', aboutUs: 'Sobre nosotros', contactUs: 'Contacto', sitemap: 'Mapa del sitio', privacyPolicy: 'Política de privacidad', termsOfService: 'Términos de servicio', cookiePolicy: 'Política de cookies', builtWith: 'Creado con pdf-lib, PDF.js y Tailwind CSS. 100% del lado del cliente — ningún archivo se sube nunca a un servidor.' },
      home: { heroLine1: 'Todas las herramientas PDF que necesitas,', heroLine2: 'en un solo lugar.', heroSub: 'Combina, divide, comprime, convierte, protege y edita archivos PDF gratis — sin subidas, sin registro, sin marcas de agua. Todo funciona localmente en tu navegador.', browseAll: 'Explorar todas las herramientas', tryMerge: 'Probar Combinar PDF →', noCard: 'Sin tarjeta de crédito. Sin instalación. Funciona sin conexión una vez cargado.', popular: 'Herramientas populares', toolsHeading: '39 herramientas, cero subidas', toolsSub: 'Elige una herramienta para empezar — todas funcionan completamente en tu dispositivo.' },
      langPicker: 'Idioma'
    },
    fr: {
      categories: { organize: 'Organiser', optimize: 'Optimiser', convertTo: 'Convertir en PDF', convertFrom: 'Convertir depuis PDF', edit: 'Modifier', security: 'Sécurité', view: 'Afficher', intelligence: 'Intelligence PDF' },
      nav: { tools: 'Outils', pricing: 'Tarifs', blog: 'Blog', about: 'À propos', contact: 'Contact', search: 'Rechercher des outils…', startFree: 'Commencer gratuitement', allTools: 'Tous les outils', viewAll: 'Voir les 39 outils →' },
      common: {
        startOver: 'Recommencer', reset: 'Réinitialiser', download: 'Télécharger le résultat', dragDrop: 'Glisser-déposer', orBrowse: 'ou cliquez pour parcourir votre appareil',
        privateTitle: 'Privé par défaut', privateDesc: 'Tout est traité localement dans votre navigateur — rien n\'est envoyé sur un serveur.',
        fastTitle: 'Rapide', fastDesc: 'Résultats en quelques secondes, même pour les documents volumineux.',
        freeTitle: 'Gratuit', freeDesc: 'Sans inscription, sans filigrane, sans limites artificielles.'
      },
      footer: { tagline: 'Outils PDF gratuits, privés et basés sur le navigateur. Vos fichiers ne quittent jamais votre appareil.', popularTools: 'Outils populaires', company: 'Entreprise', legal: 'Mentions légales', aboutUs: 'À propos de nous', contactUs: 'Contact', sitemap: 'Plan du site', privacyPolicy: 'Politique de confidentialité', termsOfService: 'Conditions d\'utilisation', cookiePolicy: 'Politique de cookies', builtWith: 'Créé avec pdf-lib, PDF.js et Tailwind CSS. 100% côté client — aucun fichier n\'est jamais envoyé à un serveur.' },
      home: { heroLine1: 'Tous les outils PDF dont vous avez besoin,', heroLine2: 'au même endroit.', heroSub: 'Fusionnez, divisez, compressez, convertissez, protégez et modifiez des fichiers PDF gratuitement — sans téléversement, sans inscription, sans filigrane. Tout fonctionne localement dans votre navigateur.', browseAll: 'Parcourir tous les outils', tryMerge: 'Essayer Fusionner PDF →', noCard: 'Sans carte bancaire. Sans installation. Fonctionne hors ligne une fois chargé.', popular: 'Outils populaires', toolsHeading: '39 outils, zéro téléversement', toolsSub: 'Choisissez un outil pour commencer — chacun fonctionne entièrement sur votre appareil.' },
      langPicker: 'Langue'
    },
    de: {
      categories: { organize: 'Organisieren', optimize: 'Optimieren', convertTo: 'In PDF konvertieren', convertFrom: 'Von PDF konvertieren', edit: 'Bearbeiten', security: 'Sicherheit', view: 'Ansehen', intelligence: 'PDF-Intelligenz' },
      nav: { tools: 'Werkzeuge', pricing: 'Preise', blog: 'Blog', about: 'Über uns', contact: 'Kontakt', search: 'Werkzeuge suchen…', startFree: 'Kostenlos starten', allTools: 'Alle Werkzeuge', viewAll: 'Alle 39 Werkzeuge ansehen →' },
      common: {
        startOver: 'Von vorn beginnen', reset: 'Zurücksetzen', download: 'Ergebnis herunterladen', dragDrop: 'Ziehen & Ablegen', orBrowse: 'oder klicken, um von Ihrem Gerät auszuwählen',
        privateTitle: 'Standardmäßig privat', privateDesc: 'Alles wird lokal in Ihrem Browser verarbeitet — nichts wird auf einen Server hochgeladen.',
        fastTitle: 'Schnell', fastDesc: 'Ergebnisse in Sekunden, auch bei größeren Dokumenten.',
        freeTitle: 'Kostenlos', freeDesc: 'Keine Anmeldung, kein Wasserzeichen, keine künstlichen Grenzen.'
      },
      footer: { tagline: 'Kostenlose, private, browserbasierte PDF-Werkzeuge. Ihre Dateien verlassen nie Ihr Gerät.', popularTools: 'Beliebte Werkzeuge', company: 'Unternehmen', legal: 'Rechtliches', aboutUs: 'Über uns', contactUs: 'Kontakt', sitemap: 'Sitemap', privacyPolicy: 'Datenschutzrichtlinie', termsOfService: 'Nutzungsbedingungen', cookiePolicy: 'Cookie-Richtlinie', builtWith: 'Erstellt mit pdf-lib, PDF.js und Tailwind CSS. 100% clientseitig — es werden nie Dateien auf einen Server hochgeladen.' },
      home: { heroLine1: 'Jedes PDF-Werkzeug, das Sie brauchen,', heroLine2: 'an einem Ort.', heroSub: 'Führen Sie PDF-Dateien kostenlos zusammen, teilen, komprimieren, konvertieren, schützen und bearbeiten Sie sie — kein Hochladen, keine Anmeldung, kein Wasserzeichen. Alles läuft lokal in Ihrem Browser.', browseAll: 'Alle Werkzeuge durchsuchen', tryMerge: 'PDF zusammenführen testen →', noCard: 'Keine Kreditkarte. Keine Installation. Funktioniert offline nach dem Laden.', popular: 'Beliebte Werkzeuge', toolsHeading: '39 Werkzeuge, keine Uploads', toolsSub: 'Wählen Sie ein Werkzeug, um zu beginnen — jedes läuft vollständig auf Ihrem Gerät.' },
      langPicker: 'Sprache'
    },
    pt: {
      categories: { organize: 'Organizar', optimize: 'Otimizar', convertTo: 'Converter para PDF', convertFrom: 'Converter de PDF', edit: 'Editar', security: 'Segurança', view: 'Visualizar', intelligence: 'Inteligência PDF' },
      nav: { tools: 'Ferramentas', pricing: 'Preços', blog: 'Blog', about: 'Sobre', contact: 'Contato', search: 'Buscar ferramentas…', startFree: 'Começar grátis', allTools: 'Todas as ferramentas', viewAll: 'Ver todas as 39 ferramentas →' },
      common: {
        startOver: 'Começar de novo', reset: 'Redefinir', download: 'Baixar resultado', dragDrop: 'Arraste e solte', orBrowse: 'ou clique para escolher do seu dispositivo',
        privateTitle: 'Privado por padrão', privateDesc: 'Tudo é processado localmente no seu navegador — nada é enviado a um servidor.',
        fastTitle: 'Rápido', fastDesc: 'Resultados em segundos, mesmo para documentos maiores.',
        freeTitle: 'Grátis', freeDesc: 'Sem cadastro, sem marca d\'água, sem limites artificiais.'
      },
      footer: { tagline: 'Ferramentas de PDF gratuitas, privadas e baseadas no navegador. Seus arquivos nunca saem do seu dispositivo.', popularTools: 'Ferramentas populares', company: 'Empresa', legal: 'Legal', aboutUs: 'Sobre nós', contactUs: 'Contato', sitemap: 'Mapa do site', privacyPolicy: 'Política de privacidade', termsOfService: 'Termos de serviço', cookiePolicy: 'Política de cookies', builtWith: 'Criado com pdf-lib, PDF.js e Tailwind CSS. 100% no lado do cliente — nenhum arquivo é enviado a um servidor.' },
      home: { heroLine1: 'Todas as ferramentas de PDF que você precisa,', heroLine2: 'em um só lugar.', heroSub: 'Combine, divida, comprima, converta, proteja e edite arquivos PDF gratuitamente — sem envio, sem cadastro, sem marca d\'água. Tudo funciona localmente no seu navegador.', browseAll: 'Ver todas as ferramentas', tryMerge: 'Testar Combinar PDF →', noCard: 'Sem cartão de crédito. Sem instalação. Funciona offline depois de carregado.', popular: 'Ferramentas populares', toolsHeading: '39 ferramentas, zero envios', toolsSub: 'Escolha uma ferramenta para começar — cada uma roda inteiramente no seu dispositivo.' },
      langPicker: 'Idioma'
    },
    ar: {
      categories: { organize: 'تنظيم', optimize: 'تحسين', convertTo: 'التحويل إلى PDF', convertFrom: 'التحويل من PDF', edit: 'تعديل', security: 'الأمان', view: 'عرض', intelligence: 'ذكاء PDF' },
      nav: { tools: 'الأدوات', pricing: 'الأسعار', blog: 'المدونة', about: 'من نحن', contact: 'اتصل بنا', search: 'ابحث عن أداة…', startFree: 'ابدأ مجانًا', allTools: 'كل الأدوات', viewAll: 'عرض كل الأدوات (39) ←' },
      common: {
        startOver: 'البدء من جديد', reset: 'إعادة تعيين', download: 'تحميل النتيجة', dragDrop: 'اسحب وأفلت', orBrowse: 'أو انقر للاختيار من جهازك',
        privateTitle: 'خاص افتراضيًا', privateDesc: 'تتم معالجة كل شيء محليًا في متصفحك — لا يتم رفع أي شيء إلى خادم.',
        fastTitle: 'سريع', fastDesc: 'نتائج خلال ثوانٍ، حتى مع المستندات الكبيرة.',
        freeTitle: 'مجاني', freeDesc: 'بدون تسجيل، بدون علامة مائية، بدون حدود مصطنعة.'
      },
      footer: { tagline: 'أدوات PDF مجانية وخاصة تعمل من المتصفح. ملفاتك لا تغادر جهازك أبدًا.', popularTools: 'الأدوات الأكثر استخدامًا', company: 'الشركة', legal: 'قانوني', aboutUs: 'من نحن', contactUs: 'اتصل بنا', sitemap: 'خريطة الموقع', privacyPolicy: 'سياسة الخصوصية', termsOfService: 'شروط الخدمة', cookiePolicy: 'سياسة ملفات تعريف الارتباط', builtWith: 'بُني باستخدام pdf-lib وPDF.js وTailwind CSS. يعمل بالكامل من جهازك — لا تُرفع أي ملفات إلى خادم أبدًا.' },
      home: { heroLine1: 'كل أدوات PDF التي تحتاجها،', heroLine2: 'في مكان واحد.', heroSub: 'ادمج، قسّم، اضغط، حوّل، احمِ وعدّل ملفات PDF مجانًا — بلا رفع، بلا تسجيل، بلا علامة مائية. كل شيء يعمل محليًا في متصفحك.', browseAll: 'تصفح كل الأدوات', tryMerge: 'جرّب دمج PDF ←', noCard: 'لا حاجة لبطاقة ائتمان. بلا تثبيت. يعمل دون اتصال بعد التحميل.', popular: 'الأدوات الأكثر استخدامًا', toolsHeading: '٣٩ أداة، صفر رفع ملفات', toolsSub: 'اختر أداة للبدء — كل واحدة تعمل بالكامل على جهازك.' },
      langPicker: 'اللغة'
    },
    hi: {
      categories: { organize: 'व्यवस्थित करें', optimize: 'ऑप्टिमाइज़ करें', convertTo: 'PDF में बदलें', convertFrom: 'PDF से बदलें', edit: 'संपादित करें', security: 'सुरक्षा', view: 'देखें', intelligence: 'PDF इंटेलिजेंस' },
      nav: { tools: 'टूल्स', pricing: 'मूल्य', blog: 'ब्लॉग', about: 'हमारे बारे में', contact: 'संपर्क करें', search: 'टूल खोजें…', startFree: 'मुफ़्त शुरू करें', allTools: 'सभी टूल्स', viewAll: 'सभी 39 टूल्स देखें →' },
      common: {
        startOver: 'फिर से शुरू करें', reset: 'रीसेट करें', download: 'परिणाम डाउनलोड करें', dragDrop: 'खींचें और छोड़ें', orBrowse: 'या अपने डिवाइस से चुनने के लिए क्लिक करें',
        privateTitle: 'डिफ़ॉल्ट रूप से निजी', privateDesc: 'सब कुछ आपके ब्राउज़र में स्थानीय रूप से प्रोसेस होता है — कुछ भी सर्वर पर अपलोड नहीं होता।',
        fastTitle: 'तेज़', fastDesc: 'बड़े दस्तावेज़ों के लिए भी सेकंडों में परिणाम।',
        freeTitle: 'मुफ़्त', freeDesc: 'कोई साइनअप नहीं, कोई वॉटरमार्क नहीं, कोई कृत्रिम सीमा नहीं।'
      },
      footer: { tagline: 'मुफ़्त, निजी, ब्राउज़र-आधारित PDF टूल्स। आपकी फ़ाइलें कभी भी आपके डिवाइस से बाहर नहीं जातीं।', popularTools: 'लोकप्रिय टूल्स', company: 'कंपनी', legal: 'कानूनी', aboutUs: 'हमारे बारे में', contactUs: 'संपर्क करें', sitemap: 'साइटमैप', privacyPolicy: 'गोपनीयता नीति', termsOfService: 'सेवा की शर्तें', cookiePolicy: 'कुकी नीति', builtWith: 'pdf-lib, PDF.js और Tailwind CSS से बना। 100% क्लाइंट-साइड — कोई भी फ़ाइल कभी सर्वर पर अपलोड नहीं होती।' },
      home: { heroLine1: 'आपको चाहिए हर PDF टूल,', heroLine2: 'एक ही जगह पर।', heroSub: 'PDF फ़ाइलों को मुफ़्त में मर्ज, स्प्लिट, कंप्रेस, कन्वर्ट, सुरक्षित और संपादित करें — कोई अपलोड नहीं, कोई साइनअप नहीं, कोई वॉटरमार्क नहीं। सब कुछ आपके ब्राउज़र में स्थानीय रूप से चलता है।', browseAll: 'सभी टूल्स देखें', tryMerge: 'मर्ज PDF आज़माएं →', noCard: 'कोई क्रेडिट कार्ड नहीं। कोई इंस्टॉलेशन नहीं। लोड होने के बाद ऑफ़लाइन काम करता है।', popular: 'लोकप्रिय टूल्स', toolsHeading: '39 टूल्स, शून्य अपलोड', toolsSub: 'शुरू करने के लिए एक टूल चुनें — हर एक पूरी तरह आपके डिवाइस पर चलता है।' },
      langPicker: 'भाषा'
    }
  };

  // Tool display names in every language — applied to each tool page's H1
  // (and reused anywhere a tool name appears) via data-i18n="tools.<id>".
  const TOOL_NAMES = {
    merge: { en: 'Merge PDF', es: 'Combinar PDF', fr: 'Fusionner PDF', de: 'PDF zusammenführen', pt: 'Combinar PDF', ar: 'دمج PDF', hi: 'PDF मर्ज करें' },
    split: { en: 'Split PDF', es: 'Dividir PDF', fr: 'Diviser PDF', de: 'PDF teilen', pt: 'Dividir PDF', ar: 'تقسيم PDF', hi: 'PDF विभाजित करें' },
    compress: { en: 'Compress PDF', es: 'Comprimir PDF', fr: 'Compresser PDF', de: 'PDF komprimieren', pt: 'Comprimir PDF', ar: 'ضغط PDF', hi: 'PDF संपीड़ित करें' },
    rotate: { en: 'Rotate PDF', es: 'Girar PDF', fr: 'Pivoter PDF', de: 'PDF drehen', pt: 'Girar PDF', ar: 'تدوير PDF', hi: 'PDF घुमाएं' },
    'delete-pages': { en: 'Delete Pages', es: 'Eliminar páginas', fr: 'Supprimer des pages', de: 'Seiten löschen', pt: 'Excluir páginas', ar: 'حذف الصفحات', hi: 'पेज हटाएं' },
    'extract-pages': { en: 'Extract Pages', es: 'Extraer páginas', fr: 'Extraire des pages', de: 'Seiten extrahieren', pt: 'Extrair páginas', ar: 'استخراج الصفحات', hi: 'पेज निकालें' },
    rearrange: { en: 'Rearrange Pages', es: 'Reordenar páginas', fr: 'Réorganiser les pages', de: 'Seiten neu anordnen', pt: 'Reordenar páginas', ar: 'إعادة ترتيب الصفحات', hi: 'पेज पुनर्व्यवस्थित करें' },
    watermark: { en: 'Add Watermark', es: 'Añadir marca de agua', fr: 'Ajouter un filigrane', de: 'Wasserzeichen hinzufügen', pt: 'Adicionar marca d\'água', ar: 'إضافة علامة مائية', hi: 'वॉटरमार्क जोड़ें' },
    'page-numbers': { en: 'Add Page Numbers', es: 'Añadir números de página', fr: 'Ajouter des numéros de page', de: 'Seitenzahlen hinzufügen', pt: 'Adicionar números de página', ar: 'إضافة أرقام الصفحات', hi: 'पेज नंबर जोड़ें' },
    protect: { en: 'Protect PDF', es: 'Proteger PDF', fr: 'Protéger PDF', de: 'PDF schützen', pt: 'Proteger PDF', ar: 'حماية PDF', hi: 'PDF सुरक्षित करें' },
    unlock: { en: 'Unlock PDF', es: 'Desbloquear PDF', fr: 'Déverrouiller PDF', de: 'PDF entsperren', pt: 'Desbloquear PDF', ar: 'فتح قفل PDF', hi: 'PDF अनलॉक करें' },
    'jpg-to-pdf': { en: 'JPG to PDF', es: 'JPG a PDF', fr: 'JPG en PDF', de: 'JPG zu PDF', pt: 'JPG para PDF', ar: 'JPG إلى PDF', hi: 'JPG से PDF' },
    'png-to-pdf': { en: 'PNG to PDF', es: 'PNG a PDF', fr: 'PNG en PDF', de: 'PNG zu PDF', pt: 'PNG para PDF', ar: 'PNG إلى PDF', hi: 'PNG से PDF' },
    'pdf-to-jpg': { en: 'PDF to JPG', es: 'PDF a JPG', fr: 'PDF en JPG', de: 'PDF zu JPG', pt: 'PDF para JPG', ar: 'PDF إلى JPG', hi: 'PDF से JPG' },
    reader: { en: 'PDF Reader', es: 'Lector de PDF', fr: 'Lecteur PDF', de: 'PDF-Reader', pt: 'Leitor de PDF', ar: 'قارئ PDF', hi: 'PDF रीडर' },
    info: { en: 'PDF Info Viewer', es: 'Visor de información PDF', fr: 'Informations PDF', de: 'PDF-Info-Anzeige', pt: 'Visualizador de informações do PDF', ar: 'عارض معلومات PDF', hi: 'PDF जानकारी व्यूअर' },
    crop: { en: 'Crop PDF', es: 'Recortar PDF', fr: 'Rogner PDF', de: 'PDF zuschneiden', pt: 'Recortar PDF', ar: 'قص PDF', hi: 'PDF क्रॉप करें' },
    resize: { en: 'Resize PDF Pages', es: 'Redimensionar páginas PDF', fr: 'Redimensionner les pages PDF', de: 'PDF-Seitengröße ändern', pt: 'Redimensionar páginas do PDF', ar: 'تغيير حجم صفحات PDF', hi: 'PDF पेज का आकार बदलें' },
    organize: { en: 'Organize PDF', es: 'Organizar PDF', fr: 'Organiser PDF', de: 'PDF organisieren', pt: 'Organizar PDF', ar: 'تنظيم PDF', hi: 'PDF व्यवस्थित करें' },
    preview: { en: 'Preview PDF', es: 'Vista previa de PDF', fr: 'Aperçu du PDF', de: 'PDF-Vorschau', pt: 'Pré-visualizar PDF', ar: 'معاينة PDF', hi: 'PDF पूर्वावलोकन' },
    'scan-to-pdf': { en: 'Scan to PDF', es: 'Escanear a PDF', fr: 'Numériser en PDF', de: 'Scannen zu PDF', pt: 'Digitalizar para PDF', ar: 'مسح ضوئي إلى PDF', hi: 'स्कैन से PDF' },
    repair: { en: 'Repair PDF', es: 'Reparar PDF', fr: 'Réparer PDF', de: 'PDF reparieren', pt: 'Reparar PDF', ar: 'إصلاح PDF', hi: 'PDF सुधारें' },
    ocr: { en: 'OCR PDF', es: 'OCR de PDF', fr: 'OCR PDF', de: 'PDF-OCR', pt: 'OCR de PDF', ar: 'التعرف الضوئي على PDF', hi: 'PDF OCR' },
    'word-to-pdf': { en: 'Word to PDF', es: 'Word a PDF', fr: 'Word en PDF', de: 'Word zu PDF', pt: 'Word para PDF', ar: 'Word إلى PDF', hi: 'Word से PDF' },
    'pdf-to-word': { en: 'PDF to Word', es: 'PDF a Word', fr: 'PDF en Word', de: 'PDF zu Word', pt: 'PDF para Word', ar: 'PDF إلى Word', hi: 'PDF से Word' },
    'excel-to-pdf': { en: 'Excel to PDF', es: 'Excel a PDF', fr: 'Excel en PDF', de: 'Excel zu PDF', pt: 'Excel para PDF', ar: 'Excel إلى PDF', hi: 'Excel से PDF' },
    'pdf-to-excel': { en: 'PDF to Excel', es: 'PDF a Excel', fr: 'PDF en Excel', de: 'PDF zu Excel', pt: 'PDF para Excel', ar: 'PDF إلى Excel', hi: 'PDF से Excel' },
    'ppt-to-pdf': { en: 'PowerPoint to PDF', es: 'PowerPoint a PDF', fr: 'PowerPoint en PDF', de: 'PowerPoint zu PDF', pt: 'PowerPoint para PDF', ar: 'PowerPoint إلى PDF', hi: 'PowerPoint से PDF' },
    'pdf-to-ppt': { en: 'PDF to PowerPoint', es: 'PDF a PowerPoint', fr: 'PDF en PowerPoint', de: 'PDF zu PowerPoint', pt: 'PDF para PowerPoint', ar: 'PDF إلى PowerPoint', hi: 'PDF से PowerPoint' },
    'html-to-pdf': { en: 'HTML to PDF', es: 'HTML a PDF', fr: 'HTML en PDF', de: 'HTML zu PDF', pt: 'HTML para PDF', ar: 'HTML إلى PDF', hi: 'HTML से PDF' },
    'pdf-to-pdfa': { en: 'PDF to PDF/A', es: 'PDF a PDF/A', fr: 'PDF en PDF/A', de: 'PDF zu PDF/A', pt: 'PDF para PDF/A', ar: 'PDF إلى PDF/A', hi: 'PDF से PDF/A' },
    'pdf-to-markdown': { en: 'PDF to Markdown', es: 'PDF a Markdown', fr: 'PDF en Markdown', de: 'PDF zu Markdown', pt: 'PDF para Markdown', ar: 'PDF إلى Markdown', hi: 'PDF से Markdown' },
    edit: { en: 'Edit PDF', es: 'Editar PDF', fr: 'Modifier PDF', de: 'PDF bearbeiten', pt: 'Editar PDF', ar: 'تعديل PDF', hi: 'PDF संपादित करें' },
    'pdf-forms': { en: 'PDF Forms', es: 'Formularios PDF', fr: 'Formulaires PDF', de: 'PDF-Formulare', pt: 'Formulários PDF', ar: 'نماذج PDF', hi: 'PDF फॉर्म' },
    sign: { en: 'Sign PDF', es: 'Firmar PDF', fr: 'Signer PDF', de: 'PDF signieren', pt: 'Assinar PDF', ar: 'توقيع PDF', hi: 'PDF हस्ताक्षर करें' },
    redact: { en: 'Redact PDF', es: 'Censurar PDF', fr: 'Caviarder PDF', de: 'PDF schwärzen', pt: 'Redigir PDF', ar: 'تشويه PDF', hi: 'PDF रिडैक्ट करें' },
    compare: { en: 'Compare PDF', es: 'Comparar PDF', fr: 'Comparer PDF', de: 'PDF vergleichen', pt: 'Comparar PDF', ar: 'مقارنة PDF', hi: 'PDF तुलना करें' },
    'ai-summarizer': { en: 'AI Summarizer', es: 'Resumidor con IA', fr: 'Résumé par IA', de: 'KI-Zusammenfassung', pt: 'Resumidor com IA', ar: 'ملخّص الذكاء الاصطناعي', hi: 'AI सारांशक' },
    translate: { en: 'Translate PDF', es: 'Traducir PDF', fr: 'Traduire PDF', de: 'PDF übersetzen', pt: 'Traduzir PDF', ar: 'ترجمة PDF', hi: 'PDF अनुवाद करें' }
  };

  function getStoredLang() {
    try { return localStorage.getItem('pdfmaster-lang') || 'en'; } catch (e) { return 'en'; }
  }
  function storeLang(lang) {
    try { localStorage.setItem('pdfmaster-lang', lang); } catch (e) { /* ignore */ }
  }

  function lookup(dict, path) {
    return path.split('.').reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), dict);
  }

  function apply(lang) {
    if (!T[lang]) lang = 'en';
    const dict = T[lang];
    document.documentElement.setAttribute('lang', lang);
    document.documentElement.setAttribute('dir', LANGS[lang].dir);

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      let value;
      if (key.startsWith('tools.')) {
        const toolId = key.slice('tools.'.length);
        value = TOOL_NAMES[toolId] && (TOOL_NAMES[toolId][lang] || TOOL_NAMES[toolId].en);
      } else {
        value = lookup(dict, key) || lookup(T.en, key);
      }
      if (value !== undefined) el.textContent = value;
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      const value = lookup(dict, key) || lookup(T.en, key);
      if (value !== undefined) el.setAttribute('placeholder', value);
    });

    document.querySelectorAll('[data-lang-option]').forEach((btn) => {
      btn.classList.toggle('bg-indigo-500/10', btn.getAttribute('data-lang-option') === lang);
      btn.classList.toggle('text-indigo-500', btn.getAttribute('data-lang-option') === lang);
    });
  }

  function buildSwitcher() {
    if (document.getElementById('lang-switcher-btn')) return;
    const wrap = document.createElement('div');
    wrap.id = 'lang-switcher-wrap';
    wrap.style.position = 'fixed';
    wrap.style.bottom = '1.25rem';
    wrap.style.left = '1.25rem';
    wrap.style.zIndex = '9998';
    wrap.innerHTML = `
      <div class="relative">
        <button id="lang-switcher-btn" aria-haspopup="true" aria-expanded="false" aria-label="Change language"
          class="w-12 h-12 rounded-full card glass shadow-soft flex items-center justify-center text-lg hover:scale-105 transition">
          🌐
        </button>
        <div id="lang-switcher-menu" class="hidden absolute bottom-14 left-0 card glass p-2 w-48 max-h-72 overflow-y-auto">
          <p class="text-xs font-semibold text-muted uppercase tracking-wide px-2 py-1" data-i18n="langPicker">Language</p>
          ${Object.keys(LANGS).map(code => `<button type="button" data-lang-option="${code}" class="w-full text-left text-sm px-3 py-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5">${LANGS[code].label}</button>`).join('')}
        </div>
      </div>
    `;
    document.body.appendChild(wrap);

    const btn = document.getElementById('lang-switcher-btn');
    const menu = document.getElementById('lang-switcher-menu');
    btn.addEventListener('click', () => {
      const isOpen = menu.classList.toggle('hidden') === false;
      btn.setAttribute('aria-expanded', String(isOpen));
    });
    document.addEventListener('click', (e) => {
      if (!wrap.contains(e.target)) { menu.classList.add('hidden'); btn.setAttribute('aria-expanded', 'false'); }
    });
    menu.querySelectorAll('[data-lang-option]').forEach((option) => {
      option.addEventListener('click', () => {
        const lang = option.getAttribute('data-lang-option');
        storeLang(lang);
        apply(lang);
        menu.classList.add('hidden');
      });
    });
  }

  function init() {
    buildSwitcher();
    apply(getStoredLang());
  }

  // Re-apply after header/footer partials load in (they contain data-i18n
  // elements too), and once more on initial DOM ready.
  document.addEventListener('DOMContentLoaded', init);
  window.addEventListener('pdfmaster-partials-loaded', () => apply(getStoredLang()));

  return { apply, getStoredLang, LANGS };
})();
