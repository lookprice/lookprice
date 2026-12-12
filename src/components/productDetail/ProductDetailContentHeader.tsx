import React from "react";
import { ArrowDownUp, Feather, Building2, Quote, Award } from "lucide-react";
import { CURRENCY_SYMBOLS } from "../../services/currencyService";
import {
  isStoreCurrencyConverterEnabled,
  getStoreAllowedCurrencies,
  getLocalizedProductName,
  getLocalizedProductDescription,
  getLocalizedProductCategory,
} from "../../utils/storefrontTranslation";
import { sanitizeHtml } from "../../utils/sanitizeHtml";
import { Product, Store as StoreInfo } from "../../types";

interface ProductDetailContentHeaderProps {
  product: Product;
  store: StoreInfo | null;
  t: any;
  lang: string;
  primaryColor: string;
  isLuxury?: boolean;
  sector: string;
  isStoreBookstore: boolean;
  convertedPrice: number;
  displayCurrency: string;
  setDisplayCurrency: (curr: string) => void;
  formatConvertedPrice: (price: number, baseCurr: string, isPortfolio?: boolean) => string;
  isDescExpanded: boolean;
  setIsDescExpanded: (val: boolean) => void;
  onSelectAuthor?: (authorName: string) => void;
  onClose: () => void;
}

export const ProductDetailContentHeader: React.FC<ProductDetailContentHeaderProps> = ({
  product,
  store,
  t,
  lang,
  primaryColor,
  isLuxury,
  sector,
  isStoreBookstore,
  convertedPrice,
  displayCurrency,
  setDisplayCurrency,
  formatConvertedPrice,
  isDescExpanded,
  setIsDescExpanded,
  onSelectAuthor,
  onClose,
}) => {
  // Strict sectoral isolation: Books / Authors / Publishers ONLY exist if the store itself is a bookstore
  const authorName = isStoreBookstore ? (product.author || (product.sector_data as any)?.author || "").trim() : "";
  const publisherName = isStoreBookstore ? ((product.sector_data as any)?.publisher || (authorName ? product.brand : "") || "").trim() : "";
  const brandName = (product.brand || "")?.trim();

  const localizedDesc = getLocalizedProductDescription(product, lang);
  const rawDesc = (localizedDesc && !localizedDesc.startsWith("Şasi:")) ? localizedDesc : "";
  const rawSynopsis = ((product.sector_data as any)?.synopsis || (product as any).synopsis || "").trim();
  const effectiveDesc = rawDesc || rawSynopsis;

  const story = ((product as any).market_story || (product.sector_data as any)?.market_story || "").trim().toLowerCase();
  const tech = ((product as any).technical_description || (product.sector_data as any)?.technical_description || "").trim().toLowerCase();
  const descLower = effectiveDesc.trim().toLowerCase();
  const shouldShowDesc = Boolean(effectiveDesc) && descLower !== story && descLower !== tech && effectiveDesc.length > 5;
  const isLongDesc = effectiveDesc.length > 220;
  const displayText = !isLongDesc || isDescExpanded ? effectiveDesc : effectiveDesc.substring(0, 200) + "...";

  const quoteText = (
    (product.sector_data as any)?.featured_quote ||
    (product.sector_data as any)?.spot_quote ||
    (product.sector_data as any)?.quote ||
    (product as any).featured_quote ||
    (product as any).quote ||
    (product as any).spot ||
    ""
  )?.trim();

  const awardsText = (
    (product.sector_data as any)?.awards ||
    (product.sector_data as any)?.award ||
    (product as any).awards ||
    ""
  )?.trim();

  return (
    <>
      {/* Metadata Badges */}
      <div className="flex flex-wrap gap-1.5 items-center">
        {/* Category */}
        <span
          className="text-[9px] font-bold px-2 py-0.5 rounded-md whitespace-nowrap"
          style={{
            color: primaryColor,
            backgroundColor: `${primaryColor}12`,
          }}
        >
          {product.type === "real_estate" && lang === "tr"
            ? (product.category === "residence" ? "Konut" : product.category === "commercial" ? "Ticari" : product.category === "land" ? "Arsa" : (product.category || t.dashboard.uncategorized))
            : (getLocalizedProductCategory(product, lang) || t.dashboard.uncategorized)}
        </span>

        {/* Author Badge (ONLY for Bookstore) */}
        {isStoreBookstore && authorName && (
          onSelectAuthor ? (
            <button
              type="button"
              onClick={() => {
                onSelectAuthor(authorName);
                onClose();
              }}
              title={lang === "tr" ? `${authorName} kitaplarını ara` : `Search books by ${authorName}`}
              className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200/80 flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            >
              <Feather className="w-2.5 h-2.5 text-indigo-600 shrink-0" />
              <span className="text-indigo-600/90 font-medium">{lang === "tr" ? "Yazar:" : "Author:"}</span>
              <span className="font-bold underline decoration-indigo-300">{authorName}</span>
            </button>
          ) : (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-900 border border-indigo-200/80 flex items-center gap-1.5 shadow-2xs">
              <Feather className="w-2.5 h-2.5 text-indigo-600 shrink-0" />
              <span className="text-indigo-600/90 font-medium">{lang === "tr" ? "Yazar:" : "Author:"}</span>
              <span className="font-bold">{authorName}</span>
            </span>
          )
        )}

        {/* Publisher Badge (ONLY for Bookstore) */}
        {isStoreBookstore && publisherName && (
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 border border-slate-200/90 flex items-center gap-1.5 shadow-2xs">
            <Building2 className="w-2.5 h-2.5 text-slate-500 shrink-0" />
            <span className="text-slate-500 font-medium">{lang === "tr" ? "Yayınevi:" : "Publisher:"}</span>
            <span className="font-bold">{publisherName}</span>
          </span>
        )}

        {/* Standard Brand (for Retail / shopLP / Technology / General stores) */}
        {!isStoreBookstore && brandName && product.type !== "real_estate" && (
          <span className="text-[9px] font-semibold px-2 py-0.5 rounded-md border border-slate-200 bg-slate-50 text-slate-700 whitespace-nowrap">
            {lang === "tr" ? "Marka" : "Brand"}: {brandName}
          </span>
        )}

        {/* Real Estate Location */}
        {product.type === "real_estate" && (product as any).location && (
          <span className="text-[9px] font-semibold px-2 py-0.5 rounded-md border border-slate-200 bg-slate-50 text-slate-700 whitespace-nowrap">
            {(product as any).location}
          </span>
        )}

        {/* Branch */}
        {product.branch_name && product.branch_name !== store?.name && (
          <span className="text-[9px] font-semibold px-2 py-0.5 rounded-md border border-slate-200 bg-slate-50 text-slate-600 whitespace-nowrap">
            {lang === "tr" ? "Şube" : "Branch"}: {product.branch_name}
          </span>
        )}

        {/* Stock Quantity */}
        {product.stock_quantity !== undefined && product.stock_quantity !== null && (
          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-md ${
            Number(product.stock_quantity) > 0
              ? "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
              : "bg-rose-50 text-rose-700 border border-rose-200/70"
          }`}>
            {Number(product.stock_quantity) > 0
              ? `${lang === "tr" ? "Stokta" : "In Stock"} (${product.stock_quantity})`
              : (lang === "tr" ? "Tükendi" : "Out of stock")}
          </span>
        )}
      </div>

      {/* Product Name & Price Header */}
      <div>
        <h2
          className={`text-lg sm:text-xl text-slate-900 leading-snug tracking-tight mb-1 ${isLuxury ? "!font-sans !font-medium" : "font-extrabold"}`}
        >
          {getLocalizedProductName(product, lang)}
        </h2>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span
              className={`text-xl sm:text-2xl text-slate-900 ${isLuxury ? "!font-sans !font-medium" : "font-black font-display"}`}
            >
              {formatConvertedPrice(
                convertedPrice,
                store?.currency || product.currency || "TRY",
                store?.store_type === "real_estate" ||
                  store?.store_type === "motor_vehicle" ||
                  product.type === "real_estate" ||
                  product.type === "vehicle"
              )}
            </span>
            {product.unit && (
              <span className="text-xs text-slate-400 font-medium">
                / {product.unit}
              </span>
            )}
          </div>

          {/* Inline Live Currency Switcher Pills */}
          {isStoreCurrencyConverterEnabled(store) && (
            <div className="inline-flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-lg border border-slate-200/80">
              {getStoreAllowedCurrencies(store).map((curr) => (
                <button
                  key={curr}
                  type="button"
                  onClick={() => setDisplayCurrency(curr)}
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-black transition-all cursor-pointer ${
                    displayCurrency === curr
                      ? "bg-slate-900 text-white shadow-2xs"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  {CURRENCY_SYMBOLS[curr]} {curr}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Trade-in badge if available */}
      {(product.is_trade_in_available || (product.sector_data as any)?.is_trade_in_available) && (
        <div className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-emerald-50 text-emerald-800 rounded-md border border-emerald-200/60">
          <ArrowDownUp className="w-3 h-3 text-emerald-600" />
          <span className="text-[10px] font-bold uppercase tracking-wide">
            {lang === "tr" ? "Takas İmkanı Değerlendirilir" : "Trade-in Considered"}
          </span>
        </div>
      )}

      {/* Description / Synopsis Section */}
      {shouldShowDesc && (
        <div className="bg-slate-50/70 p-3 rounded-xl border border-slate-100 text-slate-700">
          <h4 className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">
            {lang === "tr" ? "AÇIKLAMA" : "DESCRIPTION"}
          </h4>
          <div
            className="text-xs text-slate-700 leading-relaxed font-normal [&_p]:mb-1.5 [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_strong]:font-semibold [&_*]:!text-inherit [&_a]:!text-indigo-600"
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(displayText.replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ')) }}
          />
          {isLongDesc && (
            <button
              type="button"
              onClick={() => setIsDescExpanded(!isDescExpanded)}
              className="mt-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-800 transition-colors cursor-pointer"
            >
              {isDescExpanded ? (lang === "tr" ? "Daha az göster ▲" : "Show less ▲") : (lang === "tr" ? "Devamını oku ▼" : "Read more ▼")}
            </button>
          )}
        </div>
      )}

      {/* Featured Quote / Spot Callout */}
      {quoteText && (
        <div className="relative p-3 bg-gradient-to-r from-amber-50/80 via-indigo-50/50 to-slate-50/80 rounded-xl border border-amber-200/70 shadow-2xs overflow-hidden">
          <div className="flex items-start gap-2.5">
            <div className="p-1.5 rounded-lg bg-amber-500/15 text-amber-700 shrink-0 mt-0.5">
              <Quote className="w-3.5 h-3.5" />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-[9px] font-black text-amber-900/80 uppercase tracking-widest mb-0.5">
                {lang === "tr" ? "ÖNE ÇIKAN ALINTI" : "FEATURED QUOTE"}
              </h4>
              <p className="text-xs font-serif italic text-slate-800 leading-relaxed font-medium">
                &ldquo;{quoteText}&rdquo;
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Literary Awards & Honors */}
      {awardsText && (
        <div className="flex items-center gap-2 p-2.5 bg-amber-500/10 rounded-xl border border-amber-300/40 text-amber-950">
          <Award className="w-4 h-4 text-amber-600 shrink-0" />
          <div className="text-xs font-medium">
            <span className="font-bold mr-1">{lang === "tr" ? "Ödül & Başarı:" : "Awards & Honors:"}</span>
            <span>{awardsText}</span>
          </div>
        </div>
      )}

      {/* Automotive Market Story */}
      {((product as any).market_story || (product.sector_data as any)?.market_story) && (
        <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100/60">
          <h4 className="text-[9px] font-bold text-blue-700 uppercase tracking-widest mb-1">
            {lang === "tr" ? "PAZAR HİKAYESİ" : "MARKET STORY"}
          </h4>
          <p className="text-slate-800 text-xs leading-relaxed font-normal">
            {(product as any).market_story || (product.sector_data as any)?.market_story}
          </p>
        </div>
      )}

      {/* Technical Description / Chef's Note */}
      {((product as any).technical_description || (product.sector_data as any)?.technical_description) && (
        <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/60">
          <h4 className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-1">
            {(store?.store_type as string) === 'horeca' || sector === 'horeca'
              ? (lang === "tr" ? "ŞEFİN ÖZEL NOTU & AÇIKLAMA" : "CHEF'S SPECIAL NOTE")
              : (lang === "tr" ? "TEKNİK AÇIKLAMA" : "TECHNICAL DESCRIPTION")}
          </h4>
          <p className="text-slate-700 text-xs leading-relaxed whitespace-pre-wrap font-normal">
            {(product as any).technical_description || (product.sector_data as any)?.technical_description}
          </p>
        </div>
      )}
    </>
  );
};
