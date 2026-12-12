import React from "react";
import {
  Globe,
  CreditCard,
  Languages,
  Building2,
  RefreshCw,
} from "lucide-react";
import { motion } from "motion/react";

interface StoreOpsCurrencySectionProps {
  branding: any;
  onBrandingChange: (field: string, value: any) => void;
  lang: string;
  translations: any;
  syncingTcmb: boolean;
  handleSyncTcmb: () => void;
}

export const StoreOpsCurrencySection: React.FC<StoreOpsCurrencySectionProps> = ({
  branding,
  onBrandingChange,
  lang,
  translations,
  syncingTcmb,
  handleSyncTcmb,
}) => {
  const t = translations || {};
  const txt = (tr: string, en: string, el: string) =>
    lang === "tr" ? tr : lang === "el" ? el : en;

  return (
    <motion.div
      key="currency"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      className="space-y-4"
    >
      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-indigo-500" />
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
            {lang === 'tr' ? 'Para Birimi, Dil & TCMB Kurları' : 'Currency, Language & TCMB Rates'}
          </h3>
        </div>
        <button
          type="button"
          onClick={handleSyncTcmb}
          disabled={syncingTcmb}
          className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shadow-xs"
        >
          <RefreshCw className={`w-3 h-3 ${syncingTcmb ? 'animate-spin' : ''}`} />
          {txt("TCMB'den Canlı Çek", "Sync TCMB Rates", "Συγχρονισμός TCMB")}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 text-xs">
        {/* Default Currency */}
        <div className="space-y-1">
          <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{t.defaultCurrency || 'Varsayılan Para Birimi'}</label>
          <div className="relative">
            <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
            <select
              className="w-full pl-9 pr-6 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl font-semibold text-xs text-slate-900 dark:text-slate-100 appearance-none cursor-pointer focus:outline-none focus:border-indigo-500"
              value={branding.default_currency || "TRY"}
              onChange={(e) => onBrandingChange('default_currency', e.target.value)}
            >
              <option value="TRY">TRY (₺)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </div>
        </div>

        {/* Default Language */}
        <div className="space-y-1">
          <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{t.defaultLanguage || 'Varsayılan Dil'}</label>
          <div className="relative">
            <Languages className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
            <select
              className="w-full pl-9 pr-6 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl font-semibold text-xs text-slate-900 dark:text-slate-100 appearance-none cursor-pointer focus:outline-none focus:border-indigo-500"
              value={branding.default_language || branding.language || "tr"}
              onChange={(e) => onBrandingChange('language', e.target.value)}
            >
              <option value="tr">Türkçe</option>
              <option value="en">English</option>
            </select>
          </div>
        </div>

        {/* Rates inputs */}
        {['USD', 'EUR', 'GBP'].map(curr => {
          const rateVal = Number(branding.currency_rates?.[curr] || 0);
          const defCurr = String(branding.default_currency || 'TRY').toUpperCase();
          const defRateVal = defCurr === 'TRY' ? 1 : Number(branding.currency_rates?.[defCurr] || 0);
          const inverseToDef = (defCurr !== 'TRY' && curr === defCurr && rateVal > 0)
            ? (1 / rateVal)
            : (defCurr !== 'TRY' && rateVal > 0 && defRateVal > 0 ? (rateVal / defRateVal) : 0);
          return (
            <div key={curr} className="space-y-1">
              <div className="flex items-center justify-between gap-1">
                <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{curr} {t.rate || 'Kuru (₺)'}</label>
                {defCurr !== 'TRY' && curr === defCurr && rateVal > 0 && (
                  <span className="text-[9.5px] font-mono font-bold text-indigo-600 dark:text-indigo-400">
                    1 TRY = {(1 / rateVal).toFixed(4)} {defCurr}
                  </span>
                )}
                {defCurr !== 'TRY' && curr !== defCurr && inverseToDef > 0 && (
                  <span className="text-[9.5px] font-mono font-bold text-slate-500">
                    1 {curr} = {inverseToDef.toFixed(4)} {defCurr}
                  </span>
                )}
              </div>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₺</span>
                <input
                  type="number"
                  step="0.01"
                  className="w-full pl-7 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl font-semibold text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                  value={branding.currency_rates?.[curr] || ""}
                  onChange={(e) => {
                    const rates = { ...(branding.currency_rates || {}) };
                    rates[curr] = parseFloat(e.target.value);
                    onBrandingChange('currency_rates', rates);
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
};

interface StoreOpsLegalTaxSectionProps {
  branding: any;
  onBrandingChange: (field: string, value: any) => void;
  lang: string;
  isPortfolio: boolean;
  allStoreCategories: string[];
}

export const StoreOpsLegalTaxSection: React.FC<StoreOpsLegalTaxSectionProps> = ({
  branding,
  onBrandingChange,
  lang,
  isPortfolio,
  allStoreCategories,
}) => {
  const txt = (tr: string, en: string, el: string) =>
    lang === "tr" ? tr : lang === "el" ? el : en;

  return (
    <motion.div
      key="legal_tax"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      className="space-y-4"
    >
      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Building2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
            {lang === 'tr' ? 'Resmi Firma Kayıtları & Vergi Ayarları' : 'Official Credentials & Tax Rules'}
          </h3>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        {/* Official Legal Name */}
        <div className="space-y-1 md:col-span-2">
          <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{lang === 'tr' ? 'Resmi Firma Ünvanı' : 'Official Legal Company Title'}</label>
          <input
            type="text"
            placeholder={lang === 'tr' ? 'Örn: Serdar Erdekli veya GAP Bilişim Ltd. Şti.' : 'e.g. Official Legal Name'}
            className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl font-semibold text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
            value={branding.legal_name || ""}
            onChange={(e) => onBrandingChange('legal_name', e.target.value)}
          />
        </div>

        {/* Official Phone */}
        <div className="space-y-1">
          <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{lang === 'tr' ? 'Resmi İletişim Telefonu' : 'Official Phone'}</label>
          <input
            type="text"
            placeholder="Örn: +90 532 000 00 00"
            className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl font-semibold text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
            value={branding.legal_phone || ""}
            onChange={(e) => onBrandingChange('legal_phone', e.target.value)}
          />
        </div>

        {/* Tax Office */}
        <div className="space-y-1">
          <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{lang === 'tr' ? 'Vergi Dairesi' : 'Tax Office'}</label>
          <input
            type="text"
            placeholder="Örn: Beşiktaş"
            className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl font-semibold text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
            value={branding.legal_tax_office || ""}
            onChange={(e) => onBrandingChange('legal_tax_office', e.target.value)}
          />
        </div>

        {/* Tax Number */}
        <div className="space-y-1">
          <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{lang === 'tr' ? 'Vergi / T.C. Kimlik No' : 'Tax / ID No'}</label>
          <input
            type="text"
            placeholder="Örn: 1234567890"
            className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl font-semibold text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
            value={branding.legal_tax_number || ""}
            onChange={(e) => onBrandingChange('legal_tax_number', e.target.value)}
          />
        </div>

        {/* Mersis Number */}
        <div className="space-y-1">
          <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{lang === 'tr' ? 'Mersis Numarası' : 'Mersis No'}</label>
          <input
            type="text"
            placeholder="Örn: 0123456789000014"
            className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl font-semibold text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
            value={branding.legal_mersis || ""}
            onChange={(e) => onBrandingChange('legal_mersis', e.target.value)}
          />
        </div>

        {/* Official Address */}
        <div className="space-y-1 md:col-span-3">
          <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{lang === 'tr' ? 'Resmi Tebligat Adresi' : 'Official Registered Address'}</label>
          <textarea
            rows={1}
            placeholder={lang === 'tr' ? 'Örn: Merkez Mah. Ticaret Cad. No:45 Beşiktaş / İstanbul' : 'e.g. Registered company address'}
            className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl font-semibold text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 resize-none"
            value={branding.legal_address || ""}
            onChange={(e) => onBrandingChange('legal_address', e.target.value)}
          />
        </div>
      </div>

      {/* VAT Rates Section */}
      {!isPortfolio && (
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase text-slate-800 dark:text-slate-200">
              {txt('KDV Oranları ve Kategori Kuralları', 'VAT Rates & Category Rules', 'ΦΠΑ & Κανόνες')}
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[10.5px] font-bold text-slate-500">{txt('Varsayılan KDV %:', 'Default VAT %:', 'Προεπιλεγμένο %:')}</span>
              <input
                type="text"
                className="w-16 px-2 py-0.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-center font-bold text-xs"
                value={branding.default_tax_rate !== undefined ? String(Math.floor(Number(branding.default_tax_rate))) : '20'}
                onChange={(e) => onBrandingChange('default_tax_rate', parseInt(e.target.value.replace(/[^0-9]/g, '')) || 0)}
              />
            </div>
          </div>

          {/* Category VAT Add Form */}
          <div className="p-3 bg-slate-50/70 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-2">
            <div className="flex flex-col sm:flex-row gap-2 items-center text-xs">
              <select
                id="new-category-select"
                onChange={(e) => {
                  const val = e.target.value;
                  const catInput = document.getElementById('new-category-name') as HTMLInputElement;
                  if (catInput) {
                    catInput.value = (val !== '__custom__' && val !== '') ? val : '';
                  }
                }}
                className="w-full sm:w-1/3 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-medium"
              >
                <option value="">{txt('Kategori Seçin...', 'Select Category...', 'Επιλογή...')}</option>
                {allStoreCategories.map((cat: string) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>

              <input
                type="text"
                id="new-category-name"
                placeholder={txt('veya elle yazın...', 'or type name...', 'ή πληκτρολογήστε...')}
                className="w-full sm:w-1/3 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-medium"
              />

              <div className="w-full sm:w-auto flex items-center gap-2">
                <div className="relative w-20">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-[10px]">%</span>
                  <input
                    type="text"
                    id="new-category-tax"
                    placeholder="20"
                    className="w-full pl-6 pr-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-center font-bold"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const catInput = document.getElementById('new-category-name') as HTMLInputElement;
                    const taxInput = document.getElementById('new-category-tax') as HTMLInputElement;
                    const selectElement = document.getElementById('new-category-select') as HTMLSelectElement;
                    if (catInput.value.trim() && taxInput.value) {
                      const newRules = [...(branding.category_tax_rules || [])];
                      newRules.push({ category: catInput.value.trim(), taxRate: parseInt(taxInput.value.replace(/[^0-9]/g, '')) || 0 });
                      onBrandingChange('category_tax_rules', newRules);
                      catInput.value = '';
                      taxInput.value = '';
                      if (selectElement) selectElement.value = '';
                    }
                  }}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap"
                >
                  + {txt('Ekle', 'Add', 'Προσθήκη')}
                </button>
              </div>
            </div>

            {/* Rule tags */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {(branding.category_tax_rules || []).map((rule: any, idx: number) => (
                <span key={idx} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold">
                  <span>{rule.category}</span>
                  <span className="text-indigo-600 dark:text-indigo-400 font-black">% {rule.taxRate}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const newRules = [...branding.category_tax_rules];
                      newRules.splice(idx, 1);
                      onBrandingChange('category_tax_rules', newRules);
                    }}
                    className="text-rose-500 hover:text-rose-700 ml-1 cursor-pointer font-bold"
                  >
                    &times;
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};
