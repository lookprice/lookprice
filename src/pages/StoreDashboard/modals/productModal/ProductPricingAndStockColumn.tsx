import React from "react";
import { TrendingUp, ExternalLink, MapPin, ArrowRightLeft } from "lucide-react";
import { triggerFormInputValue } from "./productModalHelpers";

interface ProductPricingAndStockColumnProps {
  editingProduct: any;
  branding: any;
  isTr: boolean;
  isBookstore: boolean;
  isCafeRestaurant: boolean;
  isShopLp: boolean;
  hasVariants: boolean;
  variants: any[];
  productType: string;
  storeDefaultTaxRateStr: string;
  productTaxRate: string;
  setProductTaxRate: (val: string) => void;
  setIsTaxManuallyEdited: (val: boolean) => void;
  availableVatPresets: string[];
  marketPrices: any;
  setMarketPrices: (val: any) => void;
  quickPlacementBranches: any[] | null;
  onOpenPlacementTab: () => void;
}

export const ProductPricingAndStockColumn: React.FC<ProductPricingAndStockColumnProps> = ({
  editingProduct,
  branding,
  isTr,
  isBookstore,
  isCafeRestaurant,
  isShopLp,
  hasVariants,
  variants,
  productType,
  storeDefaultTaxRateStr,
  productTaxRate,
  setProductTaxRate,
  setIsTaxManuallyEdited,
  availableVatPresets,
  marketPrices,
  setMarketPrices,
  quickPlacementBranches,
  onOpenPlacementTab,
}) => {
  return (
    <>
      {/* 1. FİYATLANDIRMA & MALİYETLER */}
      <div className="order-2 lg:order-none p-2 bg-emerald-50/30 rounded-xl border border-emerald-100 space-y-1.5">
        <div className="flex items-center justify-between border-b border-emerald-100 pb-0.5">
          <span className="text-[10px] font-medium text-emerald-950 uppercase tracking-wider flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
            <span>{isTr ? "Fiyat & Vergi" : "Pricing & VAT"}</span>
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {/* Satış Fiyatı + Para Birimi */}
          <div className="space-y-0.5 col-span-2">
            <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
              {isTr ? `Satış Fiyatı${hasVariants ? "" : " *"}` : `Price${hasVariants ? "" : " *"}`}
            </label>
            <div className="flex items-center">
              <input
                type="text"
                name="price"
                required={!hasVariants}
                placeholder={hasVariants ? (isTr ? "Varyantta" : "In variants") : "0.00"}
                className="flex-1 min-w-0 px-2.5 py-1 bg-white border border-r-0 border-slate-200 rounded-l-lg focus:border-indigo-600 font-medium text-emerald-700 text-xs sm:text-sm h-7.5 shadow-2xs outline-none"
                defaultValue={editingProduct?.price !== undefined && editingProduct?.price !== null && String(editingProduct.price).trim() !== "" ? String(editingProduct.price) : ""}
              />
              <select
                name="currency"
                className="w-18 shrink-0 px-1 py-1 bg-slate-100 border border-slate-200 rounded-r-lg font-medium text-slate-900 text-xs text-center cursor-pointer h-7.5 outline-none"
                defaultValue={editingProduct?.currency || branding?.default_currency || "TRY"}
              >
                <option value="TRY">TRY (₺)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>
          </div>

          {/* Eski Fiyat & 2. Fiyat */}
          <div className="space-y-0.5">
            <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
              {isTr ? "Eski Fiyat" : "Old Price"}
            </label>
            <input
              type="text"
              name="old_price"
              placeholder="0.00"
              className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none"
              defaultValue={editingProduct?.old_price || ""}
            />
          </div>

          <div className="space-y-0.5">
            <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
              {isTr ? "2. Fiyat" : "2nd Price"}
            </label>
            <input
              type="text"
              name="price_2"
              placeholder="0.00"
              className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none"
              defaultValue={editingProduct?.price_2 || ""}
            />
          </div>

          {/* Maliyet & KDV */}
          <div className="space-y-0.5">
            <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
              {isTr ? "Maliyet" : "Cost"}
            </label>
            <div className="flex items-center">
              <input
                type="text"
                name="cost_price"
                placeholder="0.00"
                className="flex-1 min-w-0 px-2 py-1 bg-white border border-r-0 border-slate-200 rounded-l-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7.5 outline-none"
                defaultValue={editingProduct?.cost_price || ""}
              />
              <select
                name="cost_currency"
                className="w-16 shrink-0 px-1 py-1 bg-slate-100 border border-slate-200 rounded-r-lg font-medium text-slate-900 text-[11px] text-center cursor-pointer h-7.5 outline-none"
                defaultValue={editingProduct?.cost_currency || branding?.default_currency || "TRY"}
              >
                <option value="TRY">TRY</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
              </select>
            </div>
          </div>

          <div className="space-y-0.5">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                {isTr ? "KDV Oranı (%)" : "VAT Rate (%)"}
              </label>
              <span className="text-[9px] font-semibold text-indigo-600">
                {isTr ? `Varsayılan: %${storeDefaultTaxRateStr}` : `Default: %${storeDefaultTaxRateStr}`}
              </span>
            </div>
            <div className="flex items-center">
              <div className="relative flex-1 min-w-0">
                <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400 pointer-events-none">
                  %
                </span>
                <input
                  type="number"
                  name="tax_rate"
                  min="0"
                  max="100"
                  step="any"
                  value={productTaxRate}
                  onChange={(e) => {
                    setProductTaxRate(e.target.value);
                    setIsTaxManuallyEdited(true);
                  }}
                  placeholder={storeDefaultTaxRateStr}
                  className="w-full pl-5 pr-1.5 py-1 bg-white border border-r-0 border-slate-200 rounded-l-lg focus:border-indigo-600 font-bold text-slate-900 text-xs h-7.5 outline-none"
                />
              </div>
              <select
                aria-label={isTr ? "Hazır KDV Oranı Seç" : "Select VAT Rate Preset"}
                value={
                  productTaxRate.trim() !== "" && !isNaN(Number(productTaxRate))
                    ? String(Number(productTaxRate))
                    : storeDefaultTaxRateStr
                }
                onChange={(e) => {
                  setProductTaxRate(e.target.value);
                  setIsTaxManuallyEdited(true);
                }}
                className="w-24 shrink-0 px-1.5 py-1 bg-slate-100 border border-slate-200 rounded-r-lg font-medium text-slate-900 text-[11px] cursor-pointer h-7.5 outline-none"
              >
                {availableVatPresets.map((rate) => (
                  <option key={rate} value={rate}>
                    %{rate}
                    {rate === storeDefaultTaxRateStr
                      ? isTr
                        ? " (Vars.)"
                        : " (Def.)"
                      : rate === "0"
                      ? isTr
                        ? " (Muaf)"
                        : " (Exempt)"
                      : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* 1.5. CANLI PİYASA FİYAT ANALİZİ & KARŞILAŞTIRMA */}
      {marketPrices && (
        <div className="order-2 lg:order-none p-2.5 bg-gradient-to-br from-indigo-50/90 via-purple-50/60 to-blue-50/90 dark:from-slate-900 dark:to-slate-950 rounded-xl border border-indigo-200 dark:border-indigo-900/60 shadow-2xs space-y-2">
          <div className="flex items-center justify-between border-b border-indigo-200/70 pb-1.5">
            <div className="flex items-center gap-1.5">
              <div className="p-1 bg-indigo-600 text-white rounded-md shadow-2xs">
                <TrendingUp className="w-3.5 h-3.5" />
              </div>
              <span className="text-[11px] font-medium text-indigo-950 dark:text-indigo-200 uppercase tracking-tight">
                {isTr ? "📊 Canlı Piyasa Fiyat Analizi" : "📊 Live Market Price Analysis"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMarketPrices(null)}
              className="text-[10px] font-medium text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              title={isTr ? "Kapat" : "Close"}
            >
              ✕
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-center">
            <div className="p-1.5 bg-white/90 dark:bg-slate-900 rounded-lg border border-emerald-200 dark:border-emerald-900/60">
              <span className="text-[9px] font-medium text-emerald-800 dark:text-emerald-300 uppercase tracking-tighter block">
                {isTr ? "En Düşük" : "Min Price"}
              </span>
              <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 block">
                ₺{marketPrices.min_price?.toFixed(2)}
              </span>
              <button
                type="button"
                onClick={() =>
                  triggerFormInputValue('form input[name="price"]', marketPrices.min_price?.toString())
                }
                className="mt-1 w-full py-0.5 px-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[9px] font-medium tracking-tight cursor-pointer transition-colors"
              >
                {isTr ? "Uygula" : "Apply"}
              </button>
            </div>

            <div className="p-1.5 bg-white/90 dark:bg-slate-900 rounded-lg border border-indigo-200 dark:border-indigo-900/60">
              <span className="text-[9px] font-medium text-indigo-800 dark:text-indigo-300 uppercase tracking-tighter block">
                {isTr ? "Piyasa Ort." : "Avg Price"}
              </span>
              <span className="text-xs font-medium text-indigo-700 dark:text-indigo-400 block">
                ₺{marketPrices.avg_price?.toFixed(2)}
              </span>
              <button
                type="button"
                onClick={() =>
                  triggerFormInputValue('form input[name="price"]', marketPrices.avg_price?.toString())
                }
                className="mt-1 w-full py-0.5 px-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-[9px] font-medium tracking-tight cursor-pointer transition-colors"
              >
                {isTr ? "Uygula" : "Apply"}
              </button>
            </div>

            <div className="p-1.5 bg-white/90 dark:bg-slate-900 rounded-lg border border-purple-200 dark:border-purple-900/60">
              <span className="text-[9px] font-medium text-purple-800 dark:text-purple-300 uppercase tracking-tighter block">
                {isTr ? "Etiket / Liste" : "List Price"}
              </span>
              <span className="text-xs font-medium text-purple-700 dark:text-purple-400 block">
                ₺{(marketPrices.suggested_price || marketPrices.list_price)?.toFixed(2)}
              </span>
              <button
                type="button"
                onClick={() => {
                  triggerFormInputValue(
                    'form input[name="price"]',
                    (marketPrices.suggested_price || marketPrices.list_price)?.toString()
                  );
                  if (marketPrices.list_price) {
                    triggerFormInputValue('form input[name="old_price"]', marketPrices.list_price.toString());
                  }
                }}
                className="mt-1 w-full py-0.5 px-1 bg-purple-600 hover:bg-purple-700 text-white rounded text-[9px] font-medium tracking-tight cursor-pointer transition-colors"
              >
                {isTr ? "Uygula" : "Apply"}
              </button>
            </div>
          </div>

          {/* Sources List */}
          {marketPrices.sources && marketPrices.sources.length > 0 && (
            <div className="space-y-1 pt-1 border-t border-indigo-100 dark:border-indigo-900/40">
              <span className="text-[9px] font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wider block">
                {isTr ? "Taranan Kaynaklar & Canlı Fiyatlar:" : "Scraped Sources:"}
              </span>
              <div className="max-h-28 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                {marketPrices.sources.map((s: any, idx: number) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between text-[10px] p-1.5 bg-white/80 dark:bg-slate-900/80 rounded-md border border-slate-100 dark:border-slate-800"
                  >
                    <div className="flex items-center gap-1.5 truncate">
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          s.is_exact_match ? "bg-emerald-500" : "bg-indigo-400"
                        }`}
                      ></span>
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        {s.source_name}
                      </span>
                      {s.publisher && (
                        <span className="text-[9px] text-slate-500 truncate">({s.publisher})</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-medium text-indigo-700 dark:text-indigo-300">
                        {s.price_formatted || `₺${s.price?.toFixed(2)}`}
                      </span>
                      {s.url && (
                        <a
                          href={s.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-0.5 hover:bg-indigo-100 dark:hover:bg-slate-800 text-indigo-600 dark:text-indigo-400 rounded transition-colors"
                          title={isTr ? "Sayfayı Aç" : "Open Link"}
                        >
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. STOK, BİRİM & KARGO */}
      <div className="order-3 lg:order-none p-2 bg-amber-50/30 rounded-xl border border-amber-100 space-y-1.5">
        <div className="flex items-center justify-between border-b border-amber-100 pb-0.5">
          <span className="text-[10px] font-medium text-amber-950 uppercase tracking-wider flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span>
            <span>{isTr ? "Stok, Birim & Kargo" : "Stock & Shipping"}</span>
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="space-y-0.5">
            <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
              {isTr ? "Birim *" : "Unit *"}
            </label>
            <select
              name="unit"
              className="w-full px-2 py-0.5 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7 outline-none cursor-pointer"
              defaultValue={
                editingProduct?.unit ||
                (isCafeRestaurant && productType === "menu_item" ? "Porsiyon" : "Adet")
              }
            >
              <option value="Adet">{isTr ? "Adet" : "Pieces"}</option>
              <option value="Paket">{isTr ? "Paket" : "Pack"}</option>
              <option value="Kutu">{isTr ? "Kutu" : "Box"}</option>
              <option value="Koli">{isTr ? "Koli" : "Carton"}</option>
              <option value="kg">{isTr ? "kg" : "kg"}</option>
              {isCafeRestaurant && <option value="Porsiyon">{isTr ? "Porsiyon" : "Portion"}</option>}
            </select>
          </div>

          {isCafeRestaurant && (productType === "menu_item" || productType === "service") ? (
            <div className="col-span-2 flex items-center px-2.5 py-1.5 bg-emerald-50/90 border border-emerald-200 rounded-lg">
              <input
                type="hidden"
                name="stock_quantity"
                value={editingProduct?.stock_quantity !== undefined ? String(editingProduct.stock_quantity) : "0"}
              />
              <input
                type="hidden"
                name="min_stock_level"
                value={editingProduct?.min_stock_level !== undefined ? String(editingProduct.min_stock_level) : "0"}
              />
              <div className="min-w-0">
                <div className="text-[10px] font-semibold text-emerald-900 leading-tight">
                  {productType === "menu_item"
                    ? isTr
                      ? "Stok Takibi Kapalı · Kendi Üretimi"
                      : "No Stock Tracking · House Made"
                    : isTr
                    ? "Stok Takibi Kapalı · Hizmet"
                    : "No Stock Tracking · Service"}
                </div>
                <div className="text-[9px] text-emerald-700 leading-tight mt-0.5">
                  {productType === "menu_item"
                    ? isTr
                      ? "0 stok filtresine takılmaz; reçete varsa hammaddeden düşer."
                      : "Always visible; deducts recipe ingredients if defined."
                    : isTr
                    ? "Stok adedi tutulmaz ve düşüm yapılmaz."
                    : "Stock quantity is not tracked."}
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-0.5">
                <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider flex items-center justify-between">
                  <span>{isTr ? "Stok Miktarı" : "Stock"}</span>
                </label>
                <input
                  type="number"
                  name="stock_quantity"
                  readOnly={hasVariants}
                  placeholder="0"
                  className={`w-full px-2 py-0.5 border rounded-lg font-medium text-xs h-7 outline-none ${
                    hasVariants
                      ? "bg-slate-100 text-slate-700 border-slate-200 cursor-not-allowed font-medium"
                      : "bg-white border-slate-200 text-slate-900 focus:border-indigo-600"
                  }`}
                  value={
                    hasVariants
                      ? variants.reduce((acc, curr) => acc + (parseInt(curr.stock_quantity) || 0), 0)
                      : undefined
                  }
                  defaultValue={
                    !hasVariants
                      ? editingProduct?.stock_quantity !== undefined
                        ? String(editingProduct.stock_quantity)
                        : "0"
                      : undefined
                  }
                />
              </div>

              <div className="space-y-0.5">
                <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                  {isTr ? "Kritik Stok" : "Min Stock"}
                </label>
                <input
                  type="number"
                  name="min_stock_level"
                  placeholder="5"
                  className="w-full px-2 py-0.5 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7 outline-none"
                  defaultValue={
                    editingProduct?.min_stock_level !== undefined
                      ? String(editingProduct.min_stock_level)
                      : "5"
                  }
                />
              </div>
            </>
          )}

          <div className="space-y-0.5 col-span-3">
            <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
              {isTr ? "Kargo Profili" : "Shipping Profile"}
            </label>
            <select
              name="shipping_profile_id"
              className="w-full px-2 py-0.5 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7 outline-none cursor-pointer"
              defaultValue={editingProduct?.shipping_profile_id || ""}
            >
              <option value="">{isTr ? "Varsayılan Kargo Profili" : "Default Profile"}</option>
              {(branding?.shipping_profiles || []).map((profile: any) => (
                <option key={profile.id} value={profile.id}>
                  {profile.name || (isTr ? "Profil" : "Profile")} - {profile.cost} {profile.currency}
                </option>
              ))}
            </select>
          </div>
        </div>

        {isShopLp &&
          editingProduct?.id &&
          productType !== "service" &&
          (() => {
            const liveBins: {
              branchName: string;
              path: string;
              code: string;
              qty: number;
              role: string;
            }[] = [];
            if (Array.isArray(quickPlacementBranches)) {
              quickPlacementBranches.forEach((b: any) => {
                if (Array.isArray(b.locations)) {
                  b.locations.forEach((l: any) => {
                    const prefix = `${b.store_name} > `;
                    const clean = l.full_path?.startsWith(prefix)
                      ? l.full_path.slice(prefix.length)
                      : l.full_path || l.location_name;
                    liveBins.push({
                      branchName: b.store_name,
                      path: clean,
                      code: l.full_code || "",
                      qty: Number(l.quantity || 0),
                      role: l.system_role || "STANDARD",
                    });
                  });
                }
              });
            } else if (Array.isArray(editingProduct?.location_summary)) {
              editingProduct.location_summary.forEach((l: any) => {
                liveBins.push({
                  branchName: "",
                  path: l.full_path || l.name || "",
                  code: l.full_code || "",
                  qty: Number(l.quantity || 0),
                  role: l.system_role || "STANDARD",
                });
              });
            }

            const customBins = liveBins.filter((b) => b.role === "STANDARD");
            const primaryBin = customBins[0] || liveBins[0];

            return (
              <div className="pt-1.5 mt-1 border-t border-amber-200/70 flex items-center justify-between gap-2">
                <div className="min-w-0 flex items-center gap-1.5 text-[11px]">
                  <MapPin
                    className={`w-3.5 h-3.5 shrink-0 ${
                      customBins.length > 0 ? "text-indigo-600" : "text-amber-600"
                    }`}
                  />
                  {primaryBin ? (
                    <span
                      className="truncate text-slate-800 font-medium"
                      title={liveBins.map((x) => `${x.path} (${x.qty})`).join(" • ")}
                    >
                      {primaryBin.path}
                      {primaryBin.code ? (
                        <span className="font-mono text-[10px] text-slate-500 ml-1">
                          ({primaryBin.code})
                        </span>
                      ) : null}
                      {liveBins.length > 1 ? (
                        <span className="text-[10px] text-indigo-700 ml-1">
                          +{liveBins.length - 1} raf
                        </span>
                      ) : null}
                    </span>
                  ) : (
                    <span className="truncate text-slate-500">
                      {isTr ? "Özel rafa henüz yerleştirilmedi" : "Not assigned to a shelf yet"}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onOpenPlacementTab}
                  className="px-2 py-1 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[10px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                >
                  <ArrowRightLeft className="w-3 h-3" />
                  <span>{isTr ? "Raf Ata / Yönet" : "Assign Shelf"}</span>
                </button>
              </div>
            );
          })()}
      </div>
    </>
  );
};
