import React, { useEffect, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { ShopVisualEffectPreset } from "../../utils/shopFacetEngine";
import {
  buildBannerImageFilterStyle,
  ShopHeroBannerSlide,
  ShopHeroConfig,
  ShopResilientImage,
} from "./shopThemeTypes";
import { ShopDynamicEffectMedia } from "./ShopDynamicEffectMedia";

interface ShopCustomBannerCarouselProps {
  heroConfig: ShopHeroConfig;
  storeName: string;
  accentColor: string;
  lang: string;
  surfaceTone?: "dark" | "light";
  visualEffect?: {
    preset: ShopVisualEffectPreset;
    speedSec: number;
    trigger: "auto" | "hover";
    showToggle: boolean;
  };
  onExploreCatalog?: (ctaLink?: string) => void;
  className?: string;
  aspectClassName?: string;
  roundedClassName?: string;
}

/**
 * Reusable Multi-Banner Carousel for Retail (shopLP) themes.
 * Renders cleanly for 1 banner (no pagination chrome) or 2+ banners (autoplay, arrows, dots).
 * Respects visual effects, pause-on-hover, and zero-clutter graphic-only banners when text fields are empty.
 */
export const ShopCustomBannerCarousel: React.FC<ShopCustomBannerCarouselProps> = ({
  heroConfig,
  storeName,
  accentColor,
  lang,
  surfaceTone = "dark",
  visualEffect,
  onExploreCatalog,
  className = "",
  aspectClassName = "min-h-[220px] sm:min-h-[320px] lg:min-h-[390px]",
  roundedClassName = "rounded-2xl sm:rounded-3xl",
}) => {
  const isTr = lang === "tr";
  const slides: ShopHeroBannerSlide[] = heroConfig.banners || [];
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (activeIndex >= slides.length) {
      setActiveIndex(0);
    }
  }, [slides.length, activeIndex]);

  useEffect(() => {
    if (slides.length <= 1 || isPaused || heroConfig.autoplayIntervalSec <= 0) return;
    const ms = Math.max(2500, Math.round(heroConfig.autoplayIntervalSec * 1000));
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, ms);
    return () => window.clearInterval(timer);
  }, [slides.length, isPaused, heroConfig.autoplayIntervalSec]);

  if (!heroConfig.enabled || slides.length === 0) return null;

  const currentSlide = slides[activeIndex] || slides[0];
  const slideBadge = ((currentSlide.badge_text || "").trim() || heroConfig.badgeText || "").trim();
  const slideTitle = ((currentSlide.title || "").trim() || heroConfig.title || "").trim();
  const slideSubtitle = ((currentSlide.subtitle || "").trim() || heroConfig.subtitle || "").trim();
  const slideCtaLink = (currentSlide.cta_link || "").trim();
  const slideCustomCta = (currentSlide.cta_text || "").trim();
  const resolvedCtaLabel = (
    slideCustomCta ||
    (heroConfig.hasCustomCtaText ? heroConfig.ctaText : "")
  ).trim();
  const hasCtaButton = Boolean(resolvedCtaLabel);
  const hasAnyOverlayContent = Boolean(slideBadge || slideTitle || slideSubtitle || hasCtaButton);
  const bannerImgStyle = buildBannerImageFilterStyle(heroConfig);
  const scrimRatio = Math.max(0, Math.min(0.85, (heroConfig.bannerScrimOpacity ?? 25) / 100));

  const handleActionClick = (link?: string) => {
    const clean = String(link || "").trim();
    if (!clean) {
      onExploreCatalog?.();
      return;
    }
    if (clean.startsWith("http://") || clean.startsWith("https://")) {
      window.location.assign(clean);
      return;
    }
    if (clean.startsWith("/")) {
      window.location.assign(clean);
      return;
    }
    if (clean.startsWith("#")) {
      const target = document.getElementById(clean.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }
    onExploreCatalog?.(clean);
  };

  return (
    <section
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className={`relative w-full overflow-hidden border border-slate-200/80 dark:border-slate-800 bg-slate-950 shadow-lg ${roundedClassName} ${aspectClassName} ${className}`}
    >
      {/* Background Banner Image + Dynamic Effect */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentSlide.id || currentSlide.image_url}
          initial={{ opacity: 0.45, scale: 1.015 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0.45 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          onClick={() => {
            if (slideCtaLink) handleActionClick(slideCtaLink);
          }}
          className={`absolute inset-0 ${slideCtaLink ? "cursor-pointer" : ""}`}
        >
          {visualEffect && visualEffect.preset !== "none" ? (
            <ShopDynamicEffectMedia
              src={currentSlide.image_url}
              alt={slideTitle || storeName}
              preset={visualEffect.preset}
              speedSec={visualEffect.speedSec}
              trigger={visualEffect.trigger}
              showInteractiveToggle={visualEffect.showToggle}
              accentColor={accentColor}
              surfaceTone={surfaceTone}
              className="w-full h-full"
              imgClassName="w-full h-full object-cover object-center"
              imgStyle={bannerImgStyle}
              cycleKey={currentSlide.id}
              loading="eager"
            />
          ) : (
            <ShopResilientImage
              src={currentSlide.image_url}
              alt={slideTitle || storeName}
              loading="eager"
              imgStyle={bannerImgStyle}
              className="w-full h-full object-cover object-center"
            />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Dynamic Contrast Scrim governed by operator bannerScrimOpacity */}
      {hasAnyOverlayContent ? (
        scrimRatio > 0 ? (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: `linear-gradient(90deg, rgba(0,0,0,${Math.min(0.88, scrimRatio * 1.18).toFixed(2)}) 0%, rgba(0,0,0,${(scrimRatio * 0.55).toFixed(2)}) 46%, rgba(0,0,0,0) 88%)`,
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
              style={{
                background: `linear-gradient(to top, rgba(0,0,0,${Math.min(0.75, scrimRatio * 0.85).toFixed(2)}) 0%, transparent 100%)`,
              }}
            />
          </>
        ) : null
      ) : slides.length > 1 && scrimRatio > 0 ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-14"
          style={{
            background: `linear-gradient(to top, rgba(0,0,0,${Math.min(0.32, scrimRatio * 0.9).toFixed(2)}) 0%, transparent 100%)`,
          }}
        />
      ) : null}

      {/* Editorial Copy & CTA Overlay */}
      {hasAnyOverlayContent && (
        <div className="relative z-10 h-full flex flex-col justify-center px-5 sm:px-10 md:px-12 py-8 sm:py-12 max-w-2xl space-y-3 sm:space-y-4">
          {slideBadge && (
            <span
              className="inline-flex w-fit items-center px-2.5 py-1 rounded-md text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.18em] text-white shadow-xs"
              style={{ backgroundColor: accentColor }}
            >
              {slideBadge}
            </span>
          )}

          {slideTitle && (
            <h1
              className="text-2xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-white leading-[1.12] text-balance"
              style={{ textShadow: "0 2px 14px rgba(0,0,0,0.62)" }}
            >
              {slideTitle}
            </h1>
          )}

          {slideSubtitle && (
            <p
              className="text-xs sm:text-sm md:text-base text-white/95 leading-relaxed line-clamp-2 max-w-xl"
              style={{ textShadow: "0 1px 10px rgba(0,0,0,0.65)" }}
            >
              {slideSubtitle}
            </p>
          )}

          {hasCtaButton && (
            <div className="pt-1">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleActionClick(slideCtaLink);
                }}
                style={{ backgroundColor: accentColor }}
                className="min-h-[42px] px-5 sm:px-6 py-2.5 rounded-xl text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer shadow-lg"
              >
                <span>{resolvedCtaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Multi-Slide Controls: Left/Right Arrows */}
      {slides.length > 1 && heroConfig.showArrows && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
            }}
            aria-label={isTr ? "Önceki Banner" : "Previous Banner"}
            className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/45 hover:bg-black/70 text-white border border-white/20 backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setActiveIndex((prev) => (prev + 1) % slides.length);
            }}
            aria-label={isTr ? "Sonraki Banner" : "Next Banner"}
            className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/45 hover:bg-black/70 text-white border border-white/20 backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}

      {/* Multi-Slide Indicators */}
      {slides.length > 1 && heroConfig.showDots && (
        <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/50 backdrop-blur-md border border-white/15">
          {slides.map((s, idx) => (
            <button
              key={s.id || idx}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIndex(idx);
              }}
              aria-label={`${isTr ? "Banner" : "Slide"} ${idx + 1}`}
              style={idx === activeIndex ? { backgroundColor: accentColor } : undefined}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                idx === activeIndex ? "w-6" : "w-2 bg-white/45 hover:bg-white/75"
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
};
