import React, { useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Circle,
  Copy,
  Check,
  AlertTriangle,
  ArrowRight,
  Key,
  ShieldCheck,
  Tag,
  RefreshCw,
  Save,
  FlaskConical,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Layers,
  FileSpreadsheet,
  Truck,
} from "lucide-react";

type SubTabId = "integrator" | "gib" | "prefixes" | "guide";

interface MySoftSetupGuideProps {
  einvoiceSettings: any;
  isEWaybillActive: boolean;
  lang: string;
  mode: "compact" | "full";
  testResult?: { type: "success" | "error"; message: string } | null;
  testingEInvoice?: boolean;
  savingBranding?: boolean;
  onNavigateTab: (tab: SubTabId) => void;
  onTestConnection?: () => void;
  onSaveBranding?: () => void;
}

interface ChecklistStep {
  id: string;
  done: boolean;
  required: boolean;
  title: string;
  desc: string;
  targetTab: SubTabId;
  actionLabel: string;
}

export const MySoftSetupGuide: React.FC<MySoftSetupGuideProps> = ({
  einvoiceSettings = {},
  isEWaybillActive,
  lang,
  mode,
  testResult,
  testingEInvoice,
  savingBranding,
  onNavigateTab,
  onTestConnection,
  onSaveBranding,
}) => {
  const txt = (tr: string, en: string, el: string) =>
    lang === "tr" ? tr : lang === "el" ? el : en;

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [openFaqId, setOpenFaqId] = useState<string | null>("auth");

  const copyValue = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      // clipboard blocked in restricted iframes — fail silently
    }
  };

  const hasClientCreds = Boolean(
    einvoiceSettings?.client_id?.trim() && einvoiceSettings?.client_secret?.trim()
  );
  const vknDigits = String(einvoiceSettings?.vkn || "").replace(/\D/g, "");
  const hasVkn = vknDigits.length === 10 || vknDigits.length === 11;
  const hasTaxOffice = Boolean(einvoiceSettings?.tax_office?.trim());
  const hasSenderAlias = Boolean(einvoiceSettings?.sender_alias?.trim());
  const hasPrefixes = Boolean(
    einvoiceSettings?.einvoice_prefix?.trim() && einvoiceSettings?.earchive_prefix?.trim()
  );
  const hasEWaybillPrefix = Boolean(einvoiceSettings?.ewaybill_prefix?.trim());
  const hasCustomXslt = Boolean(
    einvoiceSettings?.earchive_xslt_name?.trim() ||
      einvoiceSettings?.einvoice_xslt_name?.trim() ||
      einvoiceSettings?.xslt_set_code?.trim()
  );
  const hasLegacyCreds = Boolean(
    (einvoiceSettings?.username?.trim() || einvoiceSettings?.earchive_username?.trim()) &&
      (einvoiceSettings?.password?.trim() || einvoiceSettings?.api_token?.trim())
  );
  const testPassed = testResult?.type === "success";

  const requiredSteps: ChecklistStep[] = [
    {
      id: "oauth",
      done: hasClientCreds,
      required: true,
      title: txt(
        "OAuth 2.0 Erişim Anahtarı (Client ID / Client Secret)",
        "OAuth 2.0 Access Key (Client ID / Client Secret)",
        "Κλειδί Πρόσβασης OAuth 2.0 (Client ID / Client Secret)"
      ),
      desc: txt(
        'MySoft Portalından indirdiğiniz CSV dosyasını "MySoft CSV Yükle" ile aktarın veya anahtarları elle yapıştırın.',
        'Import the CSV file downloaded from MySoft Portal via "Import MySoft CSV" or paste the keys manually.',
        'Εισάγετε το CSV από το MySoft Portal ή επικολλήστε τα κλειδιά χειροκίνητα.'
      ),
      targetTab: "integrator",
      actionLabel: txt("Entegratöre Git", "Go to Integrator", "Μετάβαση"),
    },
    {
      id: "vkn",
      done: hasVkn,
      required: true,
      title: txt(
        "Resmi VKN / TCKN ve Vergi Dairesi",
        "Official Tax ID (VKN/TCKN) & Tax Office",
        "ΑΦΜ & ΔΟΥ Εταιρείας"
      ),
      desc: txt(
        hasVkn && !hasTaxOffice
          ? "VKN/TCKN girildi; vergi dairesini de doldurmanız önerilir."
          : "Şirketler için 10 haneli VKN, şahıs firmaları için 11 haneli TCKN girilmelidir.",
        "Enter 10-digit VKN (corporate) or 11-digit TCKN (sole proprietor) and Tax Office.",
        "Συμπληρώστε το ΑΦΜ (10 ή 11 ψηφία) και τη ΔΟΥ."
      ),
      targetTab: "integrator",
      actionLabel: txt("Bilgileri Gir", "Fill Info", "Συμπλήρωση"),
    },
    {
      id: "alias",
      done: hasSenderAlias,
      required: true,
      title: txt(
        "GİB Gönderici Birim Etiketi (GB Alias)",
        "GIB Sender Unit Alias (GB)",
        "Alias Αποστολέα GIB (GB)"
      ),
      desc: txt(
        "E-Fatura mükellefiyseniz MySoft portalındaki urn:mail:... formatlı GB (ve varsa PK) adreslerini tanımlayın.",
        "If registered for e-Invoice, enter your urn:mail:... GB (and PK) aliases from MySoft Portal.",
        "Καταχωρήστε το urn:mail:... GB (και PK) alias από το MySoft Portal."
      ),
      targetTab: "gib",
      actionLabel: txt("GİB Kutusuna Git", "Go to GIB Aliases", "GIB Alias"),
    },
    {
      id: "prefixes",
      done: hasPrefixes && (!isEWaybillActive || hasEWaybillPrefix),
      required: true,
      title: txt(
        isEWaybillActive
          ? "3 Haneli Belge Serileri (E-Fatura, E-Arşiv, E-İrsaliye)"
          : "3 Haneli Belge Serileri (E-Fatura & E-Arşiv)",
        isEWaybillActive
          ? "3-Letter Series Prefixes (e-Invoice, e-Archive, e-Waybill)"
          : "3-Letter Series Prefixes (e-Invoice & e-Archive)",
        "Προθέματα 3 Γραμμάτων (Σειρές)"
      ),
      desc: txt(
        "MySoft portalında tanımlı ön eklerle birebir aynı 3 harfli kodları girin (Örn: GAP, GEA, IRS). Numara çakışmasını önler.",
        "Enter the exact 3-letter series prefixes active in MySoft Portal (e.g. GAP, GEA, IRS).",
        "Εισάγετε ακριβώς τους 3-ψήφιους κωδικούς σειράς από το MySoft."
      ),
      targetTab: "prefixes",
      actionLabel: txt("Serilere Git", "Go to Series", "Σειρές"),
    },
    {
      id: "test",
      done: testPassed,
      required: true,
      title: txt(
        "Ayarları Kaydet ve Bağlantıyı Test Et",
        "Save Settings & Test Connection",
        "Αποθήκευση & Δοκιμή Σύνδεσης"
      ),
      desc: txt(
        'Önce sağ üstten "Ayarları Kaydet" butonuna basın, ardından "Bağlantıyı Test Et" ile OAuth 2.0 token doğrulamasını kontrol edin.',
        'Click "Save Settings" first, then run "Test Connection" to verify OAuth 2.0 authentication.',
        'Πατήστε "Αποθήκευση" και έπειτα "Δοκιμή Σύνδεσης".'
      ),
      targetTab: "integrator",
      actionLabel: txt("Test Et", "Test", "Δοκιμή"),
    },
  ];

  const completedCount = requiredSteps.filter((s) => s.done).length;
  const totalRequired = requiredSteps.length;
  const progressPct = Math.round((completedCount / totalRequired) * 100);
  const allConfigFilled = requiredSteps.slice(0, 4).every((s) => s.done);

  const portalSteps = [
    {
      num: 1,
      title: txt(
        "MySoft Portalına Giriş Yapın",
        "Sign in to MySoft Portal",
        "Σύνδεση στο MySoft Portal"
      ),
      detail: txt(
        "Firmanızın yetkili hesabı ile MySoft Dijital Dönüşüm web portalına giriş yapın. E-Fatura / E-Arşiv (kullanıyorsanız E-İrsaliye) aboneliklerinizin aktif olduğundan emin olun.",
        "Log in to your MySoft portal with an authorized account and confirm your e-Invoice / e-Archive (and e-Waybill, if used) modules are active.",
        "Συνδεθείτε στο MySoft Portal και επιβεβαιώστε ότι οι υπηρεσίες είναι ενεργές."
      ),
    },
    {
      num: 2,
      title: txt(
        "OAuth 2.0 Erişim Anahtarı Oluşturun (CSV İndirin)",
        "Create OAuth 2.0 Access Key (Download CSV)",
        "Δημιουργία Κλειδιού OAuth 2.0 (Λήψη CSV)"
      ),
      detail: txt(
        "Firma Bilgileri → Entegrasyon → Erişim Anahtarı menüsüne gidin. Yeni bir erişim anahtarı oluşturun ve indirilen CSV dosyasını saklayın (içinde ClientId ve ClientSecret yer alır). Bu yöntem 1 Aralık 2026 itibarıyla zorunludur.",
        "Navigate to Company Info → Integration → Access Key, generate a new key, and download the CSV containing ClientId & ClientSecret (mandatory by Dec 1, 2026).",
        "Μεταβείτε σε Στοιχεία Εταιρείας → Ενσωμάτωση → Κλειδί Πρόσβασης και κατεβάστε το αρχείο CSV."
      ),
      badge: txt("Zorunlu", "Required", "Υποχρεωτικό"),
    },
    {
      num: 3,
      title: txt(
        "GİB Gönderici (GB) ve Alıcı (PK) Etiketlerini Kontrol Edin",
        "Check GIB Sender (GB) & Mailbox (PK) Aliases",
        "Έλεγχος Alias GIB (GB & PK)"
      ),
      detail: txt(
        "MySoft Portal → Firma / GİB Bilgileri bölümünden firmanıza atanmış urn:mail:... formatlı Gönderici Birim (GB) ve Posta Kutusu (PK) etiketlerini not alın.",
        "Note your official urn:mail:... Sender Unit (GB) and Mailbox (PK) aliases from your MySoft company settings.",
        "Σημειώστε τα επίσημα urn:mail:... GB και PK alias."
      ),
    },
    {
      num: 4,
      title: txt(
        "Belge Serilerini (Ön Ek) ve Son Numaraları Not Alın",
        "Verify 3-Letter Series Prefixes & Last Numbers",
        "Έλεγχος Σειρών (3 Γράμματα) & Αρίθμησης"
      ),
      detail: txt(
        "E-Fatura, E-Arşiv ve kullanıyorsanız E-İrsaliye için tanımlı 3 harfli seri kodlarını (ör. GAP, GEA, IRS) ve portalda en son kesilen belge sayacını kontrol edin.",
        "Confirm the 3-letter prefixes (e.g., GAP, GEA, IRS) and last issued counter for e-Waybill to avoid duplicate numbers.",
        "Επιβεβαιώστε τα προθέματα 3 γραμμάτων και τον τελευταίο μετρητή."
      ),
    },
    {
      num: 5,
      title: txt(
        "Özel Fatura Tasarımı (XSLT) Adını Not Alın (Opsiyonel)",
        "Note Custom XSLT Template Name (Optional)",
        "Όνομα Προτύπου XSLT (Προαιρετικό)"
      ),
      detail: txt(
        "Firmanıza özel logolu bir MySoft tasarım şablonu kullanacaksanız tam şablon adını (xsltName) ve varsa şablon seti kodunu (xsltSetCode) not alın. Boş bırakırsanız MySoft varsayılan genel tasarım kullanılır.",
        "If using a custom branded XSLT design, copy its exact xsltName (and optional xsltSetCode). Leave blank to use MySoft's default template.",
        "Αν χρησιμοποιείτε προσαρμοσμένο πρότυπο XSLT, αντιγράψτε το όνομα. Αλλιώς αφήστε το κενό."
      ),
    },
    {
      num: 6,
      title: txt(
        "E-İrsaliye Test Ortamı Bilgileri (Yalnızca Test İçin Opsiyonel)",
        "E-Waybill Sandbox Credentials (Optional)",
        "Δοκιμαστικά Στοιχεία Ηλ. Δελτίου (Προαιρετικό)"
      ),
      detail: txt(
        "E-İrsaliye testleri yapacaksanız MySoft test portalından ayrı Test Client ID / Test Client Secret alabilirsiniz. Test modu açıldığında canlı E-Fatura / E-Arşiv işlemleriniz kesinlikle etkilenmez.",
        "For e-Waybill testing only, use separate Sandbox credentials. Live e-Invoice/e-Archive remains untouched.",
        "Για δοκιμές δελτίου αποστολής, χρησιμοποιήστε ξεχωριστά Sandbox στοιχεία."
      ),
    },
  ];

  const faqItems = [
    {
      id: "auth",
      q: txt(
        '"Kullanıcı tanımsızdır" / invalid_client / kimlik doğrulama hatası',
        '"User undefined" / invalid_client / authentication error',
        'Σφάλμα αυθεντικοποίησης (invalid_client)'
      ),
      a: txt(
        "Client ID ve Client Secret değerlerinin başında/sonunda boşluk olmadığını, MySoft portalında erişim anahtarının aktif olduğunu ve CSV dosyasının canlı ortama ait olduğunu kontrol edin. Eski kullanıcı adı/şifre 1 Aralık 2026 sonrası yerine OAuth 2.0 anahtarlarına bırakılmaktadır.",
        "Check for extra spaces in Client ID / Client Secret, verify the key is active in MySoft Portal, and make sure you are not using Sandbox keys on the Live API URL.",
        "Ελέγξτε για κενά στα Client ID / Client Secret και ότι το κλειδί είναι ενεργό στο MySoft."
      ),
    },
    {
      id: "xslt",
      q: txt(
        '"Tasarım / XSLT bulunamadı" hatası',
        '"Design / XSLT not found" error',
        'Σφάλμα "Δεν βρέθηκε XSLT"'
      ),
      a: txt(
        "Entegratör sekmesindeki E-Arşiv / E-Fatura Şablon Adı alanlarının MySoft portalındaki şablon adıyla birebir (büyük/küçük harf dahil) aynı olması gerekir. Emin değilseniz bu alanları boş bırakarak kaydedin; sistem MySoft varsayılan genel tasarımını kullanır.",
        "Template names must match MySoft Portal exactly. If unsure, clear the XSLT fields and save so MySoft uses its default design.",
        "Τα ονόματα προτύπων πρέπει να ταιριάζουν ακριβώς. Αφήστε τα κενά για το προεπιλεγμένο."
      ),
    },
    {
      id: "series",
      q: txt(
        '"Aynı belge numarasından daha önce kayıt oluşturulmuştur" hatası',
        '"Duplicate document number" error',
        'Σφάλμα διπλότυπου αριθμού εγγράφου'
      ),
      a: txt(
        "MySoft portalında doğrudan kesilmiş faturalar/irsaliyeler nedeniyle sayaç geride kalmış olabilir. Seriler sekmesindeki 3 harfli ön ekleri doğrulayın; E-İrsaliye için 'Başlangıç / Son Sayacı' alanına portalda kesilen son numarayı yazıp kaydedin.",
        "Your sequence may lag behind documents issued directly in MySoft Portal. Verify 3-letter prefixes in the Series tab and set the last issued counter for e-Waybills.",
        "Επιβεβαιώστε τα προθέματα και ενημερώστε τον τελευταίο μετρητή στη καρτέλα Σειρές."
      ),
    },
    {
      id: "alias",
      q: txt(
        "E-Fatura yerine E-Arşiv veya yanlış posta kutusu (PK) uyarısı",
        "Wrong mailbox alias (PK) or e-Archive routing",
        "Λάθος alias ταχυδρομείου (PK)"
      ),
      a: txt(
        "GİB Kutusu sekmesinde yalnızca KENDİ firmanızın Gönderici Birim (GB) ve Posta Kutusu (PK) adreslerini girin. Alıcı müşterinin PK etiketi fatura kesilirken sistem tarafından GİB/MySoft üzerinden canlı olarak sorgulanır.",
        "Only enter YOUR company's GB/PK aliases in the GIB Aliases tab. Recipient PK aliases are looked up live from GIB/MySoft automatically.",
        "Καταχωρήστε μόνο τα δικά σας GB/PK alias. Των πελατών ανακτώνται αυτόματα."
      ),
    },
    {
      id: "token",
      q: txt(
        "OAuth 2.0 token süresi doluyor mu?",
        "Does the OAuth 2.0 token expire?",
        "Λήγει το token OAuth 2.0;"
      ),
      a: txt(
        "MySoft OAuth 2.0 tokenları 5 dakika (300 sn) geçerlidir ancak sistemimiz sürenin dolmasından önce otomatik olarak yeniler. Mağaza kullanıcısının manuel token yenilemesine gerek yoktur.",
        "MySoft tokens last 5 minutes (300s), and the platform automatically refreshes them before expiry — no manual action required.",
        "Τα tokens ανανεώνονται αυτόματα πριν λήξουν."
      ),
    },
  ];

  // COMPACT MODE: Slim progress & roadmap strip shown inside Entegratör tab
  if (mode === "compact") {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/90 dark:bg-slate-800/50 p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-1.5 rounded-lg bg-slate-900 text-white dark:bg-indigo-600 dark:text-white shrink-0">
              <BookOpen className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {txt("MySoft Kurulum Yol Haritası", "MySoft Setup Roadmap", "Οδηγός Ρύθμισης MySoft")}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                    completedCount === totalRequired
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
                      : allConfigFilled
                      ? "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800"
                      : "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800"
                  }`}
                >
                  {completedCount}/{totalRequired} {txt("adım tamam", "steps done", "βήματα")}
                </span>
              </div>
              <p className="text-[10px] text-slate-600 dark:text-slate-400">
                {completedCount === totalRequired
                  ? txt(
                      "MySoft API bağlantısı doğrulandı ve fatura kesmeye hazır.",
                      "MySoft API connection verified and ready.",
                      "Η σύνδεση MySoft επαληθεύτηκε."
                    )
                  : allConfigFilled
                  ? txt(
                      'Bilgiler girildi. "Ayarları Kaydet" yapıp "Bağlantıyı Test Et" ile doğrulayın.',
                      'Credentials filled. Click "Save Settings" and run "Test Connection".',
                      'Πατήστε "Αποθήκευση" και "Δοκιμή Σύνδεσης".'
                    )
                  : txt(
                      "Eksik adımları tamamlayarak kendi mağazanızın MySoft API bağlantısını birkaç dakikada açabilirsiniz.",
                      "Complete the steps below to connect your MySoft API in minutes.",
                      "Ολοκληρώστε τα βήματα για σύνδεση με MySoft."
                    )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab("guide")}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 transition-colors cursor-pointer shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>{txt("Detaylı Kurulum Rehberi", "Full Setup Guide", "Πλήρης Οδηγός")}</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        {/* Step pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {requiredSteps.map((step, idx) => (
            <button
              key={step.id}
              type="button"
              onClick={() => {
                if (step.id === "test" && onTestConnection) {
                  onTestConnection();
                } else {
                  onNavigateTab(step.targetTab);
                }
              }}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold border transition-colors cursor-pointer ${
                step.done
                  ? "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-800"
                  : "bg-white text-slate-700 border-slate-200 hover:border-indigo-400 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700"
              }`}
              title={step.desc}
            >
              {step.done ? (
                <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <Circle className="w-3 h-3 text-slate-400 shrink-0" />
              )}
              <span>
                {idx + 1}.{" "}
                {step.id === "oauth"
                  ? "OAuth 2.0 CSV"
                  : step.id === "vkn"
                  ? "VKN / TCKN"
                  : step.id === "alias"
                  ? txt("GİB Kutusu (GB)", "GIB Alias (GB)", "GB Alias")
                  : step.id === "prefixes"
                  ? txt("3 Harf Seriler", "Series Prefixes", "Σειρές")
                  : txt("Kaydet & Test", "Save & Test", "Δοκιμή")}
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // FULL MODE: Dedicated Kurulum Rehberi sub-tab documentation
  return (
    <div className="space-y-4">
      {/* Header & Progress Summary */}
      <div className="bg-slate-900 text-white rounded-2xl p-4 sm:p-5 border border-slate-800 shadow-sm space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-indigo-600 text-white rounded-xl shrink-0 mt-0.5">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white tracking-tight">
                {txt(
                  "MySoft API Entegrasyon Rehberi & Yol Haritası",
                  "MySoft API Integration Guide & Roadmap",
                  "Οδηγός Ενσωμάτωσης MySoft API"
                )}
              </h3>
              <p className="text-xs text-slate-300 mt-0.5 max-w-2xl">
                {txt(
                  "Mağazanızın GİB e-Fatura, e-Arşiv ve e-İrsaliye bağlantılarını MySoft portalı üzerinden alıp bu panelden kendi başınıza dakikalar içinde devreye alabilirsiniz.",
                  "Follow the two sections below to retrieve your credentials from MySoft Portal and activate e-Invoice, e-Archive, and e-Waybill directly from this panel.",
                  "Ακολουθήστε τα παρακάτω βήματα για να συνδέσετε το κατάστημά σας με το MySoft."
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="text-right">
              <div className="text-xs font-bold text-white">
                {completedCount} / {totalRequired} {txt("Adım Tamam", "Steps Done", "Βήματα")}
              </div>
              <div className="text-[10px] text-slate-300">
                {progressPct === 100
                  ? txt("Canlı kullanıma hazır", "Ready for production", "Έτοιμο")
                  : txt(`%${progressPct} hazır`, `${progressPct}% ready`, `${progressPct}% έτοιμο`)}
              </div>
            </div>
          </div>
        </div>

        {/* Progress bar */}
        <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              progressPct === 100 ? "bg-emerald-400" : "bg-indigo-400"
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Important Dec 2026 OAuth notice */}
        {!hasClientCreds && (
          <div className="flex items-start gap-2 rounded-xl bg-amber-500/15 border border-amber-400/40 px-3 py-2 text-[11px] text-amber-100">
            <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <span>
              {hasLegacyCreds
                ? txt(
                    "Dikkat: Eski kullanıcı adı/şifre bilginiz kayıtlı ancak 1 Aralık 2026 itibarıyla MySoft OAuth 2.0 (Client ID & Client Secret) zorunludur. En kısa sürede CSV anahtarınızı yüklemenizi öneririz.",
                    "Notice: Legacy username/password is configured, but MySoft requires OAuth 2.0 (Client ID & Client Secret) from Dec 1, 2026. Please import your CSV access key.",
                    "Προσοχή: Το MySoft απαιτεί OAuth 2.0 (Client ID & Client Secret) από 1 Δεκ 2026."
                  )
                : txt(
                    "Önemli: MySoft'ta 1 Aralık 2026 itibarıyla eski kullanıcı adı/şifre yerine OAuth 2.0 (Client ID & Client Secret) erişim anahtarı zorunludur.",
                    "Important: Starting Dec 1, 2026, MySoft requires OAuth 2.0 (Client ID & Client Secret) access keys instead of legacy username/password.",
                    "Σημαντικό: Από 1 Δεκ 2026 απαιτείται κλειδί OAuth 2.0 (Client ID & Client Secret)."
                  )}
            </span>
          </div>
        )}
      </div>

      {/* Main Two-Column Guide */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Column A: MySoft Portal Steps */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                  {txt("1. MySoft Panelinden Yapılacaklar", "1. Steps in MySoft Portal", "1. Βήματα στο MySoft Portal")}
                </h4>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  {txt("Gerekli anahtar ve firma bilgilerini hazırlayın.", "Gather your keys and company codes.", "Συγκεντρώστε τα κλειδιά και στοιχεία.")}
                </p>
              </div>
            </div>
          </div>

          <ol className="space-y-2.5">
            {portalSteps.map((st) => (
              <li
                key={st.num}
                className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-700/60"
              >
                <span className="w-5 h-5 rounded-full bg-slate-900 text-white dark:bg-indigo-600 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {st.num}
                </span>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {st.title}
                    </span>
                    {st.badge && (
                      <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-100 text-amber-800 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800">
                        {st.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                    {st.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          {/* Standard API Endpoints Reference */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {txt("Standart MySoft API Adresleri (Otomatik Tanımlı)", "Default MySoft API URLs", "Προεπιλεγμένα MySoft API URLs")}
            </div>
            {[
              {
                key: "live",
                label: txt("Canlı (E-Fatura / E-Arşiv / E-İrsaliye)", "Live (Production)", "Ζωντανό"),
                url: "https://edocumentapi.mysoft.com.tr/api",
              },
              {
                key: "test",
                label: txt("Test / Sandbox (Yalnızca E-İrsaliye Test)", "Sandbox (e-Waybill Testing)", "Sandbox"),
                url: "https://test-edocumentapi.mysoft.com.tr/api",
              },
            ].map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-100/80 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700"
              >
                <div className="min-w-0">
                  <div className="text-[9px] font-semibold text-slate-500 dark:text-slate-400">
                    {item.label}
                  </div>
                  <div className="text-[11px] font-mono font-semibold text-slate-800 dark:text-slate-100 truncate">
                    {item.url}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => copyValue(item.key, item.url)}
                  className="p-1.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer shrink-0"
                  title={txt("Adresi Kopyala", "Copy URL", "Αντιγραφή")}
                >
                  {copiedKey === item.key ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Column B: Store Panel Live Checklist */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-3 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                  {txt("2. Mağaza Panelinden Yapılacaklar", "2. Steps in Store Panel", "2. Βήματα στον Πίνακα Καταστήματος")}
                </h4>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  {txt("Her adım mevcut ayarlarınıza göre otomatik işaretlenir.", "Steps update automatically from your live settings.", "Τα βήματα ενημερώνονται αυτόματα.")}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 flex-1">
            {requiredSteps.map((step, idx) => (
              <div
                key={step.id}
                className={`p-2.5 rounded-xl border flex items-start justify-between gap-3 ${
                  step.done
                    ? "bg-emerald-50/70 border-emerald-200 dark:bg-emerald-950/25 dark:border-emerald-800/70"
                    : "bg-slate-50/80 border-slate-200 dark:bg-slate-800/40 dark:border-slate-700/70"
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  {step.done ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {idx + 1}. {step.title}
                    </div>
                    <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300 mt-0.5">
                      {step.desc}
                    </p>
                  </div>
                </div>

                {step.id !== "test" ? (
                  <button
                    type="button"
                    onClick={() => onNavigateTab(step.targetTab)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 cursor-pointer shrink-0 transition-colors"
                  >
                    {step.targetTab === "integrator" && <Key className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />}
                    {step.targetTab === "gib" && <ShieldCheck className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />}
                    {step.targetTab === "prefixes" && <Tag className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />}
                    <span>{step.actionLabel}</span>
                  </button>
                ) : (
                  <span
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold shrink-0 ${
                      step.done
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200"
                        : "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                    }`}
                  >
                    {step.done ? txt("Başarılı", "Verified", "Επιτυχές") : txt("Bekliyor", "Pending", "Εκκρεμεί")}
                  </span>
                )}
              </div>
            ))}

            {/* Optional items note */}
            <div className="p-2.5 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200/70 dark:border-indigo-800/50 space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-indigo-900 dark:text-indigo-200">
                <FlaskConical className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span>{txt("Opsiyonel Alanlar (Zorunlu Değil)", "Optional Fields", "Προαιρετικά Πεδία")}</span>
              </div>
              <ul className="text-[11px] text-indigo-900/80 dark:text-indigo-200/90 space-y-0.5 pl-4 list-disc">
                <li>
                  {txt(
                    hasCustomXslt
                      ? "Özel XSLT şablon bilgisi girilmiş durumda."
                      : "XSLT Şablon Adı & Set Kodu boş bırakılırsa MySoft'un varsayılan genel fatura tasarımı kullanılır.",
                    hasCustomXslt
                      ? "Custom XSLT template mapping is configured."
                      : "Leave XSLT Name & Set Code blank to use MySoft's default template.",
                    "Αφήστε τα πεδία XSLT κενά για το προεπιλεγμένο πρότυπο."
                  )}
                </li>
                <li>
                  {txt(
                    "Tenant ID, Connector GUID, E-Arşiv UUID ve Statik Token alanları yalnızca MySoft tarafından özel olarak iletildiyse doldurulmalıdır.",
                    "Tenant ID, Connector GUID, E-Archive UUID, and Static Token are only needed if specifically provided by MySoft.",
                    "Τα επιπλέον πεδία συμπληρώνονται μόνο αν δοθούν ειδικά από το MySoft."
                  )}
                </li>
                <li className="flex items-start gap-1">
                  <Truck className="w-3 h-3 mt-1 shrink-0 hidden" />
                  <span>
                    {txt(
                      "E-İrsaliye kullanıyorsanız yukarıdaki E-İrsaliye anahtarını açıp testleri canlı E-Fatura'yı etkilemeyen Sandbox modunda yapabilirsiniz.",
                      "If using e-Waybill, enable the E-Waybill toggle and test safely using the isolated Sandbox mode.",
                      "Για το δελτίο αποστολής, ενεργοποιήστε το διακόπτη και δοκιμάστε σε λειτουργία Sandbox."
                    )}
                  </span>
                </li>
              </ul>
            </div>
          </div>

          {/* Action footer */}
          <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2 justify-end">
            {onSaveBranding && (
              <button
                type="button"
                onClick={onSaveBranding}
                disabled={savingBranding}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer disabled:opacity-50 transition-colors"
              >
                {savingBranding ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>{txt("Ayarları Kaydet", "Save Settings", "Αποθήκευση")}</span>
              </button>
            )}
            {onTestConnection && (
              <button
                type="button"
                onClick={onTestConnection}
                disabled={testingEInvoice}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 cursor-pointer disabled:opacity-50 transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${testingEInvoice ? "animate-spin" : ""}`} />
                <span>
                  {testingEInvoice
                    ? txt("Test Ediliyor...", "Testing...", "Δοκιμή...")
                    : txt("Bağlantıyı Test Et", "Test Connection", "Δοκιμή Σύνδεσης")}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Troubleshooting Accordion */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-2.5">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
          <HelpCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
            {txt("Sık Karşılaşılan Hatalar ve Hızlı Çözüm", "Common Errors & Quick Fixes", "Συχνά Σφάλματα & Λύσεις")}
          </h4>
        </div>

        <div className="space-y-1.5">
          {faqItems.map((item) => {
            const isOpen = openFaqId === item.id;
            return (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 dark:border-slate-700/80 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                  className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left bg-slate-50/70 dark:bg-slate-800/40 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                >
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {item.q}
                  </span>
                  {isOpen ? (
                    <ChevronUp className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-3 py-2 text-[11px] leading-relaxed text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border-t border-slate-200/70 dark:border-slate-800">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
