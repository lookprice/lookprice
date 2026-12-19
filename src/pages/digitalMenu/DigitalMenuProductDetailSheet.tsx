import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  X,
  Plus,
  Minus,
  Flame,
  Clock,
  Utensils,
  Zap,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  ShoppingBag,
} from "lucide-react";
import { translateText } from "../../utils/translator";
import { parseAndFormatAllergens } from "../../utils/allergenHelpers";
import {
  DigitalMenuLang,
  TranslateFn,
  getProductImage,
  getRecipeItems,
  parseProductVariants,
} from "./digitalMenuHelpers";

interface DigitalMenuProductDetailSheetProps {
  product: any | null;
  onClose: () => void;
  onAddToCart: (product: any, selectedVariant?: any, quantity?: number, note?: string) => void;
  storeLogoUrl?: string;
  storeName?: string;
  lang: DigitalMenuLang;
  t: TranslateFn;
  theme: string;
}

const BADGE_LABEL_MAP: Record<string, { tr: string; en: string; el: string }> = {
  bestseller: { tr: "Çok Satan", en: "Bestseller", el: "Δημοφιλές" },
  weekly_pick: { tr: "Haftanın Ürünü", en: "Weekly Pick", el: "Επιλογή Εβδομάδας" },
  featured_week: { tr: "Haftanın Ürünü", en: "Weekly Pick", el: "Επιλογή Εβδομάδας" },
  deals: { tr: "Fırsat", en: "Deal", el: "Προσφορά" },
  premium: { tr: "Premium", en: "Premium", el: "Premium" },
  editor_choice: { tr: "Şefin Seçimi", en: "Chef's Choice", el: "Επιλογή Σεφ" },
  new: { tr: "Yeni", en: "New", el: "Νέο" },
  limited: { tr: "Sınırlı", en: "Limited", el: "Περιορισμένο" },
};

function extractGalleryImages(product: any): string[] {
  const valid = (u: any): u is string =>
    typeof u === "string" && u.trim() !== "" && !u.includes("undefined") && !u.includes("null");
  const list: string[] = [];
  const main = getProductImage(product);
  if (valid(main)) list.push(main.trim());

  let rawImgs: any[] = [];
  if (Array.isArray(product?.images)) {
    rawImgs = product.images;
  } else if (typeof product?.images === "string" && product.images.trim()) {
    try {
      const parsed = JSON.parse(product.images);
      if (Array.isArray(parsed)) rawImgs = parsed;
    } catch {
      rawImgs = [];
    }
  }
  rawImgs.forEach((u) => {
    if (valid(u) && !list.includes(u.trim())) list.push(u.trim());
  });
  return list;
}

function extractLabels(product: any): string[] {
  let raw = product?.labels;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        raw = Array.isArray(parsed) ? parsed : [];
      } catch {
        raw = trimmed.split(",");
      }
    } else {
      raw = trimmed.split(",");
    }
  }
  if (!Array.isArray(raw)) return [];
  return raw.map((s) => String(s || "").trim()).filter(Boolean);
}

export const DigitalMenuProductDetailSheet: React.FC<DigitalMenuProductDetailSheetProps> = ({
  product,
  onClose,
  onAddToCart,
  storeLogoUrl,
  storeName,
  lang,
  t,
  theme,
}) => {
  const [imgIdx, setImgIdx] = useState(0);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const [logoFailed, setLogoFailed] = useState(false);

  const isDark = theme === "dark_bistro";
  const isAmber = theme === "warm_amber";
  const isEmerald = theme === "fresh_emerald";

  useEffect(() => {
    setImgIdx(0);
    setSelectedVariantIdx(0);
    setQty(1);
    setNote("");
    setLogoFailed(false);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [product, onClose]);

  const gallery = useMemo(() => (product ? extractGalleryImages(product) : []), [product]);
  const { vars, hasVars } = useMemo(
    () => (product ? parseProductVariants(product) : { vars: [], hasVars: false }),
    [product]
  );
  const recipeList = useMemo(() => (product ? getRecipeItems(product) : []), [product]);
  const allergens = useMemo(
    () => (product ? parseAndFormatAllergens(product.allergens, lang) : []),
    [product, lang]
  );
  const labels = useMemo(() => (product ? extractLabels(product) : []), [product]);

  if (!product) return null;

  const sectorData =
    product.sector_data && typeof product.sector_data === "object"
      ? product.sector_data
      : (() => {
          if (typeof product.sector_data === "string") {
            try {
              return JSON.parse(product.sector_data);
            } catch {
              return {};
            }
          }
          return {};
        })();

  const calories = Number(product.calories || 0);
  const prepTimeMin = Number(product.prep_time_min || 0);
  const portionSize = String(product.portion_size || "").trim();
  const protein = product.protein ?? sectorData?.protein ?? "";
  const carbs = product.carbs ?? sectorData?.carbs ?? "";
  const fat = product.fat ?? sectorData?.fat ?? "";
  const sugar = product.sugar ?? sectorData?.sugar ?? "";
  const fiber = product.fiber ?? sectorData?.fiber ?? "";
  const allergenWarning = String(product.allergen_warning || sectorData?.allergen_warning || "").trim();

  const nutritionItems = [
    calories > 0 ? { label: t("Kalori", "Calories", "Θερμίδες"), value: `${calories} kcal` } : null,
    protein !== "" && protein !== null && Number(protein) > 0
      ? { label: t("Protein", "Protein", "Πρωτεΐνη"), value: `${protein} g` }
      : null,
    carbs !== "" && carbs !== null && Number(carbs) > 0
      ? { label: t("Karbonhidrat", "Carbs", "Υδατ."), value: `${carbs} g` }
      : null,
    fat !== "" && fat !== null && Number(fat) > 0
      ? { label: t("Yağ", "Fat", "Λίπη"), value: `${fat} g` }
      : null,
    sugar !== "" && sugar !== null && Number(sugar) > 0
      ? { label: t("Şeker", "Sugar", "Ζάχαρη"), value: `${sugar} g` }
      : null,
    fiber !== "" && fiber !== null && Number(fiber) > 0
      ? { label: t("Lif", "Fiber", "Φυτ. Ίνες"), value: `${fiber} g` }
      : null,
  ].filter(Boolean) as { label: string; value: string }[];

  const activeVariant = hasVars && vars.length > 0 ? vars[selectedVariantIdx] || vars[0] : null;
  const unitPrice =
    activeVariant && activeVariant.price && parseFloat(activeVariant.price) > 0
      ? parseFloat(activeVariant.price)
      : parseFloat(product.price || 0);
  const totalPrice = isNaN(unitPrice) ? 0 : unitPrice * qty;

  const sheetBg = isDark
    ? "bg-slate-900 text-slate-100 border-slate-800"
    : isAmber
      ? "bg-stone-50 text-stone-900 border-amber-200"
      : "bg-white text-slate-900 border-slate-200";

  const mutedText = isDark ? "text-slate-400" : isAmber ? "text-stone-600" : "text-slate-500";
  const subtleSurface = isDark
    ? "bg-slate-800/80 border-slate-700/80"
    : isAmber
      ? "bg-white border-amber-200/80"
      : "bg-slate-50 border-slate-200/80";

  const ctaBg = isAmber
    ? "bg-amber-600 hover:bg-amber-700 text-white"
    : isEmerald
      ? "bg-emerald-600 hover:bg-emerald-700 text-white"
      : isDark
        ? "bg-amber-500 hover:bg-amber-400 text-slate-950"
        : "bg-slate-900 hover:bg-slate-800 text-white";

  const priceAccent = isDark
    ? "text-amber-400"
    : isAmber
      ? "text-amber-700"
      : isEmerald
        ? "text-emerald-700"
        : "text-indigo-600";

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4" role="dialog" aria-modal="true">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
        />

        <motion.div
          initial={{ y: "100%", opacity: 0.9 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "100%", opacity: 0.9 }}
          transition={{ type: "spring", damping: 32, stiffness: 330 }}
          className={`relative z-10 w-full max-w-lg max-h-[92vh] rounded-t-3xl md:rounded-3xl border shadow-2xl flex flex-col overflow-hidden ${sheetBg}`}
        >
          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            aria-label={t("Kapat", "Close", "Κλείσιμο")}
            className="absolute top-3.5 right-3.5 z-30 h-9 w-9 rounded-full bg-black/55 hover:bg-black/75 text-white flex items-center justify-center backdrop-blur-xs transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto">
            {/* Hero Image / Gallery */}
            <div className={`relative w-full h-56 sm:h-64 overflow-hidden ${isDark ? "bg-slate-800" : "bg-slate-100"}`}>
              {gallery.length > 0 ? (
                <>
                  <img
                    src={gallery[imgIdx]}
                    alt={translateText(product.name, lang)}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  {gallery.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => setImgIdx((prev) => (prev - 1 + gallery.length) % gallery.length)}
                        className="absolute left-3 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-black/50 hover:bg-black/70 text-white flex items-center justify-center cursor-pointer"
                        aria-label={t("Önceki", "Previous", "Προηγούμενο")}
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setImgIdx((prev) => (prev + 1) % gallery.length)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-black/50 hover:bg-black/70 text-white flex items-center justify-center cursor-pointer"
                        aria-label={t("Sonraki", "Next", "Επόμενο")}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
                        {gallery.map((_, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setImgIdx(i)}
                            className={`h-1.5 rounded-full transition-all cursor-pointer ${
                              i === imgIdx ? "w-5 bg-white" : "w-1.5 bg-white/60"
                            }`}
                          />
                        ))}
                      </div>
                    </>
                  )}
                </>
              ) : (
                <div className="w-full h-full flex items-center justify-center p-6">
                  {storeLogoUrl && !logoFailed ? (
                    <img
                      src={storeLogoUrl}
                      alt={storeName || product.name}
                      referrerPolicy="no-referrer"
                      onError={() => setLogoFailed(true)}
                      className="max-h-24 max-w-[60%] object-contain opacity-85"
                    />
                  ) : (
                    <Utensils className={`w-12 h-12 opacity-25 ${mutedText}`} />
                  )}
                </div>
              )}
            </div>

            {/* Body */}
            <div className="p-5 space-y-4">
              {/* Breadcrumb + Labels */}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]">
                {product.category && (
                  <span className={mutedText}>
                    {translateText(product.category, lang)}
                    {product.sub_category ? ` / ${translateText(product.sub_category, lang)}` : ""}
                  </span>
                )}
                {product.is_bestseller && (
                  <span className="inline-flex items-center gap-1 font-semibold text-orange-500">
                    <Flame className="w-3 h-3" />
                    {t("Çok Satan", "Bestseller", "Δημοφιλές")}
                  </span>
                )}
                {labels
                  .filter((l) => l.toLowerCase() !== "bestseller")
                  .map((l) => {
                    const mapped = BADGE_LABEL_MAP[l.toLowerCase()];
                    const text = mapped ? mapped[lang] : l;
                    return (
                      <span
                        key={l}
                        className={`px-2 py-0.5 rounded-md border text-[10.5px] font-medium ${subtleSurface}`}
                      >
                        {text}
                      </span>
                    );
                  })}
              </div>

              {/* Title + Price */}
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-xl font-semibold tracking-tight leading-snug">
                  {translateText(product.name, lang)}
                </h2>
                <p className={`text-lg font-bold tabular-nums shrink-0 ${priceAccent}`}>
                  {unitPrice.toLocaleString("tr-TR", { maximumFractionDigits: 2 })} ₺
                </p>
              </div>

              {/* Description */}
              {product.description && (
                <p className={`text-[13.5px] leading-relaxed ${isDark ? "text-slate-300" : "text-slate-600"}`}>
                  {translateText(product.description, lang)}
                </p>
              )}

              {/* Quick Meta Strip (unboxed with ·) */}
              {(portionSize || prepTimeMin > 0 || calories > 0) && (
                <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] font-medium ${mutedText}`}>
                  {calories > 0 && (
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Zap className="w-3.5 h-3.5 text-amber-500" />
                      {calories} kcal
                    </span>
                  )}
                  {portionSize && (
                    <span className="inline-flex items-center gap-1">
                      <Utensils className="w-3.5 h-3.5 opacity-75" />
                      {portionSize}
                    </span>
                  )}
                  {prepTimeMin > 0 && (
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="w-3.5 h-3.5 opacity-75" />
                      ~{prepTimeMin} {t("dk", "min", "λεπτά")}
                    </span>
                  )}
                </div>
              )}

              {/* Besin Değerleri Grid */}
              {nutritionItems.length > 0 && (
                <div className={`p-3.5 rounded-2xl border space-y-2.5 ${subtleSurface}`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-[10.5px] font-semibold uppercase tracking-[0.14em] ${mutedText}`}>
                      {t("Besin Değerleri", "Nutrition Facts", "Διατροφικές Πληροφορίες")}
                    </span>
                    {portionSize && (
                      <span className={`text-[10.5px] ${mutedText}`}>/ {portionSize}</span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {nutritionItems.map((item) => (
                      <div key={item.label} className="text-center">
                        <p className="text-[13.5px] font-semibold tabular-nums">{item.value}</p>
                        <p className={`text-[10px] leading-tight mt-0.5 ${mutedText}`}>{item.label}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Allergens & Dietary */}
              {(allergens.length > 0 || allergenWarning) && (
                <div className="space-y-2">
                  <p className={`text-[10.5px] font-semibold uppercase tracking-[0.14em] ${mutedText}`}>
                    {t("Alerjen & Diyet", "Allergens & Dietary", "Αλλεργιογόνα & Διατροφή")}
                  </p>
                  {allergens.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {allergens.map((alg) => (
                        <span
                          key={alg.id + alg.label}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11.5px] font-medium ${subtleSurface}`}
                        >
                          <span>{alg.icon}</span>
                          <span>{alg.label}</span>
                        </span>
                      ))}
                    </div>
                  )}
                  {allergenWarning && (
                    <div
                      className={`p-2.5 rounded-xl border text-[12px] flex items-start gap-2 ${
                        isDark
                          ? "bg-amber-500/10 border-amber-500/30 text-amber-200"
                          : "bg-amber-50 border-amber-200 text-amber-900"
                      }`}
                    >
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                      <span>{allergenWarning}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Recipe / Ingredients (BOM) */}
              {recipeList.length > 0 && (
                <div className="space-y-2">
                  <p className={`text-[10.5px] font-semibold uppercase tracking-[0.14em] flex items-center gap-1.5 ${mutedText}`}>
                    <FlaskConical className="w-3.5 h-3.5" />
                    {t("İçindekiler", "Ingredients", "Συστατικά")}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {recipeList.map((item: any, idx: number) => (
                      <span
                        key={idx}
                        className={`px-2.5 py-1 rounded-lg border text-[11.5px] ${subtleSurface}`}
                      >
                        {item.ingredient_name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Variant Selector */}
              {hasVars && vars.length > 0 && (
                <div className="space-y-2">
                  <p className={`text-[10.5px] font-semibold uppercase tracking-[0.14em] ${mutedText}`}>
                    {t("Seçenek / Porsiyon", "Option / Size", "Επιλογή / Μέγεθος")}
                  </p>
                  <div className="grid grid-cols-1 gap-1.5">
                    {vars.map((v: any, idx: number) => {
                      const isSel = idx === selectedVariantIdx;
                      const vPrice = v.price && parseFloat(v.price) > 0 ? parseFloat(v.price) : unitPrice;
                      return (
                        <button
                          key={v.name || idx}
                          type="button"
                          onClick={() => setSelectedVariantIdx(idx)}
                          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-[13px] font-medium transition-all cursor-pointer min-h-[44px] ${
                            isSel
                              ? isDark
                                ? "bg-amber-500/15 border-amber-400 text-amber-200"
                                : isAmber
                                  ? "bg-amber-50 border-amber-500 text-amber-900"
                                  : isEmerald
                                    ? "bg-emerald-50 border-emerald-500 text-emerald-900"
                                    : "bg-indigo-50 border-indigo-500 text-indigo-900"
                              : subtleSurface
                          }`}
                        >
                          <span>{v.name}</span>
                          <span className="font-semibold tabular-nums">
                            {vPrice.toLocaleString("tr-TR", { maximumFractionDigits: 2 })} ₺
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Kitchen Note */}
              <div className="space-y-1.5">
                <label
                  htmlFor="detail-kitchen-note"
                  className={`block text-[10.5px] font-semibold uppercase tracking-[0.14em] ${mutedText}`}
                >
                  {t("Mutfak Notu (İsteğe bağlı)", "Kitchen Note (Optional)", "Σημείωση (Προαιρετικό)")}
                </label>
                <input
                  id="detail-kitchen-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={t(
                    "Örn: Soğansız, az acılı, sos ayrı...",
                    "e.g. No onions, less spicy, sauce on side...",
                    "π.χ. Χωρίς κρεμμύδι, λιγότερο καυτερό..."
                  )}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-[13px] outline-none transition-colors ${
                    isDark
                      ? "bg-slate-800 border-slate-700 text-slate-100 placeholder-slate-500 focus:border-amber-400"
                      : "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:bg-white"
                  }`}
                />
              </div>
            </div>
          </div>

          {/* Sticky Bottom Add-to-Cart Bar */}
          <div
            className={`px-4 py-3 border-t flex items-center gap-3 shrink-0 ${
              isDark ? "bg-slate-900 border-slate-800" : isAmber ? "bg-stone-50 border-amber-200" : "bg-white border-slate-200"
            }`}
          >
            <div className={`flex items-center rounded-xl border overflow-hidden shrink-0 ${subtleSurface}`}>
              <button
                type="button"
                onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                className="h-11 w-10 flex items-center justify-center hover:bg-black/5 transition-colors cursor-pointer"
                aria-label={t("Azalt", "Decrease", "Μείωση")}
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-7 text-center text-sm font-semibold tabular-nums">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((prev) => prev + 1)}
                className="h-11 w-10 flex items-center justify-center hover:bg-black/5 transition-colors cursor-pointer"
                aria-label={t("Artır", "Increase", "Αύξηση")}
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onAddToCart(product, activeVariant || undefined, qty, note.trim());
                onClose();
              }}
              className={`flex-1 h-11 rounded-xl font-semibold text-[13.5px] flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer active:scale-[0.99] ${ctaBg}`}
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span>{t("Sepete Ekle", "Add to Cart", "Προσθήκη")}</span>
              <span className="opacity-85 tabular-nums">
                · {totalPrice.toLocaleString("tr-TR", { maximumFractionDigits: 2 })} ₺
              </span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
