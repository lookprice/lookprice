import React from "react";
import { motion } from "motion/react";
import {
  MessageCircle,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Calendar,
  Building2,
  CheckCircle2,
  Users,
  Search,
  Baby,
  Plus,
  Trash2
} from "lucide-react";
import { Store } from "../../../types";
import { BookingChildGuest, calculateGuestAgeInfo } from "./cafeTypes";
import { getNextDayString } from "./cafeHotelPricing";

interface CafeHeroSectionProps {
  store: Store;
  isTr: boolean;
  activeMode: 'menu' | 'hotel';
  resolvedHeroImageUrl: string;
  currentActiveBanners: Array<{ id?: string; image_url: string; title?: string; subtitle?: string }>;
  currentHeroBanner?: { id?: string; image_url: string; title?: string; subtitle?: string };
  activeHeroBannerIndex: number;
  setActiveHeroBannerIndex: React.Dispatch<React.SetStateAction<number>>;
  customHeroTitle?: string;
  customHeroSubtitle?: string;
  todayStr: string;
  searchCheckIn: string;
  searchCheckOut: string;
  onCheckInChange: (val: string) => void;
  setSearchCheckOut: (val: string) => void;
  searchAdults: number;
  setSearchAdults: React.Dispatch<React.SetStateAction<number>>;
  searchBoardType: string;
  setSearchBoardType: (val: string) => void;
  searchChildrenList: BookingChildGuest[];
  onAddChild: () => void;
  onUpdateChildBirthDate: (id: string, val: string) => void;
  onRemoveChild: (id: string) => void;
  dynamicAgePolicy: any;
  currentNights: number;
}

export const CafeHeroSection: React.FC<CafeHeroSectionProps> = ({
  store,
  isTr,
  activeMode,
  resolvedHeroImageUrl,
  currentActiveBanners,
  currentHeroBanner,
  activeHeroBannerIndex,
  setActiveHeroBannerIndex,
  customHeroTitle,
  customHeroSubtitle,
  todayStr,
  searchCheckIn,
  searchCheckOut,
  onCheckInChange,
  setSearchCheckOut,
  searchAdults,
  setSearchAdults,
  searchBoardType,
  setSearchBoardType,
  searchChildrenList,
  onAddChild,
  onUpdateChildBirthDate,
  onRemoveChild,
  dynamicAgePolicy,
  currentNights
}) => {
  return (
    <section className="relative overflow-hidden bg-slate-950 text-white min-h-[300px] sm:min-h-[420px] md:min-h-[58vh] flex items-center px-4 sm:px-6 lg:px-8 py-7 sm:py-10 border-b border-slate-900 group">
      <div className="absolute inset-0 z-0">
        <img
          key={resolvedHeroImageUrl}
          src={resolvedHeroImageUrl}
          alt={currentHeroBanner?.title || "Hero Background"}
          className="w-full h-full object-cover object-center opacity-90 filter brightness-105 contrast-105 saturate-110 transition-all duration-1000"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-slate-950/10" />
      </div>

      {/* MULTI-BANNER SLIDER CONTROLS & INDICATORS */}
      {currentActiveBanners.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => setActiveHeroBannerIndex((prev) => (prev - 1 + currentActiveBanners.length) % currentActiveBanners.length)}
            className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-slate-950/70 hover:bg-slate-900 text-white border border-slate-700/80 flex items-center justify-center opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer shadow-xl backdrop-blur-xs"
            title="Önceki Banner"
          >
            <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          <button
            type="button"
            onClick={() => setActiveHeroBannerIndex((prev) => (prev + 1) % currentActiveBanners.length)}
            className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-slate-950/70 hover:bg-slate-900 text-white border border-slate-700/80 flex items-center justify-center opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer shadow-xl backdrop-blur-xs"
            title="Sonraki Banner"
          >
            <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          {/* DOT INDICATORS */}
          <div className="absolute bottom-2.5 sm:bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 bg-slate-950/60 backdrop-blur-xs px-2.5 py-1 rounded-full border border-slate-800/80">
            {currentActiveBanners.map((_, dotIdx) => (
              <button
                key={dotIdx}
                type="button"
                onClick={() => setActiveHeroBannerIndex(dotIdx)}
                className={`h-1.5 sm:h-2 rounded-full transition-all cursor-pointer ${
                  activeHeroBannerIndex % currentActiveBanners.length === dotIdx
                    ? "w-5 sm:w-6 bg-emerald-400 shadow-xs"
                    : "w-1.5 sm:w-2 bg-white/40 hover:bg-white/70"
                }`}
                title={`Banner ${dotIdx + 1}`}
              />
            ))}
          </div>
        </>
      )}

      <div className="relative z-10 max-w-4xl mx-auto text-center space-y-2.5 sm:space-y-4 md:space-y-6 w-full px-6 sm:px-0">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 py-0.5 sm:px-3 sm:py-1 bg-slate-900/85 backdrop-blur-md border border-slate-700/80 rounded-full text-slate-200 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-widest shadow-md"
        >
          <Sparkles className="w-3 h-3 text-emerald-400 shrink-0" />
          {activeMode === 'hotel'
            ? (isTr ? "LookPrice VIP Konaklama Güvencesi" : "LookPrice VIP Hotel Experience")
            : (isTr ? "Eşsiz Gurme Lezzet Deneyimi" : "An Exquisite Culinary Experience")
          }
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="text-xl sm:text-3xl md:text-5xl font-black text-white tracking-tight leading-tight max-w-3xl mx-auto font-sans drop-shadow-lg line-clamp-2 sm:line-clamp-none"
        >
          {currentHeroBanner?.title ? currentHeroBanner.title : (
            activeMode === 'hotel'
              ? (isTr ? "Konforlu Odalar, Unutulmaz Bir Tatil" : "Luxury Rooms & Fine Dining")
              : (customHeroTitle || store.hero_title || (isTr ? "Sıcak Bir Atmosfer, Seçkin Tatlar" : "Warm Atmosphere, Fine Tastes"))
          )}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="text-[11px] sm:text-sm text-slate-200 font-medium max-w-xl mx-auto leading-relaxed line-clamp-2 sm:line-clamp-3 drop-shadow"
        >
          {currentHeroBanner?.subtitle ? currentHeroBanner.subtitle : (
            activeMode === 'hotel'
              ? (isTr ? "Oda kahvaltı, yarım pansiyon ve her şey dahil konaklama seçenekleriyle tatilinizin keyfini çıkarın." : "Enjoy room breakfast, half board and all inclusive options for your unforgettable stay.")
              : (customHeroSubtitle || store.hero_subtitle || (isTr ? "Usta şeflerimizin özenle hazırladığı taze lezzetler ve kaliteli kahve çeşitlerimizle günün her anına keyif katıyoruz." : "We elevate every moment of your day with fresh dishes masterfully crafted by our chefs."))
          )}
        </motion.p>

        {/* LIVE HOTEL ROOM SEARCH BAR WIDGET */}
        {activeMode === 'hotel' && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="bg-slate-900/90 backdrop-blur-md p-4 rounded-2xl shadow-xl border border-slate-800 text-slate-100 text-left max-w-3xl mx-auto space-y-3"
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="text-[9px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-slate-300" /> Giriş Tarihi
                </label>
                <input
                  type="date"
                  min={todayStr}
                  value={searchCheckIn}
                  onClick={(e) => (e.currentTarget as any).showPicker?.()}
                  onChange={(e) => onCheckInChange(e.target.value)}
                  className="w-full mt-1 px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-bold text-white shadow-xs focus:ring-1 focus:ring-slate-700 cursor-pointer [color-scheme:dark]"
                />
              </div>

              <div>
                <label className="text-[9px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-slate-300" /> Çıkış Tarihi
                </label>
                <input
                  type="date"
                  min={getNextDayString(searchCheckIn, todayStr)}
                  value={searchCheckOut}
                  onClick={(e) => (e.currentTarget as any).showPicker?.()}
                  onChange={(e) => setSearchCheckOut(e.target.value)}
                  className="w-full mt-1 px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-bold text-white shadow-xs focus:ring-1 focus:ring-slate-700 cursor-pointer [color-scheme:dark]"
                />
              </div>

              <div>
                <label className="text-[9px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Users className="w-3 h-3 text-slate-300" /> Yetişkin
                </label>
                <div className="flex items-center gap-1 mt-1 bg-slate-950 border border-slate-800 rounded-lg p-1">
                  <button
                    type="button"
                    onClick={() => setSearchAdults(prev => Math.max(1, prev - 1))}
                    className="w-6 h-6 rounded bg-slate-900 font-black text-xs text-slate-300 flex items-center justify-center hover:bg-slate-800 cursor-pointer"
                  >
                    -
                  </button>
                  <span className="flex-1 text-center font-black text-xs text-white">{searchAdults} Yetişkin</span>
                  <button
                    type="button"
                    onClick={() => setSearchAdults(prev => Math.min(8, prev + 1))}
                    className="w-6 h-6 rounded bg-slate-900 font-black text-xs text-slate-300 flex items-center justify-center hover:bg-slate-800 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div>
                <label className="text-[9px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Building2 className="w-3 h-3 text-slate-300" /> Pansiyon
                </label>
                <select
                  value={searchBoardType}
                  onChange={(e) => setSearchBoardType(e.target.value)}
                  className="w-full mt-1 px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-bold text-white shadow-xs focus:ring-1 focus:ring-slate-700 cursor-pointer"
                >
                  <option value="all">Tüm Pansiyonlar</option>
                  <option value="RO">Sadece Oda (RO)</option>
                  <option value="BB">Oda & Kahvaltı (BB)</option>
                  <option value="HB">Yarım Pansiyon (HB)</option>
                  <option value="FB">Tam Pansiyon (FB)</option>
                  <option value="AI">Her Şey Dahil (AI)</option>
                  <option value="UAI">Ultra Her Şey Dahil (UAI)</option>
                </select>
              </div>
            </div>

            {/* CHILD GUEST SELECTION */}
            <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Baby className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-xs font-black text-white">
                    Çocuk Misafir ({searchChildrenList.length})
                  </span>
                  <span className="text-[9px] font-bold bg-slate-800 text-slate-300 px-2 py-0.5 rounded-md border border-slate-700">
                    Yaş Grubu İndirimli
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onAddChild}
                  className="bg-slate-800 hover:bg-slate-700 text-white font-black px-2.5 py-1 rounded-lg text-[10px] uppercase tracking-wider border border-slate-700 transition-all flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Çocuk Ekle</span>
                </button>
              </div>

              {searchChildrenList.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {searchChildrenList.map((child, idx) => {
                    const ageInfo = calculateGuestAgeInfo(child.birth_date, dynamicAgePolicy);
                    return (
                      <div key={child.id} className="bg-slate-900 p-2 rounded-lg border border-slate-800 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-4 h-4 rounded-full bg-slate-800 text-slate-300 font-black text-[9px] flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <span className="block text-[9px] font-bold text-slate-400 uppercase">Doğum Tarihi</span>
                            <input
                              type="date"
                              value={child.birth_date}
                              onChange={(e) => onUpdateChildBirthDate(child.id, e.target.value)}
                              className="px-1.5 py-0.5 bg-slate-950 border border-slate-800 rounded text-xs font-bold text-white"
                            />
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <span className="text-[9px] font-bold bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded border border-slate-700">
                            {ageInfo.discountText}
                          </span>
                          <button
                            type="button"
                            onClick={() => onRemoveChild(child.id)}
                            className="text-slate-400 hover:text-rose-400 p-1 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-slate-800 pt-2.5 text-xs font-bold text-slate-400">
              <span className="flex items-center gap-1 text-slate-300 text-[11px]">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                {currentNights} Gece Konaklama
              </span>
              <a
                href="#rooms"
                className="bg-slate-100 hover:bg-white text-slate-950 font-black px-4 py-2 rounded-lg text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-sm"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Odaları Göster</span>
              </a>
            </div>
          </motion.div>
        )}

        {activeMode === 'menu' && store.whatsapp_number && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="flex items-center justify-center gap-3 pt-2"
          >
            <a
              href={`https://wa.me/${store.whatsapp_number.replace(/[^0-9+]/g, "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-slate-900/90 hover:bg-slate-800 border border-slate-800 text-slate-100 font-extrabold px-6 py-2.5 rounded-xl text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-lg"
            >
              <MessageCircle className="w-4 h-4 text-emerald-400" />
              <span>{isTr ? "Rezervasyon / İletişim" : "Make a Reservation"}</span>
            </a>
          </motion.div>
        )}
      </div>
    </section>
  );
};
