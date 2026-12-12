import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { Phone, MessageCircle, CheckCircle2, ChevronLeft, X } from "lucide-react";
import { BlogPost } from "../../types";
import {
  CorporateCustomPage,
  CorporateServiceItem,
  CorporateGalleryImage,
  CorporatePalette,
} from "./corporateConfigAndTheme";

interface CorporateCustomPageViewProps {
  activeCustomPage: CorporateCustomPage;
  setActiveCustomPage: (page: CorporateCustomPage | null) => void;
  isDark: boolean;
  palette: CorporatePalette;
  primaryPhone: string;
  whatsappNumber: string;
  getWhatsAppUrl: (customMsg?: string) => string;
}

export const CorporateCustomPageView: React.FC<CorporateCustomPageViewProps> = ({
  activeCustomPage,
  setActiveCustomPage,
  isDark,
  palette,
  primaryPhone,
  whatsappNumber,
  getWhatsAppUrl,
}) => {
  return (
    <main className="py-12 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
        <button
          type="button"
          onClick={() => setActiveCustomPage(null)}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border transition-all cursor-pointer ${
            isDark
              ? "bg-slate-900 border-slate-800 text-slate-300 hover:text-white"
              : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
          }`}
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Ana Sayfaya Dön</span>
        </button>

        <div
          className={`rounded-3xl overflow-hidden border shadow-xl ${
            isDark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"
          }`}
        >
          {activeCustomPage.image_url && (
            <div className="relative h-56 sm:h-80 md:h-96 w-full overflow-hidden">
              <img
                src={activeCustomPage.image_url}
                alt={activeCustomPage.title}
                className="w-full h-full object-cover object-center brightness-105 contrast-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 text-white">
                {activeCustomPage.badge && (
                  <span className="inline-block px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-black uppercase tracking-widest bg-amber-500 text-slate-950 mb-2 sm:mb-3">
                    {activeCustomPage.badge}
                  </span>
                )}
                <h1 className="text-lg sm:text-3xl md:text-4xl font-black tracking-tight leading-snug">
                  {activeCustomPage.title}
                </h1>
                {activeCustomPage.subtitle && (
                  <p className="text-xs sm:text-base text-slate-200 mt-1 sm:mt-2 max-w-3xl line-clamp-2 sm:line-clamp-none">
                    {activeCustomPage.subtitle}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="p-6 sm:p-10 space-y-6">
            {!activeCustomPage.image_url && (
              <div className="border-b border-slate-200 dark:border-slate-800 pb-6">
                {activeCustomPage.badge && (
                  <span
                    className={`inline-block px-3 py-1 rounded-full text-xs font-black uppercase tracking-widest border mb-3 ${palette.badgeBg}`}
                  >
                    {activeCustomPage.badge}
                  </span>
                )}
                <h1 className="text-2xl sm:text-4xl font-black tracking-tight">{activeCustomPage.title}</h1>
                {activeCustomPage.subtitle && (
                  <p className="text-base text-slate-500 dark:text-slate-400 mt-2">
                    {activeCustomPage.subtitle}
                  </p>
                )}
              </div>
            )}

            <div className="prose dark:prose-invert max-w-none space-y-4 text-sm sm:text-base leading-relaxed whitespace-pre-line text-slate-700 dark:text-slate-300">
              {activeCustomPage.content}
            </div>

            {Array.isArray(activeCustomPage.bullet_points) &&
              activeCustomPage.bullet_points.filter(Boolean).length > 0 && (
                <div
                  className={`p-6 rounded-2xl border grid grid-cols-1 sm:grid-cols-2 gap-3.5 ${
                    isDark ? "bg-slate-950/60 border-slate-800" : "bg-slate-50 border-slate-200/80"
                  }`}
                >
                  {activeCustomPage.bullet_points.filter(Boolean).map((pt, idx) => (
                    <div key={idx} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                      <span className="text-sm font-semibold">{pt}</span>
                    </div>
                  ))}
                </div>
              )}

            <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h4 className="text-sm font-black">Bu konu hakkında detaylı bilgi almak ister misiniz?</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Uzman ekibimiz sorularınızı yanıtlamak için hazır.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {primaryPhone && (
                  <a
                    href={`tel:${primaryPhone}`}
                    className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-black text-white shadow-md ${palette.primaryBg}`}
                  >
                    <Phone className="w-4 h-4" />
                    <span>Hemen Ara: {primaryPhone}</span>
                  </a>
                )}
                {whatsappNumber && (
                  <a
                    href={getWhatsAppUrl(
                      `Merhaba, "${activeCustomPage.title}" sayfası hakkında bilgi almak istiyorum.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-black bg-[#25D366] hover:bg-[#1ebe5d] text-white shadow-md"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp ile Sorun</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </main>
  );
};

interface CorporateOverlaysModalsProps {
  isDark: boolean;
  palette: CorporatePalette;
  displayStoreName: string;
  primaryPhone: string;
  whatsappNumber: string;
  getWhatsAppUrl: (customMsg?: string) => string;
  selectedServiceModal: CorporateServiceItem | null;
  setSelectedServiceModal: (srv: CorporateServiceItem | null) => void;
  lightboxImage: CorporateGalleryImage | null;
  setLightboxImage: (img: CorporateGalleryImage | null) => void;
  selectedBlogPost: BlogPost | null;
  setSelectedBlogPost: (post: BlogPost | null) => void;
}

export const CorporateOverlaysModals: React.FC<CorporateOverlaysModalsProps> = ({
  isDark,
  palette,
  displayStoreName,
  primaryPhone,
  whatsappNumber,
  getWhatsAppUrl,
  selectedServiceModal,
  setSelectedServiceModal,
  lightboxImage,
  setLightboxImage,
  selectedBlogPost,
  setSelectedBlogPost,
}) => {
  return (
    <>
      {/* SERVICE DETAIL MODAL */}
      <AnimatePresence>
        {selectedServiceModal && (
          <div
            onClick={() => setSelectedServiceModal(null)}
            className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              onClick={(e) => e.stopPropagation()}
              className={`max-w-2xl w-full rounded-3xl overflow-hidden border shadow-2xl max-h-[90vh] flex flex-col ${
                isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-200 text-slate-900"
              }`}
            >
              <div className="relative h-64 w-full shrink-0">
                <img
                  src={selectedServiceModal.image_url}
                  alt={selectedServiceModal.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent" />
                <button
                  type="button"
                  onClick={() => setSelectedServiceModal(null)}
                  className="absolute top-4 right-4 p-2 rounded-full bg-slate-950/60 text-white hover:bg-slate-950 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
                <div className="absolute bottom-5 left-6 right-6 text-white">
                  {selectedServiceModal.badge && (
                    <span className="inline-block px-3 py-1 rounded-full text-[11px] font-black uppercase bg-amber-500 text-slate-950 mb-2">
                      {selectedServiceModal.badge}
                    </span>
                  )}
                  <h3 className="text-2xl font-black">{selectedServiceModal.title}</h3>
                  {selectedServiceModal.subtitle && (
                    <p className="text-xs sm:text-sm text-slate-200 mt-1">{selectedServiceModal.subtitle}</p>
                  )}
                </div>
              </div>

              <div className="p-6 overflow-y-auto space-y-5">
                <p className="text-sm sm:text-base leading-relaxed whitespace-pre-line">
                  {selectedServiceModal.description}
                </p>

                {Array.isArray(selectedServiceModal.features) &&
                  selectedServiceModal.features.filter(Boolean).length > 0 && (
                    <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">
                        Öne Çıkan Özellikler & Standartlarımız
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {selectedServiceModal.features.filter(Boolean).map((feat, i) => (
                          <div key={i} className="flex items-start gap-2 text-xs sm:text-sm font-bold">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-3">
                  {whatsappNumber && (
                    <a
                      href={getWhatsAppUrl(
                        selectedServiceModal.whatsapp_message ||
                          `Merhaba ${displayStoreName}, "${selectedServiceModal.title}" hizmetiniz hakkında detaylı bilgi almak istiyorum.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-3.5 px-5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>WhatsApp ile Bilgi & Fiyat Al</span>
                    </a>
                  )}
                  {primaryPhone && (
                    <a
                      href={`tel:${primaryPhone}`}
                      className={`py-3.5 px-5 rounded-xl text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 ${palette.primaryBg}`}
                    >
                      <Phone className="w-4 h-4" />
                      <span>Hemen Ara</span>
                    </a>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* GALLERY LIGHTBOX MODAL */}
      <AnimatePresence>
        {lightboxImage && (
          <div
            onClick={() => setLightboxImage(null)}
            className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-4xl w-full rounded-3xl overflow-hidden bg-slate-900 border border-slate-800 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="absolute top-4 right-4 z-10 p-2 rounded-full bg-slate-950/70 text-white hover:bg-slate-950 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <img
                src={lightboxImage.url}
                alt={lightboxImage.title}
                className="w-full max-h-[78vh] object-contain bg-slate-950"
              />
              {lightboxImage.title && (
                <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
                  <div>
                    {lightboxImage.category && (
                      <span className="text-[10px] font-black uppercase tracking-widest text-amber-400 block">
                        {lightboxImage.category}
                      </span>
                    )}
                    <h4 className="text-sm font-bold">{lightboxImage.title}</h4>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* BLOG POST READER MODAL */}
      <AnimatePresence>
        {selectedBlogPost && (
          <div
            onClick={() => setSelectedBlogPost(null)}
            className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className={`max-w-3xl w-full rounded-3xl overflow-hidden border shadow-2xl max-h-[90vh] flex flex-col ${
                isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-200 text-slate-900"
              }`}
            >
              {selectedBlogPost.image_url && (
                <div className="relative h-64 w-full shrink-0">
                  <img
                    src={selectedBlogPost.image_url}
                    alt={selectedBlogPost.title}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setSelectedBlogPost(null)}
                    className="absolute top-4 right-4 p-2 rounded-full bg-slate-950/70 text-white hover:bg-slate-950 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              )}
              <div className="p-6 sm:p-8 overflow-y-auto space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <h3 className="text-xl sm:text-2xl font-black">{selectedBlogPost.title}</h3>
                  {!selectedBlogPost.image_url && (
                    <button
                      type="button"
                      onClick={() => setSelectedBlogPost(null)}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="text-sm sm:text-base leading-relaxed whitespace-pre-line text-slate-600 dark:text-slate-300">
                  {selectedBlogPost.content}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
