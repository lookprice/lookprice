import React from "react";
import { motion } from "motion/react";
import {
  Check,
  ChevronRight,
  ChevronLeft,
  Eye,
  Package,
  Share2,
  Link2,
  Map as MapIcon,
} from "lucide-react";
import { PropertyMapTour } from "../PropertyMapTour";
import { Product, Store as StoreInfo } from "../../types";

interface ProductDetailMediaColumnProps {
  product: Product;
  store: StoreInfo | null;
  lang: string;
  productImages: string[];
  activeImageIdx: number;
  setActiveImageIdx: React.Dispatch<React.SetStateAction<number>>;
  activeViewMode: "gallery" | "tourMap";
  setActiveViewMode: (mode: "gallery" | "tourMap") => void;
  setIsLightboxOpen: (open: boolean) => void;
  getAnnotatedImageUrl: (url: string) => string;
  shareProduct: () => void;
  shareOnWhatsApp: () => void;
  copyLink: () => void;
  isCopied: boolean;
}

export const ProductDetailMediaColumn: React.FC<ProductDetailMediaColumnProps> = ({
  product,
  store,
  lang,
  productImages,
  activeImageIdx,
  setActiveImageIdx,
  activeViewMode,
  setActiveViewMode,
  setIsLightboxOpen,
  getAnnotatedImageUrl,
  shareProduct,
  shareOnWhatsApp,
  copyLink,
  isCopied,
}) => {
  return (
    <div className="w-full md:w-[46%] lg:w-[48%] shrink-0 h-[44dvh] min-h-[330px] max-h-[430px] sm:h-[400px] md:h-auto md:max-h-none md:min-h-[460px] bg-slate-50/60 flex flex-col relative border-b md:border-b-0 md:border-r border-slate-200 transition-all duration-500 overflow-hidden justify-between items-center">
      {/* Desktop Share Buttons Floating Pill */}
      <div className="hidden md:flex absolute top-3 left-3 items-center gap-1 z-20 bg-white/90 backdrop-blur-md px-2 py-1 rounded-xl border border-slate-200/80 shadow-xs">
        <button
          onClick={shareProduct}
          type="button"
          className="p-1 text-slate-600 hover:text-indigo-600 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
          title={lang === "tr" ? "Paylaş" : "Share"}
        >
          <Share2 className="w-4 h-4" />
        </button>
        <button
          onClick={shareOnWhatsApp}
          type="button"
          className="p-1 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors cursor-pointer"
          title="WhatsApp"
        >
          <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
          </svg>
        </button>
        <button
          onClick={copyLink}
          type="button"
          className="p-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors flex items-center gap-1 cursor-pointer"
          title={lang === "tr" ? "Linki Kopyala" : "Copy Link"}
        >
          {isCopied ? <Check className="w-4 h-4 text-emerald-600" /> : <Link2 className="w-4 h-4" />}
          {isCopied && (
            <span className="text-[10px] font-bold text-emerald-600">
              {lang === "tr" ? "Kopyalandı" : "Copied"}
            </span>
          )}
        </button>
      </div>

      {/* View Mode Switcher */}
      {(product.type === "real_estate" || product.type === "vehicle" || store?.store_type === "real_estate" || store?.store_type === "motor_vehicle") && (
        <div className="absolute top-2.5 right-2.5 md:top-3 md:right-12 z-30 transition-all duration-500">
          <div className="bg-slate-900/90 backdrop-blur-md p-1 rounded-xl border border-slate-800 flex gap-1 shadow-lg">
            <button
              type="button"
              onClick={() => setActiveViewMode("gallery")}
              className={`px-2.5 py-1 rounded-lg text-[9px] font-black tracking-wider uppercase transition-all flex items-center gap-1 ${activeViewMode === "gallery" ? "bg-white text-slate-950 shadow-xs" : "text-slate-400 hover:text-white"}`}
            >
              <Package className="w-3 h-3" />
              {lang === "tr" ? "Galeri" : "Gallery"}
            </button>
            <button
              type="button"
              onClick={() => setActiveViewMode("tourMap")}
              className={`px-2.5 py-1 rounded-lg text-[9px] font-black tracking-wider uppercase transition-all flex items-center gap-1 ${activeViewMode === "tourMap" ? "bg-white text-slate-950 shadow-xs" : "text-slate-400 hover:text-white"}`}
            >
              <MapIcon className="w-3 h-3" />
              {lang === "tr" ? "HARİTA" : "MAP"}
            </button>
          </div>
        </div>
      )}

      {activeViewMode === "tourMap" ? (
        <PropertyMapTour
          location={(product as any).location || product.sector_data?.location || product.address || store?.address}
          property={product}
          lang={lang}
        />
      ) : productImages.length > 0 ? (
        <div className="w-full h-full flex-1 min-h-0 flex flex-col justify-between bg-slate-50/70 relative p-1.5 sm:p-3 overflow-hidden">
          {/* Main Viewport Box */}
          <div
            className="flex-1 w-full min-h-0 relative flex items-center justify-center group/gallery cursor-zoom-in overflow-hidden rounded-xl bg-white border border-slate-200/70 p-1 sm:p-2 shadow-2xs"
            onClick={() => setIsLightboxOpen(true)}
            title={lang === "tr" ? "Büyütmek için tıklayın" : "Click to enlarge"}
          >
            <motion.img
              key={productImages[activeImageIdx] || activeImageIdx}
              src={getAnnotatedImageUrl(productImages[activeImageIdx])}
              alt={product.name}
              initial={{ opacity: 0.75 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
              drag={productImages.length > 1 ? "x" : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.25}
              onDragEnd={(_, { offset }) => {
                if (productImages.length <= 1) return;
                if (offset.x < -40) {
                  setActiveImageIdx((prev) => (prev + 1) % productImages.length);
                } else if (offset.x > 40) {
                  setActiveImageIdx((prev) => (prev - 1 + productImages.length) % productImages.length);
                }
              }}
              className="w-full h-full max-w-full max-h-full object-contain rounded-lg select-none touch-pan-y transition-transform duration-300 md:group-hover/gallery:scale-[1.03]"
              referrerPolicy="no-referrer"
              onError={(e) => {
                const target = e.currentTarget;
                const src = productImages[activeImageIdx];
                if (!target.dataset.fallback && src) {
                  if (src.startsWith('/api/storage/') || src.startsWith('/uploads/') || src.startsWith('uploads/')) {
                    target.dataset.fallback = 'relative';
                    const sep = src.includes('?') ? '&' : '?';
                    target.src = `${window.location.origin}${src.startsWith('/') ? '' : '/'}${src}${sep}r=1`;
                  } else if (src.startsWith('http') && !src.includes('/api/proxy-image')) {
                    target.dataset.fallback = 'proxy';
                    target.src = `/api/proxy-image?url=${encodeURIComponent(src)}`;
                  } else {
                    target.onerror = null;
                    target.src = "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80";
                  }
                } else {
                  target.onerror = null;
                  target.src = "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80";
                }
              }}
            />

            {/* Image Counter Badge */}
            {productImages.length > 1 && (
              <div className="absolute bottom-2 right-2 bg-slate-900/80 backdrop-blur-xs text-white px-2 py-0.5 rounded-full text-[10px] font-black tracking-wider shadow-xs pointer-events-none">
                {activeImageIdx + 1} / {productImages.length}
              </div>
            )}

            {/* Zoom Action Icon overlay */}
            <div className="absolute bottom-2 left-2 bg-slate-900/65 backdrop-blur-xs text-white p-1.5 rounded-lg opacity-80 sm:opacity-0 sm:group-hover/gallery:opacity-100 transition-opacity pointer-events-none">
              <Eye className="w-3.5 h-3.5" />
            </div>

            {/* Previous / Next chevrons */}
            {productImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveImageIdx((prev) => (prev - 1 + productImages.length) % productImages.length);
                  }}
                  aria-label={lang === "tr" ? "Önceki Görsel" : "Previous Image"}
                  className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-900/75 hover:bg-slate-950 text-white flex items-center justify-center opacity-95 sm:opacity-0 sm:group-hover/gallery:opacity-100 transition-all shadow-md active:scale-90 cursor-pointer z-10"
                >
                  <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveImageIdx((prev) => (prev + 1) % productImages.length);
                  }}
                  aria-label={lang === "tr" ? "Sonraki Görsel" : "Next Image"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-900/75 hover:bg-slate-950 text-white flex items-center justify-center opacity-95 sm:opacity-0 sm:group-hover/gallery:opacity-100 transition-all shadow-md active:scale-90 cursor-pointer z-10"
                >
                  <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </>
            )}
          </div>

          {/* Thumbnails list below */}
          {productImages.length > 1 && (
            <div className="flex gap-1.5 justify-start sm:justify-center items-center pt-1.5 px-0.5 overflow-x-auto no-scrollbar scrollbar-none scrollbar-hide [scrollbar-width:none] [&::-webkit-scrollbar]:hidden max-w-full z-10 shrink-0">
              {productImages.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`w-11 h-11 sm:w-12 sm:h-12 rounded-lg overflow-hidden border-2 bg-white transition-all flex-shrink-0 cursor-pointer p-0.5 ${activeImageIdx === idx ? "border-indigo-600 ring-2 ring-indigo-500/20 shadow-xs" : "border-slate-200 hover:border-slate-400 opacity-75 hover:opacity-100"}`}
                >
                  <img
                    src={getAnnotatedImageUrl(img)}
                    className="w-full h-full object-contain rounded-sm"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const target = e.currentTarget;
                      if (!target.dataset.fallback && img) {
                        if (img.startsWith('/api/storage/') || img.startsWith('uploads/')) {
                          target.dataset.fallback = 'relative';
                          target.src = `${window.location.origin}${img.startsWith('/') ? '' : '/'}${img}?v=${Date.now()}`;
                        } else if (img.startsWith('http') && !img.includes('/api/proxy-image')) {
                          target.dataset.fallback = 'proxy';
                          target.src = `/api/proxy-image?url=${encodeURIComponent(img)}`;
                        } else {
                          target.onerror = null;
                          target.src = "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80";
                        }
                      } else {
                        target.onerror = null;
                        target.src = "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80";
                      }
                    }}
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="w-full h-full flex items-center justify-center text-gray-300">
          <Package className="w-20 h-20" />
        </div>
      )}
    </div>
  );
};
