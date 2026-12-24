import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { ShopThemeStudio, StudioTab } from "../../../components/dashboard/ShopThemeStudio";
import { HorecaThemeStudio } from "../../../components/dashboard/HorecaThemeStudio";
import { BookstoreThemeStudio } from "../../../components/dashboard/BookstoreThemeStudio";
import { WebReviewsAndAlertsPanel } from "../../../components/dashboard/WebReviewsAndAlertsPanel";
import { resolveDomainId } from "../../../utils/sectorCapability";
import { normalizeImageUrl } from "../../../utils/imageUtils";
import {
  Palette,
  FileText,
  Share2,
  BarChart3,
  Save,
  RefreshCw,
  MessageCircle,
  Image as ImageIcon,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "../../../services/api";
import {
  isStoreMultilangEnabled,
  isStoreCurrencyConverterEnabled,
  getStoreAllowedCurrencies,
} from "../../../utils/storefrontTranslation";
import {
  generateDefaultPrivacyPolicy,
  generateDefaultDeliveryAndReturnPolicy,
  generateDefaultDistanceSalesAgreement,
  generateDefaultPreInfoForm,
} from "../../../utils/shopLegalGenerator";
import { SettingsWebBrandSection } from "./web/SettingsWebBrandSection";
import { SettingsWebLegalSection } from "./web/SettingsWebLegalSection";
import { SettingsWebContactSection } from "./web/SettingsWebContactSection";
import { SettingsWebAnalyticsSection } from "./web/SettingsWebAnalyticsSection";

interface SettingsWebTabProps {
  branding: any;
  onBrandingChange: (field: string, value: any) => void;
  lang: string;
  isPortfolio: boolean;
  currentUser: any;
  emails: string[];
  phones: string[];
  updateEmail: (index: number, value: string) => void;
  removeEmail: (index: number) => void;
  addEmail: () => void;
  updatePhone: (index: number, value: string) => void;
  removePhone: (index: number) => void;
  addPhone: () => void;
  onLogoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onFaviconUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBannerUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  users: any[];
  onAddUser: () => void;
  onDeleteUser: (id: number) => void;
  onSaveBranding?: () => void;
  savingBranding?: boolean;
}

export const SettingsWebTab = ({
  branding,
  onBrandingChange,
  lang,
  isPortfolio,
  currentUser: _currentUser,
  emails,
  phones,
  updateEmail,
  removeEmail,
  addEmail,
  updatePhone,
  removePhone,
  addPhone,
  onLogoUpload,
  onFaviconUpload,
  onBannerUpload,
  users: _users,
  onAddUser: _onAddUser,
  onDeleteUser: _onDeleteUser,
  onSaveBranding,
  savingBranding,
}: SettingsWebTabProps) => {
  const txt = (tr: string, en: string, el: string) => (lang === "tr" ? tr : lang === "el" ? el : en);
  const [logoLoadError, setLogoLoadError] = useState(false);
  const normalizedLogoUrl = normalizeImageUrl(branding?.logo_url);
  const normalizedFaviconUrl = normalizeImageUrl(branding?.favicon_url);

  useEffect(() => {
    setLogoLoadError(false);
  }, [branding?.logo_url]);

  const domainId = resolveDomainId(branding);
  const isCafeRestaurant = domainId === 'HORECA' || domainId === 'HOTEL';
  const isBookstore = domainId === 'BOOKSTORE';
  const isCorporateWebsite = Boolean(
    String(domainId) === 'CORPORATE_WEB' ||
    branding?.store_type === 'corporate_website' ||
    branding?.store_type === 'corporate' ||
    branding?.store_type === 'website' ||
    branding?.store_type === 'weblp' ||
    branding?.page_layout_settings?.sector === 'corporate_website' ||
    branding?.page_layout_settings?.sector === 'corporate' ||
    branding?.page_layout_settings?.sector === 'weblp' ||
    branding?.sector === 'corporate_website'
  );

  const isShopRetail = !isPortfolio && !isCafeRestaurant && !isBookstore && !isCorporateWebsite;

  const [activeSubTab, setActiveSubTab] = useState<'brand' | 'theme' | 'labels' | 'legal' | 'contact' | 'analytics' | 'reviews_alerts'>('brand');
  const [requestedStudioTab, setRequestedStudioTab] = useState<StudioTab | null>(null);
  const [translatingCatalog, setTranslatingCatalog] = useState(false);
  const [translatingContent, setTranslatingContent] = useState(false);
  const [translateProgressText, setTranslateProgressText] = useState("");
  const [legalLangMode, setLegalLangMode] = useState<'tr' | 'en'>('tr');

  const multilangEnabled = isStoreMultilangEnabled(branding);
  const currencyConverterEnabled = isStoreCurrencyConverterEnabled(branding);
  const allowedCurrencies = getStoreAllowedCurrencies(branding);

  const handleToggleMultilang = (enabled: boolean) => {
    const newMeta = { ...(branding?.meta_settings && typeof branding.meta_settings === "object" ? branding.meta_settings : {}), storefront_multilang_enabled: enabled };
    onBrandingChange("meta_settings", newMeta);
    onBrandingChange("storefront_multilang_enabled", enabled);
  };

  const handleToggleCurrencyConverter = (enabled: boolean) => {
    const newMeta = { ...(branding?.meta_settings && typeof branding.meta_settings === "object" ? branding.meta_settings : {}), storefront_currency_converter_enabled: enabled };
    onBrandingChange("meta_settings", newMeta);
    onBrandingChange("storefront_currency_converter_enabled", enabled);
  };

  const handleToggleAllowedCurrency = (code: "TRY" | "USD" | "EUR" | "GBP") => {
    const current = new Set(allowedCurrencies);
    if (current.has(code)) {
      if (current.size <= 1) {
        toast.info(txt("En az 1 para birimi seçili kalmalıdır.", "At least 1 currency must remain selected.", "Τουλάχιστον 1 νόμισμα."));
        return;
      }
      current.delete(code);
    } else {
      current.add(code);
    }
    const nextList = Array.from(current);
    const newMeta = { ...(branding?.meta_settings && typeof branding.meta_settings === "object" ? branding.meta_settings : {}), storefront_allowed_currencies: nextList };
    onBrandingChange("meta_settings", newMeta);
    onBrandingChange("storefront_allowed_currencies", nextList);
  };

  const handleBatchTranslateCatalog = async (forceAll: boolean = false) => {
    const sid = branding?.id ? Number(branding.id) : undefined;
    try {
      setTranslatingCatalog(true);
      let totalTranslated = 0;
      let loops = 0;
      let remaining = 0;

      // Process up to 6 batches of 40 products cleanly
      do {
        setTranslateProgressText(
          totalTranslated > 0
            ? txt(`${totalTranslated} ürün çevrildi, devam ediliyor...`, `Translated ${totalTranslated}, continuing...`, `${totalTranslated}...`)
            : txt("Ürünler İngilizceye çevriliyor...", "Translating catalog to English...", "Μετάφραση...")
        );
        const res = await api.translateStoreProducts({
          storeId: sid,
          onlyUntranslated: !forceAll || loops > 0,
          limit: 40,
        });
        const data = res?.data || res;
        if (!data?.success) {
          throw new Error(data?.error || "Çeviri başarısız oldu");
        }
        const batchCount = Number(data.translatedCount || 0);
        totalTranslated += batchCount;
        remaining = Number(data.remainingCount || 0);
        loops++;
        if (batchCount === 0) break;
      } while (remaining > 0 && loops < 6);

      if (totalTranslated === 0) {
        toast.info(
          txt(
            "Tüm ürünlerinizin İngilizce çevirisi zaten güncel.",
            "All products already have English translations.",
            "Όλα τα προϊόντα έχουν ήδη μεταφραστεί."
          )
        );
      } else {
        toast.success(
          txt(
            `${totalTranslated} ürün ve açıklaması İngilizceye çevrilerek veritabanına kaydedildi.`,
            `${totalTranslated} products translated to English and saved.`,
            `${totalTranslated} προϊόντα μεταφράστηκαν.`
          )
        );
      }
    } catch (err: any) {
      toast.error(err?.message || txt("Çeviri sırasında hata oluştu.", "Translation error occurred.", "Σφάλμα."));
    } finally {
      setTranslatingCatalog(false);
      setTranslateProgressText("");
    }
  };

  const handleTranslateStoreContent = async (switchToEnTab: boolean = false) => {
    const sid = branding?.id ? Number(branding.id) : undefined;
    const lp = branding?.legal_pages || {};
    const extractTxt = (v: any) => (typeof v === "string" ? v.trim() : typeof v?.content === "string" ? v.content.trim() : "");

    const rawPrivacy = extractTxt(lp.privacy_policy) || extractTxt(lp.kvkk);
    const rawDelivery = extractTxt(lp.delivery_return) || extractTxt(lp.return_policy);
    const rawSales = extractTxt(lp.sales_agreement);
    const rawPreInfo = extractTxt(lp.pre_info);

    const fieldsToTranslate: Record<string, any> = {
      about_text: branding?.about_text || "",
      description: branding?.description || "",
      slogan: branding?.slogan || "",
      whatsapp_welcome_message: branding?.whatsapp_welcome_message || "",
      hero_title: branding?.hero_title || "",
      hero_subtitle: branding?.hero_subtitle || "",
      meta_title: branding?.meta_settings?.meta_title || "",
      meta_description: branding?.meta_settings?.meta_description || "",
      privacy_policy: rawPrivacy,
      delivery_return: rawDelivery,
      sales_agreement: rawSales,
      pre_info: rawPreInfo,
    };

    if (Array.isArray(branding?.faq) && branding.faq.length > 0) {
      fieldsToTranslate.faq = branding.faq;
    }

    try {
      setTranslatingContent(true);
      const res = await api.translateStoreContent({
        storeId: sid,
        fields: fieldsToTranslate,
      });
      const data = res?.data || res;
      if (!data?.success) {
        throw new Error(data?.error || "Kurumsal içerik çevirisi başarısız oldu");
      }

      const tr = data.translations || {};
      if (tr.about_text_en) onBrandingChange("about_text_en", tr.about_text_en);
      if (tr.description_en) onBrandingChange("description_en", tr.description_en);
      if (tr.slogan_en) onBrandingChange("slogan_en", tr.slogan_en);
      if (tr.whatsapp_welcome_message_en) onBrandingChange("whatsapp_welcome_message_en", tr.whatsapp_welcome_message_en);
      if (tr.hero_title_en) onBrandingChange("hero_title_en", tr.hero_title_en);
      if (tr.hero_subtitle_en) onBrandingChange("hero_subtitle_en", tr.hero_subtitle_en);

      if (tr.meta_title_en || tr.meta_description_en) {
        const nextMeta = {
          ...(branding?.meta_settings && typeof branding.meta_settings === "object" ? branding.meta_settings : {}),
          ...(tr.meta_title_en ? { meta_title_en: tr.meta_title_en } : {}),
          ...(tr.meta_description_en ? { meta_description_en: tr.meta_description_en } : {}),
        };
        onBrandingChange("meta_settings", nextMeta);
      }

      const privacyEn = tr.privacy_policy_en || generateDefaultPrivacyPolicy(branding, "en");
      const deliveryEn = tr.delivery_return_en || generateDefaultDeliveryAndReturnPolicy(branding, "en");
      const salesEn = tr.sales_agreement_en || generateDefaultDistanceSalesAgreement(branding, "en");
      const preInfoEn = tr.pre_info_en || generateDefaultPreInfoForm(branding, "en");

      onBrandingChange("legal_pages", {
        ...(branding?.legal_pages || {}),
        privacy_policy_en: privacyEn,
        kvkk_en: privacyEn,
        delivery_return_en: deliveryEn,
        return_policy_en: deliveryEn,
        shipping_policy_en: deliveryEn,
        sales_agreement_en: salesEn,
        pre_info_en: preInfoEn,
      });

      if (Array.isArray(tr.faq_en) && Array.isArray(branding?.faq)) {
        const mergedFaq = branding.faq.map((item: any, idx: number) => ({
          ...item,
          question_en: tr.faq_en[idx]?.question_en || item.question_en || item.question,
          answer_en: tr.faq_en[idx]?.answer_en || item.answer_en || item.answer,
        }));
        onBrandingChange("faq", mergedFaq);
      }

      if (switchToEnTab) {
        setLegalLangMode("en");
      }

      toast.success(
        txt(
          "Hakkımızda, mağaza açıklamaları ve sözleşme içerikleri İngilizceye çevrildi. Yayınlamak için 'Değişiklikleri Kaydet' butonuna basın.",
          "About Us, store descriptions, and legal policies translated to English. Click Save Changes to publish.",
          "Μεταφράστηκαν στα Αγγλικά."
        )
      );
    } catch (err: any) {
      toast.error(err?.message || txt("Kurumsal içerik çevirisi başarısız oldu.", "Translation error occurred.", "Σφάλμα."));
    } finally {
      setTranslatingContent(false);
    }
  };

  const subNavItems = [
    { id: 'brand', label: txt('Logo & Favicon', 'Logo & Favicon', 'Λογότυπο & Favicon'), icon: ImageIcon, show: true },
    { id: 'theme', label: txt('Vitrin & Görsel Tasarım Stüdyosu', 'Visual Theme Studio', 'Βιτρίνα & Στούντιο Σχεδίασης'), icon: Palette, show: !isCorporateWebsite },
    { id: 'legal', label: txt('Hakkımızda & Politikalar', 'About & Policies', 'Σχετικά & Πολιτικές'), icon: FileText, show: !isPortfolio && !isCafeRestaurant && !isCorporateWebsite },
    { id: 'contact', label: txt('İletişim & Sosyal Giriş', 'Contact & Social Auth', 'Επικοινωνία'), icon: Share2, show: true },
    { id: 'analytics', label: txt('SEO, Dil, Döviz & Analitik', 'SEO, Language & Analytics', 'SEO, Γλώσσα & Αναλυτικά'), icon: BarChart3, show: true },
    {
      id: 'reviews_alerts',
      label: isPortfolio
        ? txt('Fiyat Düşüş Talepleri', 'Price Drop Alerts', 'Ειδοποιήσεις Τιμής')
        : txt('Yorumlar & Stok/Fiyat Talepleri', 'Reviews & Stock/Price Alerts', 'Κριτικές & Ειδοποιήσεις'),
      icon: MessageCircle,
      show: !isCorporateWebsite && !isCafeRestaurant
    },
  ].filter(item => item.show);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-7xl mx-auto space-y-4 pb-12"
    >
      {/* Upper Horizontal Bar: Micro Sub-Nav Tabs & Top Action */}
      <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-1.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5">
          {subNavItems.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSubTab(tab.id as any)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60"
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? "text-indigo-400 dark:text-indigo-600" : "text-slate-400"}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {onSaveBranding && (
          <button
            type="button"
            onClick={onSaveBranding}
            disabled={savingBranding}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-50 ml-auto shrink-0"
          >
            {savingBranding ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>{txt('Kaydediliyor...', 'Saving...', 'Aποθήκευση...')}</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                <span>{txt('Değişiklikleri Kaydet', 'Save Changes', 'Αποθήκευση')}</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* SUB-TAB 0: LOGO & FAVICON & MARKA KİMLİĞİ */}
      {activeSubTab === 'brand' && (
        <SettingsWebBrandSection
          branding={branding}
          onBrandingChange={onBrandingChange}
          lang={lang}
          normalizedLogoUrl={normalizedLogoUrl}
          normalizedFaviconUrl={normalizedFaviconUrl}
          logoLoadError={logoLoadError}
          setLogoLoadError={setLogoLoadError}
          onLogoUpload={onLogoUpload}
          onFaviconUpload={onFaviconUpload}
          onBannerUpload={onBannerUpload}
          isShopRetail={isShopRetail}
          onOpenBannerStudio={() => {
            setRequestedStudioTab("hero");
            setActiveSubTab("theme");
          }}
        />
      )}

      {/* SUB-TAB 1: TEMA VE VİTRİN STÜDYOSU */}
      {activeSubTab === 'theme' && !isCorporateWebsite && (
        <div className="space-y-4">
          {isBookstore ? (
            <BookstoreThemeStudio
              branding={branding}
              onBrandingChange={onBrandingChange}
              lang={lang}
              onSave={onSaveBranding}
              saving={savingBranding}
              storeId={branding?.id || branding?.slug}
            />
          ) : isCafeRestaurant ? (
            <HorecaThemeStudio
              branding={branding}
              onBrandingChange={onBrandingChange}
              lang={lang}
              onSave={onSaveBranding}
              saving={savingBranding}
              storeId={branding?.id || branding?.slug}
            />
          ) : (
            <ShopThemeStudio
              branding={branding}
              onBrandingChange={onBrandingChange}
              lang={lang}
              onSave={onSaveBranding}
              saving={savingBranding}
              requestedTab={requestedStudioTab}
              onConsumeRequestedTab={() => setRequestedStudioTab(null)}
            />
          )}
        </div>
      )}

      {/* SUB-TAB 2: HAKKIMIZDA VE YASAL POLİTİKALAR */}
      {activeSubTab === 'legal' && !isPortfolio && !isCafeRestaurant && !isCorporateWebsite && (
        <SettingsWebLegalSection
          branding={branding}
          onBrandingChange={onBrandingChange}
          lang={lang}
          multilangEnabled={multilangEnabled}
          legalLangMode={legalLangMode}
          setLegalLangMode={setLegalLangMode}
          translatingContent={translatingContent}
          handleTranslateStoreContent={handleTranslateStoreContent}
        />
      )}

      {/* SUB-TAB 4: İLETİŞİM VE SOSYAL MEDYA */}
      {activeSubTab === 'contact' && (
        <SettingsWebContactSection
          branding={branding}
          onBrandingChange={onBrandingChange}
          lang={lang}
          multilangEnabled={multilangEnabled}
          emails={emails}
          phones={phones}
          updateEmail={updateEmail}
          removeEmail={removeEmail}
          addEmail={addEmail}
          updatePhone={updatePhone}
          removePhone={removePhone}
          addPhone={addPhone}
        />
      )}

      {/* SUB-TAB 5: SEO, ÇOKLU DİL, DÖVİZ VE ANALİTİK */}
      {activeSubTab === 'analytics' && (
        <SettingsWebAnalyticsSection
          branding={branding}
          onBrandingChange={onBrandingChange}
          lang={lang}
          multilangEnabled={multilangEnabled}
          currencyConverterEnabled={currencyConverterEnabled}
          allowedCurrencies={allowedCurrencies}
          translatingCatalog={translatingCatalog}
          translatingContent={translatingContent}
          translateProgressText={translateProgressText}
          handleToggleMultilang={handleToggleMultilang}
          handleToggleCurrencyConverter={handleToggleCurrencyConverter}
          handleToggleAllowedCurrency={handleToggleAllowedCurrency}
          handleBatchTranslateCatalog={handleBatchTranslateCatalog}
          handleTranslateStoreContent={handleTranslateStoreContent}
        />
      )}

      {/* SUB-TAB 6: MÜŞTERİ YORUMLARI VE STOK/FİYAT TALEPLERİ */}
      {activeSubTab === 'reviews_alerts' && (
        <WebReviewsAndAlertsPanel
          storeId={branding?.id ? Number(branding.id) : undefined}
          lang={lang}
          isPortfolio={Boolean(isPortfolio)}
        />
      )}
    </motion.div>
  );
};
