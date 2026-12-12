import React, { useEffect, useState } from "react";
import { Check, Globe, Layout, Palette, Save } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "../../contexts/LanguageContext";
import { api } from "../../services/api";
import {
  buildPortfolioSavePayload,
  EditingLinkInfo,
  FooterLinkItem,
  getDefaultContent,
  getDefaultCorporateLinks,
  getDefaultQuickLinks,
  getDefaultSections,
  getDefaultTeam,
  isAutomotiveBranding,
  SectionConfig,
  TeamMember,
  WebContent,
} from "./portfolioWebsite/portfolioWebsiteTypes";
import { PortfolioIdentityStep } from "./portfolioWebsite/PortfolioIdentityStep";
import { PortfolioContentStep } from "./portfolioWebsite/PortfolioContentStep";
import {
  PortfolioInfraStep,
  PortfolioLaunchStep,
} from "./portfolioWebsite/PortfolioInfraAndLaunchSteps";
import { PortfolioLivePreview } from "./portfolioWebsite/PortfolioLivePreview";
import { PortfolioContentEditorModal } from "./portfolioWebsite/PortfolioContentEditorModal";

export const PortfolioWebsiteGenerator = ({
  storeId,
}: {
  storeId?: number;
}) => {
  const { lang } = useLanguage();
  const [blogs, setBlogs] = useState<any[]>([]);
  const [radarNews, setRadarNews] = useState<any[]>([]);

  const [originalBranding, setOriginalBranding] = useState<any>({});
  const [banners, setBanners] = useState<string[]>([]);
  const [logoUrl, setLogoUrl] = useState("");
  const [faviconUrl, setFaviconUrl] = useState("");

  const [colorPreset, setColorPreset] = useState<string>("default");
  const [primaryColor, setPrimaryColor] = useState<string>("#0F172A");
  const [accentColor, setAccentColor] = useState<string>("#4f46e5");
  const [bgColor, setBgColor] = useState<string>("#ffffff");
  const [footerColor, setFooterColor] = useState<string>("#1e293b");
  const [textColor, setTextColor] = useState<string>("#0f172a");
  const [secondaryAccentColor, setSecondaryAccentColor] =
    useState<string>("#6366f1");

  const [selectedTemplate, setSelectedTemplate] = useState("modern");
  const [activeStep, setActiveStep] = useState(1);
  const [storeSlug, setStoreSlug] = useState("abone");
  const [customDomain, setCustomDomain] = useState("");
  const [useCustomDomain, setUseCustomDomain] = useState(false);
  const [featuredCount, setFeaturedCount] = useState(6);
  const [gridLayout, setGridLayout] = useState("standard");

  const [quickLinks, setQuickLinks] = useState<FooterLinkItem[]>(() =>
    getDefaultQuickLinks(lang),
  );
  const [corporateLinks, setCorporateLinks] = useState<FooterLinkItem[]>(() =>
    getDefaultCorporateLinks(),
  );
  const [editorModalOpen, setEditorModalOpen] = useState(false);
  const [editingLinkInfo, setEditingLinkInfo] =
    useState<EditingLinkInfo | null>(null);

  const [sections, setSections] = useState<SectionConfig[]>(() =>
    getDefaultSections(lang),
  );
  const [team, setTeam] = useState<TeamMember[]>(() => getDefaultTeam());
  const [content, setContent] = useState<WebContent>(() =>
    getDefaultContent(lang),
  );

  const isAutomotive = isAutomotiveBranding(originalBranding);
  const currentUrl =
    useCustomDomain && customDomain
      ? customDomain
      : `lookprice.net/s/${storeSlug}`;

  useEffect(() => {
    if (storeId) {
      // Fetch store data to load existing page_layout
      api
        .getBranding(storeId)
        .then((res) => {
          if (res && !res.error) {
            setOriginalBranding(res);
            if (res.logo_url) setLogoUrl(res.logo_url);
            if (res.favicon_url) setFaviconUrl(res.favicon_url);

            const savedSettings = res.page_layout_settings || {};
            if (savedSettings.color_preset)
              setColorPreset(savedSettings.color_preset);
            if (savedSettings.primary_color)
              setPrimaryColor(savedSettings.primary_color);
            if (savedSettings.accent_color)
              setAccentColor(savedSettings.accent_color);
            if (savedSettings.bg_color) setBgColor(savedSettings.bg_color);
            if (savedSettings.footer_color)
              setFooterColor(savedSettings.footer_color);
            if (savedSettings.text_color)
              setTextColor(savedSettings.text_color);
            if (savedSettings.secondary_accent_color)
              setSecondaryAccentColor(savedSettings.secondary_accent_color);

            if (res.page_layout) {
              let layout = res.page_layout;
              if (typeof layout === "string") {
                try {
                  layout = JSON.parse(layout);
                } catch (e) {}
              }

              if (
                layout &&
                typeof layout === "object" &&
                !Array.isArray(layout)
              ) {
                if (layout.sections) {
                  setSections((prev) =>
                    prev.map((s) => {
                      const found = (layout.sections as any[]).find(
                        (ls) => ls.id === s.id,
                      );
                      return found ? { ...s, enabled: found.enabled } : s;
                    }),
                  );
                }
                if (layout.grid) setGridLayout(layout.grid);
                if (layout.count) setFeaturedCount(layout.count);
                if (layout.quickLinks) setQuickLinks(layout.quickLinks);
                if (layout.corporateLinks)
                  setCorporateLinks(layout.corporateLinks);
                if (layout.banners && Array.isArray(layout.banners)) {
                  setBanners(layout.banners);
                  if (layout.banners.length > 0) {
                    setContent((prev) => ({
                      ...prev,
                      hero: { ...prev.hero, bgImage: layout.banners[0] },
                    }));
                  }
                }
              } else if (Array.isArray(layout)) {
                setSections((prev) =>
                  prev.map((s) => {
                    const found = (layout as any[]).find(
                      (ls) => ls.id === s.id,
                    );
                    return found ? { ...s, enabled: found.enabled } : s;
                  }),
                );
              }
            }
            if (res.slug) {
              setStoreSlug(res.slug);
              api
                .getPublicRadarNews(res.slug)
                .then((newsRes) => {
                  if (Array.isArray(newsRes)) {
                    setRadarNews(newsRes);
                  }
                })
                .catch(console.error);
            }
            if (res.custom_domain) {
              setCustomDomain(res.custom_domain);
              setUseCustomDomain(true);
            }
            if (res.slogan)
              setContent((prev) => ({ ...prev, trustSlogan: res.slogan }));
            if (res.hero_image_url && (!banners || banners.length === 0)) {
              setContent((prev) => ({
                ...prev,
                hero: { ...prev.hero, bgImage: res.hero_image_url },
              }));
            }

            const isAuto =
              res.store_type === "motor_vehicle" ||
              res.page_layout_settings?.sector === "automotive";
            if (isAuto) {
              setContent((prev) => ({
                ...prev,
                hero: {
                  title:
                    prev.hero.title === "Kuzey Kıbrıs'ın En Seçkin Portföyü" ||
                    prev.hero.title ===
                      "Kurumsal Gayrimenkul & Yatırım Portföyü" ||
                    prev.hero.title ===
                      "North Cyprus' Most Exclusive Portfolio"
                      ? lang === "tr"
                        ? "Güvenilir Otomotiv & Araç Portföyü"
                        : "Exclusive Vehicle & Automotive Portfolio"
                      : prev.hero.title,
                  subtitle:
                    prev.hero.subtitle ===
                      "Yatırım hayallerinizi gerçeğe dönüştüren profesyonel gayrimenkul çözümleri." ||
                    prev.hero.subtitle ===
                      "Professional real estate solutions turning your investment dreams into reality."
                      ? lang === "tr"
                        ? "Seçkin otomobiller ve prestijli taşıt portföyleriyle güvendesiniz."
                        : "Delightful range of select luxury and condition-focused vehicles."
                      : prev.hero.subtitle,
                  bgImage: prev.hero.bgImage.includes(
                    "photo-1600585154340-be6161a56a0c",
                  )
                    ? "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=2000&q=80"
                    : prev.hero.bgImage,
                },
                stats: prev.stats.map((st, idx) => {
                  if (
                    idx === 1 &&
                    st.label ===
                      (lang === "tr" ? "Yönetilen Varlık" : "Assets Managed")
                  ) {
                    return {
                      value: "1.2B₺",
                      label:
                        lang === "tr" ? "İşlem Hacmi" : "Transaction Volume",
                    };
                  }
                  return st;
                }),
              }));
            }

            const savedTeam =
              res.page_layout_settings?.team ||
              res.team ||
              (res.page_layout &&
              typeof res.page_layout === "object" &&
              !Array.isArray(res.page_layout)
                ? res.page_layout.team
                : null);
            if (savedTeam && Array.isArray(savedTeam) && savedTeam.length > 0) {
              setTeam(
                savedTeam.map((m: any, idx: number) => {
                  const img =
                    m.image ||
                    m.image_url ||
                    "https://images.unsplash.com/photo-1560250097-0b93528c311a?q=80&w=400";
                  return {
                    id: m.id?.toString() || `member_${idx}`,
                    name: m.name || "Danışman",
                    role: m.role || "Danışman",
                    image: img,
                    image_url: img,
                  };
                }),
              );
            }
          }
        })
        .catch(console.error);

      api
        .getBlogPosts(storeId)
        .then((res) => {
          if (Array.isArray(res)) {
            setBlogs(res.filter((b) => b.is_published).slice(0, 3));
          }
        })
        .catch(console.error);

      api
        .getConsultants(storeId)
        .then((cRes) => {
          if (Array.isArray(cRes) && cRes.length > 0) {
            setTeam((prev) => {
              if (prev && prev.length > 0) {
                return prev.map((pt, idx) => {
                  const match = cRes.find(
                    (c) =>
                      c.id?.toString() === pt.id?.toString() ||
                      (c.name &&
                        pt.name &&
                        c.name.toLowerCase() === pt.name.toLowerCase()),
                  );
                  const img =
                    pt.image ||
                    pt.image_url ||
                    match?.image_url ||
                    "https://images.unsplash.com/photo-1560250097-0b93528c311a?q=80&w=400";
                  return {
                    id: pt.id || match?.id?.toString() || `member_${idx}`,
                    name: pt.name || match?.name || "Danışman",
                    role: pt.role || match?.role || "Danışman",
                    image: img,
                    image_url: img,
                  };
                });
              }
              return cRes.map((c, idx) => ({
                id: c.id?.toString() || `c_${idx}`,
                name: c.name,
                role: c.role || "Danışman",
                image:
                  c.image_url ||
                  "https://images.unsplash.com/photo-1560250097-0b93528c311a?q=80&w=400",
                image_url:
                  c.image_url ||
                  "https://images.unsplash.com/photo-1560250097-0b93528c311a?q=80&w=400",
              }));
            });
          }
        })
        .catch(console.error);
    }
  }, [storeId]);

  const handleSave = async () => {
    if (!storeId) return;
    try {
      const payload = buildPortfolioSavePayload({
        originalBranding,
        banners,
        content,
        lang,
        sections,
        gridLayout,
        featuredCount,
        team,
        quickLinks,
        corporateLinks,
        logoUrl,
        faviconUrl,
        colorPreset,
        primaryColor,
        accentColor,
        bgColor,
        footerColor,
        textColor,
        secondaryAccentColor,
        storeSlug,
        useCustomDomain,
        customDomain,
      });

      await api.updateBranding(payload, storeId);
      toast.success(
        lang === "tr"
          ? "Ayarlar başarıyla kaydedildi!"
          : "Settings saved successfully!",
      );
    } catch (error) {
      console.error(error);
      toast.error(
        lang === "tr"
          ? "Kaydedilirken bir hata oluştu."
          : "An error occurred while saving.",
      );
    }
  };

  const phases = [
    {
      id: 1,
      title: lang === "tr" ? "Kimlik & Marka" : "Identity & Brand",
      icon: Palette,
    },
    {
      id: 2,
      title: lang === "tr" ? "İçerik & Seçki" : "Content & Curation",
      icon: Layout,
    },
    {
      id: 3,
      title: lang === "tr" ? "Altyapı & SEO" : "Infrastructure & SEO",
      icon: Globe,
    },
    { id: 4, title: lang === "tr" ? "Yayınla" : "Launch", icon: Check },
  ];

  const toggleSection = (id: string) => {
    setSections((prev) =>
      prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)),
    );
  };

  const removeMember = (id: string) => {
    setTeam((prev) => prev.filter((m) => m.id !== id));
  };

  const resolvedStoreName =
    originalBranding?.store_name ||
    originalBranding?.name ||
    "Seçkin Mağaza";

  return (
    <div className="space-y-6">
      {/* Dynamic Header with Roadmap Progress */}
      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tighter mb-1 uppercase">
              {lang === "tr"
                ? `${originalBranding?.store_name || originalBranding?.name || "SEÇKİN MAĞAZA"} PORTFÖY ENGINE`
                : `${originalBranding?.store_name || originalBranding?.name || "EXCLUSIVE STORE"} PORTFOLIO ENGINE`}
            </h2>
            <p className="text-[11px] font-bold text-indigo-500 uppercase tracking-[0.3em] leading-none">
              {lang === "tr"
                ? "GÜVEN ODAKLI ÇIKTI SİSTEMİ"
                : "TRUST-DRIVEN OUTPUT SYSTEM"}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right hidden md:block">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                {lang === "tr" ? "GÜNCEL DURUM" : "CURRENT STATUS"}
              </p>
              <div className="flex items-center gap-2 justify-end">
                <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></div>
                <p className="text-xs font-black text-slate-900 uppercase tracking-tight">
                  {lang === "tr"
                    ? "CLOUDFLARE BAĞLANTISI HAZIR"
                    : "CLOUDFLARE LINK READY"}
                </p>
              </div>
            </div>
            <button
              onClick={handleSave}
              className="px-8 py-3 bg-slate-900 text-white text-xs font-black rounded-2xl hover:scale-105 transition-all shadow-xl shadow-slate-200 uppercase tracking-widest flex items-center gap-2"
            >
              <Save className="h-4 w-4" />
              {lang === "tr" ? "AYARLARI KAYDET" : "SAVE SETTINGS"}
            </button>
          </div>
        </div>

        {/* Roadmap Visualization */}
        <div className="grid grid-cols-4 gap-4 relative">
          <div className="absolute top-1/2 left-0 w-full h-0.5 bg-slate-100 -translate-y-1/2 z-0"></div>
          {phases.map((phase) => (
            <button
              key={phase.id}
              onClick={() => setActiveStep(phase.id)}
              className="relative z-10 flex flex-col items-center gap-3 group"
            >
              <div
                className={`h-12 w-12 rounded-2xl flex items-center justify-center border-2 transition-all duration-500 ${
                  activeStep >= phase.id
                    ? "bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-100"
                    : "bg-white border-slate-100 text-slate-300"
                }`}
              >
                <phase.icon className="h-5 w-5" />
              </div>
              <div className="text-center">
                <p
                  className={`text-[10px] font-black uppercase tracking-widest ${activeStep >= phase.id ? "text-slate-900" : "text-slate-300"}`}
                >
                  {phase.title}
                </p>
                <p
                  className={`text-[8px] font-bold uppercase transition-opacity ${activeStep === phase.id ? "opacity-100 text-indigo-500" : "opacity-0"}`}
                >
                  {lang === "tr" ? "AKTİF FAZ" : "ACTIVE PHASE"}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Step-Specific Controls */}
        <div className="xl:col-span-4 space-y-6">
          {activeStep === 1 && (
            <PortfolioIdentityStep
              lang={lang}
              selectedTemplate={selectedTemplate}
              setSelectedTemplate={setSelectedTemplate}
              content={content}
              setContent={setContent}
              colorPreset={colorPreset}
              setColorPreset={setColorPreset}
              bgColor={bgColor}
              setBgColor={setBgColor}
              primaryColor={primaryColor}
              setPrimaryColor={setPrimaryColor}
              accentColor={accentColor}
              setAccentColor={setAccentColor}
              footerColor={footerColor}
              setFooterColor={setFooterColor}
              textColor={textColor}
              setTextColor={setTextColor}
              secondaryAccentColor={secondaryAccentColor}
              setSecondaryAccentColor={setSecondaryAccentColor}
              logoUrl={logoUrl}
              setLogoUrl={setLogoUrl}
              faviconUrl={faviconUrl}
              setFaviconUrl={setFaviconUrl}
              team={team}
              setTeam={setTeam}
              onRemoveMember={removeMember}
            />
          )}

          {activeStep === 2 && (
            <PortfolioContentStep
              lang={lang}
              banners={banners}
              setBanners={setBanners}
              setContent={setContent}
              sections={sections}
              onToggleSection={toggleSection}
              gridLayout={gridLayout}
              setGridLayout={setGridLayout}
              featuredCount={featuredCount}
              setFeaturedCount={setFeaturedCount}
            />
          )}

          {activeStep === 3 && (
            <PortfolioInfraStep
              lang={lang}
              useCustomDomain={useCustomDomain}
              setUseCustomDomain={setUseCustomDomain}
              storeSlug={storeSlug}
              setStoreSlug={setStoreSlug}
              customDomain={customDomain}
              setCustomDomain={setCustomDomain}
              currentUrl={currentUrl}
              content={content}
              quickLinks={quickLinks}
              setQuickLinks={setQuickLinks}
              corporateLinks={corporateLinks}
              setCorporateLinks={setCorporateLinks}
              onOpenEditor={(info) => {
                setEditingLinkInfo(info);
                setEditorModalOpen(true);
              }}
            />
          )}

          {activeStep === 4 && (
            <PortfolioLaunchStep
              lang={lang}
              storeName={resolvedStoreName}
              useCustomDomain={useCustomDomain}
              currentUrl={currentUrl}
            />
          )}
        </div>

        {/* Right Content: The Visual Output (Live Preview) */}
        <PortfolioLivePreview
          lang={lang}
          currentUrl={currentUrl}
          logoUrl={logoUrl}
          originalBranding={originalBranding}
          isAutomotive={isAutomotive}
          sections={sections}
          banners={banners}
          content={content}
          gridLayout={gridLayout}
          featuredCount={featuredCount}
          radarNews={radarNews}
          blogs={blogs}
          team={team}
          quickLinks={quickLinks}
          corporateLinks={corporateLinks}
        />
      </div>

      {/* Rich Text Editor Modal */}
      <PortfolioContentEditorModal
        lang={lang}
        isOpen={editorModalOpen}
        editingLinkInfo={editingLinkInfo}
        quickLinks={quickLinks}
        corporateLinks={corporateLinks}
        setQuickLinks={setQuickLinks}
        setCorporateLinks={setCorporateLinks}
        onClose={() => {
          setEditorModalOpen(false);
          setEditingLinkInfo(null);
        }}
      />
    </div>
  );
};
