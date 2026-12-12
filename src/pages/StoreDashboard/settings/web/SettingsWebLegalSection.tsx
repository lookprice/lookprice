import React from "react";
import {
  ExternalLink,
  ShieldCheck,
  Sparkles,
  Languages,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import {
  generateDefaultPrivacyPolicy,
  generateDefaultDeliveryAndReturnPolicy,
  generateDefaultDistanceSalesAgreement,
  generateDefaultPreInfoForm,
  resolveStoreLegalProfile,
} from "../../../../utils/shopLegalGenerator";
import { IyzicoPaymentBadges } from "../../../../components/showcase/IyzicoPaymentBadges";

interface SettingsWebLegalSectionProps {
  branding: any;
  onBrandingChange: (field: string, value: any) => void;
  lang: string;
  multilangEnabled: boolean;
  legalLangMode: "tr" | "en";
  setLegalLangMode: (mode: "tr" | "en") => void;
  translatingContent: boolean;
  handleTranslateStoreContent: (switchToEnTab?: boolean) => Promise<void>;
}

export const SettingsWebLegalSection: React.FC<SettingsWebLegalSectionProps> = ({
  branding,
  onBrandingChange,
  lang,
  multilangEnabled,
  legalLangMode,
  setLegalLangMode,
  translatingContent,
  handleTranslateStoreContent,
}) => {
  const txt = (tr: string, en: string, el: string) =>
    lang === "tr" ? tr : lang === "el" ? el : en;

  const legalProfile = resolveStoreLegalProfile(branding);

  return (
    <div className="space-y-4">
      {/* iyzico & Sanal POS Yasal Uyumluluk Başlığı + Resmi Firma Bilgilerinden Otomatik Doldur */}
      <div className="bg-gradient-to-r from-blue-50 via-indigo-50/70 to-slate-50 dark:from-slate-900 dark:via-indigo-950/30 dark:to-slate-900 p-4 rounded-2xl border border-blue-200/80 dark:border-indigo-900/60 shadow-xs flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
              {txt(
                'iyzico Sanal POS & E-Ticaret Yasal Uyumluluk Paketi',
                'iyzico Virtual POS & E-Commerce Legal Compliance Suite',
                'Πακέτο Νομικής Συμμόρφωσης iyzico & E-Commerce'
              )}
            </h3>
            <span className="text-[9px] font-black px-2 py-0.5 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 rounded-md border border-emerald-300 dark:border-emerald-800">
              {txt('Aktif & Resmi Bilgilerden Beslenir', 'Active & Synced with Official Info', 'Ενεργό')}
            </span>
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
            {txt(
              'Gizlilik Politikası, Teslimat ve İade, Mesafeli Satış Sözleşmesi, Ön Bilgilendirme Formu ile "iyzico ile Öde", Visa ve MasterCard logoları mağaza vitrininizde ve ödeme adımında resmi firma bilgilerinizden (Ünvan, Vergi Dairesi/VKN, MERSİS, Adres, Telefon) otomatik olarak beslenir.',
              'Privacy Policy, Delivery & Return, Distance Sales Agreement, Pre-Information Form and "Pay with iyzico", Visa & MasterCard logos are automatically populated on your storefront and checkout from your official company credentials.',
              'Οι νομικές σελίδες και τα λογότυπα πληρωμών ενημερώνονται αυτόματα από τα επίσημα στοιχεία της εταιρείας σας.'
            )}
          </p>
          <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-600 dark:text-slate-400">
            <span>
              <strong className="text-slate-800 dark:text-slate-200">Resmi Ünvan:</strong>{" "}
              {legalProfile.legalName}
            </span>
            {legalProfile.taxNumber && (
              <span>
                <strong className="text-slate-800 dark:text-slate-200">VKN / VD:</strong>{" "}
                {[legalProfile.taxOffice, legalProfile.taxNumber].filter(Boolean).join(" / ")}
              </span>
            )}
            <span>
              <strong className="text-slate-800 dark:text-slate-200">Adres:</strong>{" "}
              {legalProfile.address}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {multilangEnabled && (
            <>
              <div className="inline-flex items-center p-0.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xs">
                <button
                  type="button"
                  onClick={() => setLegalLangMode('tr')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                    legalLangMode === 'tr'
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  TR Türkçe
                </button>
                <button
                  type="button"
                  onClick={() => setLegalLangMode('en')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                    legalLangMode === 'en'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  EN English
                </button>
              </div>

              <button
                type="button"
                disabled={translatingContent}
                onClick={() => handleTranslateStoreContent(true)}
                className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer disabled:opacity-60"
              >
                {translatingContent ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Languages className="w-3.5 h-3.5" />
                )}
                <span>{txt('İngilizceye Çevir (AI)', 'Translate to EN (AI)', 'Μετάφραση EN')}</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => {
              const privacyText = generateDefaultPrivacyPolicy(branding, "tr");
              const deliveryReturnText = generateDefaultDeliveryAndReturnPolicy(branding, "tr");
              const salesAgreementText = generateDefaultDistanceSalesAgreement(branding, "tr");
              const preInfoText = generateDefaultPreInfoForm(branding, "tr");
              const nextLegal: Record<string, any> = {
                ...(branding?.legal_pages || {}),
                privacy_policy: privacyText,
                kvkk: privacyText,
                delivery_return: deliveryReturnText,
                return_policy: deliveryReturnText,
                shipping_policy: deliveryReturnText,
                sales_agreement: salesAgreementText,
                pre_info: preInfoText,
              };
              if (multilangEnabled) {
                const privacyEn = generateDefaultPrivacyPolicy(branding, "en");
                const deliveryEn = generateDefaultDeliveryAndReturnPolicy(branding, "en");
                const salesEn = generateDefaultDistanceSalesAgreement(branding, "en");
                const preInfoEn = generateDefaultPreInfoForm(branding, "en");
                nextLegal.privacy_policy_en = privacyEn;
                nextLegal.kvkk_en = privacyEn;
                nextLegal.delivery_return_en = deliveryEn;
                nextLegal.return_policy_en = deliveryEn;
                nextLegal.shipping_policy_en = deliveryEn;
                nextLegal.sales_agreement_en = salesEn;
                nextLegal.pre_info_en = preInfoEn;
              }
              onBrandingChange("legal_pages", nextLegal);
              toast.success(
                multilangEnabled
                  ? txt("Resmi bilgilerinizle TR ve EN sözleşmeler yenilendi.", "TR & EN contracts regenerated from official info.", "Ανανεώθηκαν.")
                  : txt("Resmi bilgilerinizle sözleşmeler yenilendi.", "Contracts regenerated from official info.", "Ανανεώθηκαν.")
              );
            }}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {txt(
              'Resmi Firma Bilgilerinden Sözleşmeleri Oluştur / Yenile',
              'Generate / Refresh Contracts from Official Info',
              'Δημιουργία Συμβάσεων από Επίσημα Στοιχεία'
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 1. GİZLİLİK POLİTİKASI & KVKK */}
        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-2">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <span>{txt('Gizlilik Politikası ve KVKK Aydınlatma Metni', 'Privacy Policy & KVKK Notice', 'Πολιτική Απορρήτου')}</span>
              {multilangEnabled && legalLangMode === 'en' && (
                <span className="px-1.5 py-0.5 text-[9px] font-black bg-indigo-600 text-white rounded">EN</span>
              )}
            </h3>
            <span className="text-[9px] font-bold px-2 py-0.5 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-md border border-blue-200 dark:border-blue-800">
              iyzico & Yasal Zorunlu
            </span>
          </div>
          <textarea
            className="w-full h-40 p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/20 resize-y"
            value={
              multilangEnabled && legalLangMode === 'en'
                ? (typeof branding?.legal_pages?.privacy_policy_en === 'string'
                    ? branding?.legal_pages?.privacy_policy_en
                    : branding?.legal_pages?.privacy_policy_en?.content) ||
                  (typeof branding?.legal_pages?.kvkk_en === 'string'
                    ? branding?.legal_pages?.kvkk_en
                    : branding?.legal_pages?.kvkk_en?.content) ||
                  generateDefaultPrivacyPolicy(branding, "en")
                : (typeof branding?.legal_pages?.privacy_policy === 'string'
                    ? branding?.legal_pages?.privacy_policy
                    : branding?.legal_pages?.privacy_policy?.content) ||
                  (typeof branding?.legal_pages?.kvkk === 'string'
                    ? branding?.legal_pages?.kvkk
                    : branding?.legal_pages?.kvkk?.content) ||
                  generateDefaultPrivacyPolicy(branding, "tr")
            }
            onChange={(e) =>
              onBrandingChange(
                "legal_pages",
                multilangEnabled && legalLangMode === 'en'
                  ? {
                      ...branding?.legal_pages,
                      privacy_policy_en: e.target.value,
                      kvkk_en: e.target.value,
                    }
                  : {
                      ...branding?.legal_pages,
                      privacy_policy: e.target.value,
                      kvkk: e.target.value,
                    }
              )
            }
          />
          <div className="p-2.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
            <div className="min-w-0 pr-2">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                {txt('Doğrudan Yasal Sayfa URL', 'Direct Legal Page URL', 'Σύνδεσμος')}
              </p>
              <code className="text-[10px] text-indigo-600 dark:text-indigo-400 font-mono break-all font-bold">
                {window.location.origin}/api/public/store/{branding?.slug}/privacy{multilangEnabled && legalLangMode === 'en' ? '?lang=en' : ''}
              </code>
            </div>
            <a
              href={`${window.location.origin}/api/public/store/${branding?.slug}/privacy${multilangEnabled && legalLangMode === 'en' ? '?lang=en' : ''}`}
              target="_blank"
              rel="noreferrer"
              className="p-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-500 hover:text-indigo-600 transition-colors shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* 2. TESLİMAT VE İADE KOŞULLARI */}
        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-2">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <span>{txt('Teslimat ve İade Koşulları', 'Delivery & Return Conditions', 'Όροι Παράδοσης & Επιστροφής')}</span>
              {multilangEnabled && legalLangMode === 'en' && (
                <span className="px-1.5 py-0.5 text-[9px] font-black bg-indigo-600 text-white rounded">EN</span>
              )}
            </h3>
            <span className="text-[9px] font-bold px-2 py-0.5 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-md border border-blue-200 dark:border-blue-800">
              iyzico & Merchant Zorunlu
            </span>
          </div>
          <textarea
            className="w-full h-40 p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/20 resize-y"
            value={
              multilangEnabled && legalLangMode === 'en'
                ? (typeof branding?.legal_pages?.delivery_return_en === 'string'
                    ? branding?.legal_pages?.delivery_return_en
                    : branding?.legal_pages?.delivery_return_en?.content) ||
                  (typeof branding?.legal_pages?.return_policy_en === 'string'
                    ? branding?.legal_pages?.return_policy_en
                    : branding?.legal_pages?.return_policy_en?.content) ||
                  generateDefaultDeliveryAndReturnPolicy(branding, "en")
                : (typeof branding?.legal_pages?.delivery_return === 'string'
                    ? branding?.legal_pages?.delivery_return
                    : branding?.legal_pages?.delivery_return?.content) ||
                  (typeof branding?.legal_pages?.return_policy === 'string'
                    ? branding?.legal_pages?.return_policy
                    : branding?.legal_pages?.return_policy?.content) ||
                  generateDefaultDeliveryAndReturnPolicy(branding, "tr")
            }
            onChange={(e) =>
              onBrandingChange(
                "legal_pages",
                multilangEnabled && legalLangMode === 'en'
                  ? {
                      ...branding?.legal_pages,
                      delivery_return_en: e.target.value,
                      return_policy_en: e.target.value,
                      shipping_policy_en: e.target.value,
                    }
                  : {
                      ...branding?.legal_pages,
                      delivery_return: e.target.value,
                      return_policy: e.target.value,
                      shipping_policy: e.target.value,
                    }
              )
            }
          />
          <div className="p-2.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
            <div className="min-w-0 pr-2">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                {txt('Doğrudan Yasal Sayfa URL', 'Direct Legal Page URL', 'Σύνδεσμος')}
              </p>
              <code className="text-[10px] text-indigo-600 dark:text-indigo-400 font-mono break-all font-bold">
                {window.location.origin}/api/public/store/{branding?.slug}/delivery-return{multilangEnabled && legalLangMode === 'en' ? '?lang=en' : ''}
              </code>
            </div>
            <a
              href={`${window.location.origin}/api/public/store/${branding?.slug}/delivery-return${multilangEnabled && legalLangMode === 'en' ? '?lang=en' : ''}`}
              target="_blank"
              rel="noreferrer"
              className="p-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-500 hover:text-indigo-600 transition-colors shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* 3. MESAFELİ SATIŞ SÖZLEŞMESİ (TARAFLAR, YASAL MEVZUAT, TESLİMAT-İADE) */}
        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-2">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <span>{txt('Mesafeli Satış Sözleşmesi (Taraflar & Yasal Mevzuat)', 'Distance Sales Agreement', 'Σύμβαση Πώλησης εξ Αποστάσεως')}</span>
              {multilangEnabled && legalLangMode === 'en' && (
                <span className="px-1.5 py-0.5 text-[9px] font-black bg-indigo-600 text-white rounded">EN</span>
              )}
            </h3>
            <span className="text-[9px] font-bold px-2 py-0.5 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-md border border-blue-200 dark:border-blue-800">
              iyzico & 6502 Kanun Zorunlu
            </span>
          </div>
          <textarea
            className="w-full h-40 p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/20 resize-y"
            value={
              multilangEnabled && legalLangMode === 'en'
                ? (typeof branding?.legal_pages?.sales_agreement_en === 'string'
                    ? branding?.legal_pages?.sales_agreement_en
                    : branding?.legal_pages?.sales_agreement_en?.content) ||
                  generateDefaultDistanceSalesAgreement(branding, "en")
                : (typeof branding?.legal_pages?.sales_agreement === 'string'
                    ? branding?.legal_pages?.sales_agreement
                    : branding?.legal_pages?.sales_agreement?.content) ||
                  generateDefaultDistanceSalesAgreement(branding, "tr")
            }
            onChange={(e) =>
              onBrandingChange(
                "legal_pages",
                multilangEnabled && legalLangMode === 'en'
                  ? {
                      ...branding?.legal_pages,
                      sales_agreement_en: e.target.value,
                    }
                  : {
                      ...branding?.legal_pages,
                      sales_agreement: e.target.value,
                    }
              )
            }
          />
          <div className="p-2.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
            <div className="min-w-0 pr-2">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                {txt('Doğrudan Yasal Sayfa URL', 'Direct Legal Page URL', 'Σύνδεσμος')}
              </p>
              <code className="text-[10px] text-indigo-600 dark:text-indigo-400 font-mono break-all font-bold">
                {window.location.origin}/api/public/store/{branding?.slug}/distance-sales-agreement{multilangEnabled && legalLangMode === 'en' ? '?lang=en' : ''}
              </code>
            </div>
            <a
              href={`${window.location.origin}/api/public/store/${branding?.slug}/distance-sales-agreement${multilangEnabled && legalLangMode === 'en' ? '?lang=en' : ''}`}
              target="_blank"
              rel="noreferrer"
              className="p-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-500 hover:text-indigo-600 transition-colors shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* 4. HAKKIMIZDA METNİ, MAĞAZA AÇIKLAMASI VE LOGOLAR */}
        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <span>{txt('Hakkımızda, Footer Açıklaması & Ödeme Logoları', 'About Store, Footer Description & Logos', 'Σχετικά με Εμάς & Λογότυπα')}</span>
              {multilangEnabled && legalLangMode === 'en' && (
                <span className="px-1.5 py-0.5 text-[9px] font-black bg-indigo-600 text-white rounded">EN</span>
              )}
            </h3>
            <span className="text-[9px] font-bold px-2 py-0.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-md border border-emerald-200 dark:border-emerald-800">
              Kurumsal & Logolar
            </span>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {multilangEnabled && legalLangMode === 'en'
                ? 'About Us Text (English)'
                : txt('Hakkımızda Metni (About Us)', 'About Us Text', 'Σχετικά με Εμάς')}
            </label>
            <textarea
              className="w-full h-24 p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/20 resize-y"
              value={
                multilangEnabled && legalLangMode === 'en'
                  ? (branding?.about_text_en || "")
                  : (branding?.about_text || "")
              }
              onChange={(e) =>
                onBrandingChange(
                  multilangEnabled && legalLangMode === 'en' ? "about_text_en" : "about_text",
                  e.target.value
                )
              }
              placeholder={
                multilangEnabled && legalLangMode === 'en'
                  ? "Write English About Us story for international visitors..."
                  : txt('Mağazanız hakkında kurumsal bilgi metni yazın...', 'Write company background information...', 'Γράψτε πληροφορίες σχετικά με το κατάστημά σας...')
              }
            />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {multilangEnabled && legalLangMode === 'en'
                ? 'Footer Store Summary / Slogan (English)'
                : txt('Footer Kısa Mağaza Açıklaması / Slogan', 'Footer Store Description / Slogan', 'Περιγραφή Footer')}
            </label>
            <input
              type="text"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/20"
              value={
                multilangEnabled && legalLangMode === 'en'
                  ? (branding?.description_en || branding?.slogan_en || "")
                  : (branding?.description || branding?.slogan || "")
              }
              onChange={(e) =>
                onBrandingChange(
                  multilangEnabled && legalLangMode === 'en' ? "description_en" : "description",
                  e.target.value
                )
              }
              placeholder={
                multilangEnabled && legalLangMode === 'en'
                  ? "Short English brand summary shown in website footer..."
                  : txt('Alt bilgi (footer) alanında görünecek kısa tanıtım metni...', 'Short footer description...', 'Περιγραφή...')
              }
            />
          </div>
          <div className="pt-1">
            <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
              {txt('Vitrinde ve Ödeme Ekranında Gösterilen Resmi Logolar', 'Official Logos Displayed on Storefront & Checkout', 'Επίσημα Λογότυπα')}
            </p>
            <IyzicoPaymentBadges variant="checkout" lang={lang} />
          </div>
        </div>
      </div>
    </div>
  );
};
