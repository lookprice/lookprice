import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { Check, X } from "lucide-react";
import { sanitizeHtml } from "../../utils/sanitizeHtml";
import { REAL_ESTATE_REGIONS, EMLAK_TIPI_SUB_TIPLERI } from "../../data/realEstateConfig";

interface RealEstateModalsProps {
  lang: string;
  // Sell / Rent Property Submission Modal
  isSellModalOpen: boolean;
  setIsSellModalOpen: (v: boolean) => void;
  sellOwnerName: string;
  setSellOwnerName: (v: string) => void;
  sellPhone: string;
  setSellPhone: (v: string) => void;
  sellEmail: string;
  setSellEmail: (v: string) => void;
  sellRegion: string;
  setSellRegion: (v: string) => void;
  sellPropType: string;
  setSellPropType: (v: string) => void;
  sellExpectedPrice: string;
  setSellExpectedPrice: (v: string) => void;
  sellSubmitting: boolean;
  sellSuccess: boolean;
  onPropertySubmission: (e: React.FormEvent) => void;

  // Content modals (header + footer quick/corporate links)
  isContentModalOpen: boolean;
  setIsContentModalOpen: (v: boolean) => void;
  activeContentMap: { title: string; content: string } | null;
  setActiveContentMap: (v: { title: string; content: string } | null) => void;

  // Mobile filters drawer
  isMobileFiltersOpen: boolean;
  setIsMobileFiltersOpen: (v: boolean) => void;
  clearAllFilters: () => void;
  pendingType: string;
  setPendingType: (v: string) => void;
  pendingSubType: string;
  setPendingSubType: (v: string) => void;
  listingTypeFilter: "all" | "sale" | "rent";
  setListingTypeFilter: (v: "all" | "sale" | "rent") => void;
  pendingLocation: string;
  setPendingLocation: (v: string) => void;
  pendingSubRegion: string;
  setPendingSubRegion: (v: string) => void;
  pendingBudget: string;
  setPendingBudget: (v: string) => void;
  budgetRanges: { value: string; label: string }[];
  onApplyMobileFilters: () => void;
}

export const RealEstateModals: React.FC<RealEstateModalsProps> = ({
  lang,
  isSellModalOpen,
  setIsSellModalOpen,
  sellOwnerName,
  setSellOwnerName,
  sellPhone,
  setSellPhone,
  sellEmail,
  setSellEmail,
  sellRegion,
  setSellRegion,
  sellPropType,
  setSellPropType,
  sellExpectedPrice,
  setSellExpectedPrice,
  sellSubmitting,
  sellSuccess,
  onPropertySubmission,
  isContentModalOpen,
  setIsContentModalOpen,
  activeContentMap,
  setActiveContentMap,
  isMobileFiltersOpen,
  setIsMobileFiltersOpen,
  clearAllFilters,
  pendingType,
  setPendingType,
  pendingSubType,
  setPendingSubType,
  listingTypeFilter,
  setListingTypeFilter,
  pendingLocation,
  setPendingLocation,
  pendingSubRegion,
  setPendingSubRegion,
  pendingBudget,
  setPendingBudget,
  budgetRanges,
  onApplyMobileFilters,
}) => {
  return (
    <>
      {/* Mülkünü Sat / Kirala Modal */}
      {isSellModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-fadeIn">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-slate-100 relative">
            <div className="bg-slate-900 p-6 text-white relative">
              <button
                onClick={() => setIsSellModalOpen(false)}
                className="absolute top-5 right-5 h-8 w-8 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-slate-300 hover:text-white transition-all"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="inline-flex items-center gap-1.5 bg-amber-500/20 text-amber-300 text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-widest mb-2 border border-amber-500/30">
                MÜLK SAHİBİ BAŞVURU FORMU
              </div>
              <h3 className="text-xl font-black tracking-tight text-white">
                Mülkünüzü Ücretsiz Değerlendirelim
              </h3>
              <p className="text-xs text-slate-400 mt-1 font-medium">
                Mülkünüzü profesyonel pazarlama ağımıza ekleyelim, doğru alıcı ve kiracılarla en
                hızlı şekilde buluşturalım.
              </p>
            </div>

            <div className="p-6">
              {sellSuccess ? (
                <div className="text-center py-8 space-y-4">
                  <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                    <Check className="w-8 h-8" />
                  </div>
                  <h4 className="text-lg font-black text-slate-900">Talebiniz Alındı!</h4>
                  <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
                    Gayrimenkul uzmanımız mülkünüzün analizi ve ekspertiz süreci için en kısa sürede
                    sizinle iletişime geçecektir.
                  </p>
                  <button
                    onClick={() => setIsSellModalOpen(false)}
                    className="mt-4 px-6 py-2.5 bg-slate-900 text-white text-xs font-black rounded-xl uppercase tracking-wider"
                  >
                    Kapat
                  </button>
                </div>
              ) : (
                <form onSubmit={onPropertySubmission} className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Ad Soyad *
                    </label>
                    <input
                      type="text"
                      required
                      value={sellOwnerName}
                      onChange={(e) => setSellOwnerName(e.target.value)}
                      placeholder="Örn: Ahmet Yılmaz"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Telefon / WhatsApp *
                      </label>
                      <input
                        type="tel"
                        required
                        value={sellPhone}
                        onChange={(e) => setSellPhone(e.target.value)}
                        placeholder="+90 533 ..."
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                        E-Posta (İsteğe Bağlı)
                      </label>
                      <input
                        type="email"
                        value={sellEmail}
                        onChange={(e) => setSellEmail(e.target.value)}
                        placeholder="ornek@email.com"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Bölge / Şehir
                      </label>
                      <select
                        value={sellRegion}
                        onChange={(e) => setSellRegion(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      >
                        <option value="Girne">Girne</option>
                        <option value="Lefkoşa">Lefkoşa</option>
                        <option value="Gazimağusa">Gazimağusa</option>
                        <option value="İskele">İskele</option>
                        <option value="Güzelyurt">Güzelyurt</option>
                        <option value="Lefke">Lefke</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Mülk Tipi
                      </label>
                      <select
                        value={sellPropType}
                        onChange={(e) => setSellPropType(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      >
                        <option value="Daire">Daire / Penthouse</option>
                        <option value="Villa">Villa / Müstakil Ev</option>
                        <option value="Arsa">Arsa / Arazi</option>
                        <option value="Ticari">Ticari Dükkan / Ofis</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Beklenen Satış/Kira Fiyatı & Not
                    </label>
                    <input
                      type="text"
                      value={sellExpectedPrice}
                      onChange={(e) => setSellExpectedPrice(e.target.value)}
                      placeholder="Örn: £120,000 veya Satılık 3+1 Daire"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={sellSubmitting}
                    className="w-full py-3.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all active:scale-98 flex items-center justify-center gap-2 mt-2"
                  >
                    {sellSubmitting
                      ? "Gönderiliyor..."
                      : "Ücretsiz Değerleme ve Portföy Başvurusu Yap"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Header Content Modal */}
      {isContentModalOpen && activeContentMap && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-6 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-t-[2rem] sm:rounded-[2rem] w-full max-w-2xl max-h-[90vh] sm:max-h-[85vh] flex flex-col shadow-2xl relative overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between bg-white relative z-10 shrink-0">
              <h3 className="text-lg font-black text-slate-900 tracking-tight">
                {activeContentMap.title}
              </h3>
              <button
                onClick={() => setIsContentModalOpen(false)}
                className="h-8 w-8 bg-slate-100 hover:bg-rose-100 text-slate-500 hover:text-rose-600 rounded-full flex items-center justify-center transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div
              className="flex-1 overflow-y-auto p-5 sm:p-6 text-sm sm:text-base text-slate-700 font-medium leading-relaxed
                [&_h1]:text-2xl [&_h1]:font-black [&_h1]:mb-4
                [&_h2]:text-xl [&_h2]:font-bold [&_h2]:mb-3 [&_h2]:mt-6
                [&_h3]:text-lg [&_h3]:font-bold [&_h3]:mb-2 [&_h3]:mt-4
                [&_p]:mb-4 [&_p:last-child]:mb-0
                [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-4
                [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-4
                [&_a]:text-indigo-600 [&_a]:underline
                [&_img]:max-w-full [&_img]:h-auto [&_img]:rounded-xl"
              style={{ wordBreak: "break-word" }}
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(activeContentMap.content) }}
            />
          </div>
        </div>
      )}

      {/* Mobile Filters Modal */}
      <AnimatePresence>
        {isMobileFiltersOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileFiltersOpen(false)}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[200] md:hidden"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed bottom-2 left-1/2 -translate-x-1/2 w-[calc(100%-1rem)] max-w-xl bg-white rounded-[2.5rem] z-[201] md:hidden shadow-2xl overflow-hidden flex flex-col max-h-[85vh] border border-slate-100"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white/90 backdrop-blur-xl z-10">
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">
                  {lang === "tr" ? "Gayrimenkul Filtrele" : "Filter Properties"}
                </h3>
                <div className="flex items-center gap-3">
                  <button
                    onClick={clearAllFilters}
                    className="text-[10px] font-black text-indigo-600 hover:text-indigo-850 uppercase tracking-widest px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-all"
                  >
                    {lang === "tr" ? "TEMİZLE" : "CLEAR"}
                  </button>
                  <button
                    onClick={() => setIsMobileFiltersOpen(false)}
                    className="p-2 bg-slate-50 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-900 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                <div className="flex flex-col gap-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    {lang === "tr" ? "PORTFÖY TİPİ" : "PORTFOLIO TYPE"}
                  </label>
                  <select
                    value={pendingType}
                    onChange={(e) => {
                      setPendingType(e.target.value);
                      setPendingSubType("all");
                    }}
                    className="w-full bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 appearance-none cursor-pointer"
                  >
                    <option value="all">{lang === "tr" ? "Tümü" : "All"}</option>
                    <option value="residence">{lang === "tr" ? "Konut" : "Residential"}</option>
                    <option value="commercial">{lang === "tr" ? "Ticari" : "Commercial"}</option>
                    <option value="land">{lang === "tr" ? "Arsa" : "Land"}</option>
                  </select>
                </div>

                {pendingType !== "all" && (
                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      {lang === "tr" ? "ALT TİP" : "SUB TYPE"}
                    </label>
                    <select
                      value={pendingSubType}
                      onChange={(e) => setPendingSubType(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 appearance-none cursor-pointer"
                    >
                      <option value="all">{lang === "tr" ? "Tümü" : "All"}</option>
                      {EMLAK_TIPI_SUB_TIPLERI[
                        pendingType === "residence"
                          ? "Konut"
                          : pendingType === "commercial"
                            ? "Ticari"
                            : "Arsa"
                      ]?.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex flex-col gap-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    {lang === "tr" ? "DURUM (SATILIK/KİRALIK)" : "INTENT (FOR SALE/RENT)"}
                  </label>
                  <select
                    value={listingTypeFilter}
                    onChange={(e) => setListingTypeFilter(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 appearance-none cursor-pointer"
                  >
                    <option value="all">{lang === "tr" ? "Tümü" : "All"}</option>
                    <option value="sale">{lang === "tr" ? "Satılık" : "For Sale"}</option>
                    <option value="rent">{lang === "tr" ? "Kiralık" : "For Rent"}</option>
                  </select>
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    {lang === "tr" ? "ANA LOKASYON" : "MAIN LOCATION"}
                  </label>
                  <select
                    value={pendingLocation}
                    onChange={(e) => {
                      setPendingLocation(e.target.value);
                      setPendingSubRegion("all");
                    }}
                    className="w-full bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 appearance-none cursor-pointer"
                  >
                    <option value="all">{lang === "tr" ? "Tümü" : "All"}</option>
                    {Object.keys(REAL_ESTATE_REGIONS).map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                {pendingLocation !== "all" && (
                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      {lang === "tr" ? "ALT BÖLGE" : "SUB REGION"}
                    </label>
                    <select
                      value={pendingSubRegion}
                      onChange={(e) => setPendingSubRegion(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 appearance-none cursor-pointer"
                    >
                      <option value="all">{lang === "tr" ? "Tümü" : "All"}</option>
                      {REAL_ESTATE_REGIONS[pendingLocation as keyof typeof REAL_ESTATE_REGIONS]?.map(
                        (sr) => (
                          <option key={sr} value={sr}>
                            {sr}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                )}

                <div className="flex flex-col gap-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    {lang === "tr" ? "BÜTÇE (GBP)" : "BUDGET (GBP)"}
                  </label>
                  <select
                    value={pendingBudget}
                    onChange={(e) => setPendingBudget(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 appearance-none cursor-pointer"
                  >
                    {budgetRanges.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="p-6 border-t border-slate-100 bg-white pb-safe">
                <button
                  onClick={onApplyMobileFilters}
                  className="w-full py-4 bg-indigo-600 text-white font-black text-xs uppercase tracking-widest rounded-2xl hover:bg-indigo-700 transition-colors shadow-xl shadow-indigo-600/20 active:scale-95 cursor-pointer"
                >
                  {lang === "tr" ? "SONUÇLARI GÖSTER" : "SHOW RESULTS"}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Content Modal for Quick/Corporate Links */}
      <AnimatePresence>
        {activeContentMap && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-[2.5rem] w-full max-w-2xl overflow-hidden shadow-2xl border border-slate-200"
            >
              <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">
                  {activeContentMap.title}
                </h3>
                <button
                  onClick={() => setActiveContentMap(null)}
                  className="p-2 hover:bg-slate-200 rounded-full transition-colors"
                >
                  <X className="w-6 h-6 text-slate-500" />
                </button>
              </div>
              <div className="p-8 max-h-[60vh] overflow-y-auto custom-scrollbar">
                <div
                  className="prose prose-slate max-w-none text-slate-600 font-medium leading-relaxed
                    [&_h1]:text-2xl [&_h1]:font-black [&_h1]:mb-4
                    [&_h2]:text-xl [&_h2]:font-bold [&_h2]:mb-3 [&_h2]:mt-6
                    [&_h3]:text-lg [&_h3]:font-bold [&_h3]:mb-2 [&_h3]:mt-4
                    [&_p]:mb-4 [&_p:last-child]:mb-0
                    [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-4
                    [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-4
                    [&_a]:text-indigo-600 [&_a]:underline"
                  style={{ wordBreak: "break-word" }}
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(activeContentMap.content) }}
                />
              </div>
              <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end">
                <button
                  onClick={() => setActiveContentMap(null)}
                  className="px-6 py-2.5 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-colors"
                >
                  {lang === "tr" ? "Kapat" : "Close"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
