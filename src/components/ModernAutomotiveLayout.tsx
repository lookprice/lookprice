import React, { useState, useEffect } from "react";
import { useVisitorCurrency } from "../services/currencyService";
import { isStoreCurrencyConverterEnabled } from "../utils/storefrontTranslation";
import { Store, Product } from "../types";
import { useLanguage } from "../contexts/LanguageContext";
import { api } from "../services/api";
import { RadarShowcaseSlider } from "./RadarShowcaseSlider";
import { StoreMapSection } from "./StoreMapSection";
import { AutomotiveHeroAndSearch } from "./automotive/AutomotiveHeroAndSearch";
import {
  AutomotivePortfolioSection,
  AutomotiveBlogAndTeamSection,
} from "./automotive/AutomotiveShowcaseSections";
import { AutomotiveFooterAndModals } from "./automotive/AutomotiveFooterAndModals";

interface ModernAutomotiveLayoutProps {
  store: Store;
  products: Product[];
  radarNews?: any[];
  onViewProduct: (product: Product) => void;
}

export const ModernAutomotiveLayout: React.FC<ModernAutomotiveLayoutProps> = ({
  store,
  products,
  radarNews = [],
  onViewProduct,
}) => {
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);

  const handleShare = (e: React.MouseEvent, p: Product) => {
    e.stopPropagation();
    const productUrl = `${window.location.origin}/s/${store?.slug}/product/${p.id}`;
    if (navigator.share) {
      navigator
        .share({
          title: p.name,
          text: `${p.name} - ${p.price} ${p.currency || "GBP"}\n\nİncelemek için: ${productUrl}`,
          url: productUrl,
        })
        .catch(console.error);
    } else {
      navigator.clipboard.writeText(productUrl);
      alert(lang === "tr" ? "Ürün bağlantısı kopyalandı!" : "Product link copied!");
    }
  };

  const { lang } = useLanguage();
  const [blogs, setBlogs] = useState<any[]>([]);
  const [selectedBlogPost, setSelectedBlogPost] = useState<any>(null);
  const [activeContentMap, setActiveContentMap] = useState<{ title: string; content: string } | null>(null);

  // Active filters states
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [activeBrand, setActiveBrand] = useState<string>("all");
  const [activeModel, setActiveModel] = useState<string>("all");
  const [activeBudget, setActiveBudget] = useState<string>("all");
  const [activeYear, setActiveYear] = useState<string>("all");
  const [activeFuel, setActiveFuel] = useState<string>("all");
  const [activeTransmission, setActiveTransmission] = useState<string>("all");

  // Pending filter states
  const [pendingCategory, setPendingCategory] = useState<string>("all");
  const [pendingBrand, setPendingBrand] = useState<string>("all");
  const [pendingModel, setPendingModel] = useState<string>("all");
  const [pendingBudget, setPendingBudget] = useState<string>("all");
  const [pendingYear, setPendingYear] = useState<string>("all");
  const [pendingFuel, setPendingFuel] = useState<string>("all");
  const [pendingTransmission, setPendingTransmission] = useState<string>("all");

  const categories = React.useMemo(() => {
    const list = products
      .map((p) => (p.sector_data?.category || (p as any).sub_sector || p.category || "").toLowerCase())
      .filter(Boolean);
    return Array.from(new Set(list));
  }, [products]);

  const brands = React.useMemo(() => {
    let filtered = products;
    if (pendingCategory !== "all") {
      filtered = products.filter((p) => {
        const pCat = String(p.sector_data?.category || (p as any).sub_sector || p.category || "").toLowerCase();
        return pCat === pendingCategory.toLowerCase();
      });
    }
    const list = filtered
      .map((p) => p.brand || p.sector_data?.brand || p.sector_data?.brand_name || (p as any).brand)
      .filter(Boolean);
    return Array.from(new Set(list)).sort((a: any, b: any) => a.localeCompare(b));
  }, [products, pendingCategory]);

  const models = React.useMemo(() => {
    let filtered = products;
    if (pendingCategory !== "all") {
      filtered = filtered.filter((p) => {
        const pCat = String(p.sector_data?.category || (p as any).sub_sector || p.category || "").toLowerCase();
        return pCat === pendingCategory.toLowerCase();
      });
    }
    if (pendingBrand !== "all") {
      filtered = filtered.filter((p) => {
        const pBrand = String(
          p.brand || p.sector_data?.brand || p.sector_data?.brand_name || (p as any).brand || ""
        ).toLowerCase();
        return pBrand === pendingBrand.toLowerCase();
      });
    }
    const list = filtered
      .map((p) => p.sector_data?.model || p.sector_data?.model_name || p.sector_data?.series || (p as any).model)
      .filter(Boolean);
    return Array.from(new Set(list)).sort((a: any, b: any) => a.localeCompare(b));
  }, [products, pendingCategory, pendingBrand]);

  React.useEffect(() => {
    if (pendingBrand !== "all" && !brands.includes(pendingBrand)) {
      setPendingBrand("all");
    }
  }, [brands, pendingBrand]);

  React.useEffect(() => {
    if (pendingModel !== "all" && !models.includes(pendingModel as any)) {
      setPendingModel("all");
    }
  }, [models, pendingModel]);

  const yearsOptions = React.useMemo(() => {
    const list = products
      .map((p) => (p.sector_data?.year || (p as any).year || "").toString())
      .filter(Boolean);
    return Array.from(new Set(list)).sort((a: any, b: any) => Number(b) - Number(a));
  }, [products]);

  const budgetSpecs = React.useMemo(() => {
    const maxVal = Math.max(...products.map((p) => p.price || 0), 0);
    const isLiraScale = maxVal > 1500000;

    if (isLiraScale) {
      return {
        isLira: true,
        ranges: [
          { value: "all", label: lang === "tr" ? "Tümü" : "All" },
          { value: "0-1000000", label: lang === "tr" ? "1.0M TL Altı" : "Under 1.0M TL" },
          { value: "1000000-2000000", label: "1.0M - 2.0M TL" },
          { value: "2000000-4000000", label: "2.0M - 4.0M TL" },
          { value: "4000000-8000000", label: "4.0M - 8.0M TL" },
          { value: "8000000+", label: lang === "tr" ? "8.0M TL Üstü" : "Over 8.0M TL" },
        ],
      };
    }
    return {
      isLira: false,
      ranges: [
        { value: "all", label: lang === "tr" ? "Tümü" : "All" },
        { value: "0-30000", label: lang === "tr" ? "€30,000 Altı" : "Under €30k" },
        { value: "30000-60000", label: "€30k - €60k" },
        { value: "60000-120000", label: "€60k - €120k" },
        { value: "120000-250000", label: "€120k - €250k" },
        { value: "250000+", label: lang === "tr" ? "€250,000 Üstü" : "Over €250k" },
      ],
    };
  }, [products, lang]);

  const filteredProducts = React.useMemo(() => {
    return products.filter((p) => {
      if (activeCategory !== "all") {
        const pCat = (p.sector_data?.category || (p as any).sub_sector || p.category || "").toLowerCase();
        if (pCat !== activeCategory.toLowerCase()) return false;
      }
      if (activeBrand !== "all") {
        const pBrand = String(
          p.brand || p.sector_data?.brand || p.sector_data?.brand_name || (p as any).brand || ""
        ).toLowerCase();
        if (pBrand !== activeBrand.toLowerCase()) return false;
      }
      if (activeModel !== "all") {
        const pModel = String(
          p.sector_data?.model || p.sector_data?.model_name || p.sector_data?.series || (p as any).model || ""
        ).toLowerCase();
        if (pModel !== activeModel.toLowerCase()) return false;
      }
      if (activeYear !== "all") {
        const pYear = (p.sector_data?.year || (p as any).year || "").toString();
        if (pYear !== activeYear) return false;
      }
      if (activeBudget !== "all") {
        const price = p.price;
        if (activeBudget.endsWith("+")) {
          const limit = Number(activeBudget.replace("+", ""));
          if (price < limit) return false;
        } else {
          const [min, max] = activeBudget.split("-").map(Number);
          if (price < min || price > max) return false;
        }
      }
      if (activeFuel !== "all") {
        const pFuel = String(p.sector_data?.fuel || p.sector_data?.fuel_type || (p as any).fuel || "").toLowerCase();
        if (pFuel !== activeFuel.toLowerCase()) return false;
      }
      if (activeTransmission !== "all") {
        const pTrans = String(p.sector_data?.transmission || (p as any).transmission || "").toLowerCase();
        if (pTrans !== activeTransmission.toLowerCase()) return false;
      }
      return true;
    });
  }, [products, activeCategory, activeBrand, activeModel, activeYear, activeBudget, activeFuel, activeTransmission]);

  const handleSearchTrigger = () => {
    setActiveCategory(pendingCategory);
    setActiveBrand(pendingBrand);
    setActiveModel(pendingModel);
    setActiveBudget(pendingBudget);
    setActiveYear(pendingYear);
    setActiveFuel(pendingFuel);
    setActiveTransmission(pendingTransmission);
    setIsMobileFiltersOpen(false);

    setTimeout(() => {
      const el = document.getElementById("listings-section");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 100);
  };

  useEffect(() => {
    if (store.slug) {
      api
        .getPublicBlogPosts(store.slug)
        .then((res) => {
          if (Array.isArray(res)) {
            setBlogs(res.slice(0, 3));
          }
        })
        .catch(console.error);
    }
  }, [store.slug]);

  const teamSource =
    (store as any).page_layout_settings?.team &&
    Array.isArray((store as any).page_layout_settings.team) &&
    (store as any).page_layout_settings.team.length > 0
      ? (store as any).page_layout_settings.team
      : (store as any).branding?.team &&
          Array.isArray((store as any).branding.team) &&
          (store as any).branding.team.length > 0
        ? (store as any).branding.team
        : (store as any).team && Array.isArray((store as any).team) && (store as any).team.length > 0
          ? (store as any).team
          : (store as any).agents &&
              Array.isArray((store as any).agents) &&
              (store as any).agents.length > 0
            ? (store as any).agents
            : store.consultants && store.consultants.length > 0
              ? store.consultants
              : [];

  const team =
    teamSource.length > 0
      ? teamSource.map((c: any, idx: number) => {
          const rawImg =
            c.image || c.image_url || c.photo_url || c.avatar_url || c.photo || c.avatar || c.picture;
          const validImg =
            typeof rawImg === "string" && rawImg.trim().length > 0
              ? rawImg
              : "https://images.unsplash.com/photo-1560250097-0b93528c311a?q=80&w=400";
          return {
            id: c.id?.toString() || `member_${idx}`,
            name: c.name || c.full_name || "Satış Temsilcisi",
            role: c.role || c.title || "Danışman",
            image: validImg,
          };
        })
      : [
          {
            id: "1",
            name: store.name || "Mağaza Yöneticisi",
            role: "Genel Müdür",
            image: "https://images.unsplash.com/photo-1560250097-0b93528c311a?q=80&w=400",
          },
        ];

  const content = {
    hero: {
      title:
        store.name?.toUpperCase() ||
        (lang === "tr" ? "SEÇKİN TAŞIT PORTFÖYÜ" : "ELITE AUTOMOTIVE PORTFOLIO"),
      subtitle:
        store.description ||
        (lang === "tr"
          ? "Lüks araç ve prestijli motorlu taşıt portföyleriyle güvendesiniz."
          : "Delightful range of select luxury and condition-focused vehicles."),
      bgImage:
        ((store as any).page_layout &&
          typeof (store as any).page_layout === "object" &&
          !Array.isArray((store as any).page_layout) &&
          ((store as any).page_layout as any).hero_image_url) ||
        store.hero_image_url ||
        "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=2000&q=80",
    },
    stats: [
      { value: "1.2B₺", label: lang === "tr" ? "İşlem Hacmi" : "Transaction Volume" },
      { value: products.length.toString(), label: lang === "tr" ? "Aktif Araç" : "Active Vehicles" },
      { value: "15+", label: lang === "tr" ? "Yıllık Güven" : "Years of Trust" },
    ],
    trustSlogan: (store as any).slogan || (lang === "tr" ? "PRESTİJ VE GÜVEN" : "PRESTIGE & CONFIDENCE"),
  };

  const layoutConfig = React.useMemo(() => {
    let layout = (store as any).page_layout_full || store.page_layout;
    if (!layout) return { sections: [], grid: "standard", count: 6, banners: [] };
    if (typeof layout === "string") {
      try {
        layout = JSON.parse(layout);
      } catch {
        return { sections: [], grid: "standard", count: 6, banners: [] };
      }
    }
    if (Array.isArray(layout)) {
      return { sections: layout, grid: "standard", count: 6, banners: [] };
    }
    const l = layout as any;
    return {
      sections: l.sections || [],
      grid: l.grid || "standard",
      count: l.count || 6,
      banners: l.banners || [],
      quickLinks: l.quickLinks || [],
      corporateLinks: l.corporateLinks || [],
    };
  }, [store.page_layout_full, store.page_layout]);

  const banners = React.useMemo(() => {
    const rawBanners =
      (store as any).banners || (store as any).branding?.banners || layoutConfig.banners || [];

    if (!Array.isArray(rawBanners) || rawBanners.length === 0) {
      return [
        {
          id: "fallback",
          image_url: content.hero.bgImage,
          title: content.hero.title,
          subtitle: content.hero.subtitle,
          text_position: "center",
          show_store_name: true,
        },
      ];
    }

    return rawBanners.map((b: any, i: number) => {
      if (typeof b === "string") {
        return {
          id: `banner_${i}`,
          image_url: b,
          title: content.hero.title,
          subtitle: content.hero.subtitle,
          text_position: "center",
          show_store_name: true,
        };
      }
      return {
        id: b.id || `banner_${i}`,
        image_url: b.image_url || b.url || (typeof b === "string" ? b : content.hero.bgImage),
        title: b.title || content.hero.title,
        subtitle: b.subtitle || content.hero.subtitle,
        text_position: b.text_position || "center",
        show_store_name: b.show_store_name !== false,
        button_text: b.button_text,
        button_link: b.button_link,
      };
    });
  }, [(store as any).banners, (store as any).branding?.banners, layoutConfig.banners, content.hero]);

  const [activeBannerIndex, setActiveBannerIndex] = useState(0);

  useEffect(() => {
    if (banners && banners.length > 1) {
      const interval = setInterval(() => {
        setActiveBannerIndex((prev) => (prev + 1) % banners.length);
      }, 6000);
      return () => clearInterval(interval);
    }
  }, [banners]);

  const isSectionEnabled = (sectionId: string) => {
    if (!layoutConfig.sections || !Array.isArray(layoutConfig.sections) || layoutConfig.sections.length === 0) {
      return true;
    }
    const section = layoutConfig.sections.find(
      (s: any) =>
        s.id === sectionId ||
        s.type === sectionId ||
        (sectionId === "news" &&
          (s.id === "radar" ||
            s.id === "radarNews" ||
            s.id === "radar_news" ||
            s.type === "radar" ||
            s.type === "radarNews" ||
            s.type === "radar_news")) ||
        (sectionId === "radar" && (s.id === "news" || s.type === "news"))
    );
    if (section === undefined) return true;
    return section.enabled !== false && section.enabled !== "false";
  };

  const [visibleCount, setVisibleCount] = useState(layoutConfig.count || 21);

  useEffect(() => {
    setVisibleCount(layoutConfig.count || 21);
  }, [layoutConfig.count]);

  const handleLinkClick = (e: React.MouseEvent, link: any) => {
    const lbl = String(link?.label || "").toLocaleLowerCase("tr-TR");
    const url = String(link?.url || "").trim();
    if (
      lbl.includes("iletişim") ||
      lbl.includes("iletisim") ||
      lbl.includes("contact") ||
      url === "#contact" ||
      url === "#iletisim"
    ) {
      e.preventDefault();
      window.dispatchEvent(new CustomEvent("open-store-overlay-modal", { detail: "contact" }));
      return;
    }
    if (
      lbl.includes("hakkımızda") ||
      lbl.includes("hakkimizda") ||
      lbl.includes("kurumsal") ||
      lbl.includes("about") ||
      url === "#about"
    ) {
      e.preventDefault();
      window.dispatchEvent(new CustomEvent("open-store-overlay-modal", { detail: "about" }));
      return;
    }
    if (url.startsWith("#") && url.length > 1) {
      e.preventDefault();
      const el = document.querySelector(url);
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const { formatConvertedPrice } = useVisitorCurrency(
    store?.default_currency || store?.currency || "GBP",
    (store as any)?.currency_rates || (store as any)?.branding?.currency_rates
  );

  const converterEnabled = isStoreCurrencyConverterEnabled(store);

  const formatPrice = (value: number, curr?: string) => {
    const hasVisitorOverride =
      converterEnabled &&
      typeof window !== "undefined" &&
      Boolean(localStorage.getItem("visitor_display_currency"));
    if (hasVisitorOverride) {
      return formatConvertedPrice(Number(value) || 0, curr || store?.currency || "GBP", true);
    }
    const symbol = curr === "EUR" ? "€" : curr === "USD" ? "$" : curr === "TRY" ? "₺" : "£";
    return `${symbol}${Number(value).toLocaleString("tr-TR", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    })}`;
  };

  return (
    <div className="flex-1 bg-white overflow-hidden min-h-screen relative w-full font-sans">
      <AutomotiveHeroAndSearch
        store={store}
        lang={lang}
        contentHero={content.hero}
        banners={banners}
        activeBannerIndex={activeBannerIndex}
        setActiveBannerIndex={setActiveBannerIndex}
        isSectionEnabled={isSectionEnabled}
        handleLinkClick={handleLinkClick}
        isMobileFiltersOpen={isMobileFiltersOpen}
        setIsMobileFiltersOpen={setIsMobileFiltersOpen}
        categories={categories}
        brands={brands}
        models={models}
        yearsOptions={yearsOptions}
        budgetRanges={budgetSpecs.ranges}
        pendingCategory={pendingCategory}
        setPendingCategory={setPendingCategory}
        pendingBrand={pendingBrand}
        setPendingBrand={setPendingBrand}
        pendingModel={pendingModel}
        setPendingModel={setPendingModel}
        pendingBudget={pendingBudget}
        setPendingBudget={setPendingBudget}
        pendingYear={pendingYear}
        setPendingYear={setPendingYear}
        pendingFuel={pendingFuel}
        setPendingFuel={setPendingFuel}
        pendingTransmission={pendingTransmission}
        setPendingTransmission={setPendingTransmission}
        handleSearchTrigger={handleSearchTrigger}
      />

      <div className="max-w-7xl mx-auto w-full px-4 lg:px-8 pb-32">
        <div className="space-y-32">
          {/* Stats */}
          {isSectionEnabled("stats") && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-12 border-y border-slate-200 py-12">
              {content.stats.map((st, i) => (
                <div key={i} className="text-center group">
                  <p className="text-5xl font-black text-slate-900 mb-2 group-hover:scale-110 transition-transform">
                    {st.value}
                  </p>
                  <div className="h-1 w-8 bg-amber-500 mx-auto mb-4 rounded-full"></div>
                  <p className="text-[12px] font-black text-slate-400 uppercase tracking-widest">
                    {st.label}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Portfolio Grid */}
          {isSectionEnabled("portfolio") && (
            <AutomotivePortfolioSection
              store={store}
              lang={lang}
              gridMode={layoutConfig.grid}
              filteredProducts={filteredProducts}
              visibleCount={visibleCount}
              setVisibleCount={setVisibleCount}
              formatPrice={formatPrice}
              onViewProduct={onViewProduct}
              handleShare={handleShare}
            />
          )}

          {/* Regional Radar Section */}
          {isSectionEnabled("news") && radarNews && radarNews.length > 0 && (
            <RadarShowcaseSlider
              radarNews={radarNews}
              lang={lang}
              theme="light"
              sector="automotive"
            />
          )}

          {/* Blog & Team Sections */}
          <AutomotiveBlogAndTeamSection
            lang={lang}
            showBlog={isSectionEnabled("blog")}
            showTeam={isSectionEnabled("team")}
            blogs={blogs}
            onSelectBlog={setSelectedBlogPost}
            team={team}
          />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 lg:px-8 mb-24">
        <StoreMapSection store={store} />
      </div>

      <AutomotiveFooterAndModals
        store={store}
        lang={lang}
        quickLinks={(layoutConfig as any).quickLinks}
        corporateLinks={(layoutConfig as any).corporateLinks}
        activeContentMap={activeContentMap}
        setActiveContentMap={setActiveContentMap}
        selectedBlogPost={selectedBlogPost}
        setSelectedBlogPost={setSelectedBlogPost}
      />
    </div>
  );
};
