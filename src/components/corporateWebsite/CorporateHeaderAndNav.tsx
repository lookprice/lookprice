import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { Phone, MessageCircle, Sun, Moon, Menu, X } from "lucide-react";
import {
  CorporateWebsiteConfig,
  CorporateCustomPage,
  CorporatePalette,
} from "./corporateConfigAndTheme";

interface CorporateHeaderAndNavProps {
  config: CorporateWebsiteConfig;
  palette: CorporatePalette;
  isDark: boolean;
  setColorMode: (mode: "light" | "dark") => void;
  displayStoreName: string;
  logoUrl: string;
  headingWeightClass: string;
  primaryPhone: string;
  whatsappNumber: string;
  getWhatsAppUrl: (customMsg?: string) => string;
  activeCustomPage: CorporateCustomPage | null;
  setActiveCustomPage: (page: CorporateCustomPage | null) => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  faqCount: number;
  scrollToSection: (sectionId: string) => void;
}

export const CorporateHeaderAndNav: React.FC<CorporateHeaderAndNavProps> = ({
  config,
  palette,
  isDark,
  setColorMode,
  displayStoreName,
  logoUrl,
  headingWeightClass,
  primaryPhone,
  whatsappNumber,
  getWhatsAppUrl,
  activeCustomPage,
  setActiveCustomPage,
  mobileMenuOpen,
  setMobileMenuOpen,
  faqCount,
  scrollToSection,
}) => {
  return (
    <>
      {/* Top Announcement & Quick Contact Ribbon */}
      {config.announcement_enabled !== false && (
        <div className="bg-slate-950 text-slate-200 border-b border-white/10 text-xs py-2 px-4">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-center sm:text-left">
              <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
              <span className="font-semibold tracking-tight text-[11px] sm:text-xs text-slate-200">
                {config.announcement_text || `${displayStoreName} — Kurumsal Tanıtım & Hizmet Web Sitesi`}
              </span>
            </div>
            <div className="flex items-center gap-4 shrink-0 text-[11px] font-bold">
              {primaryPhone && (
                <a
                  href={`tel:${primaryPhone}`}
                  className="flex items-center gap-1.5 text-amber-400 hover:text-amber-300 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>{primaryPhone}</span>
                </a>
              )}
              {whatsappNumber && (
                <a
                  href={getWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden md:flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp Destek</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Sticky Glassmorphic Corporate Header */}
      <header
        className={`sticky top-0 z-40 backdrop-blur-2xl border-b transition-all duration-200 ${
          isDark
            ? "bg-slate-950/85 border-slate-800/80 text-white"
            : "bg-white/90 border-slate-200/80 text-slate-900 shadow-xs"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          {/* Brand Logo & Title */}
          <button
            type="button"
            onClick={() => scrollToSection("hero")}
            className="flex items-center gap-3.5 text-left group cursor-pointer focus:outline-none"
          >
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={displayStoreName}
                className="h-12 md:h-14 w-auto object-contain rounded-xl transition-transform group-hover:scale-105"
              />
            ) : (
              <div
                className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${palette.gradientAccent} text-white flex items-center justify-center font-black text-lg shadow-md`}
              >
                {displayStoreName.charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <span className={`block text-base sm:text-lg ${headingWeightClass} tracking-tight leading-none`}>
                {displayStoreName}
              </span>
              {config.header_tagline !== "" && (
                <span
                  className={`block text-[10px] font-semibold uppercase tracking-widest mt-1 ${
                    isDark ? "text-slate-400" : "text-slate-500"
                  }`}
                >
                  {config.header_tagline ?? "Kurumsal Hizmet & Tanıtım"}
                </span>
              )}
            </div>
          </button>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
            <button
              type="button"
              onClick={() => scrollToSection("hero")}
              className={`px-3.5 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                !activeCustomPage
                  ? isDark
                    ? "text-white bg-white/10"
                    : "text-slate-900 bg-slate-100"
                  : isDark
                  ? "text-slate-300 hover:text-white hover:bg-white/5"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/70"
              }`}
            >
              {config.nav_labels?.home || "Ana Sayfa"}
            </button>

            {config.services_section?.enabled !== false && (
              <button
                type="button"
                onClick={() => scrollToSection("hizmetlerimiz")}
                className={`px-3.5 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                  isDark
                    ? "text-slate-300 hover:text-white hover:bg-white/5"
                    : "text-slate-700 hover:text-slate-900 hover:bg-slate-100/70"
                }`}
              >
                {config.nav_labels?.services || "Hizmetlerimiz"}
              </button>
            )}

            {config.about_section?.enabled !== false && (
              <button
                type="button"
                onClick={() => scrollToSection("hakkimizda")}
                className={`px-3.5 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                  isDark
                    ? "text-slate-300 hover:text-white hover:bg-white/5"
                    : "text-slate-700 hover:text-slate-900 hover:bg-slate-100/70"
                }`}
              >
                {config.nav_labels?.about || "Hakkımızda"}
              </button>
            )}

            {/* Dynamic Custom Pages in Navbar */}
            {(config.custom_pages || [])
              .filter((p) => p.show_in_nav !== false && p.title)
              .map((page) => (
                <button
                  key={page.id}
                  type="button"
                  onClick={() => {
                    setActiveCustomPage(page);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className={`px-3.5 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                    activeCustomPage?.id === page.id
                      ? `${palette.primaryBg} text-white shadow-sm`
                      : isDark
                      ? "text-slate-300 hover:text-white hover:bg-white/5"
                      : "text-slate-700 hover:text-slate-900 hover:bg-slate-100/70"
                  }`}
                >
                  {page.title}
                </button>
              ))}

            {config.gallery_section?.enabled !== false &&
              (config.gallery_section?.images || []).length > 0 && (
                <button
                  type="button"
                  onClick={() => scrollToSection("galeri")}
                  className={`px-3.5 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                    isDark
                      ? "text-slate-300 hover:text-white hover:bg-white/5"
                      : "text-slate-700 hover:text-slate-900 hover:bg-slate-100/70"
                  }`}
                >
                  {config.nav_labels?.gallery || "Galeri"}
                </button>
              )}

            {faqCount > 0 && (
              <button
                type="button"
                onClick={() => scrollToSection("sss")}
                className={`px-3.5 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                  isDark
                    ? "text-slate-300 hover:text-white hover:bg-white/5"
                    : "text-slate-700 hover:text-slate-900 hover:bg-slate-100/70"
                }`}
              >
                {config.nav_labels?.faq || "S.S.S."}
              </button>
            )}

            <button
              type="button"
              onClick={() => scrollToSection("iletisim")}
              className={`px-3.5 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                isDark
                  ? "text-slate-300 hover:text-white hover:bg-white/5"
                  : "text-slate-700 hover:text-slate-900 hover:bg-slate-100/70"
              }`}
            >
              {config.nav_labels?.contact || "İletişim"}
            </button>
          </nav>

          {/* Right CTA & Theme Switcher */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setColorMode(isDark ? "light" : "dark")}
              className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
                isDark
                  ? "bg-slate-900 border-slate-800 text-amber-400 hover:bg-slate-800"
                  : "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
              }`}
              title={isDark ? "Açık Tema" : "Koyu Tema"}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {whatsappNumber ? (
              <a
                href={getWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black bg-[#25D366] hover:bg-[#1ebe5d] text-white shadow-md shadow-emerald-600/20 transition-all hover:scale-[1.02] active:scale-95"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{config.nav_labels?.cta_button || "WhatsApp İletişim"}</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => scrollToSection("iletisim")}
                className={`hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black text-white shadow-md transition-all hover:scale-[1.02] cursor-pointer ${palette.primaryBg}`}
              >
                <Phone className="w-4 h-4" />
                <span>{config.nav_labels?.cta_button || "Bize Ulaşın"}</span>
              </button>
            )}

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className={`lg:hidden p-2.5 rounded-xl border ${
                isDark ? "border-slate-800 bg-slate-900 text-white" : "border-slate-200 bg-slate-100 text-slate-900"
              }`}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className={`lg:hidden overflow-hidden border-t ${
                isDark ? "bg-slate-950 border-slate-800" : "bg-white border-slate-200"
              }`}
            >
              <div className="px-4 py-4 space-y-1.5">
                <button
                  type="button"
                  onClick={() => scrollToSection("hero")}
                  className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-emerald-500/10 block"
                >
                  {config.nav_labels?.home || "Ana Sayfa"}
                </button>
                {config.services_section?.enabled !== false && (
                  <button
                    type="button"
                    onClick={() => scrollToSection("hizmetlerimiz")}
                    className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-emerald-500/10 block"
                  >
                    {config.nav_labels?.services || "Hizmetlerimiz"}
                  </button>
                )}
                {config.about_section?.enabled !== false && (
                  <button
                    type="button"
                    onClick={() => scrollToSection("hakkimizda")}
                    className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-emerald-500/10 block"
                  >
                    {config.nav_labels?.about || "Hakkımızda"}
                  </button>
                )}
                {(config.custom_pages || []).map((page) => (
                  <button
                    key={page.id}
                    type="button"
                    onClick={() => {
                      setActiveCustomPage(page);
                      setMobileMenuOpen(false);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-emerald-500/10 block"
                  >
                    {page.title}
                  </button>
                ))}
                {config.gallery_section?.enabled !== false && (
                  <button
                    type="button"
                    onClick={() => scrollToSection("galeri")}
                    className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-emerald-500/10 block"
                  >
                    {config.nav_labels?.gallery || "Galeri"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => scrollToSection("iletisim")}
                  className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-emerald-500/10 block"
                >
                  {config.nav_labels?.contact || "İletişim"}
                </button>

                <div className="pt-3 grid grid-cols-2 gap-2 border-t border-slate-200 dark:border-slate-800">
                  {primaryPhone && (
                    <a
                      href={`tel:${primaryPhone}`}
                      className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-black"
                    >
                      <Phone className="w-4 h-4" />
                      <span>Hemen Ara</span>
                    </a>
                  )}
                  {whatsappNumber && (
                    <a
                      href={getWhatsAppUrl()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#25D366] text-white text-xs font-black"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
};
