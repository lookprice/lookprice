import React from "react";
import { Check, Globe, Search, Type } from "lucide-react";
import {
  EditingLinkInfo,
  FooterLinkItem,
  WebContent,
} from "./portfolioWebsiteTypes";

interface PortfolioInfraStepProps {
  lang: string;
  useCustomDomain: boolean;
  setUseCustomDomain: (val: boolean) => void;
  storeSlug: string;
  setStoreSlug: (val: string) => void;
  customDomain: string;
  setCustomDomain: (val: string) => void;
  currentUrl: string;
  content: WebContent;
  quickLinks: FooterLinkItem[];
  setQuickLinks: React.Dispatch<React.SetStateAction<FooterLinkItem[]>>;
  corporateLinks: FooterLinkItem[];
  setCorporateLinks: React.Dispatch<React.SetStateAction<FooterLinkItem[]>>;
  onOpenEditor: (info: EditingLinkInfo) => void;
}

export const PortfolioInfraStep: React.FC<PortfolioInfraStepProps> = ({
  lang,
  useCustomDomain,
  setUseCustomDomain,
  storeSlug,
  setStoreSlug,
  customDomain,
  setCustomDomain,
  currentUrl,
  content,
  quickLinks,
  setQuickLinks,
  corporateLinks,
  setCorporateLinks,
  onOpenEditor,
}) => {
  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest flex items-center gap-2">
            <Globe className="h-4 w-4 text-indigo-500" />
            {lang === "tr" ? "YAYIN BAĞLANTISI" : "PUBLISH LINK"}
          </h3>
        </div>

        <div className="space-y-6">
          {/* LookPrice Slug Link */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                {lang === "tr"
                  ? "Standart Mağaza Linki (Ücretsiz)"
                  : "Standard Store Link (Free)"}
              </label>
              <div
                className={`h-4 w-8 rounded-full flex items-center transition-colors p-0.5 cursor-pointer ${!useCustomDomain ? "bg-indigo-500" : "bg-slate-200"}`}
                onClick={() => setUseCustomDomain(false)}
              >
                <div
                  className={`h-3 w-3 bg-white rounded-full shadow-sm transition-transform ${!useCustomDomain ? "translate-x-4" : "translate-x-0"}`}
                ></div>
              </div>
            </div>
            <div
              className={`p-4 rounded-2xl border transition-all ${!useCustomDomain ? "bg-indigo-50 border-indigo-200" : "bg-slate-50 border-slate-100 opacity-50"}`}
            >
              <div className="flex items-center">
                <span className="text-xs font-bold text-slate-400">
                  lookprice.net/s/
                </span>
                <input
                  value={storeSlug}
                  onChange={(e) => setStoreSlug(e.target.value)}
                  disabled={useCustomDomain}
                  className="bg-transparent text-xs font-black text-indigo-900 outline-none w-full border-b border-indigo-200/50 focus:border-indigo-400 transition-colors px-1"
                />
              </div>
            </div>
          </div>

          <div className="h-px w-full bg-slate-100"></div>

          {/* Custom Domain Input */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                {lang === "tr"
                  ? "Özel Domain (Cloudflare)"
                  : "Custom Domain (Cloudflare)"}
                <span className="bg-amber-100 text-amber-600 text-[8px] px-1.5 py-0.5 rounded-md">
                  PRO
                </span>
              </label>
              <div
                className={`h-4 w-8 rounded-full flex items-center transition-colors p-0.5 cursor-pointer ${useCustomDomain ? "bg-indigo-500" : "bg-slate-200"}`}
                onClick={() => setUseCustomDomain(true)}
              >
                <div
                  className={`h-3 w-3 bg-white rounded-full shadow-sm transition-transform ${useCustomDomain ? "translate-x-4" : "translate-x-0"}`}
                ></div>
              </div>
            </div>

            <div
              className={`space-y-4 transition-all ${useCustomDomain ? "opacity-100" : "opacity-40 pointer-events-none"}`}
            >
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <input
                  value={customDomain}
                  onChange={(e) => setCustomDomain(e.target.value)}
                  placeholder="ornek-emlak.com"
                  className="bg-transparent text-xs font-black text-slate-900 outline-none w-full"
                />
              </div>
              <div className="space-y-2">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                  {lang === "tr" ? "DNS DURUMU" : "DNS STATUS"}
                </p>
                <div className="p-3 bg-slate-900 rounded-xl font-mono text-[9px] text-emerald-400 space-y-1">
                  <p>
                    CNAME {customDomain || "domain.com"} → nodes.lookprice.net
                  </p>
                  <p>
                    {lang === "tr"
                      ? "Durum: Güvenli Sunucu Yönlendirmesi Hazır"
                      : "Status: Proxy Domain Ready"}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-xl border border-emerald-100">
                <span className="text-[9px] font-black text-emerald-600 uppercase">
                  SSL / TLS
                </span>
                <span className="text-[9px] font-black text-emerald-600 uppercase">
                  {lang === "tr" ? "ŞİFRELİ & KORUMALI" : "ENCRYPTED"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest mb-6 flex items-center gap-2">
          <Search className="h-4 w-4 text-indigo-500" />
          {lang === "tr" ? "SEO VE GOOGLE ÖNİZLEME" : "SEO & GOOGLE PREVIEW"}
        </h3>
        <div className="space-y-4">
          <div className="p-4 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            <p className="text-blue-700 text-sm font-medium leading-tight mb-1 truncate">
              {content.hero.title} | {content.trustSlogan}
            </p>
            <p className="text-emerald-700 text-[10px] mb-1">
              https://{currentUrl}
            </p>
            <p className="text-slate-500 text-[10px] line-clamp-2">
              {lang === "tr"
                ? "Bölgenin en seçkin portföyü. Ekibimizle birlikte güvenli yatırım adımlarını keşfedin."
                : "The most exclusive portfolio in the region. Discover safe investment steps with our team."}
            </p>
          </div>
          <input
            placeholder="SEO Meta Title"
            className="w-full p-3 bg-slate-50 border border-slate-100 rounded-xl text-xs font-medium outline-none"
          />
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest mb-6 flex items-center gap-2">
          <Globe className="h-4 w-4 text-indigo-500" />
          {lang === "tr" ? "ALT BİLGİ (FOOTER) LİNKLERİ" : "FOOTER LINKS"}
        </h3>
        <div className="space-y-6">
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
              {lang === "tr" ? "Hızlı Erişim" : "Quick Links"}
            </label>
            <div className="space-y-2">
              {quickLinks.map((link, idx) => (
                <div
                  key={idx}
                  className="flex gap-2 items-center bg-slate-50 border border-slate-100 rounded-xl p-2"
                >
                  <input
                    value={link.label}
                    onChange={(e) =>
                      setQuickLinks((prev) =>
                        prev.map((l, i) =>
                          i === idx ? { ...l, label: e.target.value } : l,
                        ),
                      )
                    }
                    placeholder="Label"
                    className="w-1/3 p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold shrink-0 outline-none"
                  />
                  {link.type === "content" ? (
                    <button
                      onClick={() =>
                        onOpenEditor({ list: "quick", index: idx })
                      }
                      className="flex-1 p-2 bg-indigo-50 border border-indigo-100 text-indigo-700 hover:bg-indigo-100 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all text-center"
                    >
                      <Type className="h-3 w-3" /> Düzenle
                    </button>
                  ) : (
                    <input
                      value={link.url}
                      onChange={(e) =>
                        setQuickLinks((prev) =>
                          prev.map((l, i) =>
                            i === idx ? { ...l, url: e.target.value } : l,
                          ),
                        )
                      }
                      placeholder="URL (# veya link)"
                      className="flex-1 p-2 bg-white border border-slate-200 rounded-lg text-xs font-medium outline-none"
                    />
                  )}
                  <select
                    value={link.type || "url"}
                    onChange={(e) =>
                      setQuickLinks((prev) =>
                        prev.map((l, i) =>
                          i === idx
                            ? {
                                ...l,
                                type: e.target.value as "url" | "content",
                              }
                            : l,
                        ),
                      )
                    }
                    className="bg-white border border-slate-200 text-slate-600 text-[9px] font-bold rounded-lg p-2 outline-none cursor-pointer"
                  >
                    <option value="url">URL</option>
                    <option value="content">İçerik</option>
                  </select>
                  <button
                    onClick={() =>
                      setQuickLinks((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="px-2.5 py-2 bg-red-50 text-red-500 rounded-lg hover:bg-red-100 transition-colors font-black text-[10px]"
                  >
                    X
                  </button>
                </div>
              ))}
              <button
                onClick={() =>
                  setQuickLinks((prev) => [
                    ...prev,
                    { label: "Yeni Link", url: "#", type: "url" },
                  ])
                }
                className="text-[10px] font-black text-indigo-500 uppercase tracking-widest hover:text-indigo-600 transition-colors pt-2"
              >
                + {lang === "tr" ? "EKLE" : "ADD"}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
              {lang === "tr" ? "Kurumsal" : "Corporate"}
            </label>
            <div className="space-y-2">
              {corporateLinks.map((link, idx) => (
                <div
                  key={idx}
                  className="flex gap-2 items-center bg-slate-50 border border-slate-100 rounded-xl p-2"
                >
                  <input
                    value={link.label}
                    onChange={(e) =>
                      setCorporateLinks((prev) =>
                        prev.map((l, i) =>
                          i === idx ? { ...l, label: e.target.value } : l,
                        ),
                      )
                    }
                    placeholder="Label"
                    className="w-1/3 p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold shrink-0 outline-none"
                  />
                  {link.type === "content" ? (
                    <button
                      onClick={() =>
                        onOpenEditor({ list: "corporate", index: idx })
                      }
                      className="flex-1 p-2 bg-indigo-50 border border-indigo-100 text-indigo-700 hover:bg-indigo-100 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all text-center"
                    >
                      <Type className="h-3 w-3" /> Düzenle
                    </button>
                  ) : (
                    <input
                      value={link.url}
                      onChange={(e) =>
                        setCorporateLinks((prev) =>
                          prev.map((l, i) =>
                            i === idx ? { ...l, url: e.target.value } : l,
                          ),
                        )
                      }
                      placeholder="URL (# veya link)"
                      className="flex-1 p-2 bg-white border border-slate-200 rounded-lg text-xs font-medium outline-none"
                    />
                  )}
                  <select
                    value={link.type || "url"}
                    onChange={(e) =>
                      setCorporateLinks((prev) =>
                        prev.map((l, i) =>
                          i === idx
                            ? {
                                ...l,
                                type: e.target.value as "url" | "content",
                              }
                            : l,
                        ),
                      )
                    }
                    className="bg-white border border-slate-200 text-slate-600 text-[9px] font-bold rounded-lg p-2 outline-none cursor-pointer"
                  >
                    <option value="url">URL</option>
                    <option value="content">İçerik</option>
                  </select>
                  <button
                    onClick={() =>
                      setCorporateLinks((prev) =>
                        prev.filter((_, i) => i !== idx),
                      )
                    }
                    className="px-2.5 py-2 bg-red-50 text-red-500 rounded-lg hover:bg-red-100 transition-colors font-black text-[10px]"
                  >
                    X
                  </button>
                </div>
              ))}
              <button
                onClick={() =>
                  setCorporateLinks((prev) => [
                    ...prev,
                    { label: "Yeni Link", url: "#", type: "url" },
                  ])
                }
                className="text-[10px] font-black text-indigo-500 uppercase tracking-widest hover:text-indigo-600 transition-colors pt-2"
              >
                + {lang === "tr" ? "EKLE" : "ADD"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface PortfolioLaunchStepProps {
  lang: string;
  storeName: string;
  useCustomDomain: boolean;
  currentUrl: string;
}

export const PortfolioLaunchStep: React.FC<PortfolioLaunchStepProps> = ({
  lang,
  storeName,
  useCustomDomain,
  currentUrl,
}) => {
  return (
    <div className="bg-white p-8 rounded-3xl border border-slate-900 bg-slate-900 text-white space-y-6">
      <div className="h-16 w-16 bg-emerald-500 rounded-2xl flex items-center justify-center mx-auto shadow-2xl shadow-emerald-500/50">
        <Check className="h-8 w-8 text-white" />
      </div>
      <div className="text-center space-y-2">
        <h4 className="text-lg font-black uppercase tracking-tighter">
          HER ŞEY HAZIR!
        </h4>
        <p className="text-[10px] font-medium text-slate-400 leading-relaxed">
          Tüm fazlar tamamlandı. Sitenizi yayınladığınızda{" "}
          <strong className="text-white">{storeName} Portföy</strong> gücüyle
          yayına girecektir.
          {useCustomDomain
            ? " DNS yönlendirmeleri tamamlandıysa siteniz kısa süre içinde aktif olacaktır."
            : " Mağaza linkiniz hemen aktif olacaktır."}
        </p>
      </div>
      <a
        href={`https://${currentUrl}`}
        target="_blank"
        rel="noreferrer"
        className="w-full py-4 bg-indigo-600 rounded-2xl text-white text-[11px] font-black uppercase tracking-[0.2em] hover:bg-indigo-700 transition-all flex items-center justify-center gap-2"
      >
        <Globe className="h-4 w-4" />
        {lang === "tr" ? "YAYINLA VE CANLIYA AL" : "LAUNCH WEBSITE"}
      </a>
    </div>
  );
};
