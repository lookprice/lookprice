import React from "react";
import { ChevronDown, SlidersHorizontal, Loader2, Zap } from "lucide-react";
import {
  autoHydrateTargetAttributes,
  getCanonicalKey,
  unwrapMarketplaceAttrValue,
} from "@/services/crossMarketplaceAttributeMapper";
import { resolveDynamicAttrValue } from "./marketplaceFieldHelpers";

export interface HepsiburadaCategoryAttributesGridProps {
  isTr: boolean;
  product: any;
  categoryAttributes: any[];
  marketAttributes: Record<string, any>;
  loadingAttributes: boolean;
  showAttributesEditor: boolean;
  setShowAttributesEditor: (val: boolean) => void;
  findStoreCategoryAttrConfig: (attr: any) => any;
  onAttributeChange: (attrId: string, value: string) => void;
}

const KNOWN_TECH_BRANDS = [
  "Kingston", "SanDisk", "Samsung", "Toshiba", "Kioxia", "Philips", "Hikvision", "Lexar",
  "Sony", "Adata", "Western Digital", "WD", "Seagate", "Apple", "Xiaomi", "Logitech",
  "HP", "Lenovo", "Asus", "Dell", "TP-Link", "Baseus", "Anker", "Ugreen", "Digitus",
  "Targus", "Bory", "SBS",
];

export const HepsiburadaCategoryAttributesGrid: React.FC<HepsiburadaCategoryAttributesGridProps> = ({
  isTr,
  product,
  categoryAttributes,
  marketAttributes,
  loadingAttributes,
  showAttributesEditor,
  setShowAttributesEditor,
  findStoreCategoryAttrConfig,
  onAttributeChange,
}) => {
  const { hydratedAttributes, autoFilledFields } = autoHydrateTargetAttributes(
    "hepsiburada",
    categoryAttributes,
    marketAttributes || {},
    product
  );

  return (
    <div className="pt-2 border-t border-orange-200/60">
      <button
        type="button"
        onClick={() => setShowAttributesEditor(!showAttributesEditor)}
        className="w-full flex items-center justify-between text-xs font-bold text-orange-950 dark:text-orange-200 hover:text-orange-700 cursor-pointer py-1"
      >
        <div className="flex items-center space-x-1.5">
          <SlidersHorizontal className="h-3.5 w-3.5 text-orange-600" />
          <span>
            {isTr ? "Kategori Zorunlu Alanları & Nitelikler" : "Category Required Attributes"}
          </span>
          <span className="text-[10px] font-mono px-1.5 py-0.2 bg-orange-100 dark:bg-orange-900/50 text-orange-800 dark:text-orange-200 rounded-md flex items-center gap-1">
            {loadingAttributes ? <Loader2 className="h-3 w-3 animate-spin text-orange-600" /> : categoryAttributes.length}
          </span>
        </div>
        <ChevronDown className={`h-4 w-4 transition-transform ${showAttributesEditor ? "rotate-180" : ""}`} />
      </button>

      {showAttributesEditor && (
        <div className="mt-2 p-3 bg-white dark:bg-slate-900 rounded-xl border border-orange-200 dark:border-orange-800 space-y-2.5">
          <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
            {isTr
              ? "Kırmızı yıldızlı (*) alanlar Hepsiburada kataloğunda zorunludur ve aktarımda otomatik pakete dahil edilir."
              : "Fields marked with (*) are required by Hepsiburada."}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {categoryAttributes.map((attr) => {
              const storeAttrCfg = findStoreCategoryAttrConfig(attr);
              const inheritedStoreRaw =
                typeof storeAttrCfg === "object" && storeAttrCfg !== null
                  ? storeAttrCfg.value
                  : storeAttrCfg;

              // Locate explicit product-level override by exact ID or canonical sibling
              const attrsMap = marketAttributes || {};
              let rawCurrentVal: any = attrsMap[attr.id];
              if (rawCurrentVal === undefined) {
                const targetCanon = getCanonicalKey(attr.id);
                const matchKey = Object.keys(attrsMap).find(
                  (k) => k.toLowerCase() === String(attr.id).toLowerCase() || (targetCanon && getCanonicalKey(k) === targetCanon)
                );
                if (matchKey !== undefined) rawCurrentVal = attrsMap[matchKey];
              }

              const isExplicitClear = rawCurrentVal === "";
              const currentProductVal = isExplicitClear ? "" : unwrapMarketplaceAttrValue(rawCurrentVal);
              const autoSource = !isExplicitClear && !currentProductVal ? autoFilledFields[attr.id] : undefined;

              let effectiveVal = "";
              if (isExplicitClear) {
                effectiveVal = "";
              } else if (currentProductVal !== "") {
                if (attr.values && attr.values.length > 0) {
                  const matchedOpt = attr.values.find(
                    (v: string) => String(v).toLowerCase() === currentProductVal.toLowerCase()
                  );
                  effectiveVal = matchedOpt !== undefined ? matchedOpt : currentProductVal;
                } else {
                  effectiveVal = currentProductVal;
                }
              } else {
                effectiveVal = hydratedAttributes[attr.id] || "";
                if (!effectiveVal && inheritedStoreRaw) {
                  effectiveVal = resolveDynamicAttrValue(inheritedStoreRaw, product);
                }
              }

              const prodName = String(product?.name || "").trim();

              // Brand fallback only when not explicitly cleared
              const isBrandAttr = attr.id.toLowerCase() === "marka" || attr.id.toLowerCase().includes("brand");
              if (!isExplicitClear && !effectiveVal && isBrandAttr) {
                effectiveVal = product?.brand || product?.brand_name || "";
                if (!effectiveVal && prodName) {
                  const foundBrand = KNOWN_TECH_BRANDS.find((b) => new RegExp(`\\b${b}\\b`, "i").test(prodName));
                  if (foundBrand) {
                    effectiveVal = foundBrand;
                  } else {
                    const firstWord = prodName.split(" ")[0];
                    if (firstWord && firstWord.length > 2) effectiveVal = firstWord;
                  }
                }
              }

              if (!isExplicitClear && !effectiveVal && attr.defaultValue) {
                effectiveVal = resolveDynamicAttrValue(attr.defaultValue, product);
              }

              const hasSelectOptions = Array.isArray(attr.values) && attr.values.length > 0;
              const optionValues: string[] = hasSelectOptions ? [...attr.values] : [];
              if (hasSelectOptions && effectiveVal && !optionValues.some((v) => String(v) === String(effectiveVal))) {
                optionValues.unshift(String(effectiveVal));
              }

              return (
                <div key={attr.id} className="space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1 flex-wrap">
                      <span>{attr.name}</span>
                      {autoSource && (
                        <span className="inline-flex items-center gap-0.5 text-[9px] text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 px-1 py-0.2 rounded border border-emerald-200 dark:border-emerald-800 font-semibold">
                          <Zap className="h-2.5 w-2.5 text-emerald-600" />
                          <span>{autoSource}</span>
                        </span>
                      )}
                      {isBrandAttr && product?.brand && !autoSource && (
                        <span className="text-[9px] text-indigo-600 bg-indigo-50 px-1 rounded font-normal">
                          ({isTr ? "Üründen" : "From Prod"})
                        </span>
                      )}
                    </span>
                    {attr.mandatory && <span className="text-rose-600 font-black">*</span>}
                  </div>

                  {hasSelectOptions ? (
                    <select
                      value={effectiveVal}
                      onChange={(e) => onAttributeChange(attr.id, e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-800 dark:text-slate-100 focus:bg-white outline-none"
                    >
                      <option value="">{isTr ? "-- Seçin --" : "-- Select --"}</option>
                      {optionValues.map((v) => (
                        <option key={v} value={v}>{v}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={attr.type === "number" ? "number" : "text"}
                      placeholder={attr.defaultValue || attr.placeholder || (isTr ? "Değer girin..." : "Enter value...")}
                      value={effectiveVal}
                      onChange={(e) => onAttributeChange(attr.id, e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-800 dark:text-slate-100 focus:bg-white outline-none"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
