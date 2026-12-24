import React, { useEffect, useRef, useState } from "react";
import { Layers, Sparkles } from "lucide-react";
import { ShopVisualEffectPreset } from "../../utils/shopFacetEngine";
import { ShopResilientImage } from "./shopThemeTypes";

interface ShopDynamicEffectMediaProps {
  src?: string;
  alt: string;
  fallbackTitle?: string;
  preset?: ShopVisualEffectPreset;
  speedSec?: number;
  trigger?: "auto" | "hover";
  showInteractiveToggle?: boolean;
  accentColor?: string;
  surfaceTone?: "dark" | "light";
  className?: string;
  imgClassName?: string;
  cycleKey?: string | number;
  loading?: "lazy" | "eager";
}

interface ContourStroke {
  points: number[];
  weight: number;
}

interface ExtractedBotanicalContours {
  width: number;
  height: number;
  strokes: ContourStroke[];
  totalSegments: number;
}

const shopContourCache = new Map<string, ExtractedBotanicalContours>();

async function extractBotanicalContours(src: string): Promise<ExtractedBotanicalContours | null> {
  if (!src) return null;
  if (shopContourCache.has(src)) {
    return shopContourCache.get(src)!;
  }
  return new Promise((resolve) => {
    const img = new Image();
    const isExternal =
      /^https?:\/\//i.test(src) &&
      typeof window !== "undefined" &&
      !src.startsWith(window.location.origin);
    if (isExternal) img.crossOrigin = "anonymous";

    img.onload = () => {
      try {
        const targetW = 460;
        const aspect = img.naturalHeight && img.naturalWidth ? img.naturalHeight / img.naturalWidth : 9 / 16;
        const w = targetW;
        const h = Math.max(180, Math.min(420, Math.round(targetW * aspect)));

        const off = document.createElement("canvas");
        off.width = w;
        off.height = h;
        const ctx = off.getContext("2d", { willReadFrequently: true });
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const { data } = ctx.getImageData(0, 0, w, h);

        const lum = new Float32Array(w * h);
        for (let i = 0; i < w * h; i++) {
          const idx = i * 4;
          lum[i] = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
        }

        const grad = new Float32Array(w * h);
        let maxGrad = 1;
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const i = y * w + x;
            const gx =
              -lum[i - w - 1] - 2 * lum[i - 1] - lum[i + w - 1] +
              lum[i - w + 1] + 2 * lum[i + 1] + lum[i + w + 1];
            const gy =
              -lum[i - w - 1] - 2 * lum[i - w] - lum[i - w + 1] +
              lum[i + w - 1] + 2 * lum[i + w] + lum[i + w + 1];
            const g = Math.sqrt(gx * gx + gy * gy);
            grad[i] = g;
            if (g > maxGrad) maxGrad = g;
          }
        }

        const edgeThresh = Math.max(46, maxGrad * 0.125);
        const visited = new Uint8Array(w * h);
        const strokes: ContourStroke[] = [];
        const dx = [-1, 0, 1, 1, 1, 0, -1, -1];
        const dy = [-1, -1, -1, 0, 1, 1, 1, 0];

        for (let y = 2; y < h - 2; y++) {
          for (let x = 2; x < w - 2; x++) {
            const startIdx = y * w + x;
            if (visited[startIdx] || grad[startIdx] < edgeThresh) continue;

            const pts: number[] = [x, y];
            visited[startIdx] = 1;
            let cx = x;
            let cy = y;
            let gSum = grad[startIdx];
            let count = 1;

            for (let step = 0; step < 120; step++) {
              let bestNx = -1;
              let bestNy = -1;
              let bestGrad = edgeThresh * 0.72;
              for (let k = 0; k < 8; k++) {
                const nx = cx + dx[k];
                const ny = cy + dy[k];
                if (nx <= 1 || nx >= w - 1 || ny <= 1 || ny >= h - 1) continue;
                const nIdx = ny * w + nx;
                if (visited[nIdx]) continue;
                if (grad[nIdx] > bestGrad) {
                  bestGrad = grad[nIdx];
                  bestNx = nx;
                  bestNy = ny;
                }
              }
              if (bestNx === -1) break;
              visited[bestNy * w + bestNx] = 1;
              if (step % 2 === 1 || bestGrad > edgeThresh * 2.2) {
                pts.push(bestNx, bestNy);
              }
              gSum += bestGrad;
              count++;
              cx = bestNx;
              cy = bestNy;
            }

            if (pts.length >= 6) {
              strokes.push({
                points: pts,
                weight: Math.min(1, gSum / count / (maxGrad * 0.45)),
              });
            }
          }
        }

        strokes.sort(
          (a, b) => b.points.length * (0.65 + b.weight) - a.points.length * (0.65 + a.weight)
        );
        const primaryStrokes = strokes.slice(0, 240);
        let totalSegments = 0;
        for (const s of primaryStrokes) {
          totalSegments += Math.max(1, s.points.length / 2 - 1);
        }
        const res: ExtractedBotanicalContours = {
          width: w,
          height: h,
          strokes: primaryStrokes,
          totalSegments,
        };
        shopContourCache.set(src, res);
        resolve(res);
      } catch {
        resolve(null);
      }
    };

    img.onerror = () => resolve(null);
    img.src = src;
  });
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
 * Generalized GPU-composited + Sobel Contour Dynamic Visual Transition Component
 * Available across all shopLP storefront themes via ShopThemeStudio -> Theme & Colors.
 */
export const ShopDynamicEffectMedia: React.FC<ShopDynamicEffectMediaProps> = ({
  src,
  alt,
  fallbackTitle,
  preset = "none",
  speedSec = 4.5,
  trigger = "auto",
  showInteractiveToggle = false,
  accentColor = "#C57B2E",
  surfaceTone = "dark",
  className = "",
  imgClassName = "w-full h-full object-cover",
  cycleKey,
  loading = "eager",
}) => {
  const prefersReducedMotion =
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

  const effectivePreset: ShopVisualEffectPreset = prefersReducedMotion ? "none" : preset;
  const effectiveSec = Math.min(12, Math.max(2, Number(speedSec) || 4.5));

  const [autoStage, setAutoStage] = useState<"sketch" | "reality">(
    effectivePreset === "botanical_contour_glow" && trigger === "auto" ? "sketch" : "reality"
  );
  const [manualLock, setManualLock] = useState<"sketch" | "reality" | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [sweepRevealed, setSweepRevealed] = useState(effectivePreset === "none");
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [contours, setContours] = useState<ExtractedBotanicalContours | null>(
    () => (src && effectivePreset === "botanical_contour_glow" ? shopContourCache.get(src) || null : null)
  );
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawnTokenRef = useRef<string | null>(null);

  const phase: "sketch" | "reality" =
    effectivePreset !== "botanical_contour_glow"
      ? "reality"
      : manualLock !== null
      ? manualLock
      : trigger === "hover"
      ? isHovered
        ? "sketch"
        : "reality"
      : autoStage;

  const isReality = phase === "reality";

  // Extract contours when botanical_contour_glow is active
  useEffect(() => {
    let active = true;
    if (effectivePreset !== "botanical_contour_glow" || !src) {
      setContours(null);
      return;
    }
    const cached = shopContourCache.get(src);
    if (cached && cached.strokes.length > 0) {
      setContours(cached);
      return;
    }
    extractBotanicalContours(src).then((res) => {
      if (active && res && res.strokes.length > 0) {
        setContours(res);
      }
    });
    return () => {
      active = false;
    };
  }, [src, effectivePreset]);

  // Auto stage cycle for botanical contour effect
  useEffect(() => {
    if (effectivePreset !== "botanical_contour_glow" || trigger !== "auto" || manualLock !== null) {
      if (effectivePreset !== "botanical_contour_glow") setAutoStage("reality");
      return;
    }
    setAutoStage("sketch");
    const intervalMs = Math.round(effectiveSec * 1000);
    const id = window.setInterval(() => {
      setAutoStage((prev) => (prev === "sketch" ? "reality" : "sketch"));
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [effectivePreset, trigger, manualLock, effectiveSec, cycleKey, src]);

  // Trigger GPU entrance for silk_reveal_wipe / depth_parallax_bloom / editorial_shimmer_veil
  useEffect(() => {
    if (
      effectivePreset === "silk_reveal_wipe" ||
      effectivePreset === "depth_parallax_bloom" ||
      effectivePreset === "editorial_shimmer_veil"
    ) {
      setSweepRevealed(false);
      const t = window.setTimeout(() => setSweepRevealed(true), 60);
      return () => window.clearTimeout(t);
    }
    setSweepRevealed(true);
  }, [effectivePreset, cycleKey, src]);

  // Animate Canvas Contours on botanical_contour_glow
  useEffect(() => {
    if (effectivePreset !== "botanical_contour_glow" || !contours) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = contours.width;
    canvas.height = contours.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const accentRgb = hexToRgb(accentColor);
    const bgHex = surfaceTone === "dark" ? "#120D0A" : "#F6F1E9";

    const paintFrame = (p: number) => {
      const { width: w, height: h, strokes, totalSegments } = contours;
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, w, h);

      // Soft radial luminous glow behind contour portrait
      const gradGlow = ctx.createRadialGradient(w * 0.65, h * 0.45, 20, w * 0.65, h * 0.45, w * 0.55);
      gradGlow.addColorStop(0, `rgba(${accentRgb}, 0.22)`);
      gradGlow.addColorStop(1, `rgba(${accentRgb}, 0)`);
      ctx.fillStyle = gradGlow;
      ctx.fillRect(0, 0, w, h);

      const targetSegs = Math.max(1, Math.floor(totalSegments * p));
      let drawnSegs = 0;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      for (let i = 0; i < strokes.length; i++) {
        if (drawnSegs >= targetSegs) break;
        const st = strokes[i];
        const pts = st.points;
        const numPts = pts.length / 2;
        if (numPts < 2) continue;

        const segsInStroke = numPts - 1;
        const remaining = targetSegs - drawnSegs;
        const limitPts = remaining >= segsInStroke ? numPts : remaining + 1;

        ctx.beginPath();
        ctx.moveTo(pts[0], pts[1]);
        for (let k = 1; k < limitPts; k++) {
          ctx.lineTo(pts[k * 2], pts[k * 2 + 1]);
        }

        const alpha = 0.34 + st.weight * 0.58;
        ctx.strokeStyle =
          surfaceTone === "dark"
            ? `rgba(${accentRgb}, ${alpha.toFixed(2)})`
            : `rgba(42, 31, 24, ${alpha.toFixed(2)})`;
        ctx.lineWidth = st.weight > 0.55 ? 1.55 : 0.95;
        ctx.stroke();
        drawnSegs += segsInStroke;
      }
    };

    const token = `${cycleKey ?? src}`;
    if (isReality) {
      drawnTokenRef.current = null;
      paintFrame(1);
      return;
    }
    if (drawnTokenRef.current === token) {
      paintFrame(1);
      return;
    }

    const drawMs = Math.max(700, Math.min(3200, effectiveSec * 520));
    let rafId = 0;
    const startTs = performance.now();

    const tick = (now: number) => {
      const linear = Math.min(1, (now - startTs) / drawMs);
      const eased = 1 - Math.pow(1 - linear, 2.2);
      paintFrame(eased);
      if (linear < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        drawnTokenRef.current = token;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [effectivePreset, contours, isReality, effectiveSec, cycleKey, src, accentColor, surfaceTone]);

  // Fallback fast static image when preset === "none"
  if (effectivePreset === "none") {
    return (
      <div className={`relative overflow-hidden ${className}`}>
        <ShopResilientImage
          src={src}
          alt={alt}
          fallbackTitle={fallbackTitle}
          loading={loading}
          className={imgClassName}
        />
      </div>
    );
  }

  const fadeMs = Math.max(550, Math.min(1800, Math.round(effectiveSec * 250)));

  return (
    <div
      className={`relative overflow-hidden select-none ${className}`}
      onMouseEnter={() => {
        if (trigger === "hover") setIsHovered(true);
      }}
      onMouseLeave={() => {
        if (trigger === "hover") setIsHovered(false);
        if (effectivePreset === "depth_parallax_bloom") setParallax({ x: 0, y: 0 });
      }}
      onMouseMove={(e) => {
        if (effectivePreset !== "depth_parallax_bloom") return;
        const rect = e.currentTarget.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        setParallax({ x: Math.round(nx * -14), y: Math.round(ny * -10) });
      }}
    >
      {/* 1. Botanical Contour Canvas (under photo for botanical_contour_glow) */}
      {effectivePreset === "botanical_contour_glow" && contours && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover transition-transform ease-out"
          style={{
            transform: isReality ? "scale(1)" : "scale(1.018)",
            transitionDuration: `${fadeMs}ms`,
          }}
        />
      )}

      {/* 2. Main Real Image with preset GPU transition */}
      <div
        className="relative w-full h-full transition-all ease-out will-change-transform"
        style={{
          transitionDuration: `${effectivePreset === "silk_reveal_wipe" ? Math.round(effectiveSec * 360) : fadeMs}ms`,
          opacity:
            effectivePreset === "botanical_contour_glow"
              ? isReality
                ? 1
                : 0.08
              : sweepRevealed
              ? 1
              : 0.25,
          clipPath:
            effectivePreset === "silk_reveal_wipe"
              ? sweepRevealed
                ? "inset(0% 0% 0% 0%)"
                : "inset(0% 0% 0% 100%)"
              : undefined,
          transform:
            effectivePreset === "depth_parallax_bloom"
              ? `translate3d(${parallax.x}px, ${parallax.y}px, 0) scale(${sweepRevealed ? 1.03 : 1.08})`
              : effectivePreset === "botanical_contour_glow"
              ? `scale(${isReality ? 1 : 1.03})`
              : effectivePreset === "editorial_shimmer_veil"
              ? `scale(${sweepRevealed ? 1.02 : 1.06})`
              : undefined,
        }}
      >
        <ShopResilientImage
          src={src}
          alt={alt}
          fallbackTitle={fallbackTitle}
          loading={loading}
          className={imgClassName}
        />
      </div>

      {/* 3. Subtle Satin Shimmer Veil Overlay for editorial_shimmer_veil or contour transition */}
      {(effectivePreset === "editorial_shimmer_veil" || effectivePreset === "silk_reveal_wipe") && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-transform ease-in-out"
          style={{
            background:
              "linear-gradient(112deg, transparent 22%, rgba(255,244,225,0.22) 48%, rgba(197,123,46,0.12) 54%, transparent 74%)",
            transform: sweepRevealed ? "translate3d(115%, 0, 0)" : "translate3d(-115%, 0, 0)",
            transitionDuration: `${Math.round(effectiveSec * 480)}ms`,
          }}
        />
      )}

      {/* 4. Interactive Sketch/Reality Toggle when Botanical Contour Glow is enabled */}
      {effectivePreset === "botanical_contour_glow" && showInteractiveToggle && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-4 right-4 z-20 inline-flex items-center gap-1 rounded-lg bg-[#140F0D]/80 backdrop-blur-md border border-white/15 p-1 text-[11px] font-semibold text-white shadow-lg"
        >
          <button
            type="button"
            onClick={() => setManualLock((prev) => (prev === "sketch" ? null : "sketch"))}
            className={`px-2.5 py-1 rounded-md flex items-center gap-1 cursor-pointer transition-colors ${
              !isReality ? "bg-[#C57B2E] text-white" : "text-stone-200 hover:bg-white/10"
            }`}
          >
            <Layers className="w-3 h-3" />
            <span>Botanik Kontür</span>
          </button>
          <button
            type="button"
            onClick={() => setManualLock((prev) => (prev === "reality" ? null : "reality"))}
            className={`px-2.5 py-1 rounded-md flex items-center gap-1 cursor-pointer transition-colors ${
              isReality ? "bg-white text-stone-950" : "text-stone-200 hover:bg-white/10"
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
