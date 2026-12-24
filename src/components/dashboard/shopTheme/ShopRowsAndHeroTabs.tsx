import React, { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  EyeOff,
  Film,
  Flame,
  Image as ImageIcon,
  LayoutGrid,
  Link2,
  Plus,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Star,
  Sun,
  Tag,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "../../../services/api";
import { normalizeImageUrl } from "../../../utils/imageUtils";
import { StorefrontArchitecture } from "../../../utils/shopFacetEngine";
import {
  clampHeroNumeric,
  DEFAULT_HERO_BRIGHTNESS,
  DEFAULT_HERO_CONTRAST,
  DEFAULT_HERO_SCRIM_OPACITY,
  ShopHeroBannerSlide,
} from "../../themes/shopThemeTypes";

interface ShopRowsTabProps {
  isTr: boolean;
  netflixConfig: any;
  updateNetflixConfig: (updates: any) => void;
}

export const ShopRowsTab: React.FC<ShopRowsTabProps> = ({
  isTr,
  netflixConfig,
  updateNetflixConfig,
}) => {
  return (
    <div className="space-y-3">
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-3.5">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <Film className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>{isTr ? "Netflix Yatay Karusel Sıraları" : "Netflix Horizontal Showcase Rows"}</span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
              {isTr
                ? "Ana sayfada alt alta dizilen Netflix tarzı yatay kaydırmalı ürün bantlarının başlıklarını ve görünürlüklerini özelleştirin."
                : "Customize the titles and visibility of Netflix-style horizontal product rows on your homepage."}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {/* Row 1: Bestsellers */}
          <div className="p-3.5 bg-slate-50/80 dark:bg-slate-800/50 rounded-xl border border-slate-200/80 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 rounded-xl">
                <Flame className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-black text-slate-900 dark:text-white block">
                  {isTr ? "Çok Satanlar & Popüler Ürünler Sırası" : "Bestsellers & Popular Row"}
                </span>
                <span className="text-[10.5px] text-slate-500 dark:text-slate-400">
                  {isTr ? "En çok satan ve talep gören ürünleri ilk sırada sergiler." : "Displays top-selling and trending products."}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="🔥 Çok Satanlar & Popüler Ürünler"
                value={netflixConfig.bestsellers_title || ""}
                onChange={(e) => updateNetflixConfig({ bestsellers_title: e.target.value })}
                className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white w-56 outline-none focus:border-blue-500"
              />
              <label className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={netflixConfig.show_bestsellers_row !== false}
                  onChange={(e) => updateNetflixConfig({ show_bestsellers_row: e.target.checked })}
                  className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{isTr ? "Aktif" : "Active"}</span>
              </label>
            </div>
          </div>

          {/* Row 2: Featured Collection */}
          <div className="p-3.5 bg-slate-50/80 dark:bg-slate-800/50 rounded-xl border border-slate-200/80 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 rounded-xl">
                <Star className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-black text-slate-900 dark:text-white block">
                  {isTr ? "Öne Çıkan Koleksiyon Sırası" : "Featured Collection Row"}
                </span>
                <span className="text-[10.5px] text-slate-500 dark:text-slate-400">
                  {isTr ? "Öne çıkan etiketi taşıyan veya vitrinde vurgulanan ürünler." : "Products marked as featured or spotlighted."}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="⭐ Öne Çıkan Koleksiyon"
                value={netflixConfig.featured_title || ""}
                onChange={(e) => updateNetflixConfig({ featured_title: e.target.value })}
                className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white w-56 outline-none focus:border-blue-500"
              />
              <label className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={netflixConfig.show_featured_row !== false}
                  onChange={(e) => updateNetflixConfig({ show_featured_row: e.target.checked })}
                  className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{isTr ? "Aktif" : "Active"}</span>
              </label>
            </div>
          </div>

          {/* Row 3: Deals & Discounts */}
          <div className="p-3.5 bg-slate-50/80 dark:bg-slate-800/50 rounded-xl border border-slate-200/80 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-xl">
                <Tag className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-black text-slate-900 dark:text-white block">
                  {isTr ? "Fırsatlar & Kampanyalı Ürünler Sırası" : "Deals & Discounts Row"}
                </span>
                <span className="text-[10.5px] text-slate-500 dark:text-slate-400">
                  {isTr ? "İndirimli veya eski fiyatı olan kampanyalı ürünler." : "Discounted items and special promotion offers."}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="🏷️ Fırsatlar & Kampanyalı Ürünler"
                value={netflixConfig.discounted_title || ""}
                onChange={(e) => updateNetflixConfig({ discounted_title: e.target.value })}
                className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white w-56 outline-none focus:border-blue-500"
              />
              <label className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={netflixConfig.show_discounted_row !== false}
                  onChange={(e) => updateNetflixConfig({ show_discounted_row: e.target.checked })}
                  className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{isTr ? "Aktif" : "Active"}</span>
              </label>
            </div>
          </div>

          {/* Row 4: New Arrivals */}
          <div className="p-3.5 bg-slate-50/80 dark:bg-slate-800/50 rounded-xl border border-slate-200/80 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 rounded-xl">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-black text-slate-900 dark:text-white block">
                  {isTr ? "Yeni Gelen Ürünler Sırası" : "New Arrivals Row"}
                </span>
                <span className="text-[10.5px] text-slate-500 dark:text-slate-400">
                  {isTr ? "En son eklenen yeni ürünleri vitrinde sergiler." : "Displays recently added catalog items."}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="✨ Yeni Gelen Ürünler"
                value={netflixConfig.new_arrivals_title || ""}
                onChange={(e) => updateNetflixConfig({ new_arrivals_title: e.target.value })}
                className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white w-56 outline-none focus:border-blue-500"
              />
              <label className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={netflixConfig.show_new_arrivals_row !== false}
                  onChange={(e) => updateNetflixConfig({ show_new_arrivals_row: e.target.checked })}
                  className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{isTr ? "Aktif" : "Active"}</span>
              </label>
            </div>
          </div>

          {/* Row 5: Dynamic Category Rows */}
          <div className="p-3.5 bg-slate-50/80 dark:bg-slate-800/50 rounded-xl border border-slate-200/80 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 rounded-xl">
                <LayoutGrid className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-black text-slate-900 dark:text-white block">
                  {isTr ? "Otomatik Kategori Sıraları" : "Automatic Category Rows"}
                </span>
                <span className="text-[10.5px] text-slate-500 dark:text-slate-400">
                  {isTr ? "Mağazanızdaki her ana kategori için ana sayfada otomatik yatay karusel bandı açar." : "Creates separate horizontal rows for each main product category."}
                </span>
              </div>
            </div>
            <label className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={netflixConfig.show_category_rows !== false}
                onChange={(e) => updateNetflixConfig({ show_category_rows: e.target.checked })}
                className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
              />
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{isTr ? "Kategori Sıraları Aktif" : "Active"}</span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};

interface ShopHeroTabProps {
  isTr: boolean;
  branding: any;
  netflixConfig: any;
  updateNetflixConfig: (updates: any) => void;
  activeArchitecture?: StorefrontArchitecture;
}

function readNormalizedBanners(netflixConfig: any, branding: any): ShopHeroBannerSlide[] {
  const raw =
    netflixConfig?.hero_banners ??
    branding?.hero_banners ??
    branding?.page_layout_settings?.hero_banners;
  let arr: any[] = [];
  if (Array.isArray(raw)) arr = raw;
  else if (typeof raw === "string" && raw.trim().startsWith("[")) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) arr = parsed;
    } catch {
      arr = [];
    }
  }
  return arr
    .map((item, idx): ShopHeroBannerSlide | null => {
      if (typeof item === "string") {
        const clean = item.trim();
        if (!clean) return null;
        return { id: `banner_${idx + 1}`, image_url: clean, is_active: true };
      }
      if (!item || typeof item !== "object") return null;
      const url = String(item.image_url || item.url || item.image || "").trim();
      if (!url) return null;
      return {
        id: String(item.id || `banner_${idx + 1}`),
        image_url: url,
        title: typeof item.title === "string" ? item.title : "",
        subtitle: typeof item.subtitle === "string" ? item.subtitle : "",
        badge_text: typeof item.badge_text === "string" ? item.badge_text : "",
        cta_text: typeof item.cta_text === "string" ? item.cta_text : "",
        cta_link: typeof item.cta_link === "string" ? item.cta_link : "",
        is_active: item.is_active !== false,
      };
    })
    .filter((b): b is ShopHeroBannerSlide => Boolean(b));
}

export const ShopHeroTab: React.FC<ShopHeroTabProps> = ({
  isTr,
  branding,
  netflixConfig,
  updateNetflixConfig,
  activeArchitecture,
}) => {
  const [uploading, setUploading] = useState(false);
  const [newUrlInput, setNewUrlInput] = useState("");
  const [expandedSlideId, setExpandedSlideId] = useState<string | null>(null);

  const heroEnabled = useMemo(() => {
    if (typeof netflixConfig?.hero_enabled === "boolean") return netflixConfig.hero_enabled;
    if (typeof branding?.show_hero_banner === "boolean") return branding.show_hero_banner;
    if (typeof branding?.page_layout_settings?.show_hero_banner === "boolean") {
      return branding.page_layout_settings.show_hero_banner;
    }
    return true;
  }, [netflixConfig?.hero_enabled, branding?.show_hero_banner, branding?.page_layout_settings?.show_hero_banner]);

  const banners = useMemo(
    () => readNormalizedBanners(netflixConfig, branding),
    [netflixConfig, branding]
  );

  const legacySingleBannerUrl = String(
    branding?.hero_image_url || branding?.background_image_url || ""
  ).trim();

  const rawInterval =
    netflixConfig?.hero_autoplay_interval ??
    branding?.hero_autoplay_interval ??
    branding?.page_layout_settings?.hero_autoplay_interval;
  const autoplayInterval =
    rawInterval !== undefined && rawInterval !== null && String(rawInterval).trim() !== ""
      ? Number(rawInterval)
      : 6;

  const bannerBrightness = clampHeroNumeric(
    netflixConfig?.hero_brightness ??
      branding?.hero_brightness ??
      branding?.page_layout_settings?.hero_brightness,
    DEFAULT_HERO_BRIGHTNESS,
    75,
    155
  );
  const bannerContrast = clampHeroNumeric(
    netflixConfig?.hero_contrast ??
      branding?.hero_contrast ??
      branding?.page_layout_settings?.hero_contrast,
    DEFAULT_HERO_CONTRAST,
    80,
    140
  );
  const bannerScrimOpacity = clampHeroNumeric(
    netflixConfig?.hero_overlay_opacity ??
      branding?.hero_overlay_opacity ??
      branding?.page_layout_settings?.hero_overlay_opacity,
    DEFAULT_HERO_SCRIM_OPACITY,
    0,
    85
  );
  const previewBannerRawUrl =
    banners.find((b) => b.is_active !== false && b.image_url)?.image_url ||
    legacySingleBannerUrl ||
    "/assets/coria/coria_woman_hero.webp";
  const previewBannerUrl = normalizeImageUrl(previewBannerRawUrl) || previewBannerRawUrl;
  const previewScrimRatio = Math.max(0, Math.min(0.85, bannerScrimOpacity / 100));

  const commitBanners = (nextBanners: ShopHeroBannerSlide[]) => {
    updateNetflixConfig({ hero_banners: nextBanners });
  };

  const handleUploadBannerFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files || []);
    e.target.value = "";
    if (fileList.length === 0) return;

    setUploading(true);
    try {
      const uploadedSlides: ShopHeroBannerSlide[] = [];
      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];
        const formData = new FormData();
        formData.append("file", file);
        const res = await api.uploadFile(formData);
        if (res?.url) {
          uploadedSlides.push({
            id: `banner_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
            image_url: res.url,
            title: "",
            subtitle: "",
            badge_text: "",
            cta_text: "",
            cta_link: "",
            is_active: true,
          });
        }
      }
      if (uploadedSlides.length > 0) {
        commitBanners([...banners, ...uploadedSlides]);
        toast.success(
          isTr
            ? `${uploadedSlides.length} banner görseli listeye eklendi. Yayınlamak için 'Değişiklikleri Kaydet' butonuna basın.`
            : `${uploadedSlides.length} banner image(s) added.`
        );
      }
    } catch (err: any) {
      toast.error(
        err?.message || (isTr ? "Banner görseli yüklenemedi." : "Failed to upload banner image.")
      );
    } finally {
      setUploading(false);
    }
  };

  const handleAddUrlBanner = () => {
    const clean = newUrlInput.trim();
    if (!clean) return;
    const newSlide: ShopHeroBannerSlide = {
      id: `banner_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      image_url: clean,
      title: "",
      subtitle: "",
      badge_text: "",
      cta_text: "",
      cta_link: "",
      is_active: true,
    };
    commitBanners([...banners, newSlide]);
    setNewUrlInput("");
    setExpandedSlideId(newSlide.id);
  };

  const handleImportLegacyBanner = () => {
    if (!legacySingleBannerUrl) return;
    const imported: ShopHeroBannerSlide = {
      id: `banner_${Date.now()}`,
      image_url: legacySingleBannerUrl,
      title: "",
      subtitle: "",
      badge_text: "",
      cta_text: "",
      cta_link: "",
      is_active: true,
    };
    commitBanners([imported]);
    toast.success(
      isTr ? "Mevcut kapak görseli çoklu slider listesine aktarıldı." : "Existing cover imported."
    );
  };

  const moveBanner = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= banners.length) return;
    const next = [...banners];
    const [removed] = next.splice(index, 1);
    next.splice(target, 0, removed);
    commitBanners(next);
  };

  const updateSlideField = (id: string, field: keyof ShopHeroBannerSlide, value: any) => {
    const next = banners.map((b) => (b.id === id ? { ...b, [field]: value } : b));
    commitBanners(next);
  };

  const deleteSlide = (id: string) => {
    commitBanners(banners.filter((b) => b.id !== id));
    if (expandedSlideId === id) setExpandedSlideId(null);
  };

  return (
    <div className="space-y-3">
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-4">
        {/* Top Master Banner Visibility Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>
                {isTr
                  ? "Vitrin Banner Görünürlüğü & Çoklu Slider Yönetimi"
                  : "Storefront Banner Visibility & Multi-Slide Manager"}
              </span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
              {isTr
                ? "Web sitenizde banner alanını tek tıkla açıp kapatabilir ve 1'den fazla kampanya/vitrin banner görseli sıralayabilirsiniz."
                : "Toggle storefront banner visibility on/off and manage ordered multi-slide banners across all themes."}
            </p>
          </div>

          <label
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border cursor-pointer transition-colors ${
              heroEnabled
                ? "bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200"
                : "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
            }`}
          >
            <input
              type="checkbox"
              checked={heroEnabled}
              onChange={(e) => updateNetflixConfig({ hero_enabled: e.target.checked })}
              className="w-4 h-4 rounded accent-emerald-600 cursor-pointer"
            />
            {heroEnabled ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            <span className="text-xs font-black whitespace-nowrap">
              {heroEnabled
                ? isTr
                  ? "Vitrinde Banner Açık"
                  : "Banner Visible"
                : isTr
                ? "Vitrinde Banner Kapalı"
                : "Banner Hidden"}
            </span>
          </label>
        </div>

        {!heroEnabled ? (
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-slate-200/80 dark:bg-slate-700 text-slate-600 dark:text-slate-300 shrink-0">
                <EyeOff className="w-4 h-4" />
              </div>
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  {isTr
                    ? "Üst Banner & Hero Alanı Şu An Web Sitenizde Gizli"
                    : "Top Hero & Banner Section is Currently Hidden"}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isTr
                    ? "Ziyaretçileriniz doğrudan kategorilere ve ürün vitrinine iner. Yüklediğiniz görseller ve metinler silinmeden saklanır."
                    : "Visitors land directly on your categories and product catalog. Saved banners remain intact."}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => updateNetflixConfig({ hero_enabled: true })}
              className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold cursor-pointer shrink-0 whitespace-nowrap"
            >
              {isTr ? "Bannerı Vitrinde Aç" : "Enable Banner"}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* MULTI-BANNER UPLOADER & ORDERED SLIDE LIST */}
            <div className="p-3.5 bg-slate-50/80 dark:bg-slate-800/40 rounded-2xl border border-slate-200/80 dark:border-slate-700 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                    <span>
                      {isTr
                        ? `Çoklu Banner Görselleri (${banners.length})`
                        : `Multi-Banner Slides (${banners.length})`}
                    </span>
                  </h4>
                  <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                    {activeArchitecture === "cosmetic_atelier"
                      ? isTr
                        ? "Kozmetik Atölye temasında birden fazla tam ekran portre/kampanya görseli ekleyebilirsiniz. Boş bırakılırsa mevcut kapak görseli tek banner olarak kullanılır."
                        : "Add multiple full-bleed visuals for Cosmetic Atelier. Leave empty to use your single default cover."
                      : isTr
                      ? "1'den fazla banner eklendiğinde seçtiğiniz vitrin teması üst alanda otomatik slayt banner gösterir; liste boş bırakılırsa temanın orijinal ürün vitrini korunur."
                      : "When 1+ custom banners are active, the top showcase displays them as slides; if empty, your theme's native product showcase remains active."}
                  </p>
                </div>

                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-xs shrink-0">
                  {uploading ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <UploadCloud className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {uploading
                      ? isTr
                        ? "Yükleniyor..."
                        : "Uploading..."
                      : isTr
                      ? "Görsel Ekle (Çoklu Seçim)"
                      : "Upload Banners (Multi)"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={uploading}
                    onChange={handleUploadBannerFiles}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Add by URL bar */}
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Link2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    value={newUrlInput}
                    onChange={(e) => setNewUrlInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddUrlBanner();
                      }
                    }}
                    placeholder={
                      isTr
                        ? "Veya doğrudan banner görsel URL adresi yapıştırın (https://...)"
                        : "Or paste a direct banner image URL (https://...)"
                    }
                    className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-purple-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddUrlBanner}
                  disabled={!newUrlInput.trim()}
                  className="px-3.5 py-1.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl text-xs font-bold flex items-center justify-center gap-1 disabled:opacity-40 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isTr ? "URL ile Ekle" : "Add URL"}</span>
                </button>
              </div>

              {/* Legacy single cover import card when multi-list is empty */}
              {banners.length === 0 && legacySingleBannerUrl && (
                <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/60 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={normalizeImageUrl(legacySingleBannerUrl) || legacySingleBannerUrl}
                      alt="Mevcut Kapak"
                      className="w-16 h-10 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {isTr
                          ? "Mevcut Tekli Kapak Görseli Tanımlı"
                          : "Existing Single Cover Detected"}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {isTr
                          ? "Üzerine yeni slaytlar eklemek için çoklu slider listesine aktarabilirsiniz."
                          : "Import into the multi-slide list to add more banners alongside it."}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleImportLegacyBanner}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold cursor-pointer shrink-0"
                  >
                    {isTr ? "Çoklu Listeye Aktar" : "Import to List"}
                  </button>
                </div>
              )}

              {/* Ordered Slides List */}
              {banners.length > 0 && (
                <div className="space-y-2 pt-1">
                  {banners.map((slide, idx) => {
                    const isActive = slide.is_active !== false;
                    const isExpanded = expandedSlideId === slide.id;
                    const previewUrl = normalizeImageUrl(slide.image_url) || slide.image_url;
                    return (
                      <div
                        key={slide.id}
                        className={`rounded-xl border transition-colors ${
                          isActive
                            ? "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"
                            : "bg-slate-100/70 dark:bg-slate-900/50 border-slate-200/70 dark:border-slate-800 opacity-75"
                        }`}
                      >
                        <div className="p-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5">
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <span className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-black text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0 tabular-nums">
                              #{idx + 1}
                            </span>
                            <img
                              src={previewUrl}
                              alt={slide.title || `Banner ${idx + 1}`}
                              className="w-24 h-12 rounded-lg object-cover border border-slate-200 dark:border-slate-700 bg-slate-100 shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                {slide.title?.trim() ||
                                  (isTr ? `Banner Slayt #${idx + 1}` : `Banner Slide #${idx + 1}`)}
                              </p>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                {[slide.badge_text, slide.cta_text, slide.cta_link]
                                  .filter(Boolean)
                                  .join(" · ") || slide.image_url}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0 ml-auto">
                            <button
                              type="button"
                              onClick={() => updateSlideField(slide.id, "is_active", !isActive)}
                              className={`px-2 py-1 rounded-lg text-[10.5px] font-bold border cursor-pointer flex items-center gap-1 ${
                                isActive
                                  ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
                                  : "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500"
                              }`}
                              title={isTr ? "Slaytı Aktif / Pasif Yap" : "Toggle Slide"}
                            >
                              {isActive ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                              <span>{isActive ? (isTr ? "Aktif" : "On") : isTr ? "Pasif" : "Off"}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setExpandedSlideId(isExpanded ? null : slide.id)
                              }
                              className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[10.5px] font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1 cursor-pointer"
                            >
                              <span>{isTr ? "Metin & Link" : "Text & Link"}</span>
                              {isExpanded ? (
                                <ChevronUp className="w-3 h-3" />
                              ) : (
                                <ChevronDown className="w-3 h-3" />
                              )}
                            </button>

                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveBanner(idx, -1)}
                              aria-label={isTr ? "Yukarı Taşı" : "Move Up"}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === banners.length - 1}
                              onClick={() => moveBanner(idx, 1)}
                              aria-label={isTr ? "Aşağı Taşı" : "Move Down"}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => deleteSlide(slide.id)}
                              aria-label={isTr ? "Sil" : "Delete"}
                              className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="px-3 pb-3 pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-slate-500 uppercase">
                                {isTr ? "Üst Etiket (Opsiyonel)" : "Slide Badge"}
                              </label>
                              <input
                                type="text"
                                value={slide.badge_text || ""}
                                onChange={(e) =>
                                  updateSlideField(slide.id, "badge_text", e.target.value)
                                }
                                placeholder={isTr ? "Örn: Yeni Kampanya" : "e.g. New Season"}
                                className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-purple-500"
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-slate-500 uppercase">
                                {isTr ? "Slayt Başlığı (Opsiyonel)" : "Slide Headline"}
                              </label>
                              <input
                                type="text"
                                value={slide.title || ""}
                                onChange={(e) =>
                                  updateSlideField(slide.id, "title", e.target.value)
                                }
                                placeholder={
                                  isTr
                                    ? "Görselde yazı varsa boş bırakın"
                                    : "Leave blank if image already has text"
                                }
                                className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-purple-500"
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-slate-500 uppercase">
                                {isTr ? "Alt Yazı (Opsiyonel)" : "Slide Subtitle"}
                              </label>
                              <input
                                type="text"
                                value={slide.subtitle || ""}
                                onChange={(e) =>
                                  updateSlideField(slide.id, "subtitle", e.target.value)
                                }
                                placeholder={isTr ? "Kısa açıklama..." : "Short caption..."}
                                className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-purple-500"
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-slate-500 uppercase">
                                {isTr ? "Buton Yazısı (Opsiyonel)" : "Button Label"}
                              </label>
                              <input
                                type="text"
                                value={slide.cta_text || ""}
                                onChange={(e) =>
                                  updateSlideField(slide.id, "cta_text", e.target.value)
                                }
                                placeholder={isTr ? "Örn: İncele" : "e.g. Shop Now"}
                                className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-purple-500"
                              />
                            </div>

                            <div className="space-y-1 sm:col-span-2">
                              <label className="text-[10px] font-bold text-slate-500 uppercase">
                                {isTr
                                  ? "Tıklama Linki / Kategori / Bölüm (#collections veya URL)"
                                  : "Target Link / Category (#collections or URL)"}
                              </label>
                              <input
                                type="text"
                                value={slide.cta_link || ""}
                                onChange={(e) =>
                                  updateSlideField(slide.id, "cta_link", e.target.value)
                                }
                                placeholder={
                                  isTr
                                    ? "Örn: #collections, EpiPure veya https://..."
                                    : "e.g. #collections or https://..."
                                }
                                className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-purple-500"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Slider Behavior Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1">
                    <Clock className="w-3 h-3 text-blue-500" />
                    <span>{isTr ? "Otomatik Geçiş Süresi" : "Autoplay Interval"}</span>
                  </label>
                  <select
                    value={autoplayInterval}
                    onChange={(e) =>
                      updateNetflixConfig({ hero_autoplay_interval: Number(e.target.value) })
                    }
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none cursor-pointer"
                  >
                    <option value={0}>
                      {isTr ? "Manuel (Otomatik Geçiş Yok)" : "Manual Only"}
                    </option>
                    <option value={4}>{isTr ? "4 Saniye (Hızlı)" : "4 Seconds"}</option>
                    <option value={6}>{isTr ? "6 Saniye (Önerilen)" : "6 Seconds"}</option>
                    <option value={8}>{isTr ? "8 Saniye" : "8 Seconds"}</option>
                    <option value={10}>{isTr ? "10 Saniye" : "10 Seconds"}</option>
                  </select>
                </div>

                <label className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer self-end h-[34px]">
                  <input
                    type="checkbox"
                    checked={netflixConfig.hero_show_arrows !== false}
                    onChange={(e) => updateNetflixConfig({ hero_show_arrows: e.target.checked })}
                    className="w-3.5 h-3.5 rounded accent-blue-600"
                  />
                  <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                    {isTr ? "Yön Oklarını Göster" : "Show Nav Arrows"}
                  </span>
                </label>

                <label className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer self-end h-[34px]">
                  <input
                    type="checkbox"
                    checked={netflixConfig.hero_show_dots !== false}
                    onChange={(e) => updateNetflixConfig({ hero_show_dots: e.target.checked })}
                    className="w-3.5 h-3.5 rounded accent-blue-600"
                  />
                  <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                    {isTr ? "Slayt Noktalarını Göster" : "Show Slide Dots"}
                  </span>
                </label>

                <label className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer self-end h-[34px]">
                  <input
                    type="checkbox"
                    checked={netflixConfig.show_hero_badges !== false}
                    onChange={(e) => updateNetflixConfig({ show_hero_badges: e.target.checked })}
                    className="w-3.5 h-3.5 rounded accent-blue-600"
                  />
                  <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                    {isTr ? "Vurgu Rozetlerini Göster" : "Hero Badges"}
                  </span>
                </label>
              </div>
            </div>

            {/* Banner Brightness, Contrast & Scrim Level Controls */}
            <div className="p-3.5 bg-slate-50/80 dark:bg-slate-800/40 rounded-2xl border border-slate-200/80 dark:border-slate-700 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Sun className="w-4 h-4 text-amber-500" />
                    <span>
                      {isTr
                        ? "Banner Parlaklık, Kontrast & Karartma Düzeyi"
                        : "Banner Brightness, Contrast & Overlay Scrim"}
                    </span>
                  </h4>
                  <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                    {isTr
                      ? "Banner fotoğraflarınızın ışık gücünü artırın veya üzerindeki yazı kontrastı gölgelendirmesini istediğiniz seviyeye ayarlayın."
                      : "Boost banner image luminance and tune the text-contrast overlay scrim to suit your photography."}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    updateNetflixConfig({
                      hero_brightness: DEFAULT_HERO_BRIGHTNESS,
                      hero_contrast: DEFAULT_HERO_CONTRAST,
                      hero_overlay_opacity: DEFAULT_HERO_SCRIM_OPACITY,
                    })
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{isTr ? "Varsayılana Sıfırla" : "Reset Default"}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-center">
                {/* Live Preview Frame */}
                <div className="lg:col-span-5 relative h-32 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-900">
                  <img
                    src={previewBannerUrl}
                    alt={isTr ? "Banner Canlı Önizleme" : "Live Banner Preview"}
                    style={{
                      filter: `brightness(${(bannerBrightness / 100).toFixed(2)}) contrast(${(
                        bannerContrast / 100
                      ).toFixed(2)})`,
                    }}
                    className="w-full h-full object-cover object-center"
                  />
                  {previewScrimRatio > 0 && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background: `linear-gradient(90deg, rgba(18,13,10,${Math.min(
                          0.88,
                          previewScrimRatio * 1.35
                        ).toFixed(2)}) 0%, rgba(18,13,10,${(previewScrimRatio * 0.65).toFixed(
                          2
                        )}) 45%, rgba(18,13,10,0) 88%)`,
                      }}
                    />
                  )}
                  <div className="absolute inset-0 p-3 flex flex-col justify-end pointer-events-none">
                    <span
                      className="text-[10px] font-bold uppercase tracking-wider text-amber-300"
                      style={{ textShadow: "0 1px 6px rgba(0,0,0,0.65)" }}
                    >
                      {isTr ? "Canlı Görünüm" : "Live Preview"}
                    </span>
                    <p
                      className="text-xs font-bold text-white truncate max-w-[85%]"
                      style={{ textShadow: "0 1px 10px rgba(0,0,0,0.65)" }}
                    >
                      {netflixConfig.hero_title?.trim() ||
                        branding?.hero_title?.trim() ||
                        branding?.store_name ||
                        (isTr ? "Vitrin Banner Başlığı" : "Storefront Banner Headline")}
                    </p>
                  </div>
                </div>

                {/* Quick Presets + 3 Sliders */}
                <div className="lg:col-span-7 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      {
                        label: isTr ? "Maksimum Işıltı" : "Max Luminance",
                        b: 138,
                        c: 108,
                        s: 10,
                      },
                      {
                        label: isTr ? "Canlı Parlak (Önerilen)" : "Bright Crisp",
                        b: DEFAULT_HERO_BRIGHTNESS,
                        c: DEFAULT_HERO_CONTRAST,
                        s: DEFAULT_HERO_SCRIM_OPACITY,
                      },
                      {
                        label: isTr ? "Dengeli Kontrast" : "Balanced Contrast",
                        b: 110,
                        c: 106,
                        s: 45,
                      },
                      {
                        label: isTr ? "Güçlü Yazı Kontrastı" : "Deep Text Contrast",
                        b: 102,
                        c: 110,
                        s: 65,
                      },
                    ].map((preset) => {
                      const isCurrent =
                        bannerBrightness === preset.b &&
                        bannerContrast === preset.c &&
                        bannerScrimOpacity === preset.s;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() =>
                            updateNetflixConfig({
                              hero_brightness: preset.b,
                              hero_contrast: preset.c,
                              hero_overlay_opacity: preset.s,
                            })
                          }
                          className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold border transition-colors cursor-pointer ${
                            isCurrent
                              ? "bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white"
                              : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
                      <div className="flex items-center justify-between gap-1">
                        <label className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1">
                          <Sun className="w-3 h-3 text-amber-500" />
                          <span>{isTr ? "Parlaklık" : "Brightness"}</span>
                        </label>
                        <span className="text-[11px] font-mono font-bold tabular-nums text-amber-600 dark:text-amber-400">
                          %{bannerBrightness}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={75}
                        max={155}
                        step={1}
                        value={bannerBrightness}
                        onChange={(e) =>
                          updateNetflixConfig({ hero_brightness: Number(e.target.value) })
                        }
                        className="w-full accent-amber-500 cursor-pointer"
                      />
                    </div>

                    <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
                      <div className="flex items-center justify-between gap-1">
                        <label className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1">
                          <SlidersHorizontal className="w-3 h-3 text-indigo-500" />
                          <span>{isTr ? "Kontrast" : "Contrast"}</span>
                        </label>
                        <span className="text-[11px] font-mono font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                          %{bannerContrast}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={80}
                        max={140}
                        step={1}
                        value={bannerContrast}
                        onChange={(e) =>
                          updateNetflixConfig({ hero_contrast: Number(e.target.value) })
                        }
                        className="w-full accent-indigo-600 cursor-pointer"
                      />
                    </div>

                    <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
                      <div className="flex items-center justify-between gap-1">
                        <label className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                          {isTr ? "Gölgelendirme" : "Scrim"}
                        </label>
                        <span className="text-[11px] font-mono font-bold tabular-nums text-slate-700 dark:text-slate-300">
                          %{bannerScrimOpacity}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={85}
                        step={5}
                        value={bannerScrimOpacity}
                        onChange={(e) =>
                          updateNetflixConfig({ hero_overlay_opacity: Number(e.target.value) })
                        }
                        className="w-full accent-slate-700 dark:accent-slate-300 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Banner Global Text Defaults for All Themes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-slate-50/80 dark:bg-slate-800/50 rounded-2xl border border-slate-200/80 dark:border-slate-700">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                  {isTr
                    ? "Genel Banner Üst Etiketi / Rozet Metni (Opsiyonel)"
                    : "Default Banner Top Badge (Optional)"}
                </label>
                <input
                  type="text"
                  value={netflixConfig.hero_badge_text ?? branding?.hero_badge_text ?? ""}
                  onChange={(e) => updateNetflixConfig({ hero_badge_text: e.target.value })}
                  placeholder={
                    isTr
                      ? "Boş bırakılırsa üst etiket gösterilmez (Örn: Yeni Sezon / Özel Seçki)"
                      : "Leave blank to hide top badge"
                  }
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                  {isTr
                    ? "Genel Banner Ana Başlığı (Opsiyonel)"
                    : "Default Banner Headline (Optional)"}
                </label>
                <input
                  type="text"
                  value={netflixConfig.hero_title ?? branding?.hero_title ?? ""}
                  onChange={(e) => updateNetflixConfig({ hero_title: e.target.value })}
                  placeholder={
                    isTr
                      ? "Boş bırakılırsa görsel kendi başına veya ürün başlığıyla çıkar"
                      : "Leave blank for clean banner or featured product title"
                  }
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                  {isTr
                    ? "Genel Banner Alt Açıklama / Slogan Metni (Opsiyonel)"
                    : "Default Banner Subtitle / Slogan (Optional)"}
                </label>
                <input
                  type="text"
                  value={
                    netflixConfig.hero_subtitle ??
                    netflixConfig.hero_default_description ??
                    branding?.hero_subtitle ??
                    ""
                  }
                  onChange={(e) =>
                    updateNetflixConfig({
                      hero_subtitle: e.target.value,
                      hero_default_description: e.target.value,
                    })
                  }
                  placeholder={
                    isTr
                      ? "Boş bırakılırsa sadece ürün açıklaması veya saf banner görseli gösterilir"
                      : "Leave blank to hide default template subtitle"
                  }
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                  {isTr ? "Banner Aksiyon Butonu Yazısı" : "Banner CTA Button Label"}
                </label>
                <input
                  type="text"
                  value={netflixConfig.hero_cta_text ?? branding?.hero_cta_text ?? ""}
                  onChange={(e) => updateNetflixConfig({ hero_cta_text: e.target.value })}
                  placeholder={isTr ? "Ürünleri Keşfet" : "Explore Products"}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {/* Single-Page Editorial Story & Skincare Routine Texts (Kozmetik Atölye / Editoryal Vitrin) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-amber-50/40 dark:bg-amber-950/15 rounded-2xl border border-amber-200/70 dark:border-amber-800/40">
              <div className="sm:col-span-2 pb-1 border-b border-amber-200/60 dark:border-amber-800/30">
                <h4 className="text-[11px] font-black text-slate-900 dark:text-white uppercase tracking-wider">
                  {isTr
                    ? "Editoryal Hikâye & İnteraktif Rutin Alanları (Tek Plan Kozmetik Vitrini)"
                    : "Editorial Story & Routine Sections"}
                </h4>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  {isTr
                    ? "Markanızın laboratuvar / formülasyon hikâyesini ve danışan öneri rehberi başlıklarını buradan özelleştirin (Hero alanıyla mükerrer değildir)."
                    : "Customize brand story and routine advisor headlines for single-page editorial storefronts."}
                </p>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                  {isTr ? "Hikâye Üst Başlık (Eyebrow)" : "Story Eyebrow Label"}
                </label>
                <input
                  type="text"
                  value={netflixConfig.editorial_story_eyebrow ?? ""}
                  onChange={(e) => updateNetflixConfig({ editorial_story_eyebrow: e.target.value })}
                  placeholder="Örn: AMANOS · MANDARİN COMPLEX BİLİMİ"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                  {isTr ? "Hikâye Ana Başlığı" : "Story Headline"}
                </label>
                <input
                  type="text"
                  value={netflixConfig.editorial_story_title ?? ""}
                  onChange={(e) => updateNetflixConfig({ editorial_story_title: e.target.value })}
                  placeholder="Örn: Her Şey Hatay’daki Bir Mandalina Bahçesinde Başladı"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                  {isTr ? "Hikâye / Formülasyon Açıklaması" : "Story Body Text"}
                </label>
                <textarea
                  rows={2}
                  value={netflixConfig.editorial_story_body ?? ""}
                  onChange={(e) => updateNetflixConfig({ editorial_story_body: e.target.value })}
                  placeholder="Markanızın içerik felsefesini ve aktif madde yaklaşımını yazın..."
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-blue-500 resize-y"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                  {isTr ? "Hikâye Görseli URL" : "Story Image URL"}
                </label>
                <input
                  type="text"
                  value={netflixConfig.editorial_story_image_url ?? ""}
                  onChange={(e) => updateNetflixConfig({ editorial_story_image_url: e.target.value })}
                  placeholder="/assets/coria/coria_cover_jar.webp"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                  {isTr ? "Rutin Rehberi Başlığı" : "Routine Guide Headline"}
                </label>
                <input
                  type="text"
                  value={netflixConfig.editorial_routine_title ?? ""}
                  onChange={(e) => updateNetflixConfig({ editorial_routine_title: e.target.value })}
                  placeholder="Örn: Danışan Ne Diyor, Eczacı Ne Önerir?"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
