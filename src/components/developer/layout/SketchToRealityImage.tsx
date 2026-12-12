import React, { useEffect, useState } from "react";
import { Layers, Sparkles } from "lucide-react";

export type SketchMorphMode = "dual_image" | "auto_sketch_filter";

interface SketchToRealityImageProps {
  renderSrc: string;
  sketchSrc?: string;
  alt: string;
  enabled?: boolean;
  mode?: SketchMorphMode;
  durationSec?: number;
  className?: string;
  imgClassName?: string;
  showInteractiveToggle?: boolean;
  triggerOnHoverOnly?: boolean;
}

/**
 * Architectural Sketch-to-Reality (Eskizden Gerçeğe) reveal component.
 * Uses GPU-composited clip-path, opacity, and filter transitions with zero external GIF artifacts.
 */
export const SketchToRealityImage: React.FC<SketchToRealityImageProps> = ({
  renderSrc,
  sketchSrc,
  alt,
  enabled = true,
  mode = "dual_image",
  durationSec = 4.5,
  className = "",
  imgClassName = "",
  showInteractiveToggle = false,
  triggerOnHoverOnly = false,
}) => {
  const [phase, setPhase] = useState<"sketch" | "reality">("sketch");
  const [manualLock, setManualLock] = useState<"sketch" | "reality" | null>(null);
  const [isHovered, setIsHovered] = useState(false);

  const clampedDuration = Math.min(8, Math.max(2, Number(durationSec) || 4.5));
  const useDualSketch = mode === "dual_image" && Boolean(sketchSrc);

  useEffect(() => {
    if (!enabled || triggerOnHoverOnly || manualLock !== null) {
      if (!enabled) setPhase("reality");
      return;
    }

    // Check reduced motion preference
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setPhase("reality");
      return;
    }

    // Start in sketch briefly, then reveal reality, then gently cycle
    const initialTimer = window.setTimeout(() => {
      setPhase("reality");
    }, 950);

    const interval = window.setInterval(() => {
      setPhase((prev) => (prev === "sketch" ? "reality" : "sketch"));
    }, Math.round(clampedDuration * 1000));

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
    };
  }, [enabled, triggerOnHoverOnly, manualLock, clampedDuration]);

  const effectivePhase: "sketch" | "reality" = !enabled
    ? "reality"
    : manualLock !== null
    ? manualLock
    : triggerOnHoverOnly
    ? isHovered
      ? "sketch"
      : "reality"
    : phase;

  const isReality = effectivePhase === "reality";

  return (
    <div
      className={`relative overflow-hidden select-none ${className}`}
      onMouseEnter={() => triggerOnHoverOnly && setIsHovered(true)}
      onMouseLeave={() => triggerOnHoverOnly && setIsHovered(false)}
    >
      {/* Layer 1: Sketch Layer (Either real architectural hand-drawn sketch OR CSS architectural sketch filter) */}
      <img
        src={useDualSketch ? sketchSrc : renderSrc}
        alt={`${alt} — Mimari Eskiz`}
        className={`w-full h-full object-cover transition-transform duration-[1400ms] ease-out ${imgClassName}`}
        style={{
          transform: isReality ? "scale(1.0)" : "scale(1.03)",
          filter: useDualSketch
            ? "contrast(1.05) saturate(0.92)"
            : "grayscale(100%) contrast(155%) brightness(112%) sepia(18%)",
        }}
      />

      {/* Subtle architectural drafting grid lines visible during sketch phase */}
      {enabled && (
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-[1100ms]"
          style={{
            opacity: isReality ? 0 : 0.22,
            backgroundImage:
              "linear-gradient(to right, rgba(184,146,74,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(184,146,74,0.35) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
        />
      )}

      {/* Layer 2: Sunlit Photorealistic Render Layer revealing via smooth architectural wipe + crossfade */}
      <img
        src={renderSrc}
        alt={alt}
        className={`absolute inset-0 w-full h-full object-cover transition-all duration-[1400ms] ease-in-out ${imgClassName}`}
        style={{
          opacity: isReality ? 1 : 0,
          clipPath: isReality ? "inset(0 0 0 0)" : "inset(0 100% 0 0)",
          transform: isReality ? "scale(1.0)" : "scale(1.04)",
        }}
      />

      {/* Interactive Sketch / Reality Toggle (optional on Hero) */}
      {enabled && showInteractiveToggle && (
        <div className="absolute bottom-4 right-4 z-20 flex items-center gap-1 bg-slate-950/75 backdrop-blur-md border border-white/20 rounded-lg p-1 text-[11px] font-semibold text-white">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setManualLock((prev) => (prev === "sketch" ? null : "sketch"));
            }}
            className={`px-2 py-1 rounded-md flex items-center gap-1 cursor-pointer transition-colors ${
              !isReality ? "bg-[#C49B5F] text-slate-950" : "text-slate-200 hover:bg-white/10"
            }`}
          >
            <Layers className="w-3 h-3" />
            <span>Mimari Eskiz</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setManualLock((prev) => (prev === "reality" ? null : "reality"));
            }}
            className={`px-2 py-1 rounded-md flex items-center gap-1 cursor-pointer transition-colors ${
              isReality ? "bg-white text-slate-950" : "text-slate-200 hover:bg-white/10"
            }`}
          >
            <Sparkles className="w-3 h-3" />
            <span>Gerçek Görünüm</span>
          </button>
        </div>
      )}
    </div>
  );
};
