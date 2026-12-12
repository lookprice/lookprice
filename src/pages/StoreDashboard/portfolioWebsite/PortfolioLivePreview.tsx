import React from "react";
import {
  ArrowRight,
  Facebook,
  Globe,
  Instagram,
  Layout,
  Map,
  MessageCircle,
  SlidersHorizontal,
  Twitter,
} from "lucide-react";
import { sanitizeHtml } from "../../../utils/sanitizeHtml";
import { LookPriceFooterBadge } from "../../../components/common/LookPriceFooterBadge";
import {
  FooterLinkItem,
  SectionConfig,
  TeamMember,
  WebContent,
} from "./portfolioWebsiteTypes";

interface PortfolioLivePreviewProps {
  lang: string;
  currentUrl: string;
  logoUrl: string;
  originalBranding: any;
  isAutomotive: boolean;
  sections: SectionConfig[];
  banners: string[];
  content: WebContent;
  gridLayout: string;
  featuredCount: number;
  radarNews: any[];
  blogs: any[];
  team: TeamMember[];
  quickLinks: FooterLinkItem[];
  corporateLinks: FooterLinkItem[];
}

export const PortfolioLivePreview: React.FC<PortfolioLivePreviewProps> = ({
  lang,
  currentUrl,
  logoUrl,
  originalBranding,
  isAutomotive,
  sections,
  banners,
  content,
  gridLayout,
  featuredCount,
  radarNews,
  blogs,
  team,
  quickLinks,
  corporateLinks,
}) => {
  return (
    <div className="xl:col-span-8">
      <div className="bg-slate-900 rounded-[3rem] border-[16px] border-slate-800 shadow-2xl overflow-hidden min-h-[850px] flex flex-col sticky top-6">
        {/* Premium Browser UI */}
        <div className="bg-slate-800 p-5 flex items-center gap-4 border-b border-slate-700/50">
          <div className="flex gap-2">
            <div className="h-2.5 w-2.5 rounded-full bg-red-400"></div>
            <div className="h-2.5 w-2.5 rounded-full bg-amber-400"></div>
            <div className="h-2.5 w-2.5 rounded-full bg-emerald-400"></div>
          </div>
          <div className="bg-slate-900/60 flex-1 py-1.5 rounded-2xl flex items-center justify-center gap-2 group cursor-pointer border border-slate-700/50">
            <Globe className="h-3 w-3 text-slate-600 group-hover:text-indigo-400 transition-colors" />
            <span className="text-[11px] font-bold text-slate-500 tracking-tight">
              {currentUrl}
            </span>
          </div>
        </div>

        {/* Master Website Live View */}
        <div className="flex-1 bg-white overflow-y-auto max-h-[750px] custom-scrollbar scroll-smooth relative">
          {/* Fake Header/Navbar */}
          <div className="absolute top-0 left-0 w-full z-40 bg-transparent flex flex-col items-start p-6">
            <div className="flex flex-col items-start gap-4">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  className="h-16 max-w-[240px] md:h-24 md:max-w-[400px] object-contain drop-shadow"
                />
              ) : (
                <div className="h-12 w-12 bg-white/90 backdrop-blur rounded-xl flex items-center justify-center shadow-lg">
                  <Layout className="h-6 w-6 text-indigo-600" />
                </div>
              )}

              {/* Social Buttons under logo */}
              <div className="flex gap-2 pl-1">
                <div className="p-1.5 bg-white/10 backdrop-blur-md border border-white/20 rounded-lg shadow-lg hover:bg-white/20 transition-colors cursor-pointer">
                  <Instagram className="w-3.5 h-3.5 text-white" />
                </div>
                <div className="p-1.5 bg-white/10 backdrop-blur-md border border-white/20 rounded-lg shadow-lg hover:bg-white/20 transition-colors cursor-pointer">
                  <Facebook className="w-3.5 h-3.5 text-white" />
                </div>
                <div className="p-1.5 bg-white/10 backdrop-blur-md border border-white/20 rounded-lg shadow-lg hover:bg-white/20 transition-colors cursor-pointer">
                  <Twitter className="w-3.5 h-3.5 text-white" />
                </div>
                <div className="p-1.5 bg-white/10 backdrop-blur-md border border-white/20 rounded-lg shadow-lg hover:bg-white/20 transition-colors cursor-pointer">
                  <MessageCircle className="w-3.5 h-3.5 text-white" />
                </div>
              </div>
            </div>

            <div className="absolute top-6 right-6 flex items-center gap-6">
              <div className="hidden md:flex items-center gap-6">
                <span className="text-white/80 text-[10px] font-black uppercase tracking-widest hover:text-white cursor-pointer transition-colors shadow-sm">
                  {lang === "tr" ? "ANA SAYFA" : "HOME"}
                </span>
                <span className="text-white/80 text-[10px] font-black uppercase tracking-widest hover:text-white cursor-pointer transition-colors shadow-sm">
                  {lang === "tr" ? "PORTFÖY" : "PORTFOLIO"}
                </span>
                <span className="text-white/80 text-[10px] font-black uppercase tracking-widest hover:text-white cursor-pointer transition-colors shadow-sm">
                  {lang === "tr" ? "İLETİŞİM" : "CONTACT"}
                </span>
                <div className="bg-white/10 backdrop-blur-md border border-white/20 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest cursor-pointer ml-2">
                  MENU
                </div>
              </div>
              <div className="md:hidden">
                <div className="bg-white/10 backdrop-blur-md border border-white/20 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest cursor-pointer">
                  MENU
                </div>
              </div>
            </div>
          </div>

          {/* Hero Container */}
          {sections.find((s) => s.id === "hero")?.enabled && (
            <div className="h-[450px] relative flex flex-col items-center justify-center p-12 text-center">
              <div
                className="absolute inset-0 transition-opacity duration-1000"
                style={{
                  backgroundImage: `url(${banners.length > 0 ? banners[0] : content.hero.bgImage})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }}
              ></div>
              <div className="absolute inset-0 bg-gradient-to-b from-slate-950/70 via-slate-950/35 to-white/95"></div>

              <div className="relative z-10 space-y-8 max-w-2xl transform translate-y-4">
                <h1 className="text-5xl md:text-7xl font-black text-white uppercase tracking-tighter leading-[0.85] drop-shadow-2xl">
                  {content.hero.title}
                </h1>
                <p className="text-white/90 text-base md:text-lg font-bold max-w-lg mx-auto leading-relaxed italic drop-shadow-lg">
                  "{content.hero.subtitle}"
                </p>
              </div>
            </div>
          )}

          {/* Advanced Search Strip */}
          {sections.find((s) => s.id === "search")?.enabled && (
            <div className="px-12 -mt-12 relative z-30">
              <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.12)] grid grid-cols-4 gap-6">
                {(isAutomotive
                  ? lang === "tr"
                    ? ["MARKA", "MODEL", "BÜTÇE", "MODEL YILI"]
                    : ["BRAND", "MODEL", "BUDGET", "YEAR"]
                  : lang === "tr"
                    ? ["LOKASYON", "TÜR", "BÜTÇE", "ODA SAYISI"]
                    : ["LOCATION", "TYPE", "BUDGET", "ROOMS"]
                ).map((filt, idx) => (
                  <div
                    key={filt}
                    className={`group cursor-pointer ${idx < 3 ? "border-r border-slate-100" : ""}`}
                  >
                    <p className="text-[9px] font-black text-slate-400 tracking-[0.2em] mb-1">
                      {filt}
                    </p>
                    <div className="flex items-center justify-between pr-4">
                      <span className="text-xs font-black text-slate-900">
                        {lang === "tr" ? "Seçiniz" : "Select"}
                      </span>
                      <SlidersHorizontal className="h-3 w-3 text-slate-300 group-hover:text-indigo-500 transition-colors" />
                    </div>
                  </div>
                ))}
                <button className="col-span-4 bg-slate-900 text-white py-4 rounded-3xl text-[11px] font-black uppercase tracking-[0.4em] mt-2 hover:bg-indigo-600 transition-all shadow-xl shadow-slate-200">
                  {isAutomotive
                    ? lang === "tr"
                      ? "HAYALİNDEKİ ARACI BUL"
                      : "FIND YOUR VEHICLE"
                    : lang === "tr"
                      ? "HAYALİNDEKİ MÜLKÜ BUL"
                      : "FIND YOUR DREAM"}
                </button>
              </div>
            </div>
          )}

          <div className="p-16 space-y-32">
            {/* Stats */}
            {sections.find((s) => s.id === "stats")?.enabled && (
              <div className="grid grid-cols-4 gap-12 border-y border-slate-50 py-12">
                {content.stats.map((st, i) => (
                  <div key={i} className="text-center group">
                    <p className="text-4xl font-black text-slate-900 mb-1 group-hover:scale-110 transition-transform">
                      {st.value}
                    </p>
                    <div className="h-1 w-6 bg-indigo-500 mx-auto mb-3 rounded-full"></div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      {st.label}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Portfolio/Listing Grid Preview */}
            {sections.find((s) => s.id === "portfolio")?.enabled && (
              <div className="space-y-12">
                <div className="flex flex-col md:flex-row md:items-end justify-between border-b-2 border-slate-50 pb-8 gap-4">
                  <div className="space-y-2">
                    <h3 className="text-3xl font-black text-slate-900 uppercase tracking-tighter">
                      {lang === "tr" ? "GÜNCEL PORTFÖY" : "LATEST LISTINGS"}
                    </h3>
                    <div className="flex items-center gap-4">
                      <div className="h-1 w-12 bg-indigo-600 rounded-full"></div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">
                        {lang === "tr"
                          ? `${originalBranding?.store_name || originalBranding?.name || "Seçkin Mağaza"} Entegre Veri Akışı`
                          : `${originalBranding?.store_name || originalBranding?.name || "Premium Store"} Integrated Data Feed`}
                      </p>
                    </div>
                  </div>
                  <button className="px-8 py-3 bg-slate-900 text-white text-[11px] font-black rounded-2xl uppercase tracking-[0.2em] shadow-xl shadow-slate-200 hover:bg-indigo-600 transition-all flex items-center gap-3">
                    {lang === "tr" ? "TÜMÜNÜ İNCELE" : "EXPLORE ALL"}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                <div
                  className={`grid gap-10 ${gridLayout === "masonry" ? "grid-cols-2 md:grid-cols-3" : "grid-cols-2"}`}
                >
                  {Array.from({ length: featuredCount }).map((_, i) => (
                    <div key={i} className="group cursor-pointer">
                      <div
                        className={`bg-slate-50 rounded-[2.5rem] overflow-hidden relative shadow-2xl shadow-indigo-100/20 group-hover:shadow-indigo-200/40 transition-all duration-500 ${gridLayout === "masonry" && i % 2 === 0 ? "aspect-[3/4]" : "aspect-video md:aspect-[16/11]"}`}
                      >
                        <div
                          className="h-full w-full bg-cover bg-center transition-transform duration-[2s] group-hover:scale-110"
                          style={{
                            backgroundImage: `url(${
                              isAutomotive
                                ? i % 2 === 0
                                  ? "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1000&q=80"
                                  : "https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1000&q=80"
                                : i % 2 === 0
                                  ? "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?q=80&w=1000&auto=format&fit=crop"
                                  : "https://images.unsplash.com/photo-1613490493576-7fde63acd811?q=80&w=1000&auto=format&fit=crop"
                            })`,
                          }}
                        ></div>
                        <div className="absolute top-6 left-6 flex gap-2">
                          <div className="bg-white/95 backdrop-blur-md px-4 py-2 rounded-xl text-[9px] font-black text-slate-900 uppercase tracking-widest shadow-sm">
                            {isAutomotive
                              ? lang === "tr"
                                ? "YENİ KONDU"
                                : "LIKE NEW"
                              : i % 2 === 0
                                ? lang === "tr"
                                  ? "SATILIK"
                                  : "FOR SALE"
                                : lang === "tr"
                                  ? "KİRALIK"
                                  : "FOR RENT"}
                          </div>
                        </div>
                        <div className="absolute bottom-0 left-0 w-full p-8 bg-gradient-to-t from-slate-900/90 via-slate-900/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                          <button className="w-full py-3 bg-white text-slate-900 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-slate-900/20">
                            {lang === "tr" ? "DETAYLARI GÖR" : "VIEW DETAILS"}
                          </button>
                        </div>
                      </div>
                      <div className="mt-6 space-y-2">
                        <div className="flex justify-between items-start">
                          <h4 className="text-xl font-black text-slate-900 uppercase tracking-tight group-hover:text-indigo-600 transition-colors">
                            {isAutomotive
                              ? i % 2 === 0
                                ? "Porsche 911 Turbo S Coupe"
                                : "Mercedes-AMG GT Coupe"
                              : i % 2 === 0
                                ? lang === "tr"
                                  ? "Lüks Sahil Villası"
                                  : "Beachfront Villa"
                                : lang === "tr"
                                  ? "Modern Loft"
                                  : "Urban Loft"}
                          </h4>
                          <div className="text-right">
                            <p className="text-lg font-black text-indigo-600">
                              {isAutomotive
                                ? `€${185 + i * 95},000`
                                : `€${250 + i * 35},000`}
                            </p>
                            <p className="text-[10px] font-bold text-slate-400 line-through">
                              {isAutomotive
                                ? `€${205 + i * 95},000`
                                : `€${280 + i * 35},000`}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4 text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-50 w-fit px-3 py-1.5 rounded-lg border border-slate-100">
                          <span className="flex items-center gap-1.5">
                            <Map className="h-3 w-3 text-indigo-500" />{" "}
                            {isAutomotive ? "GİRNE" : "GIRNE"}
                          </span>
                          <div className="h-3 w-px bg-slate-200"></div>
                          <span className="flex items-center gap-1.5">
                            <Layout className="h-3 w-3 text-indigo-500" />{" "}
                            {isAutomotive
                              ? "2024 MODEL • COUPE"
                              : "4+1 LUXURY"}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* News Section */}
            {sections.find((s) => s.id === "news")?.enabled && (
              <div className="space-y-12 bg-slate-900 -mx-10 px-10 py-16 -mt-10 overflow-hidden relative">
                <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-3xl translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>
                <div className="flex flex-col md:flex-row md:items-end justify-between border-b border-slate-800 pb-8 gap-4 relative z-10">
                  <div className="space-y-2">
                    <h3 className="text-3xl font-black text-white uppercase tracking-tighter">
                      {lang === "tr" ? "BÖLGESEL RADAR" : "REGIONAL RADAR"}
                    </h3>
                    <div className="flex items-center gap-4">
                      <div className="h-1 w-12 bg-indigo-500 rounded-full"></div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                        {lang === "tr"
                          ? "Canlı Haber Akışı"
                          : "Live News Feed"}
                      </p>
                    </div>
                  </div>
                  <button className="px-8 py-3 bg-white/10 text-white text-[11px] font-black rounded-2xl uppercase tracking-[0.2em] hover:bg-indigo-600 transition-all flex items-center gap-3 backdrop-blur-md border border-white/5">
                    {lang === "tr" ? "TÜMÜNÜ İNCELE" : "READ ALL"}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
                  {(radarNews && radarNews.length > 0
                    ? radarNews.slice(0, 3).map((newsItem) => ({
                        title: newsItem.title,
                        categories:
                          newsItem.tags && newsItem.tags.length > 0
                            ? newsItem.tags.slice(0, 2)
                            : [
                                lang === "tr"
                                  ? "Bölgesel Gelişme"
                                  : "Haber",
                              ],
                        date:
                          newsItem.date ||
                          (lang === "tr" ? "Yeni" : "Recent"),
                        img:
                          newsItem.image_url ||
                          "https://images.unsplash.com/photo-1574362848149-11496d93a7c7?q=80&w=800",
                      }))
                    : [
                        {
                          title:
                            lang === "tr"
                              ? "Girne Yeni İmar Planı Açıklandı, Yatırımcılar Odaklanıyor"
                              : "Kyrenia New Zoning Plan Announced",
                          categories: ["İmar Durumu", "Sıcak"],
                          date: "2 Saat Önce",
                          img: "https://images.unsplash.com/photo-1574362848149-11496d93a7c7?q=80&w=800",
                        },
                        {
                          title:
                            lang === "tr"
                              ? "Lefkoşa Kredi Faizlerinde Son Durum: Alım Fırsatı Mı?"
                              : "Nicosia Credit Rates Update: Is it a Buying Opportunity?",
                          categories: ["Finans", "Fırsat"],
                          date: "5 Saat Önce",
                          img: "https://images.unsplash.com/photo-1554469384-e58fac16e23a?q=80&w=800",
                        },
                        {
                          title:
                            lang === "tr"
                              ? "Yeni Marina Projesi Çevresinde Emlak Değerleri Artıyor"
                              : "Real Estate Values Rising Around New Marina Project",
                          categories: ["Bölgesel Gelişme", "Vizyon"],
                          date: "1 Gün Önce",
                          img: "https://images.unsplash.com/photo-1563842145396-85750036ee7f?q=80&w=800",
                        },
                      ]
                  ).map((newsItem, i) => (
                    <div
                      key={i}
                      className="group cursor-pointer flex flex-col bg-slate-800/50 border border-slate-700/50 rounded-3xl overflow-hidden hover:bg-slate-800 hover:border-indigo-500/50 transition-all"
                    >
                      <div className="h-48 relative overflow-hidden">
                        <div
                          className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-110"
                          style={{
                            backgroundImage: `url(${newsItem.img})`,
                          }}
                        ></div>
                        <div className="absolute top-4 left-4 flex flex-wrap gap-1">
                          {(newsItem.categories || []).map(
                            (cat: any, ci: number) => (
                              <div
                                key={ci}
                                className="bg-indigo-600/90 backdrop-blur-sm px-2.5 py-1 rounded-lg text-[8px] font-black text-white uppercase tracking-widest shadow-lg border border-indigo-400/30"
                              >
                                {cat}
                              </div>
                            ),
                          )}
                        </div>
                      </div>
                      <div className="p-6 space-y-4 flex-1 flex flex-col">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                          {newsItem.date}
                        </p>
                        <h4 className="text-sm font-black text-white leading-snug group-hover:text-indigo-400 transition-colors">
                          {newsItem.title}
                        </h4>
                        <div className="mt-auto pt-4 flex items-center justify-between border-t border-slate-700/50 text-[10px] font-bold text-slate-400">
                          <span className="uppercase tracking-widest flex items-center gap-1.5 hover:text-white transition-colors">
                            {lang === "tr"
                              ? "Detayları Okuyun"
                              : "Read Details"}
                          </span>
                          <ArrowRight className="h-3 w-3 group-hover:translate-x-1 transition-transform text-indigo-400" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Blog Section */}
            {sections.find((s) => s.id === "blog")?.enabled && (
              <div className="space-y-12">
                <div className="flex flex-col md:flex-row md:items-end justify-between border-b border-slate-200 pb-8 gap-4">
                  <div className="space-y-2">
                    <h3 className="text-3xl font-black text-slate-900 uppercase tracking-tighter">
                      {lang === "tr" ? "BLOG YAZILARIMIZ" : "OUR BLOG"}
                    </h3>
                    <div className="flex items-center gap-4">
                      <div className="h-1 w-12 bg-rose-500 rounded-full"></div>
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">
                        {lang === "tr"
                          ? "Güncel İçerikler"
                          : "Latest Insights"}
                      </p>
                    </div>
                  </div>
                  <button className="px-8 py-3 bg-slate-900 text-white text-[11px] font-black rounded-2xl uppercase tracking-[0.2em] hover:bg-rose-500 transition-all flex items-center gap-3">
                    {lang === "tr" ? "DEVAMINI OKU" : "VIEW ALL POSTS"}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {(blogs.length > 0
                    ? blogs
                    : [
                        {
                          title:
                            lang === "tr"
                              ? "Harika Bir Mülk Nasıl Değerlenir?"
                              : "How to Value a Great Property?",
                          summary:
                            lang === "tr"
                              ? "Doğru bir değerleme için sektörel tecrübe ve bölge hakimeyi gerekir..."
                              : "Industry experience is required for an accurate valuation...",
                          date: "12 Eki 2026",
                          img: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=800",
                        },
                        {
                          title:
                            lang === "tr"
                              ? "Geleceğin Yatırım Noktaları"
                              : "Future Investment Spots",
                          summary:
                            lang === "tr"
                              ? "Yabancı yatırımcıların son dönemde yöneldiği trend lokasyonlar..."
                              : "Trending locations foreign investors are turning to lately...",
                          date: "08 Eki 2026",
                          img: "https://images.unsplash.com/photo-1570129477492-45c003edd2be?q=80&w=800",
                        },
                        {
                          title:
                            lang === "tr"
                              ? "Ev Sahibi Olacakların Bilmesi Gerekenler"
                              : "Things to Know Before Buying",
                          summary:
                            lang === "tr"
                              ? "İlk evinizi alırken hukuksal süreçte eksik adım atmayın..."
                              : "Do not miss legal steps when buying your first home...",
                          date: "28 Eyl 2026",
                          img: "https://images.unsplash.com/photo-1560518883-ce09059eeffa?q=80&w=800",
                        },
                      ]
                  ).map((blog, i) => (
                    <div
                      key={i}
                      className="group cursor-pointer flex flex-col bg-white border border-slate-200 rounded-3xl overflow-hidden hover:shadow-2xl hover:shadow-rose-500/10 transition-all duration-300"
                    >
                      <div className="h-56 relative overflow-hidden">
                        <div
                          className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
                          style={{
                            backgroundImage: `url(${blog.image_url || blog.img || "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=800"})`,
                          }}
                        ></div>
                      </div>
                      <div className="p-6 space-y-4 flex-1 flex flex-col">
                        <p className="text-[10px] font-black text-rose-500 uppercase tracking-widest">
                          {blog.date ||
                            new Date(blog.created_at).toLocaleDateString()}
                        </p>
                        <h4 className="text-lg font-black text-slate-900 leading-snug group-hover:text-rose-600 transition-colors">
                          {blog.title}
                        </h4>
                        <p
                          className="text-xs text-slate-500 leading-relaxed max-w-sm line-clamp-2"
                          dangerouslySetInnerHTML={{
                            __html: sanitizeHtml(
                              blog.summary ||
                                (blog.content
                                  ? blog.content
                                      .replace(/<[^>]*>?/gm, "")
                                      .substring(0, 100) + "..."
                                  : ""),
                            ),
                          }}
                        ></p>
                        <div className="mt-auto pt-4 flex items-center justify-between border-t border-slate-100 text-[10px] font-bold text-slate-400">
                          <span className="uppercase tracking-widest flex items-center gap-1.5 hover:text-slate-900 transition-colors">
                            {lang === "tr"
                              ? "Okumaya Devam Et"
                              : "Continue Reading"}
                          </span>
                          <ArrowRight className="h-3 w-3 group-hover:translate-x-2 transition-transform text-rose-500" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Trust Anchor Team Section */}
            {sections.find((s) => s.id === "team")?.enabled && (
              <div className="space-y-16">
                <div className="text-center space-y-4 max-w-xl mx-auto">
                  <div className="h-0.5 w-12 bg-indigo-600 mx-auto"></div>
                  <h3 className="text-3xl font-black text-slate-900 uppercase tracking-tighter leading-none">
                    {lang === "tr"
                      ? "GÜVEN BİZİM GENETİĞİMİZDE VAR"
                      : "TRUST IS IN OUR DNA"}
                  </h3>
                  <p className="text-xs font-bold text-slate-400 leading-relaxed">
                    {lang === "tr"
                      ? "Brokerlarımızın 10 yıllık tecrübesiyle, her mülk bir hikaye ve doğru yatırımdır."
                      : "Our brokers bring a decade of experience to every listing."}
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-12">
                  {team.map((tm, idx) => (
                    <div key={idx} className="group cursor-pointer">
                      <div className="aspect-[3/4] bg-slate-50 rounded-[3rem] overflow-hidden relative shadow-2xl shadow-indigo-100/50 group-hover:-translate-y-4 transition-all duration-700">
                        <img
                          src={tm.image}
                          className="h-full w-full object-cover grayscale-[30%] group-hover:grayscale-0 transition-all duration-700 scale-105"
                          alt={tm.name}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-indigo-900/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                      </div>
                      <div className="mt-8 text-center space-y-1">
                        <p className="text-sm font-black text-slate-900 uppercase tracking-tight">
                          {tm.name}
                        </p>
                        <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">
                          {tm.role}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Modern Footer */}
          <div className="bg-slate-900 pt-20 pb-12 px-12 relative overflow-hidden text-white text-left mt-16 rounded-t-[3rem]">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-indigo-600/10 blur-[120px] rounded-full pointer-events-none"></div>
            <div className="relative z-10">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-12 pb-16 border-b border-slate-800">
                <div className="col-span-1 space-y-6">
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      className="h-28 md:h-40 max-w-[320px] object-contain"
                    />
                  ) : (
                    <h2 className="text-3xl font-black italic tracking-tighter uppercase">
                      {originalBranding?.store_name ||
                        originalBranding?.name ||
                        "SEÇKİN MAĞAZA"}
                    </h2>
                  )}

                  {/* Social Buttons elegant position */}
                  <div className="flex gap-4 pt-1">
                    <div className="p-2.5 bg-slate-800/30 backdrop-blur-sm rounded-xl border border-slate-700/50 hover:bg-slate-800 transition-colors cursor-pointer group">
                      <Instagram className="w-4 h-4 text-slate-400 group-hover:text-white" />
                    </div>
                    <div className="p-2.5 bg-slate-800/30 backdrop-blur-sm rounded-xl border border-slate-700/50 hover:bg-slate-800 transition-colors cursor-pointer group">
                      <Facebook className="w-4 h-4 text-slate-400 group-hover:text-white" />
                    </div>
                    <div className="p-2.5 bg-slate-800/30 backdrop-blur-sm rounded-xl border border-slate-700/50 hover:bg-slate-800 transition-colors cursor-pointer group">
                      <Twitter className="w-4 h-4 text-slate-400 group-hover:text-white" />
                    </div>
                    <div className="p-2.5 bg-slate-800/30 backdrop-blur-sm rounded-xl border border-slate-700/50 hover:bg-slate-800 transition-colors cursor-pointer group">
                      <MessageCircle className="w-4 h-4 text-slate-400 group-hover:text-white" />
                    </div>
                  </div>
                </div>
                <div className="col-span-1 space-y-6">
                  <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">
                    {lang === "tr" ? "Hızlı Erişim" : "Quick Links"}
                  </h4>
                  <ul className="space-y-4 text-xs font-bold text-slate-400">
                    {quickLinks.map((link, idx) => (
                      <li
                        key={idx}
                        className="hover:text-indigo-400 cursor-pointer transition-colors"
                      >
                        {link.label}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="col-span-1 space-y-6">
                  <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">
                    {lang === "tr" ? "Kurumsal" : "Corporate"}
                  </h4>
                  <ul className="space-y-4 text-xs font-bold text-slate-400">
                    {corporateLinks.map((link, idx) => (
                      <li
                        key={idx}
                        className="hover:text-indigo-400 cursor-pointer transition-colors"
                      >
                        {link.label}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-8 flex justify-between items-center gap-6">
                <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest break-words w-1/2">
                  © {new Date().getFullYear()}{" "}
                  {originalBranding?.store_name ||
                    originalBranding?.name ||
                    "SEÇKİN MAĞAZA"}
                  .{" "}
                  {lang === "tr"
                    ? "TÜM HAKLARI SAKLIDIR."
                    : "ALL RIGHTS RESERVED."}
                </p>
              </div>
              {/* LookPrice.net Parlak Yanıp-Sönen İmza */}
              <LookPriceFooterBadge />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
