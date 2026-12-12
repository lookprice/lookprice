import React from "react";
import {
  MapPin,
  ShoppingBag,
  RefreshCw,
  ChevronDown,
} from "lucide-react";
import { Product, Store as StoreInfo } from "../../types";

interface ProductDetailActionBarProps {
  product: Product;
  store: StoreInfo | null;
  t: any;
  lang: string;
  primaryColor: string;
  waPhone: string;
  branchStocks: any[];
  selectedBranchIdx: number;
  setSelectedBranchIdx: (idx: number) => void;
  selectedVariant: any;
  convertedPrice: number;
  addToBasket: (p: any) => void;
  onClose: () => void;
}

export const ProductDetailActionBar: React.FC<ProductDetailActionBarProps> = ({
  product,
  store,
  t,
  lang,
  primaryColor,
  waPhone,
  branchStocks,
  selectedBranchIdx,
  setSelectedBranchIdx,
  selectedVariant,
  convertedPrice,
  addToBasket,
  onClose,
}) => {
  const isPortfolioListing =
    store?.store_type === "real_estate" ||
    store?.store_type === "motor_vehicle" ||
    product.type === "vehicle" ||
    product.type === "real_estate";

  const isOutOfStock =
    (branchStocks.length > 0 && branchStocks[selectedBranchIdx]?.stock <= 0) ||
    (selectedVariant && selectedVariant.stock_quantity !== undefined && Number(selectedVariant.stock_quantity) <= 0);

  return (
    <div className="p-3 sm:p-3.5 bg-slate-50/95 backdrop-blur-md border-t border-slate-200/80 shrink-0 z-20">
      {isPortfolioListing ? (
        <div className="flex items-center gap-2">
          {store?.phone && (
            <button
              onClick={() => {
                window.open(`tel:${store.phone.replace(/[^0-9+]/g, "")}`, "_self");
              }}
              type="button"
              className="h-10 sm:h-11 px-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs sm:text-sm transition-all shadow-xs flex items-center justify-center gap-1.5 active:scale-[0.98] cursor-pointer shrink-0"
            >
              <span className="truncate">{lang === "tr" ? "Randevu Al" : "Book Info"}</span>
            </button>
          )}

          <button
            onClick={() => {
              if (waPhone) {
                if (store?.id) {
                  fetch("/api/public/analytics/event", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      store_id: store.id,
                      entity_type: store.store_type === "real_estate" ? "property" : (store.store_type === "motor_vehicle" ? "vehicle" : "product"),
                      entity_id: product.id,
                      event_type: "whatsapp_click",
                      referer: window.location.href
                    })
                  }).catch(e => console.error(e));
                }

                const message = lang === "tr"
                  ? `Merhaba, #${product.id} portföy numaralı ${product.name} ilanı hakkında bilgi almak istiyorum.`
                  : `Hello, I would like to inquire about listing #${product.id} - ${product.name}.`;

                window.open(
                  `https://wa.me/${waPhone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(message)}`,
                  "_blank",
                );
              } else {
                alert(lang === "tr" ? "İletişim numarası bulunamadı." : "No contact number found.");
              }
            }}
            type="button"
            className="flex-1 h-10 sm:h-11 px-4 text-white rounded-xl font-bold text-xs sm:text-sm transition-all shadow-xs hover:shadow flex items-center justify-center gap-2 active:scale-[0.98] cursor-pointer bg-[#25D366]"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-message-circle"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><path d="M8 12h.01"/><path d="M12 12h.01"/><path d="M16 12h.01"/></svg>
            <span className="truncate">{lang === "tr" ? "WhatsApp ile Bilgi Al" : "Inquire via WhatsApp"}</span>
          </button>

          {(product as any).is_trade_in_available && (
            <button
              onClick={() => {
                if (waPhone) {
                  if (store?.id) {
                    fetch("/api/public/analytics/event", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        store_id: store.id,
                        entity_type: "vehicle",
                        entity_id: product.id,
                        event_type: "whatsapp_click",
                        referer: window.location.href
                      })
                    }).catch(e => console.error(e));
                  }

                  const tradeMessage = lang === "tr"
                    ? (product.type === 'real_estate'
                        ? `Merhaba, #${product.id} portföy numaralı ${product.name} gayrimenkulünüz için Takas Teklifi göndermek istiyorum. \n\nLütfen detayları buradan size iletiyorum: `
                        : `Merhaba, #${product.id} portföy numaralı ${product.name} aracınız için Takas Teklifi göndermek istiyorum. \n\nLütfen aracımın bilgilerini ve görsellerini buradan size iletiyorum: `)
                    : (product.type === 'real_estate'
                        ? `Hello, I would like to send a Trade-in Offer for listing #${product.id} - ${product.name}. \n\nI am sending the details here: `
                        : `Hello, I would like to send a Trade-in Offer for listing #${product.id} - ${product.name}. \n\nI am sending my vehicle information and photos here: `);

                  window.open(
                    `https://wa.me/${waPhone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(tradeMessage)}`,
                    "_blank",
                  );
                }
              }}
              type="button"
              className="h-10 sm:h-11 px-3.5 text-white rounded-xl font-bold text-xs transition-all shadow-xs hover:shadow flex items-center justify-center gap-1.5 active:scale-[0.98] cursor-pointer bg-blue-600 shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5 group-hover:rotate-180 transition-transform duration-500" />
              <span className="truncate">{lang === "tr" ? "Takas Teklifi" : "Trade-in"}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-2">
          {/* Branch Selection Dropdown or Pill */}
          {branchStocks.length > 1 ? (
            <div className="relative flex-1 max-w-[180px] sm:max-w-[210px] shrink-0">
              <select
                value={selectedBranchIdx}
                onChange={(e) => setSelectedBranchIdx(Number(e.target.value))}
                className="w-full h-10 pl-7 pr-6 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 cursor-pointer transition-all shadow-2xs truncate appearance-none"
              >
                {branchStocks.map((branch, idx) => (
                  <option key={idx} value={idx} disabled={branch.stock <= 0}>
                    {branch.branch_name} ({branch.stock > 0 ? `${branch.stock} ${lang === 'tr' ? 'Stok' : 'Stock'}` : (lang === 'tr' ? 'Tükendi' : 'Out')})
                  </option>
                ))}
              </select>
              <MapPin className="w-3.5 h-3.5 text-indigo-600 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          ) : branchStocks.length === 1 ? (
            <div className="h-10 px-2.5 bg-white border border-slate-200 rounded-xl flex items-center gap-1.5 shrink-0 text-xs font-bold text-slate-700 shadow-2xs">
              <MapPin className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span className="truncate max-w-[100px] sm:max-w-[120px] text-xs font-bold">{branchStocks[0].branch_name}</span>
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${branchStocks[0].stock > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                {branchStocks[0].stock > 0 ? `${branchStocks[0].stock} ${lang === 'tr' ? 'Stok' : 'Stk'}` : (lang === 'tr' ? 'Tükendi' : 'Out')}
              </span>
            </div>
          ) : null}

          {/* Add to Basket Button */}
          <button
            disabled={Boolean(isOutOfStock)}
            type="button"
            onClick={() => {
              const isVariantOut = selectedVariant && selectedVariant.stock_quantity !== undefined && Number(selectedVariant.stock_quantity) <= 0;
              if (isVariantOut) return;

              if (branchStocks.length > 0) {
                const selectedBranch = branchStocks[selectedBranchIdx];
                if (selectedBranch.stock > 0) {
                  addToBasket({
                    ...product,
                    id: selectedBranch.product_id,
                    store_id: selectedBranch.store_id,
                    branch_name: selectedBranch.branch_name,
                    branch_slug: selectedBranch.branch_slug,
                    stock_quantity: selectedBranch.stock,
                    price: convertedPrice,
                    selectedVariant: selectedVariant || null,
                    selected_variant_name: selectedVariant ? selectedVariant.name : undefined,
                    selected_variant_id: selectedVariant ? selectedVariant.id : undefined,
                  });
                  onClose();
                }
              } else {
                addToBasket({
                  ...product,
                  price: convertedPrice,
                  selectedVariant: selectedVariant || null,
                  selected_variant_name: selectedVariant ? selectedVariant.name : undefined,
                  selected_variant_id: selectedVariant ? selectedVariant.id : undefined,
                });
                onClose();
              }
            }}
            className={`flex-1 h-10 sm:h-11 px-4 text-white rounded-xl font-bold text-xs sm:text-sm transition-all shadow-xs hover:shadow flex items-center justify-center gap-2 group cursor-pointer active:scale-[0.98] ${
              isOutOfStock ? "opacity-50 cursor-not-allowed grayscale" : ""
            }`}
            style={
              isOutOfStock
                ? { backgroundColor: "#9ca3af" }
                : { backgroundColor: primaryColor }
            }
          >
            <ShoppingBag className="w-4 h-4 group-hover:scale-110 transition-transform shrink-0" />
            <span className="truncate">
              {isOutOfStock ? t.dashboard.outOfStock : t.dashboard.addToCart}
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
