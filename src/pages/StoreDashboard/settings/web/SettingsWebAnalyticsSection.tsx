import React from "react";
import {
  BarChart3,
  Globe,
  Sparkles,
  Languages,
  Coins,
  Loader2,
} from "lucide-react";

interface SettingsWebAnalyticsSectionProps {
  branding: any;
  onBrandingChange: (field: string, value: any) => void;
  lang: string;
  multilangEnabled: boolean;
  currencyConverterEnabled: boolean;
  allowedCurrencies: string[];
  translatingCatalog: boolean;
  translatingContent: boolean;
  translateProgressText: string;
  handleToggleMultilang: (enabled: boolean) => void;
  handleToggleCurrencyConverter: (enabled: boolean) => void;
  handleToggleAllowedCurrency: (code: "TRY" | "USD" | "EUR" | "GBP") => void;
  handleBatchTranslateCatalog: (forceAll?: boolean) => Promise<void>;
  handleTranslateStoreContent: (switchToEnTab?: boolean) => Promise<void>;
}

export const SettingsWebAnalyticsSection: React.FC<SettingsWebAnalyticsSectionProps> = ({
  branding,
  onBrandingChange,
  lang,
  multilangEnabled,
  currencyConverterEnabled,
  allowedCurrencies,
  translatingCatalog,
  translatingContent,
  translateProgressText,
  handleToggleMultilang,
  handleToggleCurrencyConverter,
  handleToggleAllowedCurrency,
  handleBatchTranslateCatalog,
  handleTranslateStoreContent,
}) => {
  const txt = (tr: string, en: string, el: string) =>
    lang === "tr" ? tr : lang === "el" ? el : en;

  return (
    <div className="space-y-4">
      {/* OPT-IN ÇOKLU DİL & CANLI DÖVİZ DÖNÜŞTÜRÜCÜ KARTI */}
      <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3.5">
        <div className="pb-2 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <Languages className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>{txt('Vitrin Çoklu Dil (TR / EN) & Canlı Döviz Dönüştürücü', 'Storefront Multi-Language (TR / EN) & Live Currency Converter', 'Πολύγλωσσο & Νόμισμα')}</span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {txt(
                'Varsayılan olarak kapalıdır. Yalnızca uluslararası ziyaretçilere hizmet veren mağazalarda aktif edilmelidir.',
                'Disabled by default. Enable only for stores serving international visitors.',
                'Απενεργοποιημένο από προεπιλογή.'
              )}
            </p>
          </div>
          <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
            multilangEnabled || currencyConverterEnabled
              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
          }`}>
            {multilangEnabled || currencyConverterEnabled
              ? txt('Aktif (Değişiklikleri Kaydet butonuna basın)', 'Enabled (Click Save Changes)', 'Ενεργό')
              : txt('Pasif (Yalnızca Yerel Vitrin)', 'Disabled (Local Storefront Only)', 'Ανενεργό')}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {/* 1. Çoklu Dil (TR / EN) Switch */}
          <div className={`p-3 rounded-xl border transition-all space-y-2.5 ${
            multilangEnabled
              ? 'bg-indigo-50/50 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-800'
              : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700'
          }`}>
            <label className="flex items-start justify-between gap-3 cursor-pointer">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    {txt('Vitrin Çoklu Dil Desteği (TR / EN)', 'Storefront Multi-Language (TR / EN)', 'Υποστήριξη TR / EN')}
                  </span>
                </div>
                <p className="text-[10px] text-slate-600 dark:text-slate-400 leading-relaxed">
                  {txt(
                    'Açıldığında web vitrininde TR / EN dil anahtarı görünür; kategori, rozetler (Çok Satan, Yeni, Fırsat vb.), ürün adları ve açıklamaları İngilizce gösterilir.',
                    'Displays TR / EN language switcher on the storefront and translates badges, categories, product titles, and descriptions.',
                    'Εμφανίζει επιλογέα γλώσσας TR / EN.'
                  )}
                </p>
              </div>
              <input
                type="checkbox"
                checked={multilangEnabled}
                onChange={(e) => handleToggleMultilang(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-indigo-600 rounded cursor-pointer shrink-0"
              />
            </label>

            {multilangEnabled && (
              <div className="pt-2 border-t border-indigo-200/70 dark:border-indigo-800/60 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[10px] text-indigo-900 dark:text-indigo-200 font-medium">
                    {translatingCatalog
                      ? translateProgressText
                      : txt('Ürünler, Hakkımızda & Sözleşmeleri 1 tıkla çevirin:', '1-click translate catalog & corporate pages:', 'Μετάφραση:')}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={translatingCatalog}
                      onClick={() => handleBatchTranslateCatalog(false)}
                      className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer disabled:opacity-60"
                    >
                      {translatingCatalog ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      <span>{txt('Eksik Ürünleri Çevir', 'Translate Untranslated Products', 'Μετάφραση')}</span>
                    </button>
                    <button
                      type="button"
                      disabled={translatingCatalog}
                      onClick={() => handleBatchTranslateCatalog(true)}
                      title={txt('Tüm ürünleri baştan yeniden çevir', 'Re-translate all products', 'Επαναμετάφραση')}
                      className="px-2 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg text-[10px] font-semibold cursor-pointer disabled:opacity-60"
                    >
                      {txt('Tümünü Yenile', 'Refresh All', 'Ανανέωση')}
                    </button>
                    <button
                      type="button"
                      disabled={translatingContent}
                      onClick={() => handleTranslateStoreContent(false)}
                      title={txt('Hakkımızda, mağaza açıklaması, WhatsApp mesajı, sözleşmeler ve SSS içeriklerini İngilizceye çevir', 'Translate About Us, descriptions, policies & FAQ to English', 'Μετάφραση περιεχομένου')}
                      className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer disabled:opacity-60"
                    >
                      {translatingContent ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Languages className="w-3.5 h-3.5" />
                      )}
                      <span>{txt('Hakkımızda & Sözleşmeleri Çevir', 'Translate About & Policies', 'Μετάφραση Πολιτικών')}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 2. Canlı Döviz Dönüştürücü Switch */}
          <div className={`p-3 rounded-xl border transition-all space-y-2.5 ${
            currencyConverterEnabled
              ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800'
              : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700'
          }`}>
            <label className="flex items-start justify-between gap-3 cursor-pointer">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    {txt('Vitrin Canlı Döviz Dönüştürücü (₺ / $ / € / £)', 'Storefront Live Currency Converter', 'Μετατροπέας Νομίσματος')}
                  </span>
                </div>
                <p className="text-[10px] text-slate-600 dark:text-slate-400 leading-relaxed">
                  {txt(
                    'Açıldığında ziyaretçiler vitrin fiyatlarını anlık TCMB kurları üzerinden seçtiğiniz para birimlerinde görüntüleyebilir. Ödeme tutarı mağaza para biriminde korunur.',
                    'Allows storefront visitors to preview prices in selected currencies using live FX rates.',
                    'Επιτρέπει τη μετατροπή τιμών στη βιτρίνα.'
                  )}
                </p>
              </div>
              <input
                type="checkbox"
                checked={currencyConverterEnabled}
                onChange={(e) => handleToggleCurrencyConverter(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-emerald-600 rounded cursor-pointer shrink-0"
              />
            </label>

            {currencyConverterEnabled && (
              <div className="pt-2 border-t border-emerald-200/70 dark:border-emerald-800/60 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[10px] font-semibold text-emerald-900 dark:text-emerald-200">
                  {txt('Vitrinde Sunulacak Birimler:', 'Allowed Currencies:', 'Ενεργά Νομίσματα:')}
                </span>
                <div className="flex items-center gap-1.5">
                  {(["TRY", "USD", "EUR", "GBP"] as const).map((code) => {
                    const active = allowedCurrencies.includes(code);
                    const symbol = code === "TRY" ? "₺" : code === "USD" ? "$" : code === "EUR" ? "€" : "£";
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => handleToggleAllowedCurrency(code)}
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                          active
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                            : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {symbol} {code}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
        <div className="pb-2 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
            <BarChart3 className="w-3.5 h-3.5 text-emerald-500" />
            {txt('Google SEO Meta & Dijital Analitik Kodları', 'Google SEO Meta & Digital Analytics', 'Google Analytics & SEO')}
          </h3>
          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
            {txt('Web Vitrini <head> İle Canlı Senkronize', 'Live Synced with Storefront <head>', 'Συγχρονισμένο')}
          </span>
        </div>

        {/* SEO Başlık, Açıklama ve Anahtar Kelimeler */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {txt('SEO Sayfa Başlığı (Meta Title)', 'SEO Meta Title', 'Τίτλος SEO')}
            </label>
            <input
              className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white"
              placeholder={branding?.store_name || branding?.name || "Resmi Online Mağaza"}
              value={
                branding?.meta_settings && typeof branding.meta_settings === "object"
                  ? branding.meta_settings.meta_title || ""
                  : ""
              }
              onChange={(e) => {
                const newSettings = { ...(branding?.meta_settings || {}) };
                newSettings.meta_title = e.target.value;
                onBrandingChange("meta_settings", newSettings);
              }}
            />
            {multilangEnabled && (
              <div className="flex items-center gap-1.5 pt-1">
                <span className="px-1.5 py-0.5 text-[9px] font-black bg-indigo-600 text-white rounded shrink-0">EN</span>
                <input
                  className="flex-1 px-2.5 py-1 bg-slate-50 dark:bg-slate-800/50 border border-indigo-200 dark:border-indigo-800 rounded-lg text-[11px] font-semibold text-slate-900 dark:text-white"
                  placeholder="English SEO Title..."
                  value={branding?.meta_settings?.meta_title_en || ""}
                  onChange={(e) => {
                    const newSettings = { ...(branding?.meta_settings || {}), meta_title_en: e.target.value };
                    onBrandingChange("meta_settings", newSettings);
                  }}
                />
              </div>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {txt('SEO Açıklaması (Meta Description)', 'SEO Meta Description', 'Περιγραφή SEO')}
            </label>
            <input
              className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white"
              placeholder={txt('Google arama sonuçlarında görünecek özet açıklama...', 'Summary shown in Google search results...', 'Περιγραφή...')}
              value={
                branding?.meta_settings && typeof branding.meta_settings === "object"
                  ? branding.meta_settings.meta_description || ""
                  : ""
              }
              onChange={(e) => {
                const newSettings = { ...(branding?.meta_settings || {}) };
                newSettings.meta_description = e.target.value;
                onBrandingChange("meta_settings", newSettings);
              }}
            />
            {multilangEnabled && (
              <div className="flex items-center gap-1.5 pt-1">
                <span className="px-1.5 py-0.5 text-[9px] font-black bg-indigo-600 text-white rounded shrink-0">EN</span>
                <input
                  className="flex-1 px-2.5 py-1 bg-slate-50 dark:bg-slate-800/50 border border-indigo-200 dark:border-indigo-800 rounded-lg text-[11px] font-medium text-slate-900 dark:text-white"
                  placeholder="English SEO Meta Description..."
                  value={branding?.meta_settings?.meta_description_en || ""}
                  onChange={(e) => {
                    const newSettings = { ...(branding?.meta_settings || {}), meta_description_en: e.target.value };
                    onBrandingChange("meta_settings", newSettings);
                  }}
                />
              </div>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {txt('Anahtar Kelimeler (Meta Keywords)', 'Meta Keywords', 'Λέξεις-κλειδιά')}
            </label>
            <input
              className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white"
              placeholder="online alışveriş, mağaza, hızlı kargo..."
              value={
                branding?.meta_settings && typeof branding.meta_settings === "object"
                  ? branding.meta_settings.meta_keywords || ""
                  : ""
              }
              onChange={(e) => {
                const newSettings = { ...(branding?.meta_settings || {}) };
                newSettings.meta_keywords = e.target.value;
                onBrandingChange("meta_settings", newSettings);
              }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Google Analytics ID (GA4)
            </label>
            <input
              className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-white"
              placeholder="G-XXXXXXXXXX"
              value={
                branding?.meta_settings &&
                typeof branding.meta_settings === "object" &&
                !Array.isArray(branding.meta_settings)
                  ? branding.meta_settings.ga_measurement_id || ""
                  : ""
              }
              onChange={(e) => {
                const newSettings = { ...(branding?.meta_settings || {}) };
                newSettings.ga_measurement_id = e.target.value;
                onBrandingChange("meta_settings", newSettings);
              }}
            />
            <p className="text-[9px] text-slate-400">{txt("Örn: G-XXXXXXXXXX", "e.g., G-XXXXXXXXXX", "π.χ. G-XXXXXXXXXX")}</p>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Google Tag Manager (GTM) ID
            </label>
            <input
              className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-white"
              placeholder="GTM-XXXXXXX"
              value={
                branding?.meta_settings &&
                typeof branding.meta_settings === "object" &&
                !Array.isArray(branding.meta_settings)
                  ? branding.meta_settings.gtm_id || ""
                  : ""
              }
              onChange={(e) => {
                const newSettings = { ...(branding?.meta_settings || {}) };
                newSettings.gtm_id = e.target.value;
                onBrandingChange("meta_settings", newSettings);
              }}
            />
            <p className="text-[9px] text-slate-400">{txt("Örn: GTM-XXXXXXX", "e.g., GTM-XXXXXXX", "π.χ. GTM-XXXXXXX")}</p>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Search Console Kodu
            </label>
            <input
              className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-white"
              placeholder="Content Değeri"
              value={
                branding?.meta_settings &&
                typeof branding.meta_settings === "object" &&
                !Array.isArray(branding.meta_settings)
                  ? branding.meta_settings.gsc_id || ""
                  : ""
              }
              onChange={(e) => {
                const newSettings = { ...(branding?.meta_settings || {}) };
                newSettings.gsc_id = e.target.value;
                onBrandingChange("meta_settings", newSettings);
              }}
            />
            <p className="text-[9px] text-slate-400">{txt("google-site-verification değeri", "Site verification meta content", "Τιμή περιεχομένου επαλήθευσης")}</p>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Meta / Facebook Pixel ID
            </label>
            <input
              className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-white"
              placeholder="123456789012345"
              value={
                branding?.meta_settings &&
                typeof branding.meta_settings === "object" &&
                !Array.isArray(branding.meta_settings)
                  ? branding.meta_settings.pixel_id || ""
                  : ""
              }
              onChange={(e) => {
                const newSettings = { ...(branding?.meta_settings || {}) };
                newSettings.pixel_id = e.target.value;
                onBrandingChange("meta_settings", newSettings);
              }}
            />
            <p className="text-[9px] text-slate-400">{txt("Meta Reklam Dönüşüm Pixel Kodu", "Meta Ads Pixel ID", "Meta Pixel ID")}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
