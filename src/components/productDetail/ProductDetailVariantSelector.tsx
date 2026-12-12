import React from "react";
import { Sparkles } from "lucide-react";
import { Product, Store as StoreInfo } from "../../types";

export const formatProductDetailPrice = (
  price: number,
  currency: string,
  sector: string,
  storeType?: string
) => {
  const isPortfolio =
    storeType === "real_estate" ||
    storeType === "motor_vehicle" ||
    storeType === "portfolio" ||
    sector === "real_estate" ||
    sector === "automotive";
  const decimals = isPortfolio ? 0 : 2;
  return `${Number(price).toLocaleString("tr-TR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })} ${currency || "TRY"}`;
};

interface DynamicAttributeGroup {
  name: string;
  isColorType: boolean;
  values: {
    value: string;
    colorCode?: string;
    imageUrl?: string;
  }[];
}

interface ProductDetailVariantSelectorProps {
  product: Product;
  store: StoreInfo | null;
  lang: string;
  sector: string;
  convertedPrice: number;
  productVariants: any[];
  productImages: string[];
  selectedVariant: any;
  setSelectedVariant: (variant: any) => void;
  setActiveImageIdx: React.Dispatch<React.SetStateAction<number>>;
  variantViewMode: "attributes" | "list";
  setVariantViewMode: (mode: "attributes" | "list") => void;
  dynamicAttributeGroups: DynamicAttributeGroup[];
  hasStructuredAttrs: boolean;
  selectedAttributes: Record<string, string>;
  handleSelectAttribute: (attrName: string, value: string) => void;
}

export const ProductDetailVariantSelector: React.FC<ProductDetailVariantSelectorProps> = ({
  product,
  store,
  lang,
  sector,
  convertedPrice,
  productVariants,
  productImages,
  selectedVariant,
  setSelectedVariant,
  setActiveImageIdx,
  variantViewMode,
  setVariantViewMode,
  dynamicAttributeGroups,
  hasStructuredAttrs,
  selectedAttributes,
  handleSelectAttribute,
}) => {
  return (
    <div className="p-3 bg-slate-50/60 rounded-xl border border-slate-200/80 space-y-2">
      {/* Header & View Switcher */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-100">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            {lang === "tr" ? "Seçenekler" : "Options"}
          </h4>
          <span className="text-[10px] font-bold px-1.5 py-0.5 bg-indigo-50 text-indigo-600 rounded-full border border-indigo-100/60">
            {productVariants.length}
          </span>
        </div>

        {hasStructuredAttrs && (
          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200/60">
            <button
              type="button"
              onClick={() => setVariantViewMode("attributes")}
              className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                variantViewMode === "attributes"
                  ? "bg-white text-indigo-600 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {lang === "tr" ? "Özellik" : "Attrs"}
            </button>
            <button
              type="button"
              onClick={() => setVariantViewMode("list")}
              className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                variantViewMode === "list"
                  ? "bg-white text-indigo-600 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {lang === "tr" ? "Liste" : "List"}
            </button>
          </div>
        )}
      </div>

      {/* Attribute Selection View */}
      {variantViewMode === "attributes" && hasStructuredAttrs ? (
        <div className="space-y-2.5">
          {dynamicAttributeGroups.map((group, gIdx) => {
            const isSelectedVal = selectedAttributes[group.name];

            return (
              <div key={gIdx} className="space-y-1.5">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-bold text-slate-500 uppercase tracking-wider">
                    {group.name}: <strong className="text-slate-900 font-extrabold">{isSelectedVal || "-"}</strong>
                  </span>
                </div>

                {/* If color type: Color Swatches */}
                {group.isColorType ? (
                  <div className="flex flex-wrap gap-1.5">
                    {group.values.map((vItem, vIdx) => {
                      const isSelected = isSelectedVal === vItem.value;
                      return (
                        <button
                          key={vIdx}
                          type="button"
                          onClick={() => handleSelectAttribute(group.name, vItem.value)}
                          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold transition-all cursor-pointer ${
                            isSelected
                              ? "bg-indigo-50 border-indigo-600 text-indigo-900 shadow-xs ring-1 ring-indigo-500/20"
                              : "bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                          }`}
                        >
                          {vItem.colorCode ? (
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-black/15 shadow-2xs shrink-0"
                              style={{ backgroundColor: vItem.colorCode }}
                            />
                          ) : vItem.imageUrl ? (
                            <img src={vItem.imageUrl} alt="" className="w-3.5 h-3.5 rounded-full object-cover shrink-0" />
                          ) : (
                            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" />
                          )}
                          <span>{vItem.value}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : group.values.length > 8 ? (
                  /* Large set: Dropdown Select */
                  <select
                    value={isSelectedVal || ""}
                    onChange={(e) => handleSelectAttribute(group.name, e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-900 focus:border-indigo-600"
                  >
                    {group.values.map((vItem, vIdx) => (
                      <option key={vIdx} value={vItem.value}>
                        {vItem.value}
                      </option>
                    ))}
                  </select>
                ) : (
                  /* Standard set: Option Pills */
                  <div className="flex flex-wrap gap-1.5">
                    {group.values.map((vItem, vIdx) => {
                      const isSelected = isSelectedVal === vItem.value;

                      const hypotheticalAttrs = { ...selectedAttributes, [group.name]: vItem.value };
                      const matchingVar = productVariants.find((v: any) => {
                        if (v.attributes && typeof v.attributes === "object") {
                          return Object.entries(hypotheticalAttrs).every(([k, val]) => v.attributes[k] === val);
                        }
                        return v.name && v.name.includes(vItem.value);
                      });

                      const isStockOut = matchingVar && matchingVar.stock_quantity !== undefined && Number(matchingVar.stock_quantity) <= 0;

                      return (
                        <button
                          key={vIdx}
                          type="button"
                          disabled={isStockOut}
                          onClick={() => handleSelectAttribute(group.name, vItem.value)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition-all cursor-pointer text-center ${
                            isStockOut
                              ? "bg-slate-100 text-slate-400 border border-slate-200 line-through opacity-50 cursor-not-allowed"
                              : isSelected
                              ? "bg-slate-900 text-white border border-slate-900 shadow-xs"
                              : "bg-white border border-slate-200 text-slate-800 hover:border-indigo-400 hover:bg-indigo-50/40"
                          }`}
                        >
                          {vItem.value}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {/* Active Selected Variant Highlight Banner */}
          {selectedVariant && (
            <div className="p-2.5 bg-white rounded-xl border border-slate-200/80 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                {selectedVariant.color_code && (
                  <span
                    className="w-3 h-3 rounded-full border border-black/10 shrink-0"
                    style={{ backgroundColor: selectedVariant.color_code }}
                  />
                )}
                <div className="min-w-0">
                  <span className="font-extrabold text-slate-900 block truncate">
                    {selectedVariant.name}
                  </span>
                  {selectedVariant.sku && (
                    <span className="text-[10px] text-slate-400 font-mono">
                      SKU: {selectedVariant.sku}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {selectedVariant.stock_quantity !== undefined && (
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                    Number(selectedVariant.stock_quantity) <= 0 ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {Number(selectedVariant.stock_quantity) <= 0 ? (lang === 'tr' ? 'Tükendi' : 'Out') : `${selectedVariant.stock_quantity} ${lang === 'tr' ? 'Stok' : 'Stk'}`}
                  </span>
                )}
                <span className="font-black text-indigo-700 text-xs">
                  {formatProductDetailPrice(
                    selectedVariant.price && Number(selectedVariant.price) > 0 ? Number(selectedVariant.price) : convertedPrice,
                    store?.currency || product?.currency || 'TRY',
                    sector,
                    store?.store_type
                  )}
                </span>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Compact Scrollable List View */
        <div className="max-h-48 overflow-y-auto space-y-1 pr-1">
          {productVariants.map((v: any, idx: number) => {
            const isSelected = selectedVariant?.name === v.name || (selectedVariant?.id && selectedVariant?.id === v.id);
            const vStock = v.stock_quantity !== undefined && v.stock_quantity !== null && v.stock_quantity !== "" ? Number(v.stock_quantity) : undefined;
            const isOutOfStock = vStock !== undefined && vStock <= 0;
            const vPrice = v.price && Number(v.price) > 0 ? Number(v.price) : convertedPrice;

            return (
              <button
                key={v.id || idx}
                type="button"
                disabled={isOutOfStock}
                onClick={() => {
                  setSelectedVariant(v);
                  if (v.image_url && productImages.length > 0) {
                    const imgIdx = productImages.findIndex((img) => img === v.image_url);
                    if (imgIdx !== -1) setActiveImageIdx(imgIdx);
                  }
                }}
                className={`w-full px-2.5 py-1.5 rounded-lg border text-left transition-all flex items-center justify-between gap-2 cursor-pointer ${
                  isOutOfStock
                    ? "bg-slate-50 text-slate-400 border-slate-200 opacity-60 cursor-not-allowed"
                    : isSelected
                    ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs"
                    : "bg-white text-slate-800 border-slate-200 hover:border-indigo-300 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {v.image_url ? (
                    <img src={v.image_url} alt="" className="w-5 h-5 rounded object-cover shrink-0 border border-black/10" />
                  ) : v.color_code ? (
                    <span className="w-3 h-3 rounded-full border border-black/10 shrink-0" style={{ backgroundColor: v.color_code }} />
                  ) : null}
                  <span className="font-bold text-xs truncate">{v.name}</span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {vStock !== undefined && (
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      isOutOfStock
                        ? "bg-rose-100 text-rose-700"
                        : isSelected
                        ? "bg-white/20 text-white"
                        : "bg-emerald-100 text-emerald-800"
                    }`}>
                      {isOutOfStock ? (lang === "tr" ? "Tükendi" : "Out") : `${vStock} ${lang === "tr" ? "stok" : "stk"}`}
                    </span>
                  )}
                  <span className={`text-xs font-extrabold ${isSelected ? "text-white" : "text-slate-900"}`}>
                    {formatProductDetailPrice(vPrice, store?.currency || product?.currency || 'TRY', sector, store?.store_type)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
