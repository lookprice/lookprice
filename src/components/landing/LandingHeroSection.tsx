import React from "react";
import {
  ArrowRight,
  Check,
  Sparkles,
  Building2,
  Car,
  Utensils,
  ShoppingCart,
  BookOpen,
  Hotel,
  Store,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { createLandingTxt, LandingLang, LandingSlideItem } from "./landingData";

interface LandingHeroSectionProps {
  lang: LandingLang;
  sliderData: LandingSlideItem[];
  activeSlide: number;
  setActiveSlide: (index: number) => void;
  isHovered: boolean;
  setIsHovered: (hovered: boolean) => void;
  onOpenDemoModal: () => void;
  onNavigate: (path: string) => void;
}

export const LandingHeroSection: React.FC<LandingHeroSectionProps> = ({
  lang,
  sliderData,
  activeSlide,
  setActiveSlide,
  isHovered,
  setIsHovered,
  onOpenDemoModal,
  onNavigate,
}) => {
  const txt = createLandingTxt(lang);

  return (
    <section
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative min-h-[85vh] lg:min-h-[80vh] flex flex-col justify-center px-6 md:px-12 lg:px-24 pt-32 pb-16 overflow-hidden border-b border-white/5 bg-[#050505]"
    >
      {/* Cinematic Animated Backglow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-950/20 via-[#050505] to-[#050505] pointer-events-none z-0" />

      {/* Glowing visual atmosphere matching the active slide */}
      <div
        className="absolute top-1/4 right-1/4 w-[400px] h-[400px] rounded-full filter blur-[120px] opacity-10 pointer-events-none transition-all duration-1000 z-0"
        style={{
          backgroundColor:
            sliderData[activeSlide].name === "AutoLP"
              ? "#3b82f6"
              : sliderData[activeSlide].name === "REstateLP"
              ? "#f43f5e"
              : sliderData[activeSlide].name === "ShopLP"
              ? "#6366f1"
              : sliderData[activeSlide].name === "BookLP"
              ? "#a855f7"
              : sliderData[activeSlide].name === "HoReCaLP"
              ? "#f59e0b"
              : "#10b981",
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto w-full">
        {/* Cyprus Launch Highlight Banner */}
        <div className="relative mb-10 overflow-hidden rounded-2xl border border-indigo-500/30 bg-gradient-to-r from-slate-900/90 via-indigo-950/80 to-slate-900/90 p-5 md:p-7 shadow-2xl backdrop-blur-xl">
          <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 space-y-3">
              <h2 className="text-2xl md:text-3xl font-black text-white tracking-tight leading-tight">
                {txt(
                  "Amazon ve Hepsiburada Entegratörü: LookPrice.net'ten, Yeni Nesil İşletme Yönetim Sistemleri.. Şimdi Kıbrıs'ta!",
                  "Amazon & Hepsiburada Integrator: Next-Gen Business Management Systems from LookPrice.net.. Now in Cyprus!",
                  "Amazon & Hepsiburada Integrator: Συστήματα Διαχείρισης Νέας Γενιάς από το LookPrice.net.. Τώρα στην Κύπρο!"
                )}
              </h2>
              <p className="text-xs md:text-sm text-slate-300 font-medium leading-relaxed">
                {txt(
                  "Perakende, e-ticaret, otel, restoran, oto galeri ve emlak sektörleri için Türkiye'nin pazar yeri entegrasyon gücü ile bulut tabanlı hibrit otomasyon ekosistemi KKTC'de yayında.",
                  "Cloud-based hybrid business automation powered by leading e-commerce marketplace integration engines for retail, hotels, restaurants, auto dealers, and real estate now live in Cyprus.",
                  "Υβριδικός αυτοματισμός επιχείρησης για λιανική, ξενοδοχεία, εστιατόρια, αυτοκίνητα και ακίνητα τώρα στην Κύπρο."
                )}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 backdrop-blur-md rounded-lg text-[12px] font-black tracking-tight text-white border border-white/10 shadow-xs">
                  <Car className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <span>
                    Auto<span className="text-indigo-400">LP</span>
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 backdrop-blur-md rounded-lg text-[12px] font-black tracking-tight text-white border border-white/10 shadow-xs">
                  <Building2 className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  <span>
                    REstate<span className="text-indigo-400">LP</span>
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 backdrop-blur-md rounded-lg text-[12px] font-black tracking-tight text-white border border-white/10 shadow-xs">
                  <ShoppingCart className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span>
                    Shop<span className="text-indigo-400">LP</span>
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 backdrop-blur-md rounded-lg text-[12px] font-black tracking-tight text-white border border-white/10 shadow-xs">
                  <Utensils className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>
                    HoReCa<span className="text-indigo-400">LP</span>
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 backdrop-blur-md rounded-lg text-[12px] font-black tracking-tight text-white border border-white/10 shadow-xs">
                  <BookOpen className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                  <span>
                    Book<span className="text-indigo-400">LP</span>
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 backdrop-blur-md rounded-lg text-[12px] font-black tracking-tight text-white border border-white/10 shadow-xs">
                  <Hotel className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>
                    Hotel<span className="text-indigo-400">LP</span>
                  </span>
                </span>
              </div>
            </div>
            <div className="lg:col-span-4 flex flex-col items-center justify-center space-y-3">
              <div className="relative group overflow-hidden rounded-xl border border-indigo-500/40 shadow-2xl w-full aspect-video bg-slate-950">
                <img
                  src="/images/cyprus_launch_banner.jpg"
                  alt="LookPrice Kıbrıs Lansmanı"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <button
                type="button"
                onClick={onOpenDemoModal}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 active:scale-98 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-indigo-600/30 transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>
                  {txt("Lansmana Özel Demo İste", "Request Cyprus Launch Demo", "Αίτημα Επίδειξης")}
                </span>
              </button>
              <button
                type="button"
                onClick={onOpenDemoModal}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 active:scale-98 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-emerald-600/30 transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Store className="w-4 h-4 text-white" />
                <span>
                  {txt(
                    "Canlı Demo Hesaplarını Test Et",
                    "Test Live Demo Accounts",
                    "Δοκιμή Live Demo Accounts"
                  )}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Main Display Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center min-h-[480px]">
          {/* Left Content Side */}
          <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSlide}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className="space-y-6"
              >
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/5 text-white/80 rounded-full text-xs font-black tracking-widest uppercase border border-white/10">
                  <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                  {sliderData[activeSlide].sector}
                </div>

                <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tighter leading-[1.05] text-white whitespace-pre-line">
                  {sliderData[activeSlide].title}
                </h1>

                <p className="text-base sm:text-lg text-white/60 font-semibold leading-relaxed max-w-xl">
                  {sliderData[activeSlide].description}
                </p>

                {/* Top Features bullets inside the Hero */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                  {sliderData[activeSlide].features.map((feat, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-3 bg-white/[0.02] border border-white/5 hover:border-white/10 p-3 rounded-xl transition-all"
                    >
                      <div className={`p-1.5 rounded-lg ${sliderData[activeSlide].accentBg}`}>
                        <Check className={`w-4 h-4 ${sliderData[activeSlide].accent}`} />
                      </div>
                      <span className="text-xs sm:text-sm text-white/90 font-black tracking-tight">
                        {feat}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Buttons */}
                <div className="flex flex-col sm:flex-row gap-4 pt-4">
                  <button
                    onClick={() => onNavigate(sliderData[activeSlide].link)}
                    className="group relative inline-flex items-center justify-center px-8 py-4 font-black text-white bg-indigo-600 hover:bg-indigo-700 rounded-full transition-all text-sm tracking-wide shadow-xl"
                  >
                    {txt(
                      `${sliderData[activeSlide].name} Çözümünü İncele`,
                      `Explore ${sliderData[activeSlide].name}`,
                      `Εξερευνήστε το ${sliderData[activeSlide].name}`
                    )}
                    <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </button>

                  <button
                    onClick={onOpenDemoModal}
                    className="group inline-flex items-center justify-center px-8 py-4 font-black text-white/80 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 rounded-full transition-all text-sm tracking-wide"
                  >
                    {txt("Demo Randevusu Al", "Request Demo", "Ζητήστε Demo")}
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right Interactive Image Side */}
          <div className="lg:col-span-5 flex items-center justify-center">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSlide}
                initial={{ opacity: 0, scale: 0.95, rotateY: 10 }}
                animate={{ opacity: 1, scale: 1, rotateY: 0 }}
                exit={{ opacity: 0, scale: 0.95, rotateY: -10 }}
                transition={{ duration: 0.45, ease: "easeOut" }}
                className="relative w-full aspect-[4/3] rounded-3xl overflow-hidden border border-white/10 shadow-2xl group"
                style={{
                  boxShadow: `0 25px 50px -12px ${sliderData[activeSlide].glowColor}`,
                }}
              >
                <img
                  src={sliderData[activeSlide].bgImage}
                  alt={sliderData[activeSlide].name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#050505]/95 via-black/30 to-transparent" />

                {/* Floating Telemetry Badge inside Image */}
                <div className="absolute bottom-6 left-6 right-6 p-4 bg-black/60 backdrop-blur-md rounded-2xl border border-white/10 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-white p-1 flex items-center justify-center shrink-0 shadow-sm">
                      <img
                        src="/assets/aistudio/1784196421165-Photoroom__3__8e18c7da.png"
                        alt="LookPrice.net"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div>
                      <div className="text-[10px] font-black uppercase text-indigo-400 tracking-wider">
                        LOOKPRICE AUTO-SYNC
                      </div>
                      <div className="text-xs font-bold text-white mt-0.5">
                        {txt(
                          "Aktif Bulut Entegrasyonu",
                          "Active Cloud Synced",
                          "Ενεργός Συγχρονισμός Cloud"
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[10px] font-black uppercase text-emerald-400 tracking-wider">
                      LIVE
                    </span>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Navigation Control Tabs at Bottom of Hero */}
        <div className="mt-16 border-t border-white/5 pt-8">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {sliderData.map((slide, idx) => {
              const isActive = activeSlide === idx;
              return (
                <button
                  key={slide.name}
                  onClick={() => setActiveSlide(idx)}
                  className={`text-left p-4 rounded-2xl border transition-all relative overflow-hidden group ${
                    isActive
                      ? "bg-white/[0.03] border-white/10"
                      : "bg-transparent border-transparent hover:bg-white/[0.01]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-[10px] font-black uppercase tracking-wider ${
                        isActive ? slide.accent : "text-white/40 group-hover:text-white/60"
                      }`}
                    >
                      {slide.name}
                    </span>
                    <span className="text-[10px] font-black text-white/20">0{idx + 1}</span>
                  </div>
                  <p
                    className={`text-xs sm:text-sm font-black mt-1 truncate ${
                      isActive ? "text-white" : "text-white/40 group-hover:text-white/60"
                    }`}
                  >
                    {slide.sector}
                  </p>

                  {/* Progress Bar Animation */}
                  <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-white/5">
                    {isActive && (
                      <motion.div
                        initial={{ width: "0%" }}
                        animate={{ width: "100%" }}
                        transition={{
                          duration: isHovered ? 0 : 8,
                          ease: "linear",
                        }}
                        className="h-full bg-indigo-500"
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
