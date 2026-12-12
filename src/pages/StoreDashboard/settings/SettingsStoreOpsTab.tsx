import React, { useState } from "react";
import {
  Globe,
  Building2,
  Truck,
  MapPin,
  Save,
  ShieldCheck,
  Store,
  Clock,
  Utensils,
  Percent,
  Wifi,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { api } from "../../../services/api";
import { HotelUpgradeModal } from "../../../components/modals/HotelUpgradeModal";
import {
  StoreOpsProfileSection,
  StoreOpsWorkingHoursSection,
  StoreOpsSecuritySection,
} from "./storeOps/StoreOpsCoreSections";
import {
  StoreOpsCurrencySection,
  StoreOpsLegalTaxSection,
} from "./storeOps/StoreOpsFinanceLegalSections";
import {
  StoreOpsShippingSection,
  StoreOpsLocationsSection,
} from "./storeOps/StoreOpsLogisticsSections";
import {
  StoreOpsHorecaSection,
  StoreOpsBulkPriceSection,
  StoreOpsWifiSection,
} from "./storeOps/StoreOpsHorecaBulkWifiSections";

interface SettingsStoreOpsTabProps {
  branding: any;
  onBrandingChange: (field: string, value: any) => void;
  onSaveBranding: () => void;
  lang: string;
  translations: any;
  isPortfolio: boolean;
  isDeveloperProject?: boolean;
  bulkPriceForm: any;
  setBulkPriceForm: (val: any) => void;
  handleBulkPriceSubmit: (e: React.FormEvent) => void;
  products?: any[];
  savingBranding?: boolean;
  currentStoreId?: number;
  storeCode?: string;
}

type OpsSubTab = 'profile' | 'working_hours' | 'security' | 'currency' | 'legal_tax' | 'shipping' | 'locations' | 'horeca' | 'wifi' | 'bulk_price';

export const SettingsStoreOpsTab = ({
  branding,
  onBrandingChange,
  onSaveBranding,
  lang,
  translations,
  isPortfolio,
  isDeveloperProject: isDeveloperProjectProp,
  bulkPriceForm,
  setBulkPriceForm,
  handleBulkPriceSubmit,
  products = [],
  savingBranding,
  currentStoreId,
  storeCode
}: SettingsStoreOpsTabProps) => {
  const [activeOpsTab, setActiveOpsTab] = useState<OpsSubTab>('profile');
  const [syncingTcmb, setSyncingTcmb] = useState(false);
  const [isIrpModalOpen, setIsIrpModalOpen] = useState(false);
  const [isHotelUpgradeModalOpen, setIsHotelUpgradeModalOpen] = useState(false);
  const [manualCategoryInput, setManualCategoryInput] = useState(false);
  const [wifiModalOpen, setWifiModalOpen] = useState(false);

  const isCorporateWebsite = Boolean(
    branding?.store_type === 'corporate_website' ||
    branding?.store_type === 'corporate' ||
    branding?.store_type === 'website' ||
    branding?.store_type === 'weblp' ||
    branding?.page_layout_settings?.sector === 'corporate_website' ||
    branding?.page_layout_settings?.sector === 'corporate' ||
    branding?.page_layout_settings?.sector === 'weblp' ||
    branding?.sector === 'corporate_website'
  );
  const isDeveloperProject = Boolean(
    isDeveloperProjectProp ||
    branding?.store_type === 'developer_project' ||
    branding?.page_layout_settings?.sector === 'developer_project' ||
    branding?.sector === 'developer_project'
  );
  const isCafeRestaurant = !isCorporateWebsite && !isDeveloperProject && (branding?.store_type === 'cafe_restaurant' || branding?.page_layout_settings?.sector === 'cafe_restaurant');

  const txt = (tr: string, en: string, el: string) => {
    if (lang === 'tr') return tr;
    if (lang === 'el') return el;
    return en;
  };

  const handleSyncTcmb = async () => {
    try {
      setSyncingTcmb(true);
      const res = await api.syncTcmbRates(currentStoreId);
      if (res && res.rates) {
        onBrandingChange('currency_rates', res.rates);
        alert(txt("TCMB kurları başarıyla güncellendi!", "TCMB rates updated successfully!", "Οι τιμές TCMB ενημερώθηκαν επιτυχώς!"));
      }
    } catch (err: any) {
      console.error("Failed to sync TCMB rates:", err);
      alert(txt("Kur güncellenemedi: ", "Failed to update rates: ", "Αποτυχία ενημέρωσης τιμών: ") + (err.message || ''));
    } finally {
      setSyncingTcmb(false);
    }
  };

  const storeCategoryStats = React.useMemo(() => {
    if (!products || !Array.isArray(products)) return [];
    const map = new Map<string, number>();
    products.forEach((p: any) => {
      const cat = (p.category || '').trim();
      if (cat) {
        map.set(cat, (map.get(cat) || 0) + 1);
      }
    });
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name, "tr"));
  }, [products]);

  const allStoreCategories = React.useMemo(() => {
    if (!products || !Array.isArray(products)) return [];
    const set = new Set<string>();
    products.forEach((p: any) => {
      if (p.category) set.add(p.category.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "tr"));
  }, [products]);

  const allStoreSubCategories = React.useMemo(() => {
    if (!products || !Array.isArray(products)) return [];
    const set = new Set<string>();
    products.forEach((p: any) => {
      if (p.sub_category) set.add(p.sub_category.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "tr"));
  }, [products]);

  const getOtherAssignedCategories = (currIdx: number) => {
    const map: Record<string, string> = {};
    (branding.shipping_profiles || []).forEach((p: any, idx: number) => {
      if (idx === currIdx) return;
      const cats = p.categories_str ? p.categories_str.split(',').map((s: string) => s.trim()).filter(Boolean) : [];
      cats.forEach((cat: string) => {
        map[cat] = p.name || `Profil #${idx + 1}`;
      });
    });
    return map;
  };

  const getOtherAssignedSubCategories = (currIdx: number) => {
    const map: Record<string, string> = {};
    (branding.shipping_profiles || []).forEach((p: any, idx: number) => {
      if (idx === currIdx) return;
      const subs = p.sub_categories_str ? p.sub_categories_str.split(',').map((s: string) => s.trim()).filter(Boolean) : [];
      subs.forEach((sub: string) => {
        map[sub] = p.name || `Profil #${idx + 1}`;
      });
    });
    return map;
  };

  const isBranchStore = Boolean(branding?.parent_id);

  const navItems: { id: OpsSubTab; label: string; icon: any; show: boolean }[] = [
    {
      id: 'profile',
      label: isBranchStore ? (lang === 'tr' ? 'Şube Profili' : 'Branch Profile') : (lang === 'tr' ? 'Profil' : 'Profile'),
      icon: Store,
      show: true
    },
    {
      id: 'working_hours',
      label: lang === 'tr' ? 'Saatler' : 'Hours',
      icon: Clock,
      show: true
    },
    {
      id: 'security',
      label: lang === 'tr' ? 'Güvenlik' : 'Security',
      icon: ShieldCheck,
      show: true
    },
    {
      id: 'currency',
      label: lang === 'tr' ? 'Para & Dil' : 'Currency',
      icon: Globe,
      show: !isCorporateWebsite && !isBranchStore
    },
    {
      id: 'legal_tax',
      label: lang === 'tr' ? 'Firma & Vergi' : 'Legal',
      icon: Building2,
      show: !isBranchStore
    },
    {
      id: 'shipping',
      label: lang === 'tr' ? 'Kargo' : 'Shipping',
      icon: Truck,
      show: !isPortfolio && !isDeveloperProject && !isCafeRestaurant && !isCorporateWebsite && !isBranchStore
    },
    {
      id: 'locations',
      label: isPortfolio || isDeveloperProject ? (lang === 'tr' ? 'Satış Ofisleri' : 'Offices') : (lang === 'tr' ? 'Konumlar' : 'Locations'),
      icon: MapPin,
      show: !isBranchStore
    },
    {
      id: 'horeca',
      label: lang === 'tr' ? 'Horeca' : 'Horeca',
      icon: Utensils,
      show: isCafeRestaurant
    },
    {
      id: 'bulk_price',
      label: lang === 'tr' ? 'Toplu Fiyat' : 'Bulk Price',
      icon: Percent,
      show: !isPortfolio && !isDeveloperProject && !isCorporateWebsite && !isBranchStore
    },
    {
      id: 'wifi',
      label: lang === 'tr' ? 'Müşteri Wi-Fi' : 'Guest Wi-Fi',
      icon: Wifi,
      show: true
    },
  ];

  const activeNavItems = navItems.filter(item => item.show);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-6xl mx-auto space-y-4 text-slate-900 dark:text-slate-100 pb-28 sm:pb-16"
    >
      {/* Top Header & Horizontal Minimalist Micro Navigation Bar */}
      <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-3 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-50 dark:bg-indigo-950/60 rounded-xl text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/50">
              <Store className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-black tracking-tight text-slate-900 dark:text-white">
                  {branding?.store_name || branding?.name || (lang === 'tr' ? 'Mağaza Ayarları' : 'Store Settings')}
                </h2>
                {storeCode && (
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                    {storeCode}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 font-medium">
                {isBranchStore
                  ? (lang === 'tr' ? 'Şube iletişim, adres, çalışma saatleri ve lokal operasyon ayarları' : 'Branch contact, address, working hours & local operations')
                  : isDeveloperProject
                  ? (lang === 'tr' ? 'Müteahhitlik firması, satış ofisi konumları, iletişim ve döviz kurları' : 'Developer company, sales offices, contact & currency settings')
                  : isPortfolio
                  ? (lang === 'tr' ? 'Portföy firma, ofis konumları, iletişim ve döviz yapılandırması' : 'Portfolio company, office locations & settings')
                  : (lang === 'tr' ? 'Operasyonel mağaza, firma ve kargo yapılandırması' : 'Store operations & business configuration')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              onClick={onSaveBranding}
              disabled={savingBranding}
              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs disabled:opacity-50 cursor-pointer"
            >
              <Save className={`w-3.5 h-3.5 ${savingBranding ? 'animate-spin' : ''}`} />
              <span>{savingBranding ? (lang === 'tr' ? 'Kaydediliyor...' : 'Saving...') : (lang === 'tr' ? 'Değişiklikleri Kaydet' : 'Save')}</span>
            </button>
          </div>
        </div>

        {/* Horizontal Micro Tab Bar (Single-Line Compact Bar) */}
        <div className="flex items-center gap-1 flex-nowrap overflow-x-auto whitespace-nowrap pt-2 pb-0.5 no-scrollbar">
          {activeNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeOpsTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveOpsTab(item.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-indigo-400 dark:text-indigo-600' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Tab Content Area */}
      <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-4 md:p-5 shadow-xs">
        <AnimatePresence mode="wait">
          {activeOpsTab === 'profile' && (
            <StoreOpsProfileSection
              branding={branding}
              onBrandingChange={onBrandingChange}
              lang={lang}
              isBranchStore={isBranchStore}
              isDeveloperProject={isDeveloperProject}
            />
          )}

          {activeOpsTab === 'working_hours' && (
            <StoreOpsWorkingHoursSection
              branding={branding}
              onBrandingChange={onBrandingChange}
              lang={lang}
            />
          )}

          {activeOpsTab === 'security' && (
            <StoreOpsSecuritySection
              lang={lang}
              storeCode={storeCode}
              isIrpModalOpen={isIrpModalOpen}
              setIsIrpModalOpen={setIsIrpModalOpen}
            />
          )}

          {activeOpsTab === 'currency' && (
            <StoreOpsCurrencySection
              branding={branding}
              onBrandingChange={onBrandingChange}
              lang={lang}
              translations={translations}
              syncingTcmb={syncingTcmb}
              handleSyncTcmb={handleSyncTcmb}
            />
          )}

          {activeOpsTab === 'legal_tax' && (
            <StoreOpsLegalTaxSection
              branding={branding}
              onBrandingChange={onBrandingChange}
              lang={lang}
              isPortfolio={isPortfolio || isDeveloperProject}
              allStoreCategories={allStoreCategories}
            />
          )}

          {activeOpsTab === 'shipping' && !isPortfolio && !isDeveloperProject && !isCafeRestaurant && (
            <StoreOpsShippingSection
              branding={branding}
              onBrandingChange={onBrandingChange}
              lang={lang}
              allStoreCategories={allStoreCategories}
              allStoreSubCategories={allStoreSubCategories}
              getOtherAssignedCategories={getOtherAssignedCategories}
              getOtherAssignedSubCategories={getOtherAssignedSubCategories}
            />
          )}

          {activeOpsTab === 'locations' && (
            <StoreOpsLocationsSection
              branding={branding}
              onBrandingChange={onBrandingChange}
              lang={lang}
              isPortfolio={isPortfolio || isDeveloperProject}
            />
          )}

          {activeOpsTab === 'horeca' && isCafeRestaurant && (
            <StoreOpsHorecaSection
              branding={branding}
              onBrandingChange={onBrandingChange}
              lang={lang}
              setIsHotelUpgradeModalOpen={setIsHotelUpgradeModalOpen}
            />
          )}

          {activeOpsTab === 'bulk_price' && !isPortfolio && !isDeveloperProject && (
            <StoreOpsBulkPriceSection
              lang={lang}
              bulkPriceForm={bulkPriceForm}
              setBulkPriceForm={setBulkPriceForm}
              handleBulkPriceSubmit={handleBulkPriceSubmit}
              storeCategoryStats={storeCategoryStats}
              manualCategoryInput={manualCategoryInput}
              setManualCategoryInput={setManualCategoryInput}
            />
          )}

          {activeOpsTab === 'wifi' && (
            <StoreOpsWifiSection
              branding={branding}
              onBrandingChange={onBrandingChange}
              lang={lang}
              wifiModalOpen={wifiModalOpen}
              setWifiModalOpen={setWifiModalOpen}
            />
          )}
        </AnimatePresence>
      </div>

      <HotelUpgradeModal
        isOpen={isHotelUpgradeModalOpen}
        onClose={() => setIsHotelUpgradeModalOpen(false)}
        lang={lang}
        storeName={branding.store_name || branding.name}
      />
    </motion.div>
  );
};
