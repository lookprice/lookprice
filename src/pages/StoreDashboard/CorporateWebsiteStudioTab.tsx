import React, { useState, useEffect } from "react";
import {
  Globe,
  Sparkles,
  CheckCircle2,
  Eye,
  Save,
  MapPin,
  Image as ImageIcon,
  FileText,
  Layers,
  Award,
  Palette,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import { api } from "../../services/api";
import {
  CorporateWebsiteConfig,
  CorporateServiceItem,
  CorporateCustomPage,
} from "../../components/ModernCorporateWebsiteLayout";
import {
  StudioSubTab,
  getNormalizedStudioConfig,
  buildCorporateSavePayloads,
  createDefaultServiceItem,
  createDefaultCustomPage,
  createDefaultGalleryImage,
} from "./corporateWebsiteStudio/studioConfigHelpers";
import {
  StudioHeroTab,
  StudioServicesTab,
} from "./corporateWebsiteStudio/StudioHeroAndServicesTabs";
import {
  StudioAboutTab,
  StudioPagesTab,
} from "./corporateWebsiteStudio/StudioAboutAndPagesTabs";
import {
  StudioGalleryTab,
  StudioContactTab,
} from "./corporateWebsiteStudio/StudioGalleryAndContactTabs";
import { StudioThemeAndSeoTab } from "./corporateWebsiteStudio/StudioThemeAndSeoTab";

interface CorporateWebsiteStudioTabProps {
  branding: any;
  setBranding: (branding: any) => void;
  currentStoreId?: string | number;
  onSaveBranding?: (e: React.FormEvent) => void;
  savingBranding?: boolean;
  onLogoUpload?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onFaviconUpload?: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export const CorporateWebsiteStudioTab: React.FC<
  CorporateWebsiteStudioTabProps
> = ({
  branding,
  setBranding,
  currentStoreId,
  onLogoUpload,
  onFaviconUpload,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<StudioSubTab>(() => {
    return (
      (localStorage.getItem(
        `corporateStudioSubTab_${currentStoreId || "default"}`
      ) as StudioSubTab) || "hero"
    );
  });

  useEffect(() => {
    localStorage.setItem(
      `corporateStudioSubTab_${currentStoreId || "default"}`,
      activeSubTab
    );
  }, [activeSubTab, currentStoreId]);

  const [config, setConfig] = useState<CorporateWebsiteConfig>(() =>
    getNormalizedStudioConfig(branding)
  );
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [uploadingField, setUploadingField] = useState<string | null>(null);

  // Sync when branding store loads initially
  useEffect(() => {
    setConfig(getNormalizedStudioConfig(branding));
  }, [branding?.slug, branding?.corporate_config]);

  const handleSaveAll = async () => {
    setSaving(true);
    setSaveMessage(null);
    try {
      const { updatedBranding } = buildCorporateSavePayloads(config, branding);
      setBranding(updatedBranding);
      await api.updateBranding(
        updatedBranding,
        currentStoreId ? Number(currentStoreId) : undefined
      );
      setSaveMessage({
        type: "success",
        text: "Web sitesi tasarım ve içerik ayarları başarıyla kaydedildi ve yayına alındı!",
      });
      setTimeout(() => setSaveMessage(null), 4000);
    } catch (err: any) {
      console.error("Failed to save corporate website config:", err);
      setSaveMessage({
        type: "error",
        text: err?.message || "Kaydedilirken bir hata oluştu.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleImageFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    onUploaded: (url: string) => void,
    fieldKey: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingField(fieldKey);
    try {
      let uploadedUrl = "";
      if (typeof (api as any).uploadImage === "function") {
        uploadedUrl = await (api as any).uploadImage(file);
      } else {
        const formData = new FormData();
        formData.append("file", file);
        const res = await api.uploadFile(formData);
        uploadedUrl = res?.url || res?.data?.url || "";
      }
      if (uploadedUrl) {
        onUploaded(uploadedUrl);
      }
    } catch (err) {
      console.error("Image upload failed:", err);
    } finally {
      setUploadingField(null);
      e.target.value = "";
    }
  };

  // Service Helpers
  const addService = () => {
    setConfig((prev) => ({
      ...prev,
      services: [...prev.services, createDefaultServiceItem()],
    }));
  };

  const updateService = (
    idx: number,
    patch: Partial<CorporateServiceItem>
  ) => {
    setConfig((prev) => {
      const next = [...prev.services];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, services: next };
    });
  };

  const removeService = (idx: number) => {
    setConfig((prev) => ({
      ...prev,
      services: prev.services.filter((_, i) => i !== idx),
    }));
  };

  const moveService = (idx: number, dir: -1 | 1) => {
    setConfig((prev) => {
      const next = [...prev.services];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      const temp = next[idx];
      next[idx] = next[target];
      next[target] = temp;
      return { ...prev, services: next };
    });
  };

  // Custom Page Helpers
  const addCustomPage = () => {
    setConfig((prev) => ({
      ...prev,
      custom_pages: [...prev.custom_pages, createDefaultCustomPage()],
    }));
  };

  const updateCustomPage = (
    idx: number,
    patch: Partial<CorporateCustomPage>
  ) => {
    setConfig((prev) => {
      const next = [...prev.custom_pages];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, custom_pages: next };
    });
  };

  const removeCustomPage = (idx: number) => {
    setConfig((prev) => ({
      ...prev,
      custom_pages: prev.custom_pages.filter((_, i) => i !== idx),
    }));
  };

  // Gallery Helpers
  const addGalleryImage = (url?: string) => {
    setConfig((prev) => ({
      ...prev,
      gallery: [...prev.gallery, createDefaultGalleryImage(url)],
    }));
  };

  const publicSiteUrl = branding?.custom_domain
    ? `https://${branding.custom_domain}`
    : branding?.slug
      ? `/s/${branding.slug}`
      : "/";

  return (
    <div className="space-y-4">
      {/* Top Integrated Header Bar (Single Module Header Rule) */}
      <div className="bg-slate-900 text-white rounded-2xl p-4 sm:p-5 border border-slate-800 shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
            <Globe className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black tracking-tight text-white">
                Web Sitesi Tasarım & İçerik Stüdyosu
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Yeni Nesil Kurumsal Web
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
              Hizmetlerimiz, Hakkımızda, Ek Sayfalar, Galeri, Google Haritalı İletişim ve Meta/Google ayarlarını tek ekrandan yönetin.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <a
            href={publicSiteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs sm:text-sm font-bold border border-slate-700 transition-all"
          >
            <Eye className="w-4 h-4 text-emerald-400" />
            Canlı Web Sitesini Gör
            <ExternalLink className="w-3.5 h-3.5 opacity-60" />
          </a>

          <button
            type="button"
            onClick={handleSaveAll}
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs sm:text-sm font-black shadow-lg shadow-emerald-600/25 transition-all cursor-pointer"
          >
            {saving ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {saving ? "Kaydediliyor..." : "Değişiklikleri Kaydet & Yayınla"}
          </button>
        </div>
      </div>

      {saveMessage && (
        <div
          className={`p-3.5 rounded-xl border flex items-center gap-2.5 text-sm font-bold ${
            saveMessage.type === "success"
              ? "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200"
              : "bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200"
          }`}
        >
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{saveMessage.text}</span>
        </div>
      )}

      {/* Sub-Navigation Tabs: 7 Fixed Grid Items (Single Line, Never Overflows) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-1.5 border border-slate-200 dark:border-slate-800 shadow-xs grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5 w-full">
        {[
          { id: "hero", label: "1. Hero & Vitrin", icon: Sparkles },
          {
            id: "services",
            label: `2. Hizmet (${(config.services || []).length})`,
            icon: Layers,
          },
          { id: "about", label: "3. Hakkımızda", icon: Award },
          {
            id: "pages",
            label: `4. Sayfalar (${(config.custom_pages || []).length})`,
            icon: FileText,
          },
          {
            id: "gallery",
            label: `5. Galeri (${(config.gallery || []).length})`,
            icon: ImageIcon,
          },
          {
            id: "contact",
            label: "6. İletişim",
            icon: MapPin,
          },
          {
            id: "theme_seo",
            label: "7. Tema & SEO",
            icon: Palette,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSubTab(tab.id as StudioSubTab)}
              className={`flex items-center justify-center gap-1.5 px-2 py-2.5 rounded-xl text-[11px] xl:text-xs font-bold text-center transition-all cursor-pointer w-full truncate ${
                active
                  ? "bg-slate-900 text-white dark:bg-emerald-600 dark:text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
              title={tab.label}
            >
              <Icon
                className={`w-3.5 h-3.5 shrink-0 ${
                  active ? "text-emerald-400 dark:text-white" : "text-slate-400"
                }`}
              />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. HERO & VITRIN */}
      {activeSubTab === "hero" && (
        <StudioHeroTab
          config={config}
          setConfig={setConfig}
          uploadingField={uploadingField}
          handleImageFileUpload={handleImageFileUpload}
        />
      )}

      {/* 2. HİZMETLERİMİZ */}
      {activeSubTab === "services" && (
        <StudioServicesTab
          config={config}
          setConfig={setConfig}
          uploadingField={uploadingField}
          handleImageFileUpload={handleImageFileUpload}
          addService={addService}
          updateService={updateService}
          removeService={removeService}
          moveService={moveService}
        />
      )}

      {/* 3. HAKKIMIZDA */}
      {activeSubTab === "about" && (
        <StudioAboutTab
          config={config}
          setConfig={setConfig}
          uploadingField={uploadingField}
          handleImageFileUpload={handleImageFileUpload}
        />
      )}

      {/* 4. EK SAYFALAR */}
      {activeSubTab === "pages" && (
        <StudioPagesTab
          config={config}
          uploadingField={uploadingField}
          handleImageFileUpload={handleImageFileUpload}
          addCustomPage={addCustomPage}
          updateCustomPage={updateCustomPage}
          removeCustomPage={removeCustomPage}
        />
      )}

      {/* 5. FOTOĞRAF GALERİSİ */}
      {activeSubTab === "gallery" && (
        <StudioGalleryTab
          config={config}
          setConfig={setConfig}
          uploadingField={uploadingField}
          handleImageFileUpload={handleImageFileUpload}
          addGalleryImage={addGalleryImage}
        />
      )}

      {/* 6. İLETİŞİM & GOOGLE HARİTA */}
      {activeSubTab === "contact" && (
        <StudioContactTab config={config} setConfig={setConfig} />
      )}

      {/* 7. TEMA, LOGO & GOOGLE / META */}
      {activeSubTab === "theme_seo" && (
        <StudioThemeAndSeoTab
          branding={branding}
          setBranding={setBranding}
          config={config}
          setConfig={setConfig}
          onLogoUpload={onLogoUpload}
          onFaviconUpload={onFaviconUpload}
        />
      )}
    </div>
  );
};

export default CorporateWebsiteStudioTab;
