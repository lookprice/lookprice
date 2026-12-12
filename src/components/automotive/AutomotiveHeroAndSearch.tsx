import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { Layout, Check, SlidersHorizontal, X } from "lucide-react";
import { Store } from "../../types";

interface FilterOption {
  value: string;
  label: string;
}

interface AutomotiveHeroAndSearchProps {
  store: Store;
  lang: string;
  contentHero: { title: string; subtitle: string; bgImage: string };
  banners: any[];
  activeBannerIndex: number;
  setActiveBannerIndex: (idx: number) => void;
  isSectionEnabled: (sectionId: string) => boolean;
  handleLinkClick: (e: React.MouseEvent, link: any) => void;
  isMobileFiltersOpen: boolean;
  setIsMobileFiltersOpen: (open: boolean) => void;
  categories: string[];
  brands: any[];
  models: any[];
  yearsOptions: string[];
  budgetRanges: FilterOption[];
  pendingCategory: string;
  setPendingCategory: (v: string) => void;
  pendingBrand: string;
  setPendingBrand: (v: string) => void;
  pendingModel: string;
  setPendingModel: (v: string) => void;
  pendingBudget: string;
  setPendingBudget: (v: string) => void;
  pendingYear: string;
  setPendingYear: (v: string) => void;
  pendingFuel: string;
  setPendingFuel: (v: string) => void;
  pendingTransmission: string;
  setPendingTransmission: (v: string) => void;
  handleSearchTrigger: () => void;
}

export const AutomotiveHeroAndSearch: React.FC<AutomotiveHeroAndSearchProps> = ({
  store,
  lang,
  contentHero,
  banners,
  activeBannerIndex,
  setActiveBannerIndex,
  isSectionEnabled,
  handleLinkClick,
  isMobileFiltersOpen,
  setIsMobileFiltersOpen,
  categories,
  brands,
  models,
  yearsOptions,
  budgetRanges,
  pendingCategory,
  setPendingCategory,
  pendingBrand,
  setPendingBrand,
  pendingModel,
  setPendingModel,
  pendingBudget,
  setPendingBudget,
  pendingYear,
  setPendingYear,
  pendingFuel,
  setPendingFuel,
  pendingTransmission,
  setPendingTransmission,
  handleSearchTrigger,
}) => {
  const categoryOptions: FilterOption[] = [
    { value: "all", label: lang === "tr" ? "Tümü" : "All" },
    ...categories.map((v) => {
      const lowerV = String(v).toLowerCase();
      return {
        value: String(v),
        label:
          lowerV === "otomobil"
            ? lang === "tr"
              ? "Otomobil"
              : "Car"
            : lowerV === "hafif_ticari"
              ? lang === "tr"
                ? "Hafif Ticari"
                : "Light Commercial"
              : lowerV === "suv"
                ? lang === "tr"
                  ? "SUV / Arazi"
                  : "SUV / Off-Road"
                : lowerV === "pickup"
                  ? lang === "tr"
                    ? "Pick-up"
                    : "Pick-up"
                  : String(v),
      };
    }),
  ];

  const brandOptions: FilterOption[] = [
    { value: "all", label: lang === "tr" ? "Tümü" : "All" },
    ...brands.map((v) => ({ value: String(v), label: String(v) })),
  ];

  const modelOptions: FilterOption[] = [
    { value: "all", label: lang === "tr" ? "Tümü" : "All" },
    ...models.map((v) => ({ value: String(v), label: String(v) })),
  ];

  const yearOpts: FilterOption[] = [
    { value: "all", label: lang === "tr" ? "Tümü" : "All" },
    ...yearsOptions.map((v) => ({ value: String(v), label: String(v) })),
  ];

  const fuelOptions: FilterOption[] = [
    { value: "all", label: lang === "tr" ? "Tümü" : "All" },
    { value: "gasoline", label: lang === "tr" ? "Benzin" : "Gasoline" },
    { value: "diesel", label: lang === "tr" ? "Dizel" : "Diesel" },
    { value: "hybrid", label: lang === "tr" ? "Hibrit" : "Hybrid" },
    { value: "electric", label: lang === "tr" ? "Elektrikli" : "Electric" },
  ];

  const transmissionOptions: FilterOption[] = [
    { value: "all", label: lang === "tr" ? "Tümü" : "All" },
    { value: "manual", label: lang === "tr" ? "Manuel" : "Manual" },
    { value: "automatic", label: lang === "tr" ? "Otomatik" : "Automatic" },
    { value: "semi_automatic", label: lang === "tr" ? "Yarı Otomatik" : "Semi-Auto" },
  ];

  const desktopFilters = [
    { id: "CATEGORY", title: lang === "tr" ? "ARAÇ TİPİ" : "VEHICLE TYPE", value: pendingCategory, onChange: setPendingCategory, options: categoryOptions },
    { id: "BRAND", title: lang === "tr" ? "MARKA" : "BRAND", value: pendingBrand, onChange: setPendingBrand, options: brandOptions },
    { id: "MODEL", title: lang === "tr" ? "MODEL" : "MODEL", value: pendingModel, onChange: setPendingModel, options: modelOptions },
    { id: "BUDGET", title: lang === "tr" ? "BÜTÇE" : "BUDGET", value: pendingBudget, onChange: setPendingBudget, options: budgetRanges },
    { id: "YEAR", title: lang === "tr" ? "MODEL YILI" : "YEAR", value: pendingYear, onChange: setPendingYear, options: yearOpts },
    { id: "FUEL", title: lang === "tr" ? "YAKIT" : "FUEL", value: pendingFuel, onChange: setPendingFuel, options: fuelOptions },
    { id: "TRANSMISSION", title: lang === "tr" ? "VİTES" : "TRANS.", value: pendingTransmission, onChange: setPendingTransmission, options: transmissionOptions },
  ];

  const mobileFilters = [
    desktopFilters[0],
    desktopFilters[1],
    desktopFilters[2],
    desktopFilters[4],
    desktopFilters[5],
    desktopFilters[6],
    desktopFilters[3],
  ];

  return (
    <>
      {/* Top Navbar */}
      <div className="absolute top-0 left-0 w-full z-40 bg-transparent flex items-center justify-between p-6">
        <div className="flex items-center gap-3">
          {store.logo_url ? (
            <img
              src={store.logo_url}
              className="h-12 md:h-16 max-w-[240px] md:max-w-[300px] object-contain drop-shadow"
              alt={store.name}
            />
          ) : (
            <div className="h-10 w-10 md:h-12 md:w-12 bg-white/90 backdrop-blur rounded-xl flex items-center justify-center shadow-lg">
              <Layout className="h-5 w-5 md:h-6 md:w-6 text-indigo-600" />
            </div>
          )}
          {!store.logo_url && (
            <span className="text-white font-black uppercase tracking-widest text-sm md:text-base drop-shadow-md">
              {store.name}
            </span>
          )}
        </div>
        <div className="hidden md:flex items-center gap-6">
          <a
            href="#portfolio"
            onClick={(e) => handleLinkClick(e, { label: "PORTFÖY", url: "#portfolio" })}
            className="text-white/80 text-[10px] font-black uppercase tracking-widest hover:text-white cursor-pointer transition-colors shadow-sm"
          >
            {lang === "tr" ? "PRESTİJLİ GALERİ" : "PRESTIGE GALLERY"}
          </a>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("open-store-overlay-modal", { detail: "about" }))}
            className="text-white/80 text-[10px] font-black uppercase tracking-widest hover:text-white cursor-pointer transition-colors shadow-sm"
          >
            {lang === "tr" ? "KURUMSAL" : "CORPORATE"}
          </button>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("open-store-overlay-modal", { detail: "contact" }))}
            className="text-white/80 text-[10px] font-black uppercase tracking-widest hover:text-white cursor-pointer transition-colors shadow-sm"
          >
            {lang === "tr" ? "İLETİŞİM" : "CONTACT"}
          </button>
          <button
            type="button"
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent("open-store-overlay-modal", {
                  detail: localStorage.getItem("customer") ? "profile" : "auth",
                })
              )
            }
            className="bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest cursor-pointer ml-2 transition-colors"
          >
            {localStorage.getItem("customer")
              ? lang === "tr"
                ? "HESABIM & FAVORİLER"
                : "MY ACCOUNT"
              : lang === "tr"
                ? "ÜYE GİRİŞİ"
                : "SIGN IN"}
          </button>
        </div>
        <div className="md:hidden">
          <button
            type="button"
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent("open-store-overlay-modal", {
                  detail: localStorage.getItem("customer") ? "profile" : "auth",
                })
              )
            }
            className="bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-white px-3.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest cursor-pointer"
          >
            {localStorage.getItem("customer")
              ? lang === "tr"
                ? "HESABIM"
                : "ACCOUNT"
              : lang === "tr"
                ? "GİRİŞ"
                : "SIGN IN"}
          </button>
        </div>
      </div>

      {/* Hero Container */}
      {isSectionEnabled("hero") && (
        <div className="min-h-[280px] h-[330px] sm:h-[420px] md:h-[480px] relative flex flex-col items-center justify-center w-full overflow-hidden rounded-b-2xl sm:rounded-3xl shadow-xl border border-white/5">
          {banners.map((slide: any, idx: number) => {
            const isActive = activeBannerIndex === idx;
            return (
              <div
                key={`${slide.id}_${idx}`}
                className={`absolute inset-0 transition-opacity duration-1000 ${isActive ? "opacity-100" : "opacity-0"}`}
                style={{
                  backgroundImage: `url(${slide.image_url})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                  filter: "brightness(1.05) contrast(1.08) saturate(1.1)",
                  zIndex: isActive ? 1 : 0,
                }}
              ></div>
            );
          })}
          <div
            className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-slate-950/15 sm:bg-gradient-to-b sm:from-slate-950/65 sm:via-slate-950/30 sm:to-slate-950/85"
            style={{ zIndex: 2 }}
          ></div>

          {/* Active slide details overlay */}
          {(() => {
            const activeSlide = banners[activeBannerIndex] || banners[0];
            if (!activeSlide) return null;
            const rawName = (store as any)?.branding?.store_name || (store as any)?.branding?.name || store?.name || "";
            const getDisplayStoreName = (name: string) => {
              if (!name || name.toLowerCase().includes("lookprice")) {
                return "Seçkin Otomotiv";
              }
              return name;
            };
            const displayName = getDisplayStoreName(rawName);

            return (
              <div
                className={`relative w-full h-full flex items-end sm:items-center px-4 sm:px-8 md:px-16 pb-14 pt-16 sm:py-12 ${
                  activeSlide.text_position === "left"
                    ? "justify-start text-left"
                    : activeSlide.text_position === "right"
                      ? "justify-end text-right"
                      : "justify-center text-center"
                }`}
                style={{ zIndex: 10 }}
              >
                <div
                  className={`max-w-2xl flex flex-col space-y-2.5 sm:space-y-4 ${
                    activeSlide.text_position === "left"
                      ? "items-start"
                      : activeSlide.text_position === "right"
                        ? "items-end"
                        : "items-center"
                  }`}
                >
                  {activeSlide.show_store_name !== false && (
                    <div className="inline-flex items-center gap-1.5 sm:gap-2 bg-slate-950/55 sm:bg-indigo-600/20 backdrop-blur-xl px-2.5 py-1 sm:px-4 sm:py-1.5 rounded-full border border-indigo-400/35">
                      <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-emerald-400" />
                      <span className="text-[10px] sm:text-[12px] font-black text-emerald-300 uppercase tracking-widest">
                        {displayName}
                      </span>
                    </div>
                  )}
                  <h1 className="text-xl sm:text-3xl md:text-5xl font-black text-white uppercase tracking-tight sm:tracking-tighter leading-tight sm:leading-[0.95] drop-shadow-2xl line-clamp-2 sm:line-clamp-3">
                    {activeSlide.title || contentHero.title}
                  </h1>
                  <p className="text-slate-100 sm:text-slate-200 text-xs sm:text-sm md:text-base font-medium max-w-lg leading-relaxed italic drop-shadow line-clamp-2 sm:line-clamp-3">
                    "{activeSlide.subtitle || contentHero.subtitle}"
                  </p>
                  {(activeSlide as any).button_text && (
                    <a
                      href={(activeSlide as any).button_link || "#portfolio"}
                      className="px-4 py-2 sm:px-6 sm:py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-[11px] sm:text-xs font-black uppercase tracking-wider shadow-lg transition-all hover:scale-105"
                    >
                      {(activeSlide as any).button_text}
                    </a>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Slide dots indicators */}
          {banners.length > 1 && (
            <div className="absolute bottom-10 sm:bottom-6 right-4 sm:right-6 z-20 flex gap-1.5 sm:gap-2">
              {banners.map((_: any, idx: number) => (
                <button
                  key={idx}
                  onClick={() => setActiveBannerIndex(idx)}
                  className={`w-2 h-2 rounded-full transition-all duration-300 ${
                    activeBannerIndex === idx ? "bg-white scale-125 w-4" : "bg-white/40 hover:bg-white/60"
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Search Strip (rendered inside container below hero via parent) */}
      {isSectionEnabled("search") && (
        <div className="max-w-7xl mx-auto w-full px-4 lg:px-8">
          <div className="-mt-12 relative z-30 w-full mb-12 md:mb-24">
            {/* Mobile Filter Button */}
            <div className="md:hidden flex justify-center w-full relative z-40">
              <button
                onClick={() => setIsMobileFiltersOpen(true)}
                className="bg-slate-900 text-white px-8 py-3.5 rounded-2xl shadow-xl flex items-center gap-2 font-black tracking-widest text-xs uppercase"
              >
                <SlidersHorizontal className="w-4 h-4" />
                {lang === "tr" ? "Araç Filtrele" : "Filter Vehicles"}
              </button>
            </div>

            {/* Desktop Filters */}
            <div className="hidden md:grid bg-white p-6 rounded-[2.5rem] border border-slate-200 shadow-2xl grid-cols-7 gap-4">
              {desktopFilters.map((filt, idx) => (
                <div
                  key={filt.id}
                  className={`group relative ${idx < 6 ? "md:border-r border-slate-200" : ""} px-2 flex flex-col justify-center`}
                >
                  <p className="text-[10px] font-black text-slate-400 tracking-[0.2em] mb-1">
                    {filt.title}
                  </p>
                  <div className="relative flex items-center justify-between pr-4">
                    <select
                      value={filt.value}
                      onChange={(e) => filt.onChange(e.target.value)}
                      className="w-full bg-transparent text-sm font-black text-slate-900 focus:outline-none appearance-none cursor-pointer pr-8 py-1"
                    >
                      {filt.options.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <SlidersHorizontal className="absolute right-2 h-4 w-4 text-slate-300 group-hover:text-amber-500 transition-colors pointer-events-none" />
                  </div>
                </div>
              ))}
              <button
                onClick={handleSearchTrigger}
                className="col-span-1 md:col-span-7 bg-slate-900 text-white py-4 rounded-3xl text-[12px] font-black uppercase tracking-[0.4em] mt-2 hover:bg-amber-600 transition-all shadow-xl shadow-slate-200 cursor-pointer"
              >
                {lang === "tr" ? "HAYALİNDEKİ ARACI BUL" : "FIND YOUR VEHICLE"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Filters Bottom Drawer */}
      <AnimatePresence>
        {isMobileFiltersOpen && (
          <div className="fixed inset-0 z-[60] md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileFiltersOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed bottom-2 left-1/2 -translate-x-1/2 w-[calc(100%-1rem)] max-w-xl bg-white rounded-[2.5rem] p-6 sm:p-8 max-h-[85vh] overflow-y-auto shadow-2xl border border-slate-100"
            >
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">
                  {lang === "tr" ? "ARAMA FİLTRELERİ" : "SEARCH FILTERS"}
                </h3>
                <button
                  onClick={() => setIsMobileFiltersOpen(false)}
                  className="p-2 bg-slate-100 rounded-full text-slate-500"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-8 pb-10">
                {mobileFilters.map((filt) => (
                  <div key={filt.id} className="space-y-3">
                    <label className="text-[10px] font-black text-slate-400 tracking-[0.2em]">
                      {filt.title}
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {filt.options.map((opt) => (
                        <button
                          key={opt.value}
                          onClick={() => filt.onChange(opt.value)}
                          className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                            filt.value === opt.value
                              ? "bg-slate-900 border-slate-900 text-white shadow-lg"
                              : "bg-white border-slate-200 text-slate-600"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}

                <button
                  onClick={handleSearchTrigger}
                  className="w-full py-4 bg-amber-500 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-amber-500/20 active:scale-95 transition-all mt-4"
                >
                  {lang === "tr" ? "HAYALİNDEKİ ARACI BUL" : "FIND YOUR VEHICLE"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
