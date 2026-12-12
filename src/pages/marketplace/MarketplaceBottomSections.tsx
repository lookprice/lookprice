import React from "react";
import { Link } from "react-router-dom";
import {
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Play,
  Sparkles,
} from "lucide-react";
import { RadarShowcaseSlider } from "../../components/RadarShowcaseSlider";
import { MarketplaceStoryReels } from "../../components/marketplace/MarketplaceStoryReels";
import { DEFAULT_STORIES } from "./marketplaceHelpers";

interface MarketplaceBottomSectionsProps {
  featuredStores: any[];
  showFeaturedStores: boolean;
  setShowFeaturedStores: (val: boolean) => void;
  cardBg: string;
  selectedStory: any | null;
  setSelectedStory: (story: any | null) => void;
  isDarkMode: boolean;
  portalNews: any[];
}

export const MarketplaceBottomSections: React.FC<MarketplaceBottomSectionsProps> = ({
  featuredStores,
  showFeaturedStores,
  setShowFeaturedStores,
  cardBg,
  selectedStory,
  setSelectedStory,
  isDarkMode,
  portalNews,
}) => {
  return (
    <>
      {/* ÖNE ÇIKAN SPONSOR MAĞAZALAR VİTRİNİ */}
      {featuredStores && featuredStores.length > 0 && (
        <section className="mt-12 mb-8 bg-slate-100/80 dark:bg-slate-900/60 p-4 md:p-5 rounded-3xl border border-amber-500/20 shadow-md">
          <div
            onClick={() => setShowFeaturedStores(!showFeaturedStores)}
            className="flex items-center justify-between cursor-pointer select-none group"
          >
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-amber-500/10 rounded-xl border border-amber-500/30 text-amber-500 dark:text-amber-400 group-hover:scale-105 transition-transform">
                <Sparkles className="w-4 h-4 text-amber-500 dark:text-amber-400" />
              </div>
              <div>
                <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <span>Ortaklarımız</span>
                  <span className="px-2 py-0.5 bg-amber-500/20 text-amber-600 dark:text-amber-400 rounded-full text-[10px] font-black border border-amber-500/30">
                    {featuredStores.length} Mağaza
                  </span>
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium hidden sm:block">
                  Doğrulanmış kurumsal emlak ve oto galeri partner mağazalarımız
                </p>
              </div>
            </div>

            <button
              type="button"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 rounded-xl text-xs font-black border border-amber-500/30 transition-all cursor-pointer shrink-0"
            >
              <span>{showFeaturedStores ? "Gizle" : "Göster"}</span>
              {showFeaturedStores ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>

          {showFeaturedStores && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-4 pt-4 border-t border-slate-200 dark:border-slate-800/80">
              {featuredStores.map((store) => {
                const isAuto = store.store_type === 'motor_vehicle' || store.sector === 'automotive' || store.sub_sector === 'vehicle' || store.store_type === 'vehicle';
                const isGeneral = store.store_type === 'retail' || store.store_type === 'general';
                const partnerSectorLabel = isAuto ? 'Oto Galeri' : isGeneral ? 'Perakende Mağaza' : 'Emlak Ofisi';
                return (
                  <Link
                    key={store.id}
                    to={`/s/${store.slug}`}
                    className={`${cardBg} rounded-2xl p-4 hover:border-amber-500/50 transition-all group flex flex-col justify-between`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-black text-amber-600 dark:text-amber-400">{store.name}</span>
                        <span className="text-[10px] font-bold text-slate-500 uppercase">{partnerSectorLabel}</span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                        {store.enrakipsiz_featured_title || "Kurumsal üye mağazamızı ziyaret ederek özel ilanlarımızı inceleyin."}
                      </p>
                    </div>
                    <span className="mt-4 text-[11px] font-extrabold text-blue-600 dark:text-blue-400 group-hover:underline flex items-center gap-1">
                      Mağazayı İncele &rarr;
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 15-Second Short Video Reels Story Strip */}
      <section className="mt-12 mb-8">
        <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-800/80">
          <div className="flex items-center gap-2 text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
            <div className="w-7 h-7 rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center">
              <Play className="w-4 h-4 text-rose-500 animate-pulse fill-rose-500" />
            </div>
            <span className="text-slate-900 dark:text-white font-black">
              Canlı Portföy Reels & Video Turlar
            </span>
          </div>
          <span className="text-xs text-amber-400 font-extrabold px-3 py-1 bg-amber-500/10 border border-amber-500/20 rounded-full flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>15 Sn Dikey Turlar</span>
          </span>
        </div>

        <MarketplaceStoryReels
          stories={DEFAULT_STORIES}
          selectedStory={selectedStory}
          onSelectStory={setSelectedStory}
          isDarkMode={isDarkMode}
        />
      </section>

      {/* REGIONAL RADAR SHOWCASE SLIDER */}
      {portalNews && portalNews.length > 0 && (
        <section className="my-12">
          <RadarShowcaseSlider radarNews={portalNews} />
        </section>
      )}

      {/* SEO COMPLIANT ~500+ WORD TEXT & FAQ SECTION */}
      <section className={`my-16 p-6 md:p-8 rounded-3xl border ${cardBg}`}>
        <div className="max-w-4xl mx-auto space-y-6 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
            <p className="text-xs md:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              <strong className="text-slate-900 dark:text-white font-black">Enrakipsiz.com</strong>, Türkiye ve KKTC genelindeki yetkili emlak danışmanları, inşaat firmaları ve kurumsal oto galeri mağazalarının güncel portföylerini tek bir dijital fihrist çatısı altında buluşturan yenilikçi bir ilan ve pazar yeridir. Sistemimiz üzerinde yer alan tüm satılık daire, kiralık konut, arsa, işyeri ve ikinci el vasıta ilanları, doğrudan yetkili üye mağazalarımız tarafından anlık olarak güncellenmektedir.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-base font-extrabold text-amber-600 dark:text-amber-400 mb-2">🏠 Emlak & Gayrimenkul Klasörü</h3>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Emlak fihristimiz altında satılık konutlar, eşyalı kiralık daireler, kampüslere yakın öğrenci stüdyoları, deniz manzaralı villalar, arsa ve ticari mülkler kategorize edilmiş olarak sunulmaktadır. Filtreleme seçeneklerimiz sayesinde oda sayısı, eşya durumu, bölge ve fiyat aralıklarına göre saniyeler içinde aradığınız mülke ulaşabilirsiniz.
              </p>
            </div>

            <div>
              <h3 className="text-base font-extrabold text-rose-600 dark:text-rose-400 mb-2">🚗 Vasıta & Oto Galeri Klasörü</h3>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Otomotiv fihristimizde son gelen ikinci el araçlar, acil satılık ve fiyatı düşen otomobiller, ilk araç alacaklara özel bütçe dostu seçenekler, az yakan dizel ve hibrit modeller ile SUV ve ticari araçlar yer alır. Tüm araçlar mağaza güvencesiyle sergilenir.
              </p>
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-6">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <span>Sıkça Sorulan Sorular (SSS)</span>
            </h3>
            <div className="space-y-4 text-xs md:text-sm">
              <div className="p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-2xl border border-slate-200 dark:border-slate-800">
                <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm">1. Enrakipsiz portalındaki ilanlar güvenilir mi?</h4>
                <p className="mt-1 text-slate-600 dark:text-slate-300 text-xs leading-relaxed">
                  Evet. Portalımızda yalnızca onaylı ve yetkili kurumsal mağazaların portföyleri yayınlanır. Bireysel sahte ilanlara izin verilmez.
                </p>
              </div>
              <div className="p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-2xl border border-slate-200 dark:border-slate-800">
                <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm">2. Mağaza açarak ilanlarımı nasıl yayınlayabilirim?</h4>
                <p className="mt-1 text-slate-600 dark:text-slate-300 text-xs leading-relaxed">
                  Emlak ofisiniz veya oto galeriniz için mağaza paneliniz üzerinden portföyünüzü eklediğinizde ilanlarınız otomatik olarak enrakipsiz.com portalında yayına alınır.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
