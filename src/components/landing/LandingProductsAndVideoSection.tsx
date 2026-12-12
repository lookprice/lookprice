import React from "react";
import { ArrowRight, Check, Play, Tv, Youtube } from "lucide-react";
import { motion } from "motion/react";
import {
  createLandingTxt,
  LandingLang,
  LandingProductItem,
  LandingVideoTab,
} from "./landingData";

interface LandingProductsAndVideoSectionProps {
  lang: LandingLang;
  products: LandingProductItem[];
  videoTabs: LandingVideoTab[];
  activeVideoTab: number;
  setActiveVideoTab: (index: number) => void;
  isVideoPlaying: boolean;
  setIsVideoPlaying: (playing: boolean) => void;
  onNavigate: (path: string) => void;
}

export const LandingProductsAndVideoSection: React.FC<LandingProductsAndVideoSectionProps> = ({
  lang,
  products,
  videoTabs,
  activeVideoTab,
  setActiveVideoTab,
  isVideoPlaying,
  setIsVideoPlaying,
  onNavigate,
}) => {
  const txt = createLandingTxt(lang);

  return (
    <>
      {/* Sector Selection Grid */}
      <section className="py-24 px-6 md:px-12 lg:px-24 bg-[#050505] relative z-10">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-20">
            <h2 className="text-3xl md:text-5xl font-black tracking-tight mb-4 text-white">
              {txt(
                "Profesyonel Ürünlerimiz",
                "Our Professional Products",
                "Τα Επαγγελματικά Προϊόντα μας"
              )}
            </h2>
            <p className="text-white/50 text-sm sm:text-base font-semibold leading-relaxed">
              {txt(
                "İşletmenizin sektörünü seçin ve tamamen size özel hazırlanan özellikleri, ekranları ve sıkça sorulan soruları anında inceleyin.",
                "Select your business sector to explore highly customized features, workflows, and FAQs designed specifically for you.",
                "Επιλέξτε τον τομέα της επιχείρησής σας για να εξερευνήσετε εξαιρετικά προσαρμοσμένες δυνατότητες, ροές εργασίας και συχνές ερωτήσεις σχεδιασμένες ειδικά για εσάς."
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {products.map((p, idx) => {
              const IconComp = p.icon;
              return (
                <motion.div
                  key={p.name}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: idx * 0.1 }}
                  onClick={() => onNavigate(p.link)}
                  className={`bg-gradient-to-br ${p.color} rounded-[2.5rem] border border-white/5 hover:border-white/10 transition-all flex flex-col justify-between overflow-hidden cursor-pointer group hover:scale-[1.01]`}
                >
                  <div className="relative h-48 w-full overflow-hidden">
                    <img
                      src={p.bgImage}
                      alt={p.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/20" />
                    <div className="absolute top-4 left-4 p-3 bg-black/60 backdrop-blur-md rounded-xl border border-white/10 text-white">
                      <IconComp className={`h-6 w-6 ${p.accent}`} />
                    </div>
                    <div className="absolute top-4 right-4 text-[10px] font-black uppercase tracking-widest text-white bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10">
                      {p.sector}
                    </div>
                    <div className="absolute bottom-4 left-6">
                      <h3 className="text-3xl font-black text-white group-hover:text-white/95">
                        {p.name}
                      </h3>
                    </div>
                  </div>

                  <div className="p-6 md:p-8 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-white/60 text-sm leading-relaxed mb-6 font-medium">
                        {p.description}
                      </p>

                      <div className="space-y-3 mb-8">
                        {p.features.map((feat, fIdx) => (
                          <div
                            key={fIdx}
                            className="flex items-center gap-2.5 text-xs font-semibold text-white/80"
                          >
                            <Check className={`h-4 w-4 shrink-0 ${p.accent}`} />
                            <span>{feat}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <button
                      className={`w-full py-4 text-white font-black rounded-2xl transition-all text-sm flex items-center justify-center gap-2 ${p.btnBg}`}
                    >
                      {txt(
                        `${p.name} Çözümünü İncele`,
                        `Explore ${p.name}`,
                        `Εξερευνήστε το ${p.name}`
                      )}
                      <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Video Showcase Section */}
      <section className="py-24 border-t border-white/5 bg-[#08080c] relative overflow-hidden z-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,_rgba(245,158,11,0.05),_transparent_50%)] pointer-events-none" />
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 bg-amber-500/10 text-amber-400 rounded-full text-xs font-black tracking-wider uppercase border border-amber-500/20">
              <Tv className="h-3.5 w-3.5 text-amber-500 animate-pulse" />
              {txt("SİSTEMİ CANLI İZLEYİN", "WATCH LIVE DEMO", "ΠΑΡΑΚΟΛΟΥΘΗΣΤΕ LIVE")}
            </span>
            <h2 className="text-3xl md:text-5xl font-black text-white tracking-tight mt-3 mb-4">
              {txt(
                "Uygulamalı Sistem Özellikleri & Video Turu",
                "Interactive System Tour & Live Demos",
                "Διαδραστική Περιήγηση Συστήματος & Live Demos"
              )}
            </h2>
            <p className="text-white/50 text-sm sm:text-base font-semibold leading-relaxed">
              {txt(
                "HoReCaLP programının tüm modüllerini ve ekran akışlarını gerçek kullanım senaryoları eşliğinde canlı olarak izleyin.",
                "Watch real usage scenarios and explore how the entire HoReCaLP suite functions in active environments.",
                "Παρακολουθήστε πραγματικά σενάρια χρήσης και εξερευνήστε πώς λειτουργεί ολόκληρη η σουίτα HoReCaLP σε ενεργά περιβάλλοντα."
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Left Side: Video Selector Tabs (1/3 width = 4 columns) */}
            <div className="lg:col-span-4 flex flex-col justify-between space-y-3 order-2 lg:order-1">
              <div className="space-y-2 max-h-[640px] overflow-y-auto pr-1">
                {videoTabs.map((tab, idx) => {
                  const isActive = activeVideoTab === idx;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => {
                        setActiveVideoTab(idx);
                        setIsVideoPlaying(true);
                      }}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all relative overflow-hidden flex items-start gap-3 cursor-pointer ${
                        isActive
                          ? "bg-white/[0.06] border-amber-500/40 shadow-xl shadow-amber-500/5"
                          : "bg-white/[0.015] border-white/5 hover:bg-white/[0.03] hover:border-white/10"
                      }`}
                    >
                      <div
                        className={`p-2 rounded-lg shrink-0 ${
                          isActive ? "bg-amber-600 text-white shadow-sm" : "bg-white/5 text-white/40"
                        }`}
                      >
                        <Tv className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1.5 flex-wrap">
                          <span
                            className={`text-[9px] font-black uppercase tracking-wider ${
                              isActive ? "text-amber-400" : "text-white/40"
                            }`}
                          >
                            {tab.tag}
                          </span>
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.2 rounded-md ${
                              tab.isLive
                                ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                : "bg-white/5 text-white/40"
                            }`}
                          >
                            {tab.duration}
                          </span>
                        </div>
                        <h3
                          className={`text-xs font-bold tracking-tight mt-0.5 leading-snug line-clamp-2 ${
                            isActive ? "text-white" : "text-white/80"
                          }`}
                        >
                          {tab.title}
                        </h3>
                        {isActive && (
                          <p className="text-white/60 text-[11px] font-normal mt-1 leading-snug line-clamp-2">
                            {tab.description}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Video Player Info */}
              <div className="bg-red-500/5 rounded-xl p-3 border border-red-500/10 flex items-center gap-2.5">
                <Youtube className="h-4 w-4 text-red-500 shrink-0" />
                <p className="text-[11px] text-white/80 font-medium leading-tight">
                  {txt(
                    "Sistemimizin canlı ekran videoları YouTube kanalımızda düzenli olarak yayınlanmaktadır.",
                    "Our system screen recordings and demos are regularly published on our YouTube channel.",
                    "Τα αναλυτικά βίντεο παρουσίασης του συστήματός μας δημοσιεύονται τακτικά στο κανάλι μας στο YouTube."
                  )}
                </p>
              </div>
            </div>

            {/* Right Side: Active Video Player Stage (2/3 width = 8 columns) */}
            <div className="lg:col-span-8 order-1 lg:order-2 flex flex-col gap-3">
              {/* Player Stage Canvas */}
              <div className="relative rounded-3xl overflow-hidden border border-white/10 bg-[#050508] shadow-2xl w-full">
                {videoTabs[activeVideoTab]?.youtubeId ? (
                  <div className="aspect-video relative w-full flex flex-col justify-center">
                    {isVideoPlaying ? (
                      <div className="relative w-full h-full">
                        <iframe
                          src={`https://www.youtube.com/embed/${videoTabs[activeVideoTab].youtubeId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
                          title={videoTabs[activeVideoTab].title}
                          className="w-full h-full border-0 absolute inset-0"
                          referrerPolicy="strict-origin-when-cross-origin"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                        />
                        {/* Floating Fallback Button */}
                        <div className="absolute top-4 right-4 z-20 flex gap-2">
                          <a
                            href={`https://www.youtube.com/watch?v=${videoTabs[activeVideoTab].youtubeId}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-black/85 hover:bg-black text-white text-[10px] font-black uppercase tracking-widest rounded-xl border border-white/15 shadow-xl transition-all"
                          >
                            <Youtube className="w-4 h-4 text-red-500" />
                            {txt("YouTube'da Aç", "Open in YouTube", "YouTube'da Aç")}
                          </a>
                        </div>
                      </div>
                    ) : (
                      <div
                        className="absolute inset-0 group cursor-pointer animate-fade-in"
                        onClick={() => setIsVideoPlaying(true)}
                      >
                        <img
                          src={videoTabs[activeVideoTab].coverImg}
                          alt={videoTabs[activeVideoTab].title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover opacity-60 transition-transform duration-700 group-hover:scale-105 group-hover:opacity-75"
                        />
                        <div className="absolute inset-0 bg-black/45 group-hover:bg-black/35 transition-colors duration-300 flex items-center justify-center -translate-y-6 sm:-translate-y-8">
                          <div className="relative">
                            <div className="absolute -inset-4 bg-amber-500/20 rounded-full blur-xl group-hover:scale-125 transition-transform duration-300" />
                            <button className="relative h-14 w-14 sm:h-16 sm:w-16 bg-amber-600 hover:bg-amber-500 hover:scale-105 rounded-full flex items-center justify-center text-white shadow-2xl transition-all duration-300">
                              <Play className="h-6 w-6 sm:h-7 sm:w-7 fill-current ml-1" />
                            </button>
                          </div>
                        </div>
                        <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 p-3 sm:p-4 bg-black/80 backdrop-blur-md rounded-2xl border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                          <div className="min-w-0">
                            <p className="text-[10px] font-black uppercase text-amber-400 tracking-wider">
                              YOUTUBE VIDEO
                            </p>
                            <p className="text-xs font-black text-white mt-0.5 truncate">
                              {videoTabs[activeVideoTab].title}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setIsVideoPlaying(true);
                              }}
                              className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/20 hover:bg-emerald-500/20 transition-all cursor-pointer whitespace-nowrap"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              {txt("İZLE", "WATCH", "İZLE")}
                            </button>
                            <a
                              href={`https://www.youtube.com/watch?v=${videoTabs[activeVideoTab].youtubeId}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-400 bg-amber-500/10 px-3 py-1.5 rounded-full border border-amber-500/20 hover:bg-amber-500/20 transition-all whitespace-nowrap"
                            >
                              <Youtube className="w-3.5 h-3.5 text-red-500" />
                              {txt("YOUTUBE'DA AÇ", "YOUTUBE", "YOUTUBE")}
                            </a>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="aspect-video p-8 flex flex-col items-center justify-center text-center bg-[#050508] text-white relative overflow-hidden">
                    <div
                      className="absolute inset-0 bg-cover bg-center opacity-5 pointer-events-none"
                      style={{ backgroundImage: `url(${videoTabs[activeVideoTab].coverImg})` }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#050508] via-[#050508]/90 to-[#050508] pointer-events-none" />
                    <div className="relative z-10 max-w-sm space-y-4 flex flex-col items-center">
                      <div className="h-16 w-16 bg-white/5 rounded-2xl flex items-center justify-center border border-white/10">
                        <Tv className="h-8 w-8 text-amber-500 animate-pulse" />
                      </div>
                      <h3 className="text-xl font-black">
                        {txt("Hazırlanıyor", "Coming Soon", "Σύντομα")}
                      </h3>
                      <p className="text-white/60 text-xs font-semibold leading-relaxed">
                        {txt(
                          `"${videoTabs[activeVideoTab].title}" özelliğinin detaylı ekran videosu şu an hazırlanma aşamasındadır. Çok yakında YouTube kanalımıza yüklenecektir!`,
                          `Detailed screen video for "${videoTabs[activeVideoTab].title}" is being prepared. It will be uploaded to our YouTube channel very soon!`,
                          `Το αναλυτικό βίντεο της οθόνης για τη δυνατότητα "${videoTabs[activeVideoTab].title}" προετοιμάζεται. Θα ανέβει στο κανάλι μας στο YouTube πολύ σύντομα!`
                        )}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
