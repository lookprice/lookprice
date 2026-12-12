import React from "react";
import { MapPin, Share2, Car, Zap, Fuel } from "lucide-react";
import { Store, Product } from "../../types";
import { formatTransmission, formatFuelType } from "../../utils/formatUtils";
import { getLocalizedProductName } from "../../utils/storefrontTranslation";

interface AutomotivePortfolioSectionProps {
  store: Store;
  lang: string;
  gridMode: string;
  filteredProducts: Product[];
  visibleCount: number;
  setVisibleCount: React.Dispatch<React.SetStateAction<number>>;
  formatPrice: (value: number, curr?: string) => string;
  onViewProduct: (product: Product) => void;
  handleShare: (e: React.MouseEvent, p: Product) => void;
}

export const AutomotivePortfolioSection: React.FC<AutomotivePortfolioSectionProps> = ({
  store,
  lang,
  gridMode,
  filteredProducts,
  visibleCount,
  setVisibleCount,
  formatPrice,
  onViewProduct,
  handleShare,
}) => {
  return (
    <div id="listings-section" className="space-y-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between border-b-2 border-slate-100 pb-8 gap-4">
        <div className="space-y-2">
          <h3 className="text-4xl font-black text-slate-900 uppercase tracking-tighter">
            {lang === "tr" ? "GALERİMİZ VE ARAÇLARIMIZ" : "OUR VEHICLES"}
          </h3>
          <div className="flex items-center gap-4">
            <div className="h-1 w-12 bg-amber-500 rounded-full"></div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-[0.2em]">
              {lang === "tr" ? "PRESTİJLİ MOTORLU TAŞITLAR" : "SELECT AUTO COLLECTION"}
            </p>
          </div>
        </div>
      </div>

      {filteredProducts.length === 0 ? (
        <div className="text-center py-20 border-2 border-dashed border-slate-100 rounded-[3rem] bg-slate-50/50">
          <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">
            {lang === "tr" ? "Aramanıza uygun araç bulunamadı." : "No matching vehicles found."}
          </p>
        </div>
      ) : (
        <div
          className={`grid gap-10 ${
            gridMode === "masonry" ? "grid-cols-2 md:grid-cols-3" : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
          }`}
        >
          {filteredProducts.slice(0, visibleCount).map((p, i) => {
            const priceStr = formatPrice(p.price, store?.currency || p.currency);
            return (
              <div
                key={p.id}
                onClick={() => onViewProduct(p)}
                className="group bg-white rounded-[3rem] overflow-hidden border border-slate-100 hover:border-slate-200 hover:shadow-[0_32px_64px_-12px_rgba(0,0,0,0.06)] transition-all duration-500 cursor-pointer flex flex-col justify-between"
              >
                <div
                  className={`relative overflow-hidden ${
                    gridMode === "masonry"
                      ? i % 2 === 0
                        ? "aspect-[3/4]"
                        : "aspect-square"
                      : "aspect-[16/11]"
                  }`}
                >
                  <div
                    className="h-full w-full bg-cover bg-center transition-transform duration-[2s] group-hover:scale-110"
                    style={{
                      backgroundImage: `url(${
                        p.image_url ||
                        "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1000"
                      })`,
                    }}
                  ></div>
                  <div className="absolute top-6 left-6 flex gap-2">
                    <span className="bg-white/95 backdrop-blur-md px-4 py-2 rounded-xl text-[9px] font-black text-slate-900 uppercase tracking-widest shadow-sm">
                      {p.sector_data?.year || (p as any).year || "2024"} MODEL
                    </span>
                  </div>
                  <div className="absolute top-6 right-6 z-10">
                    <button
                      onClick={(e) => handleShare(e, p)}
                      className="p-2.5 bg-white/95 backdrop-blur-md hover:bg-amber-100 rounded-xl text-slate-800 hover:text-amber-600 transition-all shadow-md active:scale-95 flex items-center justify-center border border-slate-100/50"
                      title={lang === "tr" ? "Paylaş" : "Share"}
                    >
                      <Share2 className="w-4.5 h-4.5" />
                    </button>
                  </div>
                </div>
                <div className="mt-8 space-y-3 px-6 pb-8">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-black tracking-wider uppercase text-slate-400">
                    <span className="font-mono text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-100 font-bold">
                      #{p.reference_no || p.id}
                    </span>
                    <span>{p.sector_data?.brand || (p as any).brand || "CAR"}</span>
                  </div>

                  <h4 className="text-[14px] md:text-[15px] font-extrabold tracking-tight text-slate-900 uppercase group-hover:text-amber-500 transition-colors leading-snug line-clamp-2 min-h-[40px] flex items-center">
                    <a
                      href={`${
                        typeof window !== "undefined" && window.location.pathname.startsWith("/s/")
                          ? `/s/${window.location.pathname.split("/")[2]}`
                          : ""
                      }/p/${encodeURIComponent(
                        String(p.id).startsWith("v_") ? p.id : `v_${(p as any).db_id || p.id}`
                      )}`}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onViewProduct(p);
                      }}
                      className="inherit"
                    >
                      {getLocalizedProductName(p, lang)}
                    </a>
                  </h4>

                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 bg-slate-50 px-3 py-2 rounded-2xl border border-slate-100/80">
                    <MapPin className="w-4 h-4 text-slate-500 shrink-0" />
                    <span className="truncate">
                      {p.location || (lang === "tr" ? "Lefkoşa" : "Nicosia")}
                    </span>
                  </div>

                  {/* Vehicle Specific Details row */}
                  <div className="flex flex-wrap items-center gap-2 py-1.5 border-y border-slate-100 text-[10px] font-semibold text-slate-600">
                    {(p.sector_data?.brand || (p as any).brand) && (
                      <span className="flex items-center gap-1 text-slate-700">
                        <Car className="w-3 h-3 text-slate-400 shrink-0" />
                        {p.sector_data?.brand || (p as any).brand}
                      </span>
                    )}
                    {(p.sector_data?.model || (p as any).model) && (
                      <>
                        <span className="text-slate-300">·</span>
                        <span className="flex items-center gap-1 text-slate-700">
                          {p.sector_data?.model || (p as any).model}
                        </span>
                      </>
                    )}
                    {(p.sector_data?.transmission || (p as any).transmission) && (
                      <>
                        <span className="text-slate-300">·</span>
                        <span className="flex items-center gap-1 text-slate-600">
                          <Zap className="w-3 h-3 text-amber-500 shrink-0" />
                          {formatTransmission(
                            p.sector_data?.transmission || (p as any).transmission,
                            lang
                          )}
                        </span>
                      </>
                    )}
                    {(p.sector_data?.fuel || p.sector_data?.fuel_type || (p as any).fuel) && (
                      <>
                        <span className="text-slate-300">·</span>
                        <span className="flex items-center gap-1 text-slate-600">
                          <Fuel className="w-3 h-3 text-slate-400 shrink-0" />
                          {formatFuelType(
                            p.sector_data?.fuel || p.sector_data?.fuel_type || (p as any).fuel,
                            lang
                          )}
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <p className="text-xl font-black text-amber-600 tracking-tight">{priceStr}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {filteredProducts.length > visibleCount && (
        <div className="mt-16 flex justify-center">
          <button
            onClick={() => setVisibleCount((prev) => prev + 12)}
            className="px-8 py-3 bg-amber-500 text-white font-black text-xs uppercase tracking-widest rounded-2xl hover:bg-amber-600 transition-colors shadow-lg shadow-amber-500/20 hover:-translate-y-1"
          >
            {lang === "tr" ? "Daha Fazla Göster" : "Load More"}
          </button>
        </div>
      )}
    </div>
  );
};

interface AutomotiveBlogAndTeamProps {
  lang: string;
  showBlog: boolean;
  showTeam: boolean;
  blogs: any[];
  onSelectBlog: (blog: any) => void;
  team: Array<{ id: string; name: string; role: string; image: string }>;
}

export const AutomotiveBlogAndTeamSection: React.FC<AutomotiveBlogAndTeamProps> = ({
  lang,
  showBlog,
  showTeam,
  blogs,
  onSelectBlog,
  team,
}) => {
  return (
    <>
      {showBlog && (
        <div className="space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between border-b-2 border-slate-100 pb-8 gap-4">
            <div className="space-y-2">
              <h3 className="text-4xl font-black text-slate-900 uppercase tracking-tighter">
                {lang === "tr" ? "BLOG YAZILARIMIZ" : "OUR BLOG"}
              </h3>
              <div className="flex items-center gap-4">
                <div className="h-1 w-12 bg-amber-500 rounded-full"></div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-[0.2em]">
                  {lang === "tr" ? "Otomotiv Gelişmeleri" : "Auto Industry Insights"}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {blogs.map((blog, i) => (
              <div key={i} onClick={() => onSelectBlog(blog)} className="group cursor-pointer space-y-4">
                <div className="aspect-video bg-slate-100 rounded-3xl overflow-hidden relative">
                  <img
                    src={
                      blog.cover_image ||
                      "https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=600&q=80"
                    }
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    alt={blog.title}
                  />
                </div>
                <div className="space-y-2">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    {new Date(blog.created_at || "").toLocaleDateString(
                      lang === "tr" ? "tr-TR" : "en-US"
                    )}
                  </p>
                  <h4 className="text-lg font-black text-slate-900 group-hover:text-amber-500 transition-colors uppercase tracking-tight leading-snug line-clamp-2">
                    {blog.title}
                  </h4>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {showTeam && (
        <div className="space-y-16">
          <div className="text-center space-y-4 max-w-2xl mx-auto">
            <div className="h-1 w-16 bg-amber-500 mx-auto"></div>
            <h3 className="text-4xl font-black text-slate-900 uppercase tracking-tighter leading-none">
              {lang === "tr" ? "HIZMET VE GÜVEN" : "SERVICE & CONFIDENCE"}
            </h3>
            <p className="text-base font-bold text-slate-500 leading-relaxed">
              {lang === "tr"
                ? "Satış temsilcilerimizle hayalinizdeki araca güvenli yoldan ulaşın."
                : "Enabling you to reach your select condition vehicle with complete safety."}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {team.map((tm, idx) => (
              <div key={idx} className="group cursor-pointer">
                <div className="aspect-[3/4] bg-slate-100 rounded-[3rem] overflow-hidden relative shadow-xl hover:-translate-y-4 transition-all duration-700">
                  <img
                    src={tm.image}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src =
                        "https://images.unsplash.com/photo-1560250097-0b93528c311a?q=80&w=400";
                    }}
                    className="h-full w-full object-cover grayscale-[20%] group-hover:grayscale-0 transition-all duration-700 scale-105"
                    alt={tm.name}
                  />
                </div>
                <div className="mt-8 text-center space-y-2">
                  <p className="text-xl font-black text-slate-900 uppercase tracking-tight">
                    {tm.name}
                  </p>
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                    {tm.role}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
};
