import React, { useEffect, useRef, useState } from "react";
import { Layers, Sparkles } from "lucide-react";

export type SketchMorphMode =
  | "contour_pencil_auto"
  | "dual_image"
  | "auto_sketch_filter";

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
  /** Controlled phase override (used by Hero sequential showcase buttons: Eskiz / Fotoğraf) */
  phaseOverride?: "sketch" | "reality" | null;
  /** Change this key (e.g. active project ID) to restart the contour pencil draw cleanly */
  cycleKey?: string | number;
  /** Callback to report current visual phase and whether contours are still actively drawing */
  onPhaseChange?: (phase: "sketch" | "reality", isDrawing: boolean) => void;
}

interface StrokePath {
  points: number[]; // flat [x0, y0, x1, y1, ...]
  weight: number; // average gradient strength 0..1
}

interface ExtractedContours {
  width: number;
  height: number;
  strokes: StrokePath[];
  totalSegments: number;
  shadeDataUrl: string;
}

const contourCache = new Map<string, ExtractedContours>();

export function isVideoAssetUrl(url?: string): boolean {
  if (!url) return false;
  const clean = url.trim().toLowerCase();
  if (clean.startsWith("data:video/")) return true;
  return /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(clean);
}

/**
 * Extracts real architectural contour curves from an image via Sobel edge gradients
 * + 8-neighbor edge chain tracing so strokes draw progressively along the actual lines.
 */
async function extractArchitecturalContours(src: string): Promise<ExtractedContours | null> {
  if (!src || isVideoAssetUrl(src)) return null;
  if (contourCache.has(src)) {
    return contourCache.get(src)!;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const isExternal =
      /^https?:\/\//i.test(src) &&
      typeof window !== "undefined" &&
      !src.startsWith(window.location.origin);
    if (isExternal) {
      img.crossOrigin = "anonymous";
    }

    img.onload = () => {
      try {
        const targetW = 620;
        const aspect = img.naturalHeight && img.naturalWidth ? img.naturalHeight / img.naturalWidth : 9 / 16;
        const w = targetW;
        const h = Math.max(220, Math.min(520, Math.round(targetW * aspect)));

        const off = document.createElement("canvas");
        off.width = w;
        off.height = h;
        const ctx = off.getContext("2d", { willReadFrequently: true });
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;

        const lum = new Float32Array(w * h);
        for (let i = 0; i < w * h; i++) {
          const idx = i * 4;
          lum[i] = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
        }

        // Subtle warm paper & pencil shade underlay
        const shadeCanvas = document.createElement("canvas");
        shadeCanvas.width = w;
        shadeCanvas.height = h;
        const shadeCtx = shadeCanvas.getContext("2d");
        let shadeDataUrl = "";
        if (shadeCtx) {
          const shadeImg = shadeCtx.createImageData(w, h);
          const sd = shadeImg.data;
          for (let i = 0; i < w * h; i++) {
            const p = i * 4;
            const l = lum[i];
            // Soft graphite halftone for deep shadows only, leaving sky & bright surfaces airy paper
            const shadowFactor = l < 130 ? (130 - l) / 130 : 0;
            const shade = shadowFactor * 0.28;
            sd[p] = Math.round(244 - shade * 155);
            sd[p + 1] = Math.round(239 - shade * 152);
            sd[p + 2] = Math.round(229 - shade * 145);
            sd[p + 3] = Math.round(shadowFactor > 0.08 ? 140 + shadowFactor * 70 : 0);
          }
          shadeCtx.putImageData(shadeImg, 0, 0);
          shadeDataUrl = shadeCanvas.toDataURL("image/png");
        }

        // Sobel edge gradient map
        const grad = new Float32Array(w * h);
        let maxGrad = 1;
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const i = y * w + x;
            const tl = lum[i - w - 1];
            const t = lum[i - w];
            const tr = lum[i - w + 1];
            const l = lum[i - 1];
            const r = lum[i + 1];
            const bl = lum[i + w - 1];
            const b = lum[i + w];
            const br = lum[i + w + 1];
            const gx = -tl - 2 * l - bl + tr + 2 * r + br;
            const gy = -tl - 2 * t - tr + bl + 2 * b + br;
            const g = Math.sqrt(gx * gx + gy * gy);
            grad[i] = g;
            if (g > maxGrad) maxGrad = g;
          }
        }

        // Non-maximum-like thinning + edge threshold
        const edgeThresh = Math.max(38, maxGrad * 0.085);
        const visited = new Uint8Array(w * h);
        const strokes: StrokePath[] = [];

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

            // Follow continuous contour curve up to 90 pixels
            for (let step = 0; step < 90; step++) {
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
              const chosenIdx = bestNy * w + bestNx;
              visited[chosenIdx] = 1;
              // Subsample slightly for clean crisp vector feel
              if (step % 2 === 1 || bestGrad > edgeThresh * 2.2) {
                pts.push(bestNx, bestNy);
              }
              gSum += bestGrad;
              count++;
              cx = bestNx;
              cy = bestNy;
            }

            if (pts.length >= 4) {
              strokes.push({
                points: pts,
                weight: Math.min(1, gSum / count / (maxGrad * 0.48)),
              });
            }
          }
        }

        // Order: longest major architectural outlines draw first, fine texture details follow
        strokes.sort((a, b) => {
          const scoreA = a.points.length * (0.6 + a.weight);
          const scoreB = b.points.length * (0.6 + b.weight);
          return scoreB - scoreA;
        });

        let totalSegments = 0;
        for (const s of strokes) {
          totalSegments += Math.max(1, s.points.length / 2 - 1);
        }

        const result: ExtractedContours = {
          width: w,
          height: h,
          strokes,
          totalSegments,
          shadeDataUrl,
        };
        contourCache.set(src, result);
        resolve(result);
      } catch {
        // Canvas tainted (CORS) -> graceful SVG filter fallback
        resolve(null);
      }
    };

    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Architectural Sketch-to-Reality reveal engine:
 * 1) `contour_pencil_auto`: Extracts actual Sobel edge paths from `renderSrc` and draws
 *    them stroke-by-stroke on warm drafting paper before dissolving into the photo.
 * 2) `dual_image`: Uses user's uploaded external sketch (Image, GIF, SVG, or Video MP4/WebM)
 *    paired with smooth reveal into `renderSrc`.
 * 3) `auto_sketch_filter`: Monochrome architectural filter transition.
 */
export const SketchToRealityImage: React.FC<SketchToRealityImageProps> = ({
  renderSrc,
  sketchSrc,
  alt,
  enabled = true,
  mode = "contour_pencil_auto",
  durationSec = 4.5,
  className = "",
  imgClassName = "",
  showInteractiveToggle = false,
  triggerOnHoverOnly = false,
  phaseOverride = null,
  cycleKey,
  onPhaseChange,
}) => {
  const [autoPhase, setAutoPhase] = useState<"sketch" | "reality">("sketch");
  const [manualLock, setManualLock] = useState<"sketch" | "reality" | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [drawProgress, setDrawProgress] = useState<number>(0);
  const [contours, setContours] = useState<ExtractedContours | null>(null);
  const [contoursFailed, setContoursFailed] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shadeImgRef = useRef<HTMLImageElement | null>(null);

  // Widened deterministic timing: user duration controls the transition & draw pacing cleanly
  const effectiveSec = Math.min(20, Math.max(1.5, Number(durationSec) || 4.5));
  const useDualSketch = mode === "dual_image" && Boolean(sketchSrc);
  const useContourEngine = enabled && !useDualSketch && mode !== "auto_sketch_filter";
  const isSketchVideo = useDualSketch && isVideoAssetUrl(sketchSrc);

  // Compute effective phase
  const effectivePhase: "sketch" | "reality" = !enabled
    ? "reality"
    : phaseOverride !== null
    ? phaseOverride
    : manualLock !== null
    ? manualLock
    : triggerOnHoverOnly
    ? isHovered
      ? "sketch"
      : "reality"
    : autoPhase;

  const isReality = effectivePhase === "reality";

  // Extract contours whenever renderSrc changes in contour mode
  useEffect(() => {
    let active = true;
    if (!useContourEngine || !renderSrc) {
      setContours(null);
      return;
    }
    setContoursFailed(false);
    extractArchitecturalContours(renderSrc).then((res) => {
      if (!active) return;
      if (res && res.strokes.length > 0) {
        setContours(res);
        setContoursFailed(false);
        if (res.shadeDataUrl) {
          const im = new Image();
          im.src = res.shadeDataUrl;
          shadeImgRef.current = im;
        }
      } else {
        setContours(null);
        setContoursFailed(true);
      }
    });
    return () => {
      active = false;
    };
  }, [renderSrc, useContourEngine]);

  // Auto-cycle timer when uncontrolled
  useEffect(() => {
    if (!enabled || triggerOnHoverOnly || manualLock !== null || phaseOverride !== null) {
      if (!enabled) setAutoPhase("reality");
      return;
    }

    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      setAutoPhase("reality");
      setDrawProgress(1);
      return;
    }

    // Start in sketch on new project/cycle, draw contours, then dissolve to reality
    setAutoPhase("sketch");
    const drawPlusHoldMs = Math.round(effectiveSec * 1000);
    const interval = window.setInterval(() => {
      setAutoPhase((prev) => (prev === "sketch" ? "reality" : "sketch"));
    }, drawPlusHoldMs);

    return () => {
      window.clearInterval(interval);
    };
  }, [enabled, triggerOnHoverOnly, manualLock, phaseOverride, effectiveSec, cycleKey, renderSrc]);

  // Animate progressive stroke drawing on `<canvas>` whenever in sketch phase
  useEffect(() => {
    if (!useContourEngine || !contours) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = contours.width;
    canvas.height = contours.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Draw helper for exact segment progress p in [0..1]
    const paintFrame = (p: number) => {
      const { width: w, height: h, strokes, totalSegments } = contours;
      // Warm architectural drafting paper (#F5F1E8)
      ctx.fillStyle = "#F5F1E8";
      ctx.fillRect(0, 0, w, h);

      // Subtle architectural shading appears gracefully after main outlines
      if (p > 0.35 && shadeImgRef.current?.complete) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, (p - 0.35) / 0.55) * 0.85;
        ctx.drawImage(shadeImgRef.current, 0, 0, w, h);
        ctx.restore();
      }

      const targetSegs = Math.max(1, Math.floor(totalSegments * p));
      let drawnSegs = 0;

      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      for (let sIdx = 0; sIdx < strokes.length; sIdx++) {
        if (drawnSegs >= targetSegs) break;
        const st = strokes[sIdx];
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

        const alpha = 0.22 + st.weight * 0.62;
        ctx.strokeStyle = `rgba(34, 41, 47, ${alpha.toFixed(2)})`;
        ctx.lineWidth = st.weight > 0.6 ? 1.35 : 0.9;
        ctx.stroke();

        drawnSegs += segsInStroke;
      }
    };

    if (isReality) {
      paintFrame(1);
      setDrawProgress(1);
      return;
    }

    // Draw stroke-by-stroke across ~65% of sketch duration so it completes before reveal
    const drawMs = Math.max(900, Math.min(4800, effectiveSec * 650));
    let rafId = 0;
    const startTs = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTs;
      const linear = Math.min(1, elapsed / drawMs);
      // Smooth ease-out curve for natural hand-sketch pacing
      const eased = 1 - Math.pow(1 - linear, 2.1);
      paintFrame(eased);
      setDrawProgress(eased);
      if (linear < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [useContourEngine, contours, isReality, effectiveSec, cycleKey]);

  // Notify parent of phase & active drawing state
  useEffect(() => {
    onPhaseChange?.(effectivePhase, !isReality && drawProgress < 0.96 && useContourEngine);
  }, [effectivePhase, isReality, drawProgress, useContourEngine, onPhaseChange]);

  const fadeMs = Math.max(450, Math.min(1800, Math.round(effectiveSec * 240)));

  return (
    <div
      className={`relative overflow-hidden select-none bg-[#F5F1E8] ${className}`}
      onMouseEnter={() => triggerOnHoverOnly && setIsHovered(true)}
      onMouseLeave={() => triggerOnHoverOnly && setIsHovered(false)}
    >
      {/* Layer 1A: Contour-Drawn Architectural Pencil Canvas */}
      {useContourEngine && contours && !contoursFailed && (
        <canvas
          ref={canvasRef}
          aria-label={`${alt} — Mimari Eskiz Çizimi`}
          className={`w-full h-full object-cover transition-transform ease-out ${imgClassName}`}
          style={{
            transform: isReality ? "scale(1.0)" : "scale(1.015)",
            transitionDuration: `${fadeMs}ms`,
          }}
        />
      )}

      {/* Layer 1B: External Uploaded Sketch Video (MP4 / WebM) */}
      {isSketchVideo && sketchSrc && (
        <video
          src={sketchSrc}
          autoPlay
          loop
          muted
          playsInline
          className={`w-full h-full object-cover ${imgClassName}`}
        />
      )}

      {/* Layer 1C: External Uploaded Sketch Image / GIF / SVG OR CORS/Filter Fallback */}
      {!isSketchVideo && (!useContourEngine || !contours || contoursFailed) && (
        <img
          src={useDualSketch && sketchSrc ? sketchSrc : renderSrc}
          alt={`${alt} — Mimari Eskiz`}
          className={`w-full h-full object-cover transition-transform ease-out ${imgClassName}`}
          style={{
            transform: isReality ? "scale(1.0)" : "scale(1.025)",
            transitionDuration: `${fadeMs}ms`,
            filter: useDualSketch
              ? "contrast(1.05) saturate(0.95)"
              : "grayscale(100%) contrast(175%) brightness(115%) sepia(14%)",
          }}
        />
      )}

      {/* Subtle architectural paper grid visible lightly during sketch phase */}
      {enabled && (
        <div
          className="pointer-events-none absolute inset-0 transition-opacity"
          style={{
            transitionDuration: `${fadeMs}ms`,
            opacity: isReality ? 0 : 0.14,
            backgroundImage:
              "linear-gradient(to right, rgba(16,25,38,0.09) 1px, transparent 1px), linear-gradient(to bottom, rgba(16,25,38,0.09) 1px, transparent 1px)",
            backgroundSize: "52px 52px",
          }}
        />
      )}

      {/* Layer 2: Sunlit Photorealistic Render Layer dissolving smoothly over completed sketch */}
      <img
        src={renderSrc}
        alt={alt}
        className={`absolute inset-0 w-full h-full object-cover transition-all ease-in-out ${imgClassName}`}
        style={{
          transitionDuration: `${fadeMs}ms`,
          opacity: isReality ? 1 : 0,
          transform: isReality ? "scale(1.0)" : "scale(1.025)",
        }}
      />

      {/* Interactive Sketch / Reality Toggle (when standalone toggle enabled) */}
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
