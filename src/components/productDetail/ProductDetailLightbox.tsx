import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, ChevronLeft, ChevronRight } from "lucide-react";

interface ProductDetailLightboxProps {
  isOpen: boolean;
  onClose: () => void;
  productName: string;
  productImages: string[];
  activeImageIdx: number;
  setActiveImageIdx: React.Dispatch<React.SetStateAction<number>>;
  getAnnotatedImageUrl: (url: string) => string;
}

export const ProductDetailLightbox: React.FC<ProductDetailLightboxProps> = ({
  isOpen,
  onClose,
  productName,
  productImages,
  activeImageIdx,
  setActiveImageIdx,
  getAnnotatedImageUrl,
}) => {
  return (
    <AnimatePresence>
      {isOpen && productImages.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[200] bg-black/95 backdrop-blur-md flex flex-col justify-between p-4 md:p-8"
          onClick={onClose}
        >
          {/* Top Bar inside Lightbox */}
          <div className="w-full flex justify-between items-center z-[210] pointer-events-none">
            <div className="bg-slate-900/80 backdrop-blur-md px-4 py-2 rounded-xl text-white text-xs font-bold tracking-wider uppercase">
              {productName} ({activeImageIdx + 1} / {productImages.length})
            </div>
            <button
              type="button"
              onClick={onClose}
              className="pointer-events-auto p-3 bg-slate-900 hover:bg-slate-800 text-white rounded-full shadow-xl transition-all active:scale-95 border border-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Central Zoom Viewport */}
          <div
            className="relative flex-1 w-full max-w-6xl mx-auto flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Left Arrow Button */}
            {productImages.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setActiveImageIdx(
                    (prev) =>
                      (prev - 1 + productImages.length) %
                      productImages.length,
                  )
                }
                className="absolute left-2 md:left-8 w-12 h-12 md:w-16 md:h-16 rounded-full bg-slate-900/85 hover:bg-slate-900 hover:scale-105 border border-white/10 text-white flex items-center justify-center shadow-2xl transition-all z-[220]"
              >
                <ChevronLeft className="w-6 h-6 md:w-8 md:h-8" />
              </button>
            )}

            {/* Large Active Image inside Enlarged View */}
            <motion.img
              key={activeImageIdx}
              src={getAnnotatedImageUrl(productImages[activeImageIdx])}
              alt={productName}
              className="max-w-full max-h-[70vh] md:max-h-[82vh] object-contain select-none shadow-2xl rounded-xl cursor-grab active:cursor-grabbing touch-pan-y"
              referrerPolicy="no-referrer"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.8}
              onDragEnd={(_, { offset }) => {
                const swipe = offset.x;
                if (swipe < -50) {
                  setActiveImageIdx((prev) => (prev + 1) % productImages.length);
                } else if (swipe > 50) {
                  setActiveImageIdx((prev) => (prev - 1 + productImages.length) % productImages.length);
                }
              }}
            />

            {/* Right Arrow Button */}
            {productImages.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setActiveImageIdx(
                    (prev) => (prev + 1) % productImages.length,
                  )
                }
                className="absolute right-2 md:right-8 w-12 h-12 md:w-16 md:h-16 rounded-full bg-slate-900/85 hover:bg-slate-900 hover:scale-105 border border-white/10 text-white flex items-center justify-center shadow-2xl transition-all z-[220]"
              >
                <ChevronRight className="w-6 h-6 md:w-8 md:h-8" />
              </button>
            )}
          </div>

          {/* Lightbox Bottom thumbnail scroller bar */}
          {productImages.length > 1 && (
            <div
              className="w-full max-w-4xl mx-auto flex gap-3.5 justify-center py-4 overflow-x-auto no-scrollbar"
              onClick={(e) => e.stopPropagation()}
            >
              {productImages.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`w-14 h-14 rounded-xl overflow-hidden border-2 transition-all shrink-0 ${activeImageIdx === idx ? "border-indigo-500 scale-110 shadow-lg" : "border-slate-800 hover:border-slate-600"}`}
                >
                  <img src={getAnnotatedImageUrl(img)} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
