import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Facebook, Twitter, Instagram, Youtube, Linkedin } from "lucide-react";
import { Store } from "../../types";
import { sanitizeHtml } from "../../utils/sanitizeHtml";
import { BlogShowcaseModal } from "../BlogShowcaseModal";
import { LookPriceFooterBadge } from "../common/LookPriceFooterBadge";

interface AutomotiveFooterAndModalsProps {
  store: Store;
  lang: string;
  quickLinks?: any[];
  corporateLinks?: any[];
  activeContentMap: { title: string; content: string } | null;
  setActiveContentMap: (v: { title: string; content: string } | null) => void;
  selectedBlogPost: any;
  setSelectedBlogPost: (v: any) => void;
}

export const AutomotiveFooterAndModals: React.FC<AutomotiveFooterAndModalsProps> = ({
  store,
  lang,
  quickLinks = [],
  corporateLinks = [],
  activeContentMap,
  setActiveContentMap,
  selectedBlogPost,
  setSelectedBlogPost,
}) => {
  return (
    <>
      {/* Footer */}
      <footer className="bg-slate-900 pt-24 pb-12 text-white mt-32">
        <div className="max-w-7xl mx-auto px-4 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-12 sm:gap-8 pb-16 border-b border-slate-800 items-start">
            <div className="col-span-1 md:col-span-1 flex flex-col justify-center min-h-[140px] h-full">
              {store.logo_url ? (
                <img
                  src={store.logo_url}
                  className="h-28 md:h-36 lg:h-40 w-auto max-w-full object-contain filter drop-shadow-[0_4px_24px_rgba(255,255,255,0.08)] align-middle self-start"
                  alt={store.name}
                />
              ) : (
                <h2 className="text-3xl font-black italic tracking-tighter uppercase text-white">
                  {store.name}
                </h2>
              )}
            </div>

            <div className="space-y-6">
              <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">
                {lang === "tr" ? "SOSYAL MEDYA" : "SOCIAL MEDIA"}
              </h4>
              <div className="flex gap-4 pt-2 flex-wrap">
                {store.facebook_url && (
                  <a
                    href={store.facebook_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3 bg-slate-800/50 rounded-xl hover:bg-slate-800 transition-colors border border-slate-700 flex items-center justify-center text-slate-400 hover:text-white hover:scale-105 duration-300"
                  >
                    <Facebook className="w-5 h-5" />
                  </a>
                )}
                {store.twitter_url && (
                  <a
                    href={store.twitter_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3 bg-slate-800/50 rounded-xl hover:bg-slate-800 transition-colors border border-slate-700 flex items-center justify-center text-slate-400 hover:text-white hover:scale-105 duration-300"
                  >
                    <Twitter className="w-5 h-5" />
                  </a>
                )}
                {store.instagram_url && (
                  <a
                    href={store.instagram_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3 bg-slate-800/50 rounded-xl hover:bg-slate-800 transition-colors border border-slate-700 flex items-center justify-center text-slate-400 hover:text-white hover:scale-105 duration-300"
                  >
                    <Instagram className="w-5 h-5" />
                  </a>
                )}
                {store.youtube_url && (
                  <a
                    href={store.youtube_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3 bg-slate-800/50 rounded-xl hover:bg-slate-800 transition-colors border border-slate-700 flex items-center justify-center text-slate-400 hover:text-white hover:scale-105 duration-300"
                  >
                    <Youtube className="w-5 h-5" />
                  </a>
                )}
                {store.linkedin_url && (
                  <a
                    href={store.linkedin_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3 bg-slate-800/50 rounded-xl hover:bg-slate-800 transition-colors border border-slate-700 flex items-center justify-center text-slate-400 hover:text-white hover:scale-105 duration-300"
                  >
                    <Linkedin className="w-5 h-5" />
                  </a>
                )}
              </div>
            </div>

            {quickLinks && quickLinks.length > 0 && (
              <div className="space-y-6 flex-1">
                <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">
                  {lang === "tr" ? "Hızlı Erişim" : "Quick Links"}
                </h4>
                <ul className="space-y-4 text-sm font-bold text-slate-400">
                  {quickLinks.map((link: any, idx: number) => {
                    let label = link.label;
                    const lowerLabel = (label || "").toLowerCase();
                    if (
                      lowerLabel.includes("mülklerimiz") ||
                      lowerLabel.includes("portföyümüz") ||
                      lowerLabel.includes("emlak")
                    ) {
                      label = lang === "tr" ? "Araçlarımız" : "Our Vehicles";
                    } else if (lowerLabel.includes("bölgelerimiz")) {
                      label = lang === "tr" ? "Şubelerimiz" : "Our Branches";
                    }

                    return (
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
                            setActiveContentMap({ title: label, content: link.content });
                          }
                        }}
                        className="hover:text-amber-400 cursor-pointer transition-colors"
                      >
                        {label}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {corporateLinks && corporateLinks.length > 0 && (
              <div className="space-y-6 flex-1">
                <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">
                  {lang === "tr" ? "Kurumsal" : "Corporate"}
                </h4>
                <ul className="space-y-4 text-sm font-bold text-slate-400">
                  {corporateLinks.map((link: any, idx: number) => (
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
                          setActiveContentMap({ title: link.label, content: link.content });
                        }
                      }}
                      className="hover:text-amber-400 cursor-pointer transition-colors"
                    >
                      {link.label}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-6">
              <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">
                {lang === "tr" ? "İletişim" : "Contact"}
              </h4>
              <div className="space-y-4 text-sm font-bold text-slate-400">
                {store.address && <p>{store.address}</p>}
                <p>T: {store.phone}</p>
                <p>E: {store.email}</p>
              </div>
            </div>
          </div>
          <div className="pt-12 flex flex-col md:flex-row justify-between items-center gap-6">
            <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest text-center">
              © {new Date().getFullYear()} {store.name}.{" "}
              {lang === "tr" ? "TÜM HAKLARI SAKLIDIR." : "ALL RIGHTS RESERVED."}
            </p>
          </div>
          {/* LookPrice.net Parlak Yanıp-Sönen İmza */}
          <LookPriceFooterBadge />
        </div>
      </footer>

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

      <BlogShowcaseModal
        isOpen={!!selectedBlogPost}
        onClose={() => setSelectedBlogPost(null)}
        blog={selectedBlogPost}
        lang={lang}
      />
    </>
  );
};
