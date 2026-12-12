import React from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  MessageCircle,
  CheckCircle2,
  ChevronRight,
  ChevronDown,
  ShieldCheck,
  Award,
  ArrowUpRight,
  Image as ImageIcon,
  FileText,
  HelpCircle,
  BookOpen,
  Check,
  HeartHandshake,
  Compass,
} from "lucide-react";
import { BlogPost } from "../../types";
import {
  CorporateWebsiteConfig,
  CorporateServiceItem,
  CorporateCustomPage,
  CorporateGalleryImage,
  CorporatePalette,
} from "./corporateConfigAndTheme";

interface CorporateContentSectionsProps {
  config: CorporateWebsiteConfig;
  palette: CorporatePalette;
  isDark: boolean;
  lang: string;
  displayStoreName: string;
  getWhatsAppUrl: (customMsg?: string) => string;
  setSelectedServiceModal: (srv: CorporateServiceItem | null) => void;
  setActiveCustomPage: (page: CorporateCustomPage | null) => void;
  galleryCategories: string[];
  galleryCategory: string;
  setGalleryCategory: (cat: string) => void;
  filteredGalleryImages: CorporateGalleryImage[];
  setLightboxImage: (img: CorporateGalleryImage | null) => void;
  blogPosts: BlogPost[];
  setSelectedBlogPost: (post: BlogPost | null) => void;
  faqList: Array<{ q?: string; question?: string; a?: string; answer?: string }>;
  openFaqIdx: number | null;
  setOpenFaqIdx: (idx: number | null) => void;
}

export const CorporateContentSections: React.FC<CorporateContentSectionsProps> = ({
  config,
  palette,
  isDark,
  lang,
  displayStoreName,
  getWhatsAppUrl,
  setSelectedServiceModal,
  setActiveCustomPage,
  galleryCategories,
  galleryCategory,
  setGalleryCategory,
  filteredGalleryImages,
  setLightboxImage,
  blogPosts,
  setSelectedBlogPost,
  faqList,
  openFaqIdx,
  setOpenFaqIdx,
}) => {
  return (
    <>
      {/* 2. HİZMETLERİMİZ (SERVICES SECTION) */}
      {config.services_section?.enabled !== false && (
        <section
          id="hizmetlerimiz"
          className={`py-20 sm:py-28 px-4 sm:px-6 lg:px-8 ${isDark ? "bg-slate-950" : "bg-white"}`}
        >
          <div className="max-w-7xl mx-auto space-y-14">
            <div className="text-center max-w-3xl mx-auto space-y-3">
              {config.services_section?.badge && (
                <span
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-widest border ${palette.badgeBg}`}
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>{config.services_section.badge}</span>
                </span>
              )}
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight">
                {config.services_section?.title || "Hizmetlerimiz"}
              </h2>
              {config.services_section?.subtitle && (
                <p
                  className={`text-sm sm:text-base leading-relaxed ${
                    isDark ? "text-slate-400" : "text-slate-600"
                  }`}
                >
                  {config.services_section.subtitle}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {(config.services_section?.items || []).map((srv, idx) => (
                <motion.div
                  key={srv.id || idx}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.45, delay: idx * 0.08 }}
                  whileHover={{ y: -6 }}
                  className={`group rounded-3xl overflow-hidden border transition-all duration-300 flex flex-col ${
                    isDark
                      ? "bg-slate-900/90 border-slate-800 hover:border-emerald-500/40 shadow-xl"
                      : "bg-stone-50/70 border-slate-200/90 hover:border-emerald-600/40 hover:shadow-2xl shadow-md"
                  }`}
                >
                  <div
                    onClick={() => setSelectedServiceModal(srv)}
                    className="relative h-60 w-full overflow-hidden bg-slate-900 cursor-pointer"
                  >
                    <img
                      src={
                        srv.image_url ||
                        "https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=1000&q=80"
                      }
                      alt={srv.title}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
                    {srv.badge && (
                      <span className="absolute top-4 left-4 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-amber-500 text-slate-950 shadow-md">
                        {srv.badge}
                      </span>
                    )}
                    <div className="absolute bottom-4 left-4 right-4 text-white">
                      <h3 className="text-xl font-black tracking-tight leading-snug group-hover:text-amber-300 transition-colors">
                        {srv.title}
                      </h3>
                      {srv.subtitle && (
                        <p className="text-xs text-slate-200 font-semibold mt-0.5">{srv.subtitle}</p>
                      )}
                    </div>
                  </div>

                  <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                    <div className="space-y-4">
                      <p
                        className={`text-sm leading-relaxed line-clamp-4 ${
                          isDark ? "text-slate-300" : "text-slate-600"
                        }`}
                      >
                        {srv.description}
                      </p>

                      {Array.isArray(srv.features) && srv.features.filter(Boolean).length > 0 && (
                        <ul className="space-y-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                          {srv.features
                            .filter(Boolean)
                            .slice(0, 4)
                            .map((feat, fIdx) => (
                              <li key={fIdx} className="flex items-start gap-2 text-xs font-bold">
                                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                                <span className={isDark ? "text-slate-200" : "text-slate-700"}>{feat}</span>
                              </li>
                            ))}
                        </ul>
                      )}
                    </div>

                    <div className="pt-4 border-t border-slate-200/70 dark:border-slate-800 flex items-center gap-2.5">
                      <a
                        href={getWhatsAppUrl(
                          srv.whatsapp_message ||
                            `Merhaba ${displayStoreName}, "${srv.title}" hizmetiniz hakkında bilgi almak istiyorum.`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 py-3 px-4 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white font-black text-xs flex items-center justify-center gap-2 shadow-sm transition-all"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>{srv.cta_text || "WhatsApp Bilgi Al"}</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => setSelectedServiceModal(srv)}
                        className={`px-3.5 py-3 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                          isDark
                            ? "border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                        }`}
                        title="Detayları Gör"
                      >
                        Detay
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 3. HAKKIMIZDA (ABOUT US & CORPORATE TRUST SECTION) */}
      {config.about_section?.enabled !== false && (
        <section
          id="hakkimizda"
          className={`py-20 sm:py-28 px-4 sm:px-6 lg:px-8 border-t ${
            isDark ? "bg-slate-900/50 border-slate-800/80" : "bg-stone-100/80 border-slate-200/70"
          }`}
        >
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <motion.div
                initial={{ opacity: 0, x: -24 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6 }}
                className="lg:col-span-5 relative"
              >
                <div className="relative rounded-3xl overflow-hidden shadow-2xl border-4 border-white dark:border-slate-800 aspect-[4/5]">
                  <img
                    src={
                      config.about_section?.image_url ||
                      "https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=1200&q=85"
                    }
                    alt={config.about_section?.title || "Hakkımızda"}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
                </div>

                {config.about_section?.experience_badge_value && (
                  <motion.div
                    whileHover={{ scale: 1.04 }}
                    className={`absolute -bottom-6 -right-4 sm:right-6 p-5 sm:p-6 rounded-3xl text-white shadow-2xl bg-gradient-to-br ${palette.gradientAccent} border-2 border-white/20 max-w-[230px]`}
                  >
                    <div className="text-3xl sm:text-4xl font-black text-amber-300 leading-none">
                      {config.about_section.experience_badge_value}
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-white mt-1.5 leading-snug">
                      {config.about_section.experience_badge_label || "Yıllık Güven & Tecrübe"}
                    </div>
                  </motion.div>
                )}
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 24 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6 }}
                className="lg:col-span-7 space-y-6"
              >
                {config.about_section?.badge && (
                  <span
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-widest border ${palette.badgeBg}`}
                  >
                    <HeartHandshake className="w-3.5 h-3.5" />
                    <span>{config.about_section.badge}</span>
                  </span>
                )}

                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight">
                  {config.about_section?.title || "Hakkımızda"}
                </h2>

                {config.about_section?.subtitle && (
                  <p className={`text-base sm:text-lg font-bold ${palette.primaryText}`}>
                    {config.about_section.subtitle}
                  </p>
                )}

                <div
                  className={`space-y-4 text-sm sm:text-base leading-relaxed whitespace-pre-line ${
                    isDark ? "text-slate-300" : "text-slate-600"
                  }`}
                >
                  {config.about_section?.content}
                </div>

                {(config.about_section?.mission_text || config.about_section?.vision_text) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    {config.about_section?.mission_text && (
                      <div
                        className={`p-5 rounded-2xl border ${
                          isDark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200/90 shadow-xs"
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-2">
                          <ShieldCheck className="w-5 h-5 text-emerald-500" />
                          <h4 className="text-sm font-black uppercase tracking-wider">
                            {config.about_section.mission_title || "Misyonumuz"}
                          </h4>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                          {config.about_section.mission_text}
                        </p>
                      </div>
                    )}
                    {config.about_section?.vision_text && (
                      <div
                        className={`p-5 rounded-2xl border ${
                          isDark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200/90 shadow-xs"
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-2">
                          <Compass className="w-5 h-5 text-amber-500" />
                          <h4 className="text-sm font-black uppercase tracking-wider">
                            {config.about_section.vision_title || "Vizyonumuz"}
                          </h4>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                          {config.about_section.vision_text}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {Array.isArray(config.about_section?.highlights) &&
                  config.about_section.highlights.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                      {config.about_section.highlights.map((hl, i) => (
                        <div key={i} className="flex items-start gap-3">
                          <div className="w-7 h-7 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                            <Check className="w-4 h-4 stroke-[3]" />
                          </div>
                          <div>
                            <h5 className="text-sm font-black">{hl.title}</h5>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{hl.description}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
              </motion.div>
            </div>
          </div>
        </section>
      )}

      {/* 4. CUSTOM PAGES SHOWCASE */}
      {Array.isArray(config.custom_pages) && config.custom_pages.length > 0 && (
        <section
          className={`py-20 px-4 sm:px-6 lg:px-8 border-t ${
            isDark ? "bg-slate-950 border-slate-800" : "bg-white border-slate-200/70"
          }`}
        >
          <div className="max-w-7xl mx-auto space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-widest border ${palette.badgeBg}`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>KURUMSAL BİLGİ & REHBER SAYFALARI</span>
                </span>
                <h2 className="text-2xl sm:text-4xl font-black tracking-tight mt-2">
                  Bilgi Merkezi & Özel Sayfalarımız
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {config.custom_pages.map((page) => (
                <motion.div
                  key={page.id}
                  whileHover={{ y: -4 }}
                  onClick={() => {
                    setActiveCustomPage(page);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className={`rounded-3xl overflow-hidden border cursor-pointer transition-all flex flex-col justify-between ${
                    isDark
                      ? "bg-slate-900 border-slate-800 hover:border-amber-500/40"
                      : "bg-stone-50 border-slate-200 hover:shadow-xl"
                  }`}
                >
                  <div>
                    {page.image_url && (
                      <div className="h-48 w-full overflow-hidden">
                        <img
                          src={page.image_url}
                          alt={page.title}
                          className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                    )}
                    <div className="p-6 space-y-2.5">
                      {page.badge && (
                        <span
                          className={`inline-block text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-md border ${palette.badgeBg}`}
                        >
                          {page.badge}
                        </span>
                      )}
                      <h3 className="text-lg font-black">{page.title}</h3>
                      <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 line-clamp-3">
                        {page.subtitle || page.content}
                      </p>
                    </div>
                  </div>
                  <div className="px-6 pb-5 pt-2 flex items-center justify-between text-xs font-black text-emerald-600 dark:text-emerald-400">
                    <span>Sayfayı İncele</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. FOTOĞRAF GALERİSİ */}
      {config.gallery_section?.enabled !== false &&
        (config.gallery_section?.images || []).length > 0 && (
          <section
            id="galeri"
            className={`py-20 sm:py-24 px-4 sm:px-6 lg:px-8 border-t ${
              isDark ? "bg-slate-950 border-slate-800" : "bg-white border-slate-200/70"
            }`}
          >
            <div className="max-w-7xl mx-auto space-y-10">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="space-y-2">
                  {config.gallery_section?.badge && (
                    <span
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-widest border ${palette.badgeBg}`}
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>{config.gallery_section.badge}</span>
                    </span>
                  )}
                  <h2 className="text-3xl sm:text-4xl font-black tracking-tight">
                    {config.gallery_section?.title || "Fotoğraf Galerisi"}
                  </h2>
                  {config.gallery_section?.subtitle && (
                    <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400">
                      {config.gallery_section.subtitle}
                    </p>
                  )}
                </div>

                {galleryCategories.length > 1 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setGalleryCategory("all")}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        galleryCategory === "all"
                          ? `${palette.primaryBg} text-white`
                          : isDark
                          ? "bg-slate-900 text-slate-400 hover:text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      Tümü
                    </button>
                    {galleryCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setGalleryCategory(cat)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          galleryCategory === cat
                            ? `${palette.primaryBg} text-white`
                            : isDark
                            ? "bg-slate-900 text-slate-400 hover:text-white"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredGalleryImages.map((img, i) => (
                  <motion.div
                    key={img.id || i}
                    whileHover={{ y: -4 }}
                    onClick={() => setLightboxImage(img)}
                    className="group relative h-64 sm:h-72 rounded-3xl overflow-hidden cursor-pointer border border-slate-200/80 dark:border-slate-800 shadow-md"
                  >
                    <img
                      src={img.url}
                      alt={img.title || displayStoreName}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent opacity-80 group-hover:opacity-100 transition-opacity" />
                    <div className="absolute bottom-4 left-4 right-4 text-white">
                      {img.category && (
                        <span className="text-[10px] font-black uppercase tracking-widest text-amber-300 block">
                          {img.category}
                        </span>
                      )}
                      <h4 className="text-sm sm:text-base font-bold">{img.title}</h4>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>
        )}

      {/* 6. BLOG & DUYURULAR */}
      {blogPosts.length > 0 && (
        <section
          id="blog"
          className={`py-20 px-4 sm:px-6 lg:px-8 border-t ${
            isDark ? "bg-slate-900/40 border-slate-800" : "bg-stone-100/70 border-slate-200"
          }`}
        >
          <div className="max-w-7xl mx-auto space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span
                className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-widest border ${palette.badgeBg}`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{lang === "tr" ? "GÜNCEL BİLGİLER & DUYURULAR" : "NEWS & ANNOUNCEMENTS"}</span>
              </span>
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight">
                {lang === "tr" ? "Blog & Bilgilendirme Yazılarımız" : "Blog & Insights"}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {blogPosts.slice(0, 6).map((post, idx) => (
                <div
                  key={post.id || idx}
                  onClick={() => setSelectedBlogPost(post)}
                  className={`rounded-3xl overflow-hidden border cursor-pointer transition-all hover:-translate-y-1 ${
                    isDark
                      ? "bg-slate-900 border-slate-800 hover:border-slate-700"
                      : "bg-white border-slate-200 shadow-sm hover:shadow-xl"
                  }`}
                >
                  {post.image_url && (
                    <div className="h-48 w-full overflow-hidden">
                      <img src={post.image_url} alt={post.title} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="p-6 space-y-2.5">
                    <h3 className="text-base font-black line-clamp-2">{post.title}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-3">
                      {post.summary || post.content}
                    </p>
                    <div className="pt-2 text-xs font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <span>{lang === "tr" ? "Devamını Oku" : "Read More"}</span>
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7. SIKÇA SORULAN SORULAR (FAQ SECTION) */}
      {faqList.length > 0 && (
        <section
          id="sss"
          className={`py-20 px-4 sm:px-6 lg:px-8 border-t ${
            isDark ? "bg-slate-950 border-slate-800" : "bg-stone-50 border-slate-200/70"
          }`}
        >
          <div className="max-w-4xl mx-auto space-y-10">
            <div className="text-center space-y-2">
              <span
                className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-widest border ${palette.badgeBg}`}
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>{lang === "tr" ? "MERAK EDİLENLER" : "FAQ"}</span>
              </span>
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight">
                {lang === "tr" ? "Sıkça Sorulan Sorular" : "Frequently Asked Questions"}
              </h2>
            </div>

            <div className="space-y-3">
              {faqList.map((item, idx) => {
                const q = item.question || item.q || "";
                const a = item.answer || item.a || "";
                const isOpen = openFaqIdx === idx;
                return (
                  <div
                    key={idx}
                    className={`rounded-2xl border overflow-hidden transition-all ${
                      isDark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200/90 shadow-2xs"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 font-bold text-sm sm:text-base cursor-pointer"
                    >
                      <span>{q}</span>
                      <ChevronDown
                        className={`w-5 h-5 shrink-0 transition-transform ${
                          isOpen ? "rotate-180 text-emerald-500" : "text-slate-400"
                        }`}
                      />
                    </button>
                    <AnimatePresence>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="px-6 pb-5 pt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800/80">
                            {a}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </>
  );
};
