import React from "react";
import {
  Search,
  CheckCircle2,
  Layers,
  Sparkles,
  X,
  Loader2,
  ExternalLink,
  Lock,
  Images,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/services/api";
import { isLeafCategory } from "./marketplaceFieldHelpers";
import { HepsiburadaCategoryAttributesGrid } from "./HepsiburadaCategoryAttributesGrid";

export interface HepsiburadaSectionCardProps {
  isTr: boolean;
  product: any;
  storeSettings?: any;
  marketData: {
    categoryId: string;
    attributes: Record<string, any>;
    hepsiburadaSku: string;
    productUrl: string;
  };
  hbSkuInput: string;
  hbLiveUrl: string | null;
  effectiveCatId: string;
  storeMappedCatId: string;
  activeCategory: any;
  showCategoryDropdown: boolean;
  setShowCategoryDropdown: (val: boolean) => void;
  searchTerm: string;
  setSearchTerm: (val: string) => void;
  searchingCategories: boolean;
  displayCategories: any[];
  revisingHbImages: boolean;
  setRevisingHbImages: (val: boolean) => void;
  categoryAttributes: any[];
  loadingAttributes: boolean;
  showAttributesEditor: boolean;
  setShowAttributesEditor: (val: boolean) => void;
  findStoreCategoryAttrConfig: (attr: any) => any;
  onHbSkuChange: (val: string) => void;
  onCategorySelect: (categoryId: string) => void;
  onClearOverride: () => void;
  onAttributeChange: (attrId: string, value: string) => void;
}

export const HepsiburadaSectionCard: React.FC<HepsiburadaSectionCardProps> = ({
  isTr,
  product,
  storeSettings,
  marketData,
  hbSkuInput,
  hbLiveUrl,
  effectiveCatId,
  storeMappedCatId,
  activeCategory,
  showCategoryDropdown,
  setShowCategoryDropdown,
  searchTerm,
  setSearchTerm,
  searchingCategories,
  displayCategories,
  revisingHbImages,
  setRevisingHbImages,
  categoryAttributes,
  loadingAttributes,
  showAttributesEditor,
  setShowAttributesEditor,
  findStoreCategoryAttrConfig,
  onHbSkuChange,
  onCategorySelect,
  onClearOverride,
  onAttributeChange,
}) => {
  return (
    <div className="p-3.5 bg-orange-50/40 dark:bg-orange-950/20 rounded-2xl border border-orange-200/90 dark:border-orange-900/50 space-y-3">
      {/* HEADER */}
      <div className="flex items-center justify-between border-b border-orange-200/60 pb-2">
        <div className="flex items-center space-x-2">
          <div className="p-1.5 bg-orange-600 text-white rounded-lg shadow-2xs">
            <Layers className="h-3.5 w-3.5" />
          </div>
          <div>
            <span className="text-xs font-black text-orange-950 dark:text-orange-200 uppercase tracking-wider block">
              {isTr ? "Hepsiburada Entegrasyonu" : "Hepsiburada Integration"}
            </span>
          </div>
        </div>

        {product?.hepsiburada_sku || marketData.hepsiburadaSku ? (
          <span className="inline-flex items-center space-x-1 text-[10px] font-black px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-300">
            <Lock className="h-3 w-3 text-emerald-600" />
            <span>{product?.hepsiburada_sku || marketData.hepsiburadaSku}</span>
          </span>
        ) : effectiveCatId ? (
          <span className="inline-flex items-center space-x-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
            <span>{isTr ? "Kategori Hazır" : "Category Ready"}</span>
          </span>
        ) : (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
            {isTr ? "Eşleştirme Bekliyor" : "Mapping Needed"}
          </span>
        )}
      </div>

      {/* DIRECT HB SKU / URL MANUAL ENTRY (SPECIFIC CARD LOCK) */}
      <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-orange-200 dark:border-orange-800 space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-[10px] font-black text-slate-800 dark:text-slate-200 uppercase tracking-tight flex items-center gap-1.5">
            <Lock className="w-3 h-3 text-orange-600" />
            <span>{isTr ? "Hepsiburada SKU / İlan Linki" : "HB SKU / URL"}</span>
          </label>
          {hbLiveUrl && (
            <a
              href={hbLiveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[10px] font-bold text-orange-600 hover:text-orange-800 dark:text-orange-400 flex items-center gap-1 hover:underline"
            >
              <span>{isTr ? "İlanı Aç" : "Open Listing"}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <input
            type="text"
            placeholder={isTr ? "örn: HBCV00008VOOO3 veya https://www.hepsiburada.com/...-p-HBCV..." : "e.g. HBCV00008VOOO3 or product URL"}
            value={hbSkuInput}
            onChange={(e) => onHbSkuChange(e.target.value)}
            className="flex-1 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono font-bold text-slate-900 dark:text-slate-100 focus:bg-white focus:border-orange-500 outline-none"
          />
          {hbSkuInput && (
            <button
              type="button"
              onClick={() => onHbSkuChange("")}
              className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title={isTr ? "Eşleştirmeyi Temizle" : "Clear"}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <p className="text-[9px] text-slate-500 dark:text-slate-400">
          {isTr
            ? "Hepsiburada'da aynı barkodda birden fazla kart varsa, hedeflediğiniz ürünün HBCV kodunu veya linkini yapıştırarak ürünü doğrudan o karta kilitleyebilirsiniz."
            : "Paste the exact HBCV code or listing URL to lock this product to a specific Hepsiburada catalog item."}
        </p>

        {product?.id && (hbSkuInput || product?.hepsiburada_sku || marketData.hepsiburadaSku) && (() => {
          const imgSet = new Set<string>();
          const addUrl = (val: any) => {
            const s =
              typeof val === "string"
                ? val.trim()
                : val && typeof val === "object"
                ? String(val.url || val.imageUrl || val.src || "").trim()
                : "";
            if (s && !s.startsWith("data:") && !s.startsWith("blob:")) imgSet.add(s.split("?")[0].toLowerCase());
          };
          if (product?.image_url) addUrl(product.image_url);
          let rawImgs: any = product?.images;
          if (typeof rawImgs === "string" && rawImgs.trim().startsWith("[")) {
            try {
              rawImgs = JSON.parse(rawImgs);
            } catch {
              rawImgs = [];
            }
          }
          if (Array.isArray(rawImgs)) rawImgs.forEach(addUrl);
          const totalImgs = imgSet.size;
          const sendCount = Math.min(totalImgs, 5);
          if (sendCount === 0) return null;

          return (
            <div className="pt-1.5 mt-1 border-t border-orange-100 dark:border-orange-900/40 flex items-center justify-between gap-2">
              <span className="text-[10px] text-slate-600 dark:text-slate-300 font-medium">
                {isTr
                  ? `Kayıtlı galeri: ${totalImgs} görsel (HB'ye en fazla ${sendCount} görsel gönderilir)`
                  : `Saved gallery: ${totalImgs} images (up to ${sendCount} sent to HB)`}
              </span>
              <button
                type="button"
                disabled={revisingHbImages}
                onClick={async () => {
                  try {
                    setRevisingHbImages(true);
                    const targetStoreId = product?.store_id || storeSettings?.storeId || undefined;
                    const res = await api.reviseHepsiburadaCatalog([Number(product.id)], targetStoreId);
                    const data = (res as any)?.data ?? res;
                    if (data?.isMatchedCatalogLock || data?.warning) {
                      toast.warning(data?.message || (isTr ? "Hepsiburada katalog revizyon uyarısı döndü." : "HB revision warning."), { duration: 8000 });
                    } else if (data?.success) {
                      toast.success(data?.message || (isTr ? "Çoklu görseller Hepsiburada kataloğuna iletildi!" : "Multi-images sent to HB!"), { duration: 6000 });
                    } else {
                      toast.error(data?.error || data?.message || (isTr ? "Görsel revizyonu başarısız." : "Image revision failed."));
                    }
                  } catch (e: any) {
                    toast.error(e.response?.data?.error || e.message || (isTr ? "Görsel revizyonu hatası" : "Image revision error"));
                  } finally {
                    setRevisingHbImages(false);
                  }
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-[10px] font-bold shadow-2xs transition-all active:scale-95 disabled:opacity-50 cursor-pointer shrink-0"
                title={isTr ? "Yeni görsel eklediyseniz önce ürünü Kaydet ile kaydedip ardından bu butona tıklayın" : "Save newly added images first, then push to HB"}
              >
                {revisingHbImages ? <Loader2 className="w-3 h-3 animate-spin" /> : <Images className="w-3 h-3" />}
                <span>{revisingHbImages ? (isTr ? "Gönderiliyor..." : "Sending...") : (isTr ? `Görselleri HB'ye Revize Et (${sendCount})` : `Revise HB Images (${sendCount})`)}</span>
              </button>
            </div>
          );
        })()}
      </div>

      {/* STORE-LEVEL OR SMART AUTO-MATCHED CATEGORY BADGE */}
      {effectiveCatId && !marketData.categoryId && (
        <div className="p-2 bg-white/90 dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 rounded-xl flex items-center justify-between text-xs">
          <div className="flex items-center space-x-2">
            <Sparkles className="h-4 w-4 text-emerald-600 shrink-0" />
            <div>
              <p className="font-bold text-slate-900 dark:text-slate-100 text-[11px]">
                {storeMappedCatId
                  ? (isTr ? "Mağaza Ayarlarından Otomatik Eşlendi" : "Auto-Mapped from Store Settings")
                  : (isTr ? "Alt Kategoriden Otomatik Eşleşti (Akıllı Eşleşme)" : "Smart Auto-Matched from Subcategory")}
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                {activeCategory?.displayName || activeCategory?.name || `Kategori #${effectiveCatId}`} (#{effectiveCatId})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowCategoryDropdown(!showCategoryDropdown)}
            className="text-[10px] font-bold text-orange-600 hover:text-orange-800 bg-orange-50 dark:bg-orange-950/50 hover:bg-orange-100 px-2.5 py-1 rounded-lg transition-colors cursor-pointer shrink-0"
          >
            {showCategoryDropdown ? (isTr ? "Kapat" : "Close") : (isTr ? "Farklı Seç / Değiştir" : "Override")}
          </button>
        </div>
      )}

      {/* MANUAL OVERRIDE ACTIVE BADGE */}
      {marketData.categoryId && (
        <div className="p-2 bg-white/90 dark:bg-slate-900 border border-orange-200 dark:border-orange-800 rounded-xl flex items-center justify-between text-xs">
          <div>
            <span className="text-[9px] font-black uppercase text-orange-600 tracking-wider">
              {isTr ? "Bu Ürüne Özel Seçilen Kategori" : "Product-Specific Category"}
            </span>
            <p className="font-bold text-slate-900 dark:text-slate-100 text-xs">
              {activeCategory?.displayName || activeCategory?.name || `Kategori #${marketData.categoryId}`} (#{marketData.categoryId})
            </p>
          </div>

          <div className="flex items-center space-x-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowCategoryDropdown(!showCategoryDropdown)}
              className="text-[10px] font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
            >
              {isTr ? "Değiştir" : "Change"}
            </button>
            {storeMappedCatId && (
              <button
                type="button"
                onClick={onClearOverride}
                className="text-[10px] font-bold text-orange-600 hover:text-orange-800 p-1 cursor-pointer"
                title={isTr ? "Mağaza varsayılanına dön" : "Revert to default"}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* CATEGORY SEARCH & SELECT (If dropdown opened or no category mapped yet) */}
      {(showCategoryDropdown || !effectiveCatId) && (
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between">
            <label className="text-[10px] font-bold text-orange-950 dark:text-orange-200 uppercase">
              {isTr ? "Hepsiburada Alt (Yaprak) Kategorisi Seçin" : "Select Hepsiburada Leaf Category"}
            </label>
            <span className="text-[9px] text-emerald-700 dark:text-emerald-300 font-bold">
              🌿 {isTr ? "Yalnızca Yaprak Kategoriye Ürün Açılabilir" : "Leaf Category Required"}
            </span>
          </div>
          <div className="relative">
            <input
              type="text"
              placeholder={isTr ? "Kategori adı ara veya ID girin..." : "Search category name or enter ID..."}
              className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-orange-200 dark:border-orange-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all outline-none"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setShowCategoryDropdown(true);
              }}
              onFocus={() => setShowCategoryDropdown(true)}
            />
            <Search className="absolute right-3 top-2.5 h-3.5 w-3.5 text-orange-400" />
          </div>

          {showCategoryDropdown && (
            <div className="max-h-56 overflow-y-auto bg-white dark:bg-slate-900 border border-orange-200 dark:border-orange-800 rounded-xl shadow-xl space-y-1 p-1 z-20 relative">
              {searchingCategories ? (
                <div className="p-3 text-center text-xs text-orange-600 font-medium flex items-center justify-center gap-1.5">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-orange-500" />
                  <span>{isTr ? "Kategoriler taranıyor..." : "Searching categories..."}</span>
                </div>
              ) : displayCategories.length === 0 ? (
                <div className="p-3 text-center text-xs text-slate-400">
                  {isTr ? "Eşleşen kategori bulunamadı." : "No matching categories found."}
                </div>
              ) : (
                displayCategories.slice(0, 40).map((cat) => {
                  const catId = String(cat.id || cat.categoryId);
                  const isSelected = String(effectiveCatId) === catId;
                  const leaf = isLeafCategory(cat);

                  return (
                    <button
                      key={catId}
                      type="button"
                      className={`w-full text-left p-2 rounded-lg text-xs font-medium transition-colors flex items-center justify-between cursor-pointer ${
                        isSelected
                          ? "bg-orange-100 dark:bg-orange-950/60 text-orange-900 dark:text-orange-100 font-bold"
                          : "hover:bg-orange-50/70 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                      }`}
                      onClick={() => onCategorySelect(catId)}
                    >
                      <div className="min-w-0 flex-1 pr-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="font-bold truncate">{cat.displayName || cat.name}</p>
                          {leaf ? (
                            <span className="text-[9px] font-black px-1.5 py-0.2 bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 rounded border border-emerald-300">
                              🌿 {isTr ? "Yaprak" : "Leaf"}
                            </span>
                          ) : (
                            <span className="text-[9px] font-medium px-1.5 py-0.2 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 rounded border border-amber-200">
                              ⚠️ {isTr ? "Üst Kategori" : "Parent"}
                            </span>
                          )}
                        </div>
                        {cat.paths && cat.paths.length > 0 && (
                          <p className="text-[10px] text-slate-400 truncate mt-0.5">{cat.paths.join(" > ")}</p>
                        )}
                      </div>
                      <span className="font-mono text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 shrink-0">
                        #{catId}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      )}

      {/* CATEGORY ATTRIBUTES COLLAPSIBLE SECTION */}
      {effectiveCatId && categoryAttributes.length > 0 && (
        <HepsiburadaCategoryAttributesGrid
          isTr={isTr}
          product={product}
          categoryAttributes={categoryAttributes}
          marketAttributes={marketData.attributes}
          loadingAttributes={loadingAttributes}
          showAttributesEditor={showAttributesEditor}
          setShowAttributesEditor={setShowAttributesEditor}
          findStoreCategoryAttrConfig={findStoreCategoryAttrConfig}
          onAttributeChange={onAttributeChange}
        />
      )}
    </div>
  );
};
