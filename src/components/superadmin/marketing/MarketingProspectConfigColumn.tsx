import React from 'react';
import { Building2, Globe, Sliders } from 'lucide-react';
import { TONE_OPTIONS } from './marketingSectorConfigs';
import type { MarketingToneKey, SectorMarketingConfig } from './marketingTypes';

interface MarketingProspectConfigColumnProps {
  sectorConfig: SectorMarketingConfig;
  stores: Array<{ id: string | number; name: string; slug: string }>;
  businessName: string;
  contactPerson: string;
  branchCount: number;
  city: string;
  phone: string;
  instagramHandle: string;
  email: string;
  customWebDemoUrl: string;
  customSectorDemoUrl: string;
  includeCredentials: boolean;
  demoLoginEmail: string;
  demoLoginPass: string;
  senderName: string;
  senderPhone: string;
  selectedTone: MarketingToneKey;
  onChangeBusinessName: (val: string) => void;
  onChangeContactPerson: (val: string) => void;
  onChangeBranchCount: (val: number) => void;
  onChangeCity: (val: string) => void;
  onChangePhone: (val: string) => void;
  onChangeInstagramHandle: (val: string) => void;
  onChangeEmail: (val: string) => void;
  onChangeCustomWebDemoUrl: (val: string) => void;
  onChangeCustomSectorDemoUrl: (val: string) => void;
  onSelectExistingStoreAsDemo: (slug: string) => void;
  onChangeIncludeCredentials: (val: boolean) => void;
  onChangeDemoLoginEmail: (val: string) => void;
  onChangeDemoLoginPass: (val: string) => void;
  onChangeSenderName: (val: string) => void;
  onChangeSenderPhone: (val: string) => void;
  onSelectTone: (tone: MarketingToneKey) => void;
}

export const MarketingProspectConfigColumn: React.FC<MarketingProspectConfigColumnProps> = ({
  sectorConfig,
  stores,
  businessName,
  contactPerson,
  branchCount,
  city,
  phone,
  instagramHandle,
  email,
  customWebDemoUrl,
  customSectorDemoUrl,
  includeCredentials,
  demoLoginEmail,
  demoLoginPass,
  senderName,
  senderPhone,
  selectedTone,
  onChangeBusinessName,
  onChangeContactPerson,
  onChangeBranchCount,
  onChangeCity,
  onChangePhone,
  onChangeInstagramHandle,
  onChangeEmail,
  onChangeCustomWebDemoUrl,
  onChangeCustomSectorDemoUrl,
  onSelectExistingStoreAsDemo,
  onChangeIncludeCredentials,
  onChangeDemoLoginEmail,
  onChangeDemoLoginPass,
  onChangeSenderName,
  onChangeSenderPhone,
  onSelectTone
}) => {
  return (
    <div className="lg:col-span-4 space-y-4">
      {/* Prospect Info Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-blue-600 dark:text-sky-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Hedef Müşteri & Şube Profili
            </h3>
          </div>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Kişiselleştirilmiş Kurgu
          </span>
        </div>

        <div className="space-y-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Hedef Firma / Marka Adı
            </label>
            <input
              type="text"
              value={businessName}
              onChange={(e) => onChangeBusinessName(e.target.value)}
              placeholder="Örn: Seçkin Yapı Market"
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-12 gap-2">
            <div className="col-span-6">
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Yetkili Kişi / Unvan
              </label>
              <input
                type="text"
                value={contactPerson}
                onChange={(e) => onChangeContactPerson(e.target.value)}
                placeholder="Örn: Ahmet Bey"
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="col-span-3">
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Şube Sayısı
              </label>
              <input
                type="number"
                min={1}
                max={99}
                value={branchCount}
                onChange={(e) => onChangeBranchCount(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="col-span-3">
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Şehir / Bölge
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => onChangeCity(e.target.value)}
                placeholder="Lefkoşa"
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                WhatsApp / Mobil
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => onChangePhone(e.target.value)}
                placeholder="+90 548 ..."
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Instagram Hesabı
              </label>
              <input
                type="text"
                value={instagramHandle}
                onChange={(e) => onChangeInstagramHandle(e.target.value)}
                placeholder="@firmaadi"
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Kurumsal E-Posta
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => onChangeEmail(e.target.value)}
                placeholder="info@firma.com"
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Demo Links & Login Credentials Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-blue-600 dark:text-sky-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Canlı Vitrin & Panel Demo Bağlantıları
            </h3>
          </div>
        </div>

        <div className="space-y-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
              1. Kurumsal Web Sitesi Demo Linki (@weblp-demo)
            </label>
            <input
              type="text"
              value={customWebDemoUrl}
              onChange={(e) => onChangeCustomWebDemoUrl(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                2. Sektörel Vitrin Demo Linki (@{sectorConfig.demoSlug})
              </label>
              {stores.length > 0 && (
                <select
                  onChange={(e) => onSelectExistingStoreAsDemo(e.target.value)}
                  defaultValue=""
                  className="text-[10px] px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                >
                  <option value="">Mevcut Mağazadan Seç...</option>
                  {stores.map((st) => (
                    <option key={st.id} value={st.slug}>
                      {st.name} (@{st.slug})
                    </option>
                  ))}
                </select>
              )}
            </div>
            <input
              type="text"
              value={customSectorDemoUrl}
              onChange={(e) => onChangeCustomSectorDemoUrl(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="pt-1 border-t border-slate-100 dark:border-slate-800">
            <label className="flex items-center gap-2 cursor-pointer select-none mb-2">
              <input
                type="checkbox"
                checked={includeCredentials}
                onChange={(e) => onChangeIncludeCredentials(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Metin ve Broşüre Yönetim Paneli Test Giriş Bilgisi Ekle
              </span>
            </label>

            {includeCredentials && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-0.5">
                    Demo Kullanıcı E-Posta
                  </label>
                  <input
                    type="text"
                    value={demoLoginEmail}
                    onChange={(e) => onChangeDemoLoginEmail(e.target.value)}
                    className="w-full px-2.5 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-0.5">
                    Demo Şifre
                  </label>
                  <input
                    type="text"
                    value={demoLoginPass}
                    onChange={(e) => onChangeDemoLoginPass(e.target.value)}
                    className="w-full px-2.5 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-0.5">
                Gönderen İmza / Ekip Adı
              </label>
              <input
                type="text"
                value={senderName}
                onChange={(e) => onChangeSenderName(e.target.value)}
                className="w-full px-2.5 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-0.5">
                Gönderen İletişim Telefonu
              </label>
              <input
                type="text"
                value={senderPhone}
                onChange={(e) => onChangeSenderPhone(e.target.value)}
                className="w-full px-2.5 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Copywriting Tone Selector */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2.5">
        <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
          <Sliders className="w-4 h-4 text-blue-600 dark:text-sky-400" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
            Metin Kurgusu & İletişim Yaklaşımı
          </h3>
        </div>
        <div className="space-y-1.5">
          {TONE_OPTIONS.map((t) => {
            const active = selectedTone === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => onSelectTone(t.key)}
                className={`w-full text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-50/80 dark:bg-blue-950/40 border-blue-600 dark:border-blue-500'
                    : 'bg-slate-50/60 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-bold text-slate-900 dark:text-white">{t.label}</div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">{t.desc}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
