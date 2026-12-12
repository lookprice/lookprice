export interface KktcCoord {
  lat: number;
  lng: number;
}

const KKTC_REGION_COORDS: Array<{ keywords: string[]; lat: number; lng: number }> = [
  { keywords: ["lapta", "sahil yürüyüş", "olive"], lat: 35.3512, lng: 33.1785 },
  { keywords: ["alsancak", "escape", "camelot", "monte", "monde", "mountain"], lat: 35.3448, lng: 33.2142 },
  { keywords: ["karaoğlanoğlu", "karaoglanoglu", "edremit", "gaü"], lat: 35.3396, lng: 33.2748 },
  { keywords: ["girne batı", "girne merkez", "kyrenia", "plan b", "rain"], lat: 35.3387, lng: 33.3183 },
  { keywords: ["esentepe", "sun valley", "golf", "korineum"], lat: 35.3394, lng: 33.5852 },
  { keywords: ["tatlısu", "tatlisu", "bahçeli", "bahceli"], lat: 35.3678, lng: 33.7485 },
  { keywords: ["iskele", "long beach", "boğaz", "bogaz"], lat: 35.2845, lng: 33.9142 },
  { keywords: ["gazimağusa", "magusa", "famagusta"], lat: 35.125, lng: 33.9417 },
  { keywords: ["lefkoşa", "lefkosa", "nicosia"], lat: 35.1856, lng: 33.3823 },
  { keywords: ["güzelyurt", "guzelyurt", "lefke", "gaziveren"], lat: 35.1995, lng: 32.9912 },
];

export function guessKktcCoordinates(subRegion?: string, region?: string): KktcCoord {
  const hay = `${String(subRegion || "")} ${String(region || "")}`.toLowerCase();
  for (const item of KKTC_REGION_COORDS) {
    if (item.keywords.some((kw) => hay.includes(kw))) {
      return { lat: item.lat, lng: item.lng };
    }
  }
  return { lat: 35.3387, lng: 33.3183 };
}

export function resolveProjectCoordinates(proj: any): {
  lat: number;
  lng: number;
  isExact: boolean;
} {
  const lat = Number(proj?.latitude);
  const lng = Number(proj?.longitude);
  if (
    proj?.latitude !== null &&
    proj?.latitude !== undefined &&
    String(proj?.latitude).trim() !== "" &&
    proj?.longitude !== null &&
    proj?.longitude !== undefined &&
    String(proj?.longitude).trim() !== "" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat !== 0 &&
    lng !== 0
  ) {
    return { lat, lng, isExact: true };
  }
  const guessed = guessKktcCoordinates(proj?.sub_region, proj?.region);
  return { lat: guessed.lat, lng: guessed.lng, isExact: false };
}

export function extractEmbedSrc(raw?: string): string {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return "";
  if (trimmed.toLowerCase().includes("<iframe")) {
    const m = trimmed.match(/src=["']([^"']+)["']/i);
    if (m?.[1]) return m[1].trim();
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return "";
}

export function buildGoogleMapsEmbedUrl(
  lat: number,
  lng: number,
  _label?: string,
  customEmbed?: string
): string {
  const parsedCustom = extractEmbedSrc(customEmbed);
  if (parsedCustom) return parsedCustom;
  return `https://maps.google.com/maps?q=${lat},${lng}&z=15&output=embed`;
}

export function buildGoogleMapsDirectionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

export function computeNorthCoastPlotPosition(lat: number, lng: number): {
  xPct: number;
  yPct: number;
} {
  // Cyprus project bounding range (Gaziveren 32.95 to Iskele 33.98 lng, Magusa 35.08 to Tatlisu 35.42 lat)
  const minLng = 33.08;
  const maxLng = 33.95;
  const minLat = 35.12;
  const maxLat = 35.40;
  const normX = (lng - minLng) / (maxLng - minLng);
  const normY = 1 - (lat - minLat) / (maxLat - minLat);
  const xPct = Math.max(10, Math.min(90, Math.round((normX * 76 + 12) * 10) / 10));
  const yPct = Math.max(14, Math.min(86, Math.round((normY * 68 + 16) * 10) / 10));
  return { xPct, yPct };
}

export interface AdaptivePinPos {
  xPct: number;
  yPct: number;
  lat: number;
  lng: number;
  isExact: boolean;
}

export function computeAdaptivePortfolioPinPositions(
  projects: any[]
): Record<string, AdaptivePinPos> {
  if (!Array.isArray(projects) || projects.length === 0) return {};

  const resolved = projects.map((proj, idx) => {
    const coords = resolveProjectCoordinates(proj);
    return {
      key: String(proj?.id ?? idx),
      lat: coords.lat,
      lng: coords.lng,
      isExact: coords.isExact,
    };
  });

  const lats = resolved.map((r) => r.lat);
  const lngs = resolved.map((r) => r.lng);
  let minLat = Math.min(...lats);
  let maxLat = Math.max(...lats);
  let minLng = Math.min(...lngs);
  let maxLng = Math.max(...lngs);

  // Ensure sensible minimum framing span so tightly clustered coastal districts spread cleanly
  const minLngSpan = 0.22;
  const minLatSpan = 0.045;
  if (maxLng - minLng < minLngSpan) {
    const centerLng = (minLng + maxLng) / 2;
    minLng = centerLng - minLngSpan / 2;
    maxLng = centerLng + minLngSpan / 2;
  } else {
    const padLng = (maxLng - minLng) * 0.14;
    minLng -= padLng;
    maxLng += padLng;
  }
  if (maxLat - minLat < minLatSpan) {
    const centerLat = (minLat + maxLat) / 2;
    minLat = centerLat - minLatSpan / 2;
    maxLat = centerLat + minLatSpan / 2;
  } else {
    const padLat = (maxLat - minLat) * 0.18;
    minLat -= padLat;
    maxLat += padLat;
  }

  const points = resolved.map((r) => {
    const normX = (r.lng - minLng) / (maxLng - minLng);
    const normY = 1 - (r.lat - minLat) / (maxLat - minLat);
    return {
      ...r,
      xPct: Math.max(11, Math.min(89, normX * 76 + 12)),
      yPct: Math.max(22, Math.min(68, normY * 42 + 24)),
    };
  });

  // Deterministic anti-overlap repulsion so no two numbered pins ever collide
  const minDistX = 11.5;
  const minDistY = 16.5;
  for (let iter = 0; iter < 36; iter++) {
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        const a = points[i];
        const b = points[j];
        let dx = b.xPct - a.xPct;
        let dy = b.yPct - a.yPct;
        if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) {
          dx = (j - i) * 1.4;
          dy = ((j % 2 === 0 ? 1 : -1) * 1.1);
        }
        const nx = dx / minDistX;
        const ny = dy / minDistY;
        const dist = Math.sqrt(nx * nx + ny * ny);
        if (dist < 1) {
          const push = (1 - dist) * 0.55;
          const ux = (nx / Math.max(0.05, dist)) * minDistX * push;
          const uy = (ny / Math.max(0.05, dist)) * minDistY * push;
          a.xPct = Math.max(10, Math.min(90, a.xPct - ux));
          a.yPct = Math.max(20, Math.min(69, a.yPct - uy));
          b.xPct = Math.max(10, Math.min(90, b.xPct + ux));
          b.yPct = Math.max(20, Math.min(69, b.yPct + uy));
        }
      }
    }
  }

  const out: Record<string, AdaptivePinPos> = {};
  points.forEach((p) => {
    out[p.key] = {
      xPct: Math.round(p.xPct * 10) / 10,
      yPct: Math.round(p.yPct * 10) / 10,
      lat: p.lat,
      lng: p.lng,
      isExact: p.isExact,
    };
  });
  return out;
}

export type SocialPlatformKey =
  | "instagram"
  | "facebook"
  | "youtube"
  | "linkedin"
  | "twitter"
  | "tiktok";

export function normalizeSocialHref(rawUrl: string | undefined, platform: SocialPlatformKey): string {
  const val = String(rawUrl || "").trim();
  if (!val) return "";
  if (/^https?:\/\//i.test(val)) return val;
  if (val.startsWith("@")) {
    const handle = val.slice(1).trim();
    if (!handle) return "";
    switch (platform) {
      case "instagram":
        return `https://instagram.com/${handle}`;
      case "facebook":
        return `https://facebook.com/${handle}`;
      case "youtube":
        return `https://youtube.com/@${handle}`;
      case "linkedin":
        return `https://linkedin.com/company/${handle}`;
      case "twitter":
        return `https://x.com/${handle}`;
      case "tiktok":
        return `https://tiktok.com/@${handle}`;
    }
  }
  return `https://${val}`;
}
