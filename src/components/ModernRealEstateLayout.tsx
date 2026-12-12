import React, { useState, useEffect, useMemo } from "react";
import { useVisitorCurrency } from "../services/currencyService";
import { isStoreCurrencyConverterEnabled } from "../utils/storefrontTranslation";
import { Store, Product } from "../types";
import { useLanguage } from "../contexts/LanguageContext";
import { api } from "../services/api";
import { RadarShowcaseSlider } from "./RadarShowcaseSlider";
import { BlogShowcaseModal } from "./BlogShowcaseModal";
import { StoreMapSection } from "./StoreMapSection";
import { IDXSplitMapView } from "./IDXSplitMapView";
import {
  parseStoreLayoutConfig,
  resolveStoreBanners,
  isRealEstateSectionEnabled,
  buildRealEstateThemeCss,
} from "./modernRealEstate/realEstateLayoutHelpers";
import {
  RealEstateStickyHeader,
  RealEstateHeroSlider,
} from "./modernRealEstate/RealEstateHeaderAndHero";
import { RealEstateModals } from "./modernRealEstate/RealEstateModals";
import {
  RealEstateBlogSection,
  RealEstateFooter,
} from "./modernRealEstate/RealEstateBlogAndFooter";

interface ModernRealEstateLayoutProps {
  store: Store;
  products: Product[];
  radarNews?: any[];
  onViewProduct: (product: Product) => void;
}

export const ModernRealEstateLayout: React.FC<ModernRealEstateLayoutProps> = ({
  store,
  products,
  radarNews = [],
  onViewProduct,
}) => {
  const { lang } = useLanguage();
  const [blogs, setBlogs] = useState<any[]>([]);
  const [selectedBlogPost, setSelectedBlogPost] = useState<any>(null);
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);

  // Property Submission / Sell-Rent Modal States
  const [isSellModalOpen, setIsSellModalOpen] = useState(false);
  const [sellOwnerName, setSellOwnerName] = useState("");
  const [sellPhone, setSellPhone] = useState("");
  const [sellEmail, setSellEmail] = useState("");
  const [sellRegion, setSellRegion] = useState("Girne");
  const [sellPropType, setSellPropType] = useState("Daire");
  const [sellExpectedPrice, setSellExpectedPrice] = useState("");
  const [sellSubmitting, setSellSubmitting] = useState(false);
  const [sellSuccess, setSellSuccess] = useState(false);

  const handlePropertySubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sellOwnerName || !sellPhone) {
      alert("Lütfen adınızı ve telefon numaranızı giriniz.");
      return;
    }
    setSellSubmitting(true);
    try {
      await fetch("/api/public/property-submission", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeSlug: store.slug,
          ownerName: sellOwnerName,
          ownerPhone: sellPhone,
          ownerEmail: sellEmail,
          propertyType: sellPropType,
          location: sellRegion,
          expectedPrice: sellExpectedPrice,
          notes: "",
        }),
      });
      setSellSuccess(true);
    } catch {
      alert("İşlem sırasında bir hata oluştu.");
    } finally {
      setSellSubmitting(false);
    }
  };

  // Active & pending filter states for mobile drawer
  const [listingTypeFilter, setListingTypeFilter] = useState<"all" | "sale" | "rent">("all");
  const [, setActiveLocation] = useState<string>("all");
  const [, setActiveSubRegion] = useState<string>("all");
  const [, setActiveType] = useState<string>("all");
  const [, setActiveSubType] = useState<string>("all");
  const [, setActiveBudget] = useState<string>("all");

  const [pendingLocation, setPendingLocation] = useState<string>("all");
  const [pendingSubRegion, setPendingSubRegion] = useState<string>("all");
  const [pendingType, setPendingType] = useState<string>("all");
  const [pendingSubType, setPendingSubType] = useState<string>("all");
  const [pendingBudget, setPendingBudget] = useState<string>("all");

  const clearAllFilters = () => {
    setPendingLocation("all");
    setPendingSubRegion("all");
    setPendingType("all");
    setPendingSubType("all");
    setPendingBudget("all");
    setActiveLocation("all");
    setActiveSubRegion("all");
    setActiveType("all");
    setActiveSubType("all");
    setActiveBudget("all");
    setListingTypeFilter("all");
  };

  const budgetSpecs = useMemo(() => {
    return {
      isLira: false,
      ranges: [
        { value: "all", label: lang === "tr" ? "Tümü" : "All" },
        { value: "0-150000", label: lang === "tr" ? "150.000 GBP Altı" : "Under £150k" },
        { value: "150000-300000", label: "£150k - £300k" },
        { value: "300000-500000", label: "£300k - £500k" },
        { value: "500000-1000000", label: "£500k - £1M" },
        { value: "1000000+", label: lang === "tr" ? "1M GBP Üstü" : "Over £1M" },
      ],
    };
  }, [lang]);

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

  const pageLayoutSettings = (store as any).page_layout_settings || {};
  const primaryColor = pageLayoutSettings.primary_color || "#0F172A";
  const accentColor = pageLayoutSettings.accent_color || "#4f46e5";
  const bgColor = pageLayoutSettings.bg_color || "#ffffff";
  const footerColor = pageLayoutSettings.footer_color || "#1e293b";
  const textColor = pageLayoutSettings.text_color || "#0f172a";
  const secondaryAccentColor = pageLayoutSettings.secondary_accent_color || "#6366f1";

  const webContent = pageLayoutSettings.web_content;
  const contentHero = useMemo(
    () => ({
      title:
        webContent?.hero?.title ||
        store.name?.toUpperCase() ||
        (lang === "tr" ? "YENİ NESİL PORTFÖY" : "NEW GENERATION PORTFOLIO"),
      subtitle:
        webContent?.hero?.subtitle ||
        store.description ||
        (lang === "tr"
          ? "Yatırım hayallerinizi gerçeğe dönüştüren profesyonel çözümler."
          : "Professional solutions turning your investment dreams into reality."),
      bgImage:
        webContent?.hero?.bgImage ||
        ((store as any).page_layout &&
          typeof (store as any).page_layout === "object" &&
          !Array.isArray((store as any).page_layout) &&
          ((store as any).page_layout as any).hero_image_url) ||
        store.hero_image_url ||
        "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=2000",
    }),
    [webContent?.hero, store, lang]
  );

  const layoutConfig = useMemo(() => parseStoreLayoutConfig(store), [store]);

  const banners = useMemo(
    () => resolveStoreBanners(store, layoutConfig, contentHero),
    [store, layoutConfig, contentHero]
  );

  const [activeBannerIndex, setActiveBannerIndex] = useState(0);

  useEffect(() => {
    if (banners && banners.length > 1) {
      const interval = setInterval(() => {
        setActiveBannerIndex((prev) => (prev + 1) % banners.length);
      }, 6000);
      return () => clearInterval(interval);
    }
  }, [banners]);

  const isSectionEnabled = (sectionId: string) =>
    isRealEstateSectionEnabled(layoutConfig, sectionId);

  const [isContentModalOpen, setIsContentModalOpen] = useState(false);
  const [activeContentMap, setActiveContentMap] = useState<{
    title: string;
    content: string;
  } | null>(null);

  const handleLinkClick = (e: React.MouseEvent, link: any) => {
    if (link?.type === "content" && link?.content) {
      e.preventDefault();
      setActiveContentMap({ title: link.label, content: link.content });
      setIsContentModalOpen(true);
      return;
    }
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
    if (
      lbl.includes("portföy") ||
      lbl.includes("portfolio") ||
      lbl.includes("ilan") ||
      url === "#portfolio" ||
      url === "#products"
    ) {
      e.preventDefault();
      const el = document.getElementById("portfolio") || document.getElementById("products");
      if (el) el.scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (url.startsWith("#") && url.length > 1) {
      e.preventDefault();
      const el = document.querySelector(url);
      if (el) el.scrollIntoView({ behavior: "smooth" });
      else window.dispatchEvent(new CustomEvent("open-store-overlay-modal", { detail: "contact" }));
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

  const themeCss = buildRealEstateThemeCss({
    primaryColor,
    accentColor,
    bgColor,
    footerColor,
    textColor,
    secondaryAccentColor,
  });

  return (
    <div className="flex-1 bg-white overflow-hidden min-h-screen relative w-full font-sans store-theme-scoped">
      <style dangerouslySetInnerHTML={{ __html: themeCss }} />

      <RealEstateStickyHeader
        store={store}
        lang={lang}
        layoutConfig={layoutConfig}
        onLinkClick={handleLinkClick}
        onOpenSellModal={() => {
          setIsSellModalOpen(true);
          setSellSuccess(false);
        }}
      />

      <div className="max-w-7xl mx-auto w-full px-2 sm:px-4 lg:px-6 pt-2 pb-24">
        {isSectionEnabled("hero") && (
          <RealEstateHeroSlider
            store={store}
            banners={banners}
            activeBannerIndex={activeBannerIndex}
            setActiveBannerIndex={setActiveBannerIndex}
            fallbackTitle={contentHero.title}
            fallbackSubtitle={contentHero.subtitle}
          />
        )}

        <div className="space-y-32">
          {isSectionEnabled("portfolio") && (
            <div id="listings-section" className="space-y-4">
              <IDXSplitMapView
                products={products}
                store={store}
                lang={lang}
                onViewProduct={onViewProduct}
                formatPrice={formatPrice}
                onOpenSellModal={() => {
                  setIsSellModalOpen(true);
                  setSellSuccess(false);
                }}
              />
            </div>
          )}

          {isSectionEnabled("news") && radarNews && radarNews.length > 0 && (
            <RadarShowcaseSlider
              radarNews={radarNews}
              lang={lang}
              theme="light"
              sector="real_estate"
            />
          )}

          {isSectionEnabled("blog") && (
            <RealEstateBlogSection
              lang={lang}
              blogs={blogs}
              onSelectBlog={setSelectedBlogPost}
            />
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 lg:px-8 mb-24">
        <StoreMapSection store={store} />
      </div>

      <RealEstateFooter
        store={store}
        lang={lang}
        layoutConfig={layoutConfig}
        onOpenContent={(content, openDrawerModal) => {
          setActiveContentMap(content);
          if (openDrawerModal) setIsContentModalOpen(true);
        }}
      />

      <RealEstateModals
        lang={lang}
        isSellModalOpen={isSellModalOpen}
        setIsSellModalOpen={setIsSellModalOpen}
        sellOwnerName={sellOwnerName}
        setSellOwnerName={setSellOwnerName}
        sellPhone={sellPhone}
        setSellPhone={setSellPhone}
        sellEmail={sellEmail}
        setSellEmail={setSellEmail}
        sellRegion={sellRegion}
        setSellRegion={setSellRegion}
        sellPropType={sellPropType}
        setSellPropType={setSellPropType}
        sellExpectedPrice={sellExpectedPrice}
        setSellExpectedPrice={setSellExpectedPrice}
        sellSubmitting={sellSubmitting}
        sellSuccess={sellSuccess}
        onPropertySubmission={handlePropertySubmission}
        isContentModalOpen={isContentModalOpen}
        setIsContentModalOpen={setIsContentModalOpen}
        activeContentMap={activeContentMap}
        setActiveContentMap={setActiveContentMap}
        isMobileFiltersOpen={isMobileFiltersOpen}
        setIsMobileFiltersOpen={setIsMobileFiltersOpen}
        clearAllFilters={clearAllFilters}
        pendingType={pendingType}
        setPendingType={setPendingType}
        pendingSubType={pendingSubType}
        setPendingSubType={setPendingSubType}
        listingTypeFilter={listingTypeFilter}
        setListingTypeFilter={setListingTypeFilter}
        pendingLocation={pendingLocation}
        setPendingLocation={setPendingLocation}
        pendingSubRegion={pendingSubRegion}
        setPendingSubRegion={setPendingSubRegion}
        pendingBudget={pendingBudget}
        setPendingBudget={setPendingBudget}
        budgetRanges={budgetSpecs.ranges}
        onApplyMobileFilters={() => {
          setActiveLocation(pendingLocation);
          setActiveSubRegion(pendingSubRegion);
          setActiveType(pendingType);
          setActiveSubType(pendingSubType);
          setActiveBudget(pendingBudget);
          setIsMobileFiltersOpen(false);
        }}
      />

      <BlogShowcaseModal
        isOpen={!!selectedBlogPost}
        onClose={() => setSelectedBlogPost(null)}
        blog={selectedBlogPost}
        lang={lang}
      />
    </div>
  );
};
