import React, { useEffect, useRef, useState } from "react";
import { ShopVisualEffectPreset } from "../../utils/shopFacetEngine";
import { ShopResilientImage } from "./shopThemeTypes";

interface ShopDynamicEffectMediaProps {
  src?: string;
  alt: string;
  fallbackTitle?: string;
  preset?: ShopVisualEffectPreset;
  speedSec?: number;
  trigger?: "auto" | "hover";
  /**
   * Controls continuous ambient light / motion breathing after initial entrance.
   * Reuses the existing panel config key cleanly without duplicate settings.
   */
  showInteractiveToggle?: boolean;
  accentColor?: string;
  surfaceTone?: "dark" | "light";
  className?: string;
  imgClassName?: string;
  imgStyle?: React.CSSProperties;
  cycleKey?: string | number;
  loading?: "lazy" | "eager";
}

function hexToRgb(hex?: string): string {
  const clean = String(hex || "#C57B2E").replace("#", "").trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return Number.isNaN(r) ? "197, 123, 46" : `${r}, ${g}, ${b}`;
  }
  if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return Number.isNaN(r) ? "197, 123, 46" : `${r}, ${g}, ${b}`;
  }
  return "197, 123, 46";
}

/**
 * Curated GPU-Composited Luxury & Retail Visual Motion Component for shopLP
 * Presets:
 * - none: crisp static photography
 * - editorial_shimmer_veil: luminous warm serum glow, golden caustics & gentle Ken Burns breath
 * - prism_aura_bloom: editorial soft-focus crystallization + warm prismatic light aura
 * - silk_reveal_wipe: diagonal satin curtain reveal + silky sheen sweep
 * - depth_parallax_bloom: interactive 3D spatial tilt & cursor parallax + breathing zoom
 * - spotlight_vignette_focus: cursor-following / drifting atelier studio spotlight cone
 */
export const ShopDynamicEffectMedia: React.FC<ShopDynamicEffectMediaProps> = ({
  src,
  alt,
  fallbackTitle,
  preset = "none",
  speedSec = 6,
  trigger = "auto",
  showInteractiveToggle = true,
  accentColor = "#C57B2E",
  surfaceTone = "dark",
  className = "",
  imgClassName = "w-full h-full object-cover",
  imgStyle,
  cycleKey,
  loading = "eager",
}) => {
  const prefersReducedMotion =
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

  const effectivePreset: ShopVisualEffectPreset = prefersReducedMotion ? "none" : preset;
  const effectiveSec = Math.min(12, Math.max(2.5, Number(speedSec) || 6));
  const ambientLoop = showInteractiveToggle !== false;

  const [revealed, setRevealed] = useState(effectivePreset === "none");
  const [pulsePhase, setPulsePhase] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [cursorNorm, setCursorNorm] = useState<{ x: number; y: number }>({ x: 0.65, y: 0.38 });
  const rafRef = useRef<number | null>(null);

  // Trigger clean entrance reveal whenever preset/src/cycle changes
  useEffect(() => {
    if (effectivePreset === "none") {
      setRevealed(true);
      setPulsePhase(false);
      return;
    }
    setRevealed(false);
    const t = window.setTimeout(() => setRevealed(true), 60);
    return () => window.clearTimeout(t);
  }, [effectivePreset, cycleKey, src]);

  // Ambient breathing & luminous light pulse when trigger === "auto" and ambientLoop is enabled
  useEffect(() => {
    if (effectivePreset === "none" || trigger !== "auto" || !ambientLoop) {
      setPulsePhase(false);
      return;
    }
    const intervalMs = Math.round(effectiveSec * 1000);
    const id = window.setInterval(() => {
      setPulsePhase((prev) => !prev);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [effectivePreset, trigger, ambientLoop, effectiveSec]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  if (effectivePreset === "none") {
    return (
      <div className={`relative overflow-hidden ${className}`}>
        <ShopResilientImage
          src={src}
          alt={alt}
          fallbackTitle={fallbackTitle}
          loading={loading}
          className={imgClassName}
          imgStyle={imgStyle}
        />
      </div>
    );
  }

  const accentRgb = hexToRgb(accentColor);
  const isBreathActive = trigger === "hover" ? isHovered : pulsePhase;
  const breathDurationMs = Math.round(effectiveSec * 1000);
  const entranceDurationMs = Math.max(700, Math.min(2200, Math.round(effectiveSec * 240)));

  // Cursor normalized (-0.5 .. 0.5)
  const dx = cursorNorm.x - 0.5;
  const dy = cursorNorm.y - 0.5;

  // Compute image wrapper GPU transform & filter per preset
  let wrapperTransform = "scale(1)";
  let wrapperFilter: string | undefined;
  let wrapperClipPath: string | undefined;
  let wrapperOpacity = 1;
  let transitionMs = entranceDurationMs;

  if (effectivePreset === "editorial_shimmer_veil") {
    const targetScale = isBreathActive ? 1.045 : 1.005;
    const tx = isHovered ? Math.round(dx * -10) : isBreathActive ? -6 : 0;
    const ty = isHovered ? Math.round(dy * -7) : isBreathActive ? -4 : 0;
    wrapperTransform = `translate3d(${tx}px, ${ty}px, 0) scale(${revealed ? targetScale : 1.06})`;
    wrapperOpacity = revealed ? 1 : 0.72;
    transitionMs = revealed ? breathDurationMs : entranceDurationMs;
  } else if (effectivePreset === "prism_aura_bloom") {
    const targetScale = isBreathActive ? 1.032 : 1.0;
    wrapperTransform = `scale(${revealed ? targetScale : 1.07})`;
    wrapperFilter = revealed ? "blur(0px) saturate(1.03)" : "blur(7px) brightness(1.05)";
    wrapperOpacity = revealed ? 1 : 0.65;
    transitionMs = revealed ? Math.round(breathDurationMs * 0.9) : entranceDurationMs;
  } else if (effectivePreset === "silk_reveal_wipe") {
    wrapperClipPath = revealed ? "inset(0% 0% 0% 0%)" : "inset(0% 0% 0% 100%)";
    wrapperTransform = `scale(${revealed ? (isBreathActive ? 1.03 : 1.0) : 1.05})`;
    wrapperOpacity = revealed ? 1 : 0.4;
    transitionMs = revealed ? breathDurationMs : Math.round(effectiveSec * 280);
  } else if (effectivePreset === "depth_parallax_bloom") {
    const rotY = isHovered ? (dx * 5).toFixed(2) : isBreathActive ? "1.2" : "-0.8";
    const rotX = isHovered ? (-dy * 4).toFixed(2) : isBreathActive ? "-0.8" : "0.6";
    const tx = isHovered ? Math.round(dx * -18) : isBreathActive ? -6 : 4;
    const ty = isHovered ? Math.round(dy * -12) : isBreathActive ? -4 : 3;
    wrapperTransform = `perspective(1200px) rotateX(${rotX}deg) rotateY(${rotY}deg) translate3d(${tx}px, ${ty}px, 0) scale(${
      isHovered || isBreathActive ? 1.05 : 1.02
    })`;
    transitionMs = isHovered ? 240 : breathDurationMs;
  } else if (effectivePreset === "spotlight_vignette_focus") {
    const targetScale = isHovered ? 1.035 : isBreathActive ? 1.025 : 1.0;
    wrapperTransform = `scale(${targetScale})`;
    transitionMs = isHovered ? 450 : breathDurationMs;
  }

  // Spotlight center coordinates (%)
  const spotX = isHovered
    ? Math.round(cursorNorm.x * 100)
    : isBreathActive
    ? 68
    : 52;
  const spotY = isHovered
    ? Math.round(cursorNorm.y * 100)
    : isBreathActive
    ? 36
    : 46;

  return (
    <div
      className={`relative overflow-hidden select-none ${className}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        setCursorNorm({ x: 0.65, y: 0.38 });
      }}
      onMouseMove={(e) => {
        if (
          effectivePreset !== "depth_parallax_bloom" &&
          effectivePreset !== "spotlight_vignette_focus" &&
          effectivePreset !== "editorial_shimmer_veil"
        ) {
          return;
        }
        const rect = e.currentTarget.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const nx = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
        const ny = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
        rafRef.current = requestAnimationFrame(() => {
          setCursorNorm({ x: nx, y: ny });
        });
      }}
    >
      {/* Main Photo Layer (GPU composited) */}
      <div
        className="relative w-full h-full transition-all ease-out will-change-transform"
        style={{
          transitionDuration: `${transitionMs}ms`,
          opacity: wrapperOpacity,
          clipPath: wrapperClipPath,
          transform: wrapperTransform,
          filter: wrapperFilter,
        }}
      >
        <ShopResilientImage
          src={src}
          alt={alt}
          fallbackTitle={fallbackTitle}
          loading={loading}
          className={imgClassName}
          imgStyle={imgStyle}
        />
      </div>

      {/* Overlay 1: Warm Botanical Serum Glow / Caustics (editorial_shimmer_veil) */}
      {effectivePreset === "editorial_shimmer_veil" && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-all ease-in-out"
            style={{
              background: `radial-gradient(65% 65% at ${spotX}% ${spotY}%, rgba(255, 240, 214, ${
                surfaceTone === "dark" ? "0.20" : "0.26"
              }) 0%, rgba(${accentRgb}, 0.14) 42%, transparent 74%)`,
              mixBlendMode: "screen",
              transitionDuration: `${isHovered ? 350 : breathDurationMs}ms`,
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-transform ease-in-out"
            style={{
              background: `linear-gradient(114deg, transparent 20%, rgba(255, 244, 224, 0.18) 46%, rgba(${accentRgb}, 0.11) 53%, transparent 72%)`,
              transform: !revealed
                ? "translate3d(-115%, 0, 0)"
                : isBreathActive
                ? "translate3d(115%, 0, 0)"
                : "translate3d(-115%, 0, 0)",
              transitionDuration: `${Math.round(effectiveSec * 480)}ms`,
            }}
          />
        </>
      )}

      {/* Overlay 2: Silk Curtain Specular Sheen (silk_reveal_wipe) */}
      {effectivePreset === "silk_reveal_wipe" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-transform ease-in-out"
          style={{
            background: `linear-gradient(108deg, transparent 25%, rgba(255, 248, 236, 0.24) 49%, rgba(${accentRgb}, 0.12) 55%, transparent 75%)`,
            transform:
              revealed && isBreathActive
                ? "translate3d(115%, 0, 0)"
                : revealed
                ? "translate3d(115%, 0, 0)"
                : "translate3d(-115%, 0, 0)",
            transitionDuration: `${Math.round(effectiveSec * 440)}ms`,
          }}
        />
      )}

      {/* Overlay 3: Prismatic Soft Light Aura Halos (prism_aura_bloom) */}
      {effectivePreset === "prism_aura_bloom" && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 w-[62%] h-[62%] rounded-full blur-3xl transition-transform ease-in-out"
            style={{
              background: `radial-gradient(circle, rgba(255, 236, 209, 0.30) 0%, rgba(${accentRgb}, 0.18) 48%, transparent 75%)`,
              mixBlendMode: "screen",
              transform: isBreathActive ? "translate3d(-18px, 14px, 0) scale(1.08)" : "translate3d(0, 0, 0) scale(1)",
              transitionDuration: `${breathDurationMs}ms`,
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-[15%] w-[52%] h-[52%] rounded-full blur-3xl transition-transform ease-in-out"
            style={{
              background: `radial-gradient(circle, rgba(${accentRgb}, 0.22) 0%, rgba(255, 255, 255, 0.08) 52%, transparent 75%)`,
              mixBlendMode: "screen",
              transform: isBreathActive ? "translate3d(16px, -12px, 0) scale(1.06)" : "translate3d(0, 0, 0) scale(1)",
              transitionDuration: `${breathDurationMs}ms`,
            }}
          />
        </>
      )}

      {/* Overlay 4: Atelier Studio Spotlight (spotlight_vignette_focus) */}
      {effectivePreset === "spotlight_vignette_focus" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-all ease-out"
          style={{
            background: `radial-gradient(52% 62% at ${spotX}% ${spotY}%, rgba(255, 248, 236, 0.22) 0%, rgba(${accentRgb}, 0.08) 42%, rgba(12, 9, 7, ${
              surfaceTone === "dark" ? "0.22" : "0.08"
            }) 88%)`,
            transitionDuration: `${isHovered ? 240 : breathDurationMs}ms`,
          }}
        />
      )}
    </div>
  );
};
