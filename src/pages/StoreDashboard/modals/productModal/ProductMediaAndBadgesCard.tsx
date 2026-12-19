import React from "react";
import {
  X,
  Plus,
  Flame,
  Sparkles,
  Camera,
  Check,
  Star,
  Award,
  Crown,
  Clock,
  Tag,
  Unlink,
} from "lucide-react";
import { MultiImageUploader } from "../../../../components/MultiImageUploader";
import { normalizeImageUrl } from "../../../../utils/imageUtils";
import { getSectorBadges } from "../../../../data/bookstoreBadges";

interface ProductMediaAndBadgesCardProps {
  editingProduct: any;
  branding: any;
  isTr: boolean;
  lang: string;
  isBookstore: boolean;
  isCafeRestaurant: boolean;
  productType?: string;
  isDigitalMenu?: boolean;
  setIsDigitalMenu?: (val: boolean) => void;
  isWebSale?: boolean;
  setIsWebSale?: (val: boolean) => void;
  isSellable?: boolean;
  setIsSellable?: (val: boolean) => void;
  productImageUrl: string;
  setProductImageUrl: (val: string) => void;
  productExtraImages: string[];
  setProductExtraImages: React.Dispatch<React.SetStateAction<string[]>>;
  newExtraImageUrl: string;
  setNewExtraImageUrl: (val: string) => void;
  selectedBookBadges: string[];
  toggleBookBadge: (badgeId: string) => void;
  hasVariants: boolean;
  setHasVariants: (val: boolean) => void;
  variants: any[];
  setVariants: React.Dispatch<React.SetStateAction<any[]>>;
  handleConvertToSingleProduct: (switchToGeneral?: boolean) => void;
}

export const ProductMediaAndBadgesCard: React.FC<ProductMediaAndBadgesCardProps> = ({
  editingProduct,
  branding,
  isTr,
  lang,
  isBookstore,
  isCafeRestaurant,
  productType,
  isDigitalMenu,
  setIsDigitalMenu,
  isWebSale,
  setIsWebSale,
  isSellable,
  setIsSellable,
  productImageUrl,
  setProductImageUrl,
  productExtraImages,
  setProductExtraImages,
  newExtraImageUrl,
  setNewExtraImageUrl,
  selectedBookBadges,
  toggleBookBadge,
  hasVariants,
  setHasVariants,
  variants,
  setVariants,
  handleConvertToSingleProduct,
}) => {
  const modalSector = isBookstore ? "bookstore" : branding?.store_type || "shoplp";
  const sectorBadgesList = getSectorBadges(modalSector);

  return (
    <>
      {/* 3. GÖRSEL, ETİKETLER & VİTRİN ANAHTARLARI */}
      <div className="order-4 lg:order-none p-2 bg-slate-50/90 rounded-xl border border-slate-200 space-y-1.5">
        <div className="flex items-center justify-between border-b border-slate-200 pb-0.5">
          <span className="text-[10px] font-medium text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-600"></span>
            <span>{isTr ? (isBookstore ? "Kapak Görseli" : "Görsel & Galeri") : "Image & Gallery"}</span>
          </span>
        </div>

        {/* Ana Görsel & Çoklu Ürün Galerisi */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 p-1 bg-white rounded-lg border border-slate-200 shadow-2xs">
            <div
              className="w-7 h-7 rounded border border-slate-200 bg-slate-100 flex items-center justify-center overflow-hidden shrink-0"
              title={isTr ? "Ana Görsel" : "Main Image"}
            >
              {productImageUrl ? (
                <img
                  src={normalizeImageUrl(productImageUrl)}
                  alt="Cover"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    const target = e.currentTarget;
                    if (
                      !target.dataset.fallback &&
                      productImageUrl.startsWith("http") &&
                      !productImageUrl.includes("/api/proxy-image")
                    ) {
                      target.dataset.fallback = "1";
                      target.src = `/api/proxy-image?url=${encodeURIComponent(productImageUrl)}`;
                    }
                  }}
                />
              ) : (
                <span className="text-[8px] text-slate-400 font-medium">{isTr ? "Yok" : "None"}</span>
              )}
            </div>
            <input
              type="text"
              name="image_url"
              placeholder={isTr ? "1. Ana görsel linki (https://...)" : "1. Main image URL (https://...)"}
              className="flex-1 px-2 py-0.5 bg-slate-50 border border-slate-200 rounded text-[11px] font-normal text-slate-900 h-6.5 outline-none focus:border-indigo-600"
              value={productImageUrl}
              onChange={(e) => setProductImageUrl(e.target.value)}
            />
            <div className="shrink-0 scale-90 origin-right">
              <MultiImageUploader
                compact={true}
                onImagesUploaded={(urls) => {
                  if (urls && urls.length > 0) {
                    if (!productImageUrl) {
                      setProductImageUrl(urls[0]);
                      if (urls.length > 1) {
                        setProductExtraImages((prev) => Array.from(new Set([...prev, ...urls.slice(1)])));
                      }
                    } else {
                      setProductExtraImages((prev) => Array.from(new Set([...prev, ...urls])));
                    }
                  }
                }}
                lang={lang}
              />
            </div>
          </div>

          {/* Ekstra Ürün Görselleri (Çoklu Resim Linki veya Yükleme) */}
          <div className="p-1.5 bg-white rounded-lg border border-slate-200 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-indigo-950 uppercase tracking-wider flex items-center gap-1">
                <Camera className="w-3 h-3 text-indigo-600" />
                <span>
                  {isTr
                    ? `Ekstra Görseller (${productExtraImages.length})`
                    : `Extra Images (${productExtraImages.length})`}
                </span>
              </span>
              <span className="text-[9px] text-slate-500 font-normal">
                {isTr ? "Web vitrininde gösterilir" : "Displayed in web gallery"}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={newExtraImageUrl}
                onChange={(e) => setNewExtraImageUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    const val = newExtraImageUrl.trim();
                    if (val) {
                      const urls = val
                        .split(/[\n\r;|]+|,(?=\s*https?:\/\/)/i)
                        .map((s) => s.trim())
                        .filter(Boolean);
                      setProductExtraImages((prev) =>
                        Array.from(new Set([...prev, ...urls.filter((u) => u !== productImageUrl)]))
                      );
                      setNewExtraImageUrl("");
                    }
                  }
                }}
                placeholder={
                  isTr
                    ? "Ekstra resim linki yapıştırın (https://...) ve + Ekle'ye basın"
                    : "Paste extra image URL (https://...) and click + Add"
                }
                className="flex-1 px-2 py-0.5 bg-slate-50 border border-slate-200 rounded text-[11px] font-normal text-slate-900 h-6.5 outline-none focus:border-indigo-600"
              />
              <button
                type="button"
                onClick={() => {
                  const val = newExtraImageUrl.trim();
                  if (!val) return;
                  const urls = val
                    .split(/[\n\r;|]+|,(?=\s*https?:\/\/)/i)
                    .map((s) => s.trim())
                    .filter(Boolean);
                  if (!productImageUrl && urls.length > 0) {
                    setProductImageUrl(urls[0]);
                    if (urls.length > 1) {
                      setProductExtraImages((prev) => Array.from(new Set([...prev, ...urls.slice(1)])));
                    }
                  } else {
                    setProductExtraImages((prev) =>
                      Array.from(new Set([...prev, ...urls.filter((u) => u !== productImageUrl)]))
                    );
                  }
                  setNewExtraImageUrl("");
                }}
                className="px-2.5 h-6.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-[10px] font-medium flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
              >
                <Plus className="w-3 h-3" />
                <span>{isTr ? "Link Ekle" : "Add URL"}</span>
              </button>
            </div>

            {/* Galeri Önizleme Küçük Resimleri */}
            {(productImageUrl || productExtraImages.length > 0) && (
              <div className="flex items-center gap-1.5 overflow-x-auto py-1 pr-1 custom-scrollbar">
                {productImageUrl && (
                  <div
                    className="relative group w-12 h-12 rounded-lg border-2 border-indigo-600 bg-slate-50 overflow-hidden shrink-0 shadow-2xs"
                    title={isTr ? "1. Ana Kapak Resmi" : "1. Main Cover Image"}
                  >
                    <img
                      src={normalizeImageUrl(productImageUrl)}
                      alt="Main"
                      className="w-full h-full object-contain bg-white"
                      referrerPolicy="no-referrer"
                    />
                    <span className="absolute bottom-0 inset-x-0 bg-indigo-600 text-white text-[8px] font-medium text-center leading-tight py-0.2">
                      {isTr ? "KAPAK" : "MAIN"}
                    </span>
                  </div>
                )}
                {productExtraImages.map((imgUrl, idx) => (
                  <div
                    key={`${imgUrl}-${idx}`}
                    className="relative group w-12 h-12 rounded-lg border border-slate-200 hover:border-indigo-400 bg-white overflow-hidden shrink-0 shadow-2xs"
                  >
                    <img
                      src={normalizeImageUrl(imgUrl)}
                      alt={`Extra ${idx + 2}`}
                      className="w-full h-full object-contain bg-white cursor-pointer"
                      referrerPolicy="no-referrer"
                      title={isTr ? "Tıklayarak ana kapak resmi yap" : "Click to set as main cover"}
                      onClick={() => {
                        const oldMain = productImageUrl;
                        setProductImageUrl(imgUrl);
                        setProductExtraImages((prev) => {
                          const filtered = prev.filter((_, i) => i !== idx);
                          return oldMain ? [oldMain, ...filtered] : filtered;
                        });
                      }}
                    />
                    <span className="absolute bottom-0 left-0 bg-slate-900/75 text-white text-[8px] font-medium px-1 rounded-tr">
                      #{idx + 2}
                    </span>
                    <button
                      type="button"
                      onClick={() => setProductExtraImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-rose-600 text-white flex items-center justify-center opacity-90 hover:opacity-100 shadow-xs cursor-pointer"
                      title={isTr ? "Resmi Kaldır" : "Remove Image"}
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <input
              type="hidden"
              name="images_data"
              value={JSON.stringify(
                Array.from(
                  new Set(
                    [productImageUrl, ...productExtraImages]
                      .map((s) => String(s || "").trim())
                      .filter(Boolean)
                  )
                )
              )}
            />
          </div>
        </div>

        {/* Etiketler & Vitrin Izgara Rozetleri (Tüm Sektörler İçin Modern Rozet Izgarası) */}
        <div className="space-y-1 pt-0.5">
          <div className="flex items-center justify-between">
            <label className="text-[10px] font-medium text-indigo-950 dark:text-indigo-200 uppercase tracking-wider flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
              <span>{isTr ? "Rozetler" : "Badges"}</span>
            </label>
            <span className="text-[9px] text-slate-500 font-medium">
              {isTr ? "Vitrinde öne çıkarılır" : "Featured in showcase"}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 p-1.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
            {sectorBadgesList.map((b) => {
              const isSelected = selectedBookBadges.some(
                (s) => s.toLowerCase() === b.id.toLowerCase()
              );
              const IconComponent =
                b.iconName === "Flame"
                  ? Flame
                  : b.iconName === "Sparkles"
                  ? Sparkles
                  : b.iconName === "Star"
                  ? Star
                  : b.iconName === "Award"
                  ? Award
                  : b.iconName === "Crown"
                  ? Crown
                  : b.iconName === "Clock"
                  ? Clock
                  : Tag;

              return (
                <button
                  key={`badge-opt-${b.id}`}
                  type="button"
                  onClick={() => toggleBookBadge(b.id)}
                  className={`px-2 py-1.5 rounded-lg text-[10px] font-medium flex items-center justify-between gap-1 transition-all border cursor-pointer select-none text-left ${
                    isSelected
                      ? `${b.badgeBgClass} border-transparent shadow-xs scale-[1.01]`
                      : "bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  <div className="flex items-center gap-1.5 truncate">
                    <IconComponent
                      className={`w-3.5 h-3.5 shrink-0 ${isSelected ? "text-current" : b.textClass}`}
                    />
                    <span className="truncate">{isTr ? b.labelTr : b.labelEn}</span>
                  </div>
                  {isSelected ? (
                    <Check className="w-3.5 h-3.5 shrink-0 ml-1" />
                  ) : (
                    <Plus className="w-3.5 h-3.5 shrink-0 text-slate-400 opacity-60 ml-1" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Hidden form inputs to pass values seamlessly */}
          <input type="hidden" name="labels" value={selectedBookBadges.join(", ")} />
          {selectedBookBadges.some((s) => s.toLowerCase() === "bestseller") && (
            <input type="hidden" name="is_bestseller" value="on" />
          )}
          {selectedBookBadges.some((s) => s.toLowerCase() === "featured_week") && (
            <input type="hidden" name="sector_spec_is_weekly_pick" value="true" />
          )}
        </div>

        {/* Vitrin, Dijital Menü ve Satış Durumu Anahtarları */}
        <div className="p-2 bg-slate-100/90 rounded-lg border border-slate-200 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <input type="hidden" name="is_digital_menu" value={isDigitalMenu ? "true" : "false"} />
          <input type="hidden" name="is_web_sale" value={isWebSale ? "true" : "false"} />
          <input type="hidden" name="is_sellable" value={isSellable ? "true" : "false"} />

          {isCafeRestaurant ? (
            <>
              <label htmlFor="prod_is_digital_menu" className="flex items-center gap-1.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  id="prod_is_digital_menu"
                  className="h-3.5 w-3.5 text-emerald-600 rounded cursor-pointer"
                  checked={
                    typeof isDigitalMenu === "boolean"
                      ? isDigitalMenu
                      : editingProduct?.is_digital_menu !== false && String(editingProduct?.product_type || "").toLowerCase() !== "raw_material"
                  }
                  onChange={setIsDigitalMenu ? (e) => setIsDigitalMenu(e.target.checked) : undefined}
                />
                <span className="text-[11px] font-medium text-slate-900">
                  {isTr ? "QR Dijital Menü" : "QR Digital Menu"}
                </span>
              </label>

              <label htmlFor="prod_is_web_sale" className="flex items-center gap-1.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  id="prod_is_web_sale"
                  className="h-3.5 w-3.5 text-indigo-600 rounded cursor-pointer"
                  checked={typeof isWebSale === "boolean" ? isWebSale : editingProduct?.is_web_sale !== false}
                  onChange={setIsWebSale ? (e) => setIsWebSale(e.target.checked) : undefined}
                />
                <span className="text-[11px] font-medium text-slate-900">
                  {isTr ? "Web Sitesi Vitrini" : "Website Showcase"}
                </span>
              </label>
            </>
          ) : (
            <label htmlFor="prod_is_web_sale" className="flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                id="prod_is_web_sale"
                className="h-3.5 w-3.5 text-indigo-600 rounded cursor-pointer"
                checked={typeof isWebSale === "boolean" ? isWebSale : editingProduct?.is_web_sale !== false}
                onChange={setIsWebSale ? (e) => setIsWebSale(e.target.checked) : undefined}
              />
              <span className="text-[11px] font-medium text-slate-900">
                {isTr ? "Vitrinde Yayınla" : "Showcase"}
              </span>
            </label>
          )}

          <label htmlFor="prod_is_sellable" className="flex items-center gap-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              id="prod_is_sellable"
              className="h-3.5 w-3.5 text-amber-500 rounded cursor-pointer"
              checked={typeof isSellable === "boolean" ? isSellable : editingProduct?.is_sellable !== false}
              onChange={setIsSellable ? (e) => setIsSellable(e.target.checked) : undefined}
            />
            <span className="text-[11px] font-medium text-slate-900">
              {isTr ? (isCafeRestaurant ? "POS'ta Satılabilir" : "Satışa Açık") : "Sellable"}
            </span>
          </label>

          {isCafeRestaurant && (
            <label
              htmlFor="prod_is_bestseller"
              className="flex items-center gap-1.5 cursor-pointer select-none"
            >
              <input
                type="checkbox"
                name="is_bestseller"
                id="prod_is_bestseller"
                className="h-3.5 w-3.5 text-orange-600 rounded cursor-pointer"
                defaultChecked={!!editingProduct?.is_bestseller}
              />
              <span className="text-[11px] font-medium text-slate-900 flex items-center gap-0.5">
                <Flame className="w-3 h-3 text-orange-500 fill-orange-500" />
                <span>{isTr ? "En Çok Satan" : "Bestseller"}</span>
              </span>
            </label>
          )}

          {isCafeRestaurant && isDigitalMenu && !isSellable && (
            <p className="w-full text-[10.5px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2 py-1">
              {isTr
                ? "Not: QR dijital menüde yayınlanabilmesi için 'POS'ta Satılabilir' seçeneği açık olmalıdır (kayıtta otomatik eşitlenir)."
                : "Note: 'Sellable' must be enabled for this item to appear on the QR Digital Menu (auto-synced on save)."}
            </p>
          )}
        </div>
      </div>

      {/* 4. VARYANT AÇ/KAPAT TOGGLE */}
      <div className="order-5 lg:order-none p-2 bg-indigo-50/40 rounded-xl border border-indigo-200/80 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="prod_has_variants"
            checked={hasVariants}
            onChange={(e) => {
              const val = e.target.checked;
              if (!val) {
                handleConvertToSingleProduct(false);
                return;
              }
              setHasVariants(true);
              if (variants.length === 0) {
                setVariants([
                  {
                    id: `var_${Date.now()}_1`,
                    name: isTr
                      ? isBookstore
                        ? "Ciltli / Özel Baskı"
                        : isCafeRestaurant
                        ? "Standart Porsiyon"
                        : "Standart Boy"
                      : "Standard",
                    price: editingProduct?.price || 0,
                    stock_quantity: editingProduct?.stock_quantity ?? 0,
                    barcode: "",
                    sku: `${editingProduct?.barcode || "PRD"}-V1`,
                    variant_type: "standard",
                    is_active: true,
                  },
                ]);
              }
            }}
            className="h-4 w-4 text-indigo-600 rounded cursor-pointer"
          />
          <label
            htmlFor="prod_has_variants"
            className="text-[11px] font-medium text-indigo-950 uppercase tracking-wider cursor-pointer select-none"
          >
            {isTr ? (isBookstore ? "Varyantlı Eser" : "Varyantlı Ürün") : "Has Variants"}
          </label>
        </div>
        {hasVariants && (
          <div className="flex items-center gap-1.5">
            <span className="text-[9px] font-medium text-indigo-700 bg-indigo-100 px-1.5 py-0.2 rounded">
              {variants.length} {isTr ? "Varyant" : "Vars"}
            </span>
            <button
              type="button"
              onClick={() => handleConvertToSingleProduct(false)}
              className="text-[10px] font-medium text-rose-700 hover:text-white bg-rose-50 hover:bg-rose-600 border border-rose-200 px-1.5 py-0.5 rounded transition-colors cursor-pointer flex items-center gap-1"
              title={isTr ? "Varyantları kaldırıp tekil ürüne çevir" : "Remove variants"}
            >
              <Unlink className="w-2.5 h-2.5" />
              <span>{isTr ? "Tekil Yap" : "Single"}</span>
            </button>
          </div>
        )}
      </div>
    </>
  );
};
