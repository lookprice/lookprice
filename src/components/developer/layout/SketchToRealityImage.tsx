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
}

const contourCache = new Map<string, ExtractedContours>();

export function isVideoAssetUrl(url?: string): boolean {
  if (!url) return false;
  const clean = url.trim().toLowerCase();
  if (clean.startsWith("data:video/")) return true;
  return /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(clean);
}

/**
 * Extracts crisp minimalist architectural contour curves via Sobel edge gradients
 * + 8-neighbor edge chain tracing so strokes draw cleanly before dissolving into reality.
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
        const targetW = 480;
        const aspect = img.naturalHeight && img.naturalWidth ? img.naturalHeight / img.naturalWidth : 9 / 16;
        const w = targetW;
        const h = Math.max(180, Math.min(380, Math.round(targetW * aspect)));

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

        // Higher edge threshold for minimalist primary architectural outlines without foliage noise
        const edgeThresh = Math.max(58, maxGrad * 0.145);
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

            for (let step = 0; step < 110; step++) {
              let bestNx = -1;
              let bestNy = -1;
              let bestGrad = edgeThresh * 0.78;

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
              if (step % 2 === 1 || bestGrad > edgeThresh * 2.4) {
                pts.push(bestNx, bestNy);
              }
              gSum += bestGrad;
              count++;
              cx = bestNx;
              cy = bestNy;
            }

            if (pts.length >= 8) {
              strokes.push({
                points: pts,
                weight: Math.min(1, gSum / count / (maxGrad * 0.5)),
              });
            }
          }
        }

        // Keep only the strongest, cleanest primary architectural strokes
        strokes.sort((a, b) => {
          const scoreA = a.points.length * (0.65 + a.weight);
          const scoreB = b.points.length * (0.65 + b.weight);
          return scoreB - scoreA;
        });
        const primaryStrokes = strokes.slice(0, 220);

        let totalSegments = 0;
        for (const s of primaryStrokes) {
          totalSegments += Math.max(1, s.points.length / 2 - 1);
        }

        const result: ExtractedContours = {
          width: w,
          height: h,
          strokes: primaryStrokes,
          totalSegments,
        };
        contourCache.set(src, result);
        resolve(result);
      } catch {
        resolve(null);
      }
    };

    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Preloads contour strokes into memory before the next slide transitions */
export function preloadArchitecturalContours(src?: string): void {
  if (!src || isVideoAssetUrl(src) || contourCache.has(src)) return;
  void extractArchitecturalContours(src);
}

/**
 * Architectural Sketch-to-Reality reveal engine:
 * 1) `contour_pencil_auto`: Extracts minimalist primary Sobel outlines from `renderSrc` and draws
 *    them cleanly on warm drafting paper before dissolving into the photo.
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
  const [contours, setContours] = useState<ExtractedContours | null>(
    () => (renderSrc ? contourCache.get(renderSrc) || null : null)
  );
  const [contoursFailed, setContoursFailed] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawnCycleKeyRef = useRef<string | number | null>(null);

  const effectiveSec = Math.min(20, Math.max(1.5, Number(durationSec) || 4.5));
  const useDualSketch = mode === "dual_image" && Boolean(sketchSrc);
  const useContourEngine = enabled && !useDualSketch && mode !== "auto_sketch_filter";
  const isSketchVideo = useDualSketch && isVideoAssetUrl(sketchSrc);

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

  // Extract contours synchronously from cache when possible, otherwise async without flashing color photo
  useEffect(() => {
    let active = true;
    if (!useContourEngine || !renderSrc) {
      setContours(null);
      setContoursFailed(false);
      return;
    }
    const cached = contourCache.get(renderSrc);
    if (cached && cached.strokes.length > 0) {
      setContours(cached);
      setContoursFailed(false);
      return;
    }
    setContours(null);
    setContoursFailed(false);
    extractArchitecturalContours(renderSrc).then((res) => {
      if (!active) return;
      if (res && res.strokes.length > 0) {
        setContours(res);
        setContoursFailed(false);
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

    setAutoPhase("sketch");
    const drawPlusHoldMs = Math.round(effectiveSec * 1000);
    const interval = window.setInterval(() => {
      setAutoPhase((prev) => (prev === "sketch" ? "reality" : "sketch"));
    }, drawPlusHoldMs);

    return () => {
      window.clearInterval(interval);
    };
  }, [enabled, triggerOnHoverOnly, manualLock, phaseOverride, effectiveSec, cycleKey, renderSrc]);

  // Animate progressive minimalist stroke drawing on `<canvas>` whenever in sketch phase
  useEffect(() => {
    if (!useContourEngine || !contours) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = contours.width;
    canvas.height = contours.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const paintFrame = (p: number) => {
      const { width: w, height: h, strokes, totalSegments } = contours;
      ctx.fillStyle = "#F5F1E8";
      ctx.fillRect(0, 0, w, h);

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

        const alpha = 0.28 + st.weight * 0.56;
        ctx.strokeStyle = `rgba(28, 38, 48, ${alpha.toFixed(2)})`;
        ctx.lineWidth = st.weight > 0.55 ? 1.45 : 0.95;
        ctx.stroke();

        drawnSegs += segsInStroke;
      }
    };

    const currentToken = `${cycleKey ?? renderSrc}`;

    if (isReality) {
      drawnCycleKeyRef.current = null;
      paintFrame(1);
      setDrawProgress(1);
      return;
    }

    if (drawnCycleKeyRef.current === currentToken) {
      paintFrame(1);
      setDrawProgress(1);
      return;
    }

    const drawMs = Math.max(750, Math.min(3600, effectiveSec * 600));
    let rafId = 0;
    const startTs = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTs;
      const linear = Math.min(1, elapsed / drawMs);
      const eased = 1 - Math.pow(1 - linear, 2.0);
      paintFrame(eased);
      setDrawProgress(eased);
      if (linear < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        drawnCycleKeyRef.current = currentToken;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [useContourEngine, contours, isReality, effectiveSec, cycleKey, renderSrc]);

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
      {/* Layer 1A: Minimalist Contour-Drawn Architectural Pencil Canvas */}
      {useContourEngine && contours && !contoursFailed && (
        <canvas
          key={cycleKey ? `canvas-${cycleKey}` : renderSrc}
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
          key={`video-${cycleKey || sketchSrc}`}
          src={sketchSrc}
          autoPlay
          loop
          muted
          playsInline
          className={`w-full h-full object-cover ${imgClassName}`}
        />
      )}

      {/* Layer 1C: Only show uploaded dual sketch OR CORS-failed fallback (never flash photo while contours load) */}
      {!isSketchVideo && (useDualSketch || !useContourEngine || contoursFailed) && (
        <img
          key={`sketch-${cycleKey || renderSrc}`}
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

      {/* Layer 2: Keyed photorealistic render layer so new slide NEVER cross-fades out from opacity 1 */}
      <img
        key={cycleKey ? `photo-${cycleKey}` : `photo-${renderSrc}`}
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
