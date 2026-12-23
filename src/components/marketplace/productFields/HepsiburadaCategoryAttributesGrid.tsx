import React, { useState } from "react";
import { ChevronDown, SlidersHorizontal, Loader2, Zap } from "lucide-react";
import {
  autoHydrateTargetAttributes,
  getCanonicalKey,
  resolveAttributeCanonicalKey,
  unwrapMarketplaceAttrValue,
} from "@/services/crossMarketplaceAttributeMapper";
import { resolveDynamicAttrValue } from "./marketplaceFieldHelpers";
import {
  CHANNEL_META,
  CoreMarketplaceKey,
  normalizeAttributeOptionValues,
  normalizeAttributeScalar,
} from "./marketplaceChannelStatus";

export interface HepsiburadaCategoryAttributesGridProps {
  isTr: boolean;
  product: any;
  categoryAttributes: any[];
  marketAttributes: Record<string, any>;
  loadingAttributes: boolean;
  showAttributesEditor: boolean;
  setShowAttributesEditor: (val: boolean) => void;
  findStoreCategoryAttrConfig: (attr: any) => any;
  onAttributeChange: (attrId: string, value: string, aliasIds?: string[]) => void;
  isUnifiedHub?: boolean;
  connectedKeys?: CoreMarketplaceKey[];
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
  isUnifiedHub = false,
  connectedKeys = [],
}) => {
  const [filterMode, setFilterMode] = useState<"all" | "required" | "missing">("all");

  const { hydratedAttributes, autoFilledFields } = autoHydrateTargetAttributes(
    "hepsiburada",
    categoryAttributes,
    marketAttributes || {},
    product
  );

  const resolveAttrState = (attr: any) => {
    const storeAttrCfg = findStoreCategoryAttrConfig(attr);
    const inheritedStoreRaw =
      typeof storeAttrCfg === "object" && storeAttrCfg !== null
        ? storeAttrCfg.value
        : storeAttrCfg;

    const attrsMap = marketAttributes || {};
    let rawCurrentVal: any = attrsMap[attr.id];
    if (rawCurrentVal === undefined && Array.isArray(attr.aliasIds)) {
      for (const aliasId of attr.aliasIds) {
        if (attrsMap[aliasId] !== undefined) {
          rawCurrentVal = attrsMap[aliasId];
          break;
        }
      }
    }
    if (rawCurrentVal === undefined) {
      const targetCanon = resolveAttributeCanonicalKey(attr.id, attr.name);
      const nameCanon = getCanonicalKey(attr.name || attr.id || "");
      const matchKey = Object.keys(attrsMap).find((k) => {
        if (k.toLowerCase() === String(attr.id).toLowerCase()) return true;
        if (attr.name && k.toLowerCase() === String(attr.name).toLowerCase()) return true;
        const kc = resolveAttributeCanonicalKey(k);
        return Boolean((targetCanon && kc === targetCanon) || (nameCanon && kc === nameCanon));
      });
      if (matchKey !== undefined) rawCurrentVal = attrsMap[matchKey];
    }

    const isExplicitClear = rawCurrentVal === "";
    const currentProductVal = isExplicitClear ? "" : unwrapMarketplaceAttrValue(rawCurrentVal);
    const autoSource = !isExplicitClear && !currentProductVal ? autoFilledFields[attr.id] : undefined;

    const normalizedOpts = normalizeAttributeOptionValues(attr.values ?? attr.attributeValues);
    let effectiveVal = "";
    if (isExplicitClear) {
      effectiveVal = "";
    } else if (currentProductVal !== "") {
      if (normalizedOpts.length > 0) {
        const matchedOpt = normalizedOpts.find(
          (v) => v.toLowerCase() === currentProductVal.toLowerCase()
        );
        effectiveVal = matchedOpt !== undefined ? matchedOpt : currentProductVal;
      } else {
        effectiveVal = currentProductVal;
      }
    } else {
      effectiveVal = normalizeAttributeScalar(hydratedAttributes[attr.id]);
      if (!effectiveVal && inheritedStoreRaw) {
        effectiveVal = resolveDynamicAttrValue(inheritedStoreRaw, product);
      }
    }

    const prodName = String(product?.name || "").trim();
    const isBrandAttr =
      String(attr.id || "").toLowerCase() === "marka" ||
      String(attr.id || "").toLowerCase().includes("brand");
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

    return {
      effectiveVal,
      autoSource,
      isBrandAttr,
      isMissing: Boolean(attr.mandatory && !String(effectiveVal || "").trim()),
    };
  };

  const enrichedAttrs = categoryAttributes.map((attr) => ({
    attr,
    state: resolveAttrState(attr),
  }));

  const totalMandatory = enrichedAttrs.filter((x) => Boolean(x.attr.mandatory)).length;
  const missingMandatory = enrichedAttrs.filter((x) => x.state.isMissing).length;
  const readyMandatory = Math.max(0, totalMandatory - missingMandatory);

  const visibleAttrs = enrichedAttrs.filter((item) => {
    if (filterMode === "required") return Boolean(item.attr.mandatory);
    if (filterMode === "missing") return item.state.isMissing;
    return true;
  });

  return (
    <div className={isUnifiedHub ? "" : "pt-2 border-t border-orange-200/60"}>
      <button
        type="button"
        onClick={() => setShowAttributesEditor(!showAttributesEditor)}
        className="w-full flex items-center justify-between gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100 hover:text-indigo-700 dark:hover:text-indigo-300 cursor-pointer py-1"
      >
        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
          <SlidersHorizontal className="h-3.5 w-3.5 text-orange-600 shrink-0" />
          <span className="truncate">
            {isUnifiedHub
              ? isTr
                ? "Merkezi Zorunlu Özellik Havuzu"
                : "Central Attribute Pool"
              : isTr
              ? "Kategori Zorunlu Alanları & Nitelikler"
              : "Category Required Attributes"}
          </span>
          <span className="text-[10px] font-mono px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded flex items-center gap-1 shrink-0">
            {loadingAttributes ? (
              <Loader2 className="h-2.5 w-2.5 animate-spin text-orange-600" />
            ) : (
              `${readyMandatory}/${totalMandatory}`
            )}
          </span>
          {missingMandatory > 0 && (
            <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800 shrink-0">
              {isTr ? `${missingMandatory} eksik` : `${missingMandatory} missing`}
            </span>
          )}
        </div>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 transition-transform ${showAttributesEditor ? "rotate-180" : ""}`}
        />
      </button>

      {showAttributesEditor && (
        <div className="mt-1.5 p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2">
          {/* Compact Hub Description & Filter Pills */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
            <p className="text-[10px] text-slate-600 dark:text-slate-400 leading-snug">
              {isUnifiedHub
                ? isTr
                  ? "Hepsiburada merkez alınarak girilen her değer tüm bağlı e-marketlere otomatik dağıtılır."
                  : "Values entered here (HB-centered) sync automatically to all connected marketplaces."
                : isTr
                ? "Kırmızı yıldızlı (*) alanlar Hepsiburada kataloğunda zorunludur."
                : "Fields marked with (*) are required by Hepsiburada."}
            </p>
            <div className="flex items-center gap-1 shrink-0">
              {(["all", "required", "missing"] as const).map((mode) => {
                const label =
                  mode === "all"
                    ? isTr ? `Tümü (${enrichedAttrs.length})` : `All (${enrichedAttrs.length})`
                    : mode === "required"
                    ? isTr ? `Zorunlu (${totalMandatory})` : `Req (${totalMandatory})`
                    : isTr ? `Eksik (${missingMandatory})` : `Miss (${missingMandatory})`;
                const active = filterMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setFilterMode(mode)}
                    className={`px-2 py-0.5 rounded text-[9px] font-semibold cursor-pointer border transition-colors ${
                      active
                        ? "bg-slate-900 text-white border-slate-900 dark:bg-indigo-600 dark:border-indigo-600"
                        : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {visibleAttrs.length === 0 ? (
            <div className="py-3 text-center text-[11px] text-slate-500 dark:text-slate-400">
              {filterMode === "missing"
                ? isTr
                  ? "Tüm zorunlu alanlar tamamlanmış!"
                  : "All required attributes are filled!"
                : isTr
                ? "Bu filtreye uygun özellik bulunamadı."
                : "No attributes match this filter."}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {visibleAttrs.map(({ attr, state }) => {
                const { effectiveVal, autoSource, isBrandAttr, isMissing } = state;
                const optionValues = normalizeAttributeOptionValues(attr.values ?? attr.attributeValues);
                const hasSelectOptions = optionValues.length > 0;
                const safeEffectiveVal = normalizeAttributeScalar(effectiveVal);
                if (
                  hasSelectOptions &&
                  safeEffectiveVal &&
                  !optionValues.some((v) => v === safeEffectiveVal)
                ) {
                  optionValues.unshift(safeEffectiveVal);
                }
                const safeAttrId = normalizeAttributeScalar(attr.id) || String(attr.id);
                const safeAttrName = normalizeAttributeScalar(attr.name) || safeAttrId;
                const safeAutoSource = normalizeAttributeScalar(autoSource);

                const reqBy: CoreMarketplaceKey[] = Array.isArray(attr.requiredBy)
                  ? attr.requiredBy
                  : attr.mandatory
                  ? ["hepsiburada"]
                  : [];
                const usedBy: CoreMarketplaceKey[] = Array.isArray(attr.usedBy)
                  ? attr.usedBy
                  : [];
                const badgeKeys = Array.from(
                  new Set([...reqBy, ...usedBy].filter((k) => connectedKeys.length === 0 || connectedKeys.includes(k)))
                );

                return (
                  <div key={safeAttrId} className="space-y-0.5 min-w-0">
                    <div className="flex items-start justify-between gap-1 text-[10px]">
                      <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1 flex-wrap leading-tight min-w-0">
                        <span className="truncate">{safeAttrName}</span>
                        {attr.mandatory && <span className="text-rose-600 font-black">*</span>}
                        {safeAutoSource && (
                          <span className="inline-flex items-center gap-0.5 text-[8px] text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-300 px-1 rounded border border-emerald-200 dark:border-emerald-800 font-semibold">
                            <Zap className="h-2 w-2 text-emerald-600" />
                            <span>{safeAutoSource}</span>
                          </span>
                        )}
                        {isBrandAttr && product?.brand && !autoSource && (
                          <span className="text-[8px] text-indigo-700 bg-indigo-50 dark:bg-indigo-950/40 dark:text-indigo-300 px-1 rounded font-medium">
                            {isTr ? "Stok" : "Card"}
                          </span>
                        )}
                      </span>
                      {isUnifiedHub && badgeKeys.length > 0 && (
                        <span className="flex items-center gap-0.5 shrink-0 flex-wrap justify-end">
                          {badgeKeys.map((mk) => {
                            const isReqOnChannel = reqBy.includes(mk);
                            const mMeta = CHANNEL_META[mk];
                            if (!mMeta) return null;
                            return (
                              <span
                                key={mk}
                                className={`px-1 rounded text-[7px] font-bold leading-tight ${
                                  isReqOnChannel
                                    ? mMeta.badgeClass
                                    : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700"
                                }`}
                                title={`${mMeta.name}${isReqOnChannel ? (isTr ? " (Zorunlu)" : " (Required)") : ""}`}
                              >
                                {mMeta.shortName}
                              </span>
                            );
                          })}
                        </span>
                      )}
                    </div>

                    {hasSelectOptions ? (
                      <select
                        value={safeEffectiveVal}
                        onChange={(e) =>
                          onAttributeChange(
                            safeAttrId,
                            e.target.value,
                            Array.isArray(attr.aliasIds) ? attr.aliasIds : undefined
                          )
                        }
                        className={`w-full px-2 py-1 rounded-md text-[11px] font-medium text-slate-900 dark:text-slate-100 outline-none border ${
                          isMissing
                            ? "bg-rose-50/60 dark:bg-rose-950/20 border-rose-300 dark:border-rose-700 focus:border-rose-500"
                            : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-900 focus:border-indigo-500"
                        }`}
                      >
                        <option value="">{isTr ? "-- Seçin --" : "-- Select --"}</option>
                        {optionValues.map((v) => (
                          <option key={v} value={v}>{v}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={attr.type === "number" ? "number" : "text"}
                        placeholder={
                          normalizeAttributeScalar(attr.defaultValue) ||
                          normalizeAttributeScalar(attr.placeholder) ||
                          (isTr ? "Değer girin..." : "Enter value...")
                        }
                        value={safeEffectiveVal}
                        onChange={(e) =>
                          onAttributeChange(
                            safeAttrId,
                            e.target.value,
                            Array.isArray(attr.aliasIds) ? attr.aliasIds : undefined
                          )
                        }
                        className={`w-full px-2 py-1 rounded-md text-[11px] font-medium text-slate-900 dark:text-slate-100 outline-none border ${
                          isMissing
                            ? "bg-rose-50/60 dark:bg-rose-950/20 border-rose-300 dark:border-rose-700 focus:border-rose-500"
                            : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-900 focus:border-indigo-500"
                        }`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
