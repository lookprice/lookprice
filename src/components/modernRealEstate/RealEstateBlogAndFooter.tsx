import React from "react";
import { Facebook, Twitter, Instagram, Youtube, Linkedin } from "lucide-react";
import { Store } from "../../types";
import { LookPriceFooterBadge } from "../common/LookPriceFooterBadge";
import type { RealEstateLayoutConfig } from "./realEstateLayoutHelpers";

interface RealEstateBlogSectionProps {
  lang: string;
  blogs: any[];
  onSelectBlog: (blog: any) => void;
}

export const RealEstateBlogSection: React.FC<RealEstateBlogSectionProps> = ({
  lang,
  blogs,
  onSelectBlog,
}) => {
  return (
    <div className="space-y-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between border-b-2 border-slate-100 pb-8 gap-4">
        <div className="space-y-2">
          <h3 className="text-4xl font-black text-slate-900 uppercase tracking-tighter">
            {lang === "tr" ? "BLOG YAZILARIMIZ" : "OUR BLOG"}
          </h3>
          <div className="flex items-center gap-4">
            <div className="h-1 w-12 bg-rose-500 rounded-full"></div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-[0.2em]">
              {lang === "tr" ? "Güncel İçerikler" : "Latest Insights"}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {blogs.map((blog, i) => (
          <div
            key={i}
            onClick={() => onSelectBlog(blog)}
            className="group cursor-pointer space-y-4"
          >
            <div className="aspect-video bg-slate-100 rounded-3xl overflow-hidden relative">
              <img
                src={
                  blog.cover_image ||
                  "https://images.unsplash.com/photo-1582407947304-fd86f028f716?q=80&w=600"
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
              <h4 className="text-lg font-black text-slate-900 group-hover:text-indigo-600 transition-colors uppercase tracking-tight leading-snug line-clamp-2">
                {blog.title}
              </h4>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

interface RealEstateFooterProps {
  store: Store;
  lang: string;
  layoutConfig: RealEstateLayoutConfig;
  onOpenContent: (content: { title: string; content: string }, openDrawerModal?: boolean) => void;
}

export const RealEstateFooter: React.FC<RealEstateFooterProps> = ({
  store,
  lang,
  layoutConfig,
  onOpenContent,
}) => {
  return (
    <footer className="bg-slate-900 pt-12 pb-8 text-white mt-16">
      <div className="max-w-7xl mx-auto px-4 lg:px-8">
        {/* Güven ve Referanslar Bölümü */}
        <div className="py-8 bg-slate-800/80 rounded-[2rem] border border-slate-700/60 shadow-xl mb-12 backdrop-blur-md">
          <h2 className="text-xl font-black text-amber-400 text-center mb-6 uppercase tracking-widest">
            Güvenin Adresi
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 px-6">
            <div className="text-center p-4 bg-slate-900/50 rounded-2xl border border-slate-700/40">
              <div className="text-amber-400 font-black text-3xl mb-1">500+</div>
              <h3 className="font-bold text-white text-sm mb-0.5">Başarılı İşlem</h3>
              <p className="text-slate-400 text-[10px] uppercase tracking-widest font-semibold">
                Tecrübeli Portföy
              </p>
            </div>
            <div className="text-center p-4 bg-slate-900/50 rounded-2xl border border-slate-700/40">
              <div className="text-emerald-400 font-black text-3xl mb-1">%98</div>
              <h3 className="font-bold text-white text-sm mb-0.5">Memnuniyet</h3>
              <p className="text-slate-400 text-[10px] uppercase tracking-widest font-semibold">
                Şeffaf Süreç
              </p>
            </div>
            <div className="text-center p-4 bg-slate-900/50 rounded-2xl border border-slate-700/40">
              <div className="text-indigo-400 font-black text-3xl mb-1">15+</div>
              <h3 className="font-bold text-white text-sm mb-0.5">Yıllık Deneyim</h3>
              <p className="text-slate-400 text-[10px] uppercase tracking-widest font-semibold">
                Köklü Güven
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-8 pb-8 border-b border-slate-800 items-start">
          <div className="col-span-1 md:col-span-2 flex flex-col gap-4">
            <div className="flex flex-row items-center justify-between gap-4 w-full flex-nowrap">
              {store.logo_url ? (
                <img
                  src={store.logo_url}
                  className="h-20 sm:h-32 md:h-40 w-auto max-w-[50%] object-contain filter drop-shadow-[0_4px_24px_rgba(255,255,255,0.08)] align-middle shrink-0"
                  alt={store.name}
                />
              ) : (
                <h2 className="text-lg sm:text-2xl font-black italic tracking-tighter uppercase text-white shrink-0 truncate max-w-[50%]">
                  {store.name}
                </h2>
              )}
              <div className="flex gap-1.5 sm:gap-2 items-center shrink-0 flex-nowrap">
                {store.facebook_url && (
                  <a
                    href={store.facebook_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 bg-slate-800/50 rounded-lg hover:bg-indigo-600 text-slate-400 hover:text-white transition-all"
                  >
                    <Facebook className="w-4 h-4" />
                  </a>
                )}
                {store.instagram_url && (
                  <a
                    href={store.instagram_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 bg-slate-800/50 rounded-lg hover:bg-indigo-600 text-slate-400 hover:text-white transition-all"
                  >
                    <Instagram className="w-4 h-4" />
                  </a>
                )}
                {store.twitter_url && (
                  <a
                    href={store.twitter_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 bg-slate-800/50 rounded-lg hover:bg-indigo-600 text-slate-400 hover:text-white transition-all"
                  >
                    <Twitter className="w-4 h-4" />
                  </a>
                )}
                {store.youtube_url && (
                  <a
                    href={store.youtube_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 bg-slate-800/50 rounded-lg hover:bg-indigo-600 text-slate-400 hover:text-white transition-all"
                  >
                    <Youtube className="w-4 h-4" />
                  </a>
                )}
                {store.linkedin_url && (
                  <a
                    href={store.linkedin_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 bg-slate-800/50 rounded-lg hover:bg-indigo-600 text-slate-400 hover:text-white transition-all"
                  >
                    <Linkedin className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>
            {store.description && (
              <p className="text-xs font-bold text-slate-500 leading-relaxed uppercase max-w-md hidden md:block">
                {store.description}
              </p>
            )}
          </div>

          {layoutConfig.quickLinks && layoutConfig.quickLinks.length > 0 && (
            <div className="hidden md:block space-y-4">
              <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">
                {lang === "tr" ? "Hızlı Erişim" : "Quick Links"}
              </h4>
              <ul className="space-y-3 text-sm font-bold text-slate-400">
                {layoutConfig.quickLinks.map((link: any, idx: number) => (
                  <li
                    key={idx}
                    onClick={() => {
                      if (link.label === "İletişim" || link.label === "Contact") {
                        onOpenContent(
                          {
                            title: lang === "tr" ? "İletişim" : "Contact",
                            content: `<div class="space-y-4 text-slate-700">
                                        <p><strong>Adres:</strong> ${store.address || "Belirtilmedi"}</p>
                                        <p><strong>Telefon:</strong> ${store.phone || ""}</p>
                                        <p><strong>E-posta:</strong> ${store.email || ""}</p>
                                      </div>`,
                          },
                          true
                        );
                        return;
                      }
                      if (link.type === "url" || (link.url && link.url.length > 0)) {
                        if (link.url.startsWith("#")) {
                          const el = document.querySelector(link.url);
                          if (el) el.scrollIntoView({ behavior: "smooth" });
                        } else {
                          window.open(link.url, "_blank");
                        }
                      } else {
                        onOpenContent({ title: link.label, content: link.content }, false);
                      }
                    }}
                    className="hover:text-indigo-400 cursor-pointer transition-colors"
                  >
                    {link.label}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {layoutConfig.corporateLinks && layoutConfig.corporateLinks.length > 0 && (
            <div className="hidden md:block space-y-4">
              <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">
                {lang === "tr" ? "Kurumsal" : "Corporate"}
              </h4>
              <ul className="space-y-3 text-sm font-bold text-slate-400">
                {layoutConfig.corporateLinks.map((link: any, idx: number) => (
                  <li
                    key={idx}
                    onClick={() => {
                      if (link.type === "url" || (link.url && link.url.length > 0)) {
                        if (link.url.startsWith("#")) {
                          const el = document.querySelector(link.url);
                          if (el) el.scrollIntoView({ behavior: "smooth" });
                        } else {
                          window.open(link.url, "_blank");
                        }
                      } else {
                        onOpenContent({ title: link.label, content: link.content }, false);
                      }
                    }}
                    className="hover:text-indigo-400 cursor-pointer transition-colors"
                  >
                    {link.label}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-4">
            <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">
              {lang === "tr" ? "İletişim" : "Contact"}
            </h4>
            <div className="space-y-3 text-sm font-bold text-slate-400">
              {store.address && <p className="text-xs leading-relaxed">{store.address}</p>}
              <p className="text-xs">T: {store.phone}</p>
              <p className="text-xs">E: {store.email}</p>
            </div>
          </div>
        </div>
        <div className="pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest text-center">
            © {new Date().getFullYear()} {store.name}.{" "}
            {lang === "tr" ? "TÜM HAKLARI SAKLIDIR." : "ALL RIGHTS RESERVED."}
          </p>
        </div>
        <LookPriceFooterBadge />
      </div>
    </footer>
  );
};
