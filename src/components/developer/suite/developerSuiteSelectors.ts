import { toast } from "sonner";
import {
  SuiteTab,
  extractFacilityItems,
  formatGbp,
  isYouTubeUrl,
} from "../developerProjectUtils";
import { ProjectFormState } from "../DeveloperProjectForms";
import { cloneDefaultTechnicalSections } from "../developerTechnicalSpecs";
import { EventFormState } from "../DeveloperEventsTab";
import { StaffFormState } from "../DeveloperStaffTab";

export const normalizeSuiteTab = (t?: SuiteTab): SuiteTab => {
  if (!t) return "showcase";
  return t;
};

export const getDeveloperAuthHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export const createDefaultProjectForm = (
  folderPrefix = "",
  overrides?: Partial<ProjectFormState>
): ProjectFormState => ({
  name: "",
  folder_prefix: folderPrefix,
  region: "Girne",
  sub_region: "Lapta / Alsancak",
  concept_tagline: "",
  completion_date: "Q4 2027",
  construction_progress: 35,
  total_units: 120,
  available_units: 85,
  starting_price: 155000,
  down_payment_percent: 35,
  installment_months: 36,
  annual_rental_yield_percent: 10.2,
  capital_appreciation_percent: 45,
  cover_image: "/assets/images/atoll_hero_render.jpg",
  sketch_image_url: "",
  latitude: "",
  longitude: "",
  map_embed_url: "",
  payment_notes:
    "%35 Peşinat, kalan %65 için teslim tarihine kadar 36 ay %0 faiz şirket içi taksit.",
  technical_specs_sections: cloneDefaultTechnicalSections(),
  ...overrides,
});

export const createDefaultNewUnitForm = () => ({
  project_id: 0,
  block_name: "A Blok (Sahil)",
  floor_level: "Zemin (Swim-Up)",
  unit_number: "A-105",
  unit_type: "1+1 Swim-Up Suite",
  gross_sqm: 82,
  net_sqm: 65,
  terrace_sqm: 17,
  view_direction: "Tam Deniz & Lagün Havuz",
  facade_orientation: "Kuzey-Batı Akdeniz Cephesi",
  position_tag: "Orta Panoramik Aks",
  price: 195000,
  status: "available",
  optioned_client_name: "",
  closing_stage: "",
});

export const createDefaultBatchForm = () => ({
  project_id: 0,
  block_name: "C Blok (Deniz Cephesi)",
  door_prefix: "C",
  unit_type: "1+1 Loft Penthouse",
  start_floor: 0,
  end_floor: 3,
  units_per_floor: 4,
  gross_sqm: 85,
  net_sqm: 68,
  terrace_sqm: 17,
  base_price: 168000,
  floor_price_increment: 4500,
  corner_price_bonus: 3500,
  view_direction: "Tam Deniz & Lagün Havuz",
  facade_orientation: "Kuzey Akdeniz Cephesi",
});

export const createDefaultStaffForm = (): StaffFormState => ({
  full_name: "",
  title_role: "Proje Mimarı",
  department: "Teknik & Mimari",
  email: "",
  phone: "+90 548 860 00 09",
  assigned_regions: "Tüm Projeler",
  permissions: {
    can_manage_projects: true,
    can_upload_media: true,
    can_manage_prices: false,
    can_manage_users: false,
  },
});

export const createDefaultEventForm = (): EventFormState => ({
  title: "",
  event_type: "launch_party",
  project_name: "Mykonos Homes",
  event_date: "2026-07-10 19:30",
  location: "Esentepe Sahil — Satış & Lansman Merkezi, KKTC",
  target_regions: "Yönetim, Satış ve PR Ekibi",
  media_preview_url: "",
  cover_image: "",
  video_url: "",
  media_gallery: [],
  max_capacity: 200,
  description: "",
});

export function computeSelectedProjectUnits(units: any[], activeProjectId: number): any[] {
  const raw = units.filter((u) => Number(u.project_id) === Number(activeProjectId));
  const seen = new Set<string>();
  return raw.map((u, idx) => {
    const doorKey = `${String(u.block_name || "").trim()}__${String(u.unit_number || "").trim()}`;
    if (seen.has(doorKey) && u.unit_number) {
      return { ...u, unit_number: `${u.unit_number}-${idx + 1}` };
    }
    seen.add(doorKey);
    return u;
  });
}

export function computeAvailableBlocks(
  selectedProjectUnits: any[],
  customBlocksByProject: Record<number, string[]>,
  activeProjectId: number
): string[] {
  const unitBlocks = selectedProjectUnits
    .map((u) => String(u.block_name || "").trim())
    .filter(Boolean);
  const customBlocks = customBlocksByProject[activeProjectId] || [];
  const fallbackDefaults = [
    "A Blok (Sahil)",
    "B Blok (Merkez)",
    "C Blok (Deniz Cephesi)",
    "VIP Villa Etabı",
  ];
  return Array.from(new Set([...unitBlocks, ...customBlocks, ...fallbackDefaults]));
}

export function computeFilteredUnits(
  selectedProjectUnits: any[],
  unitStatusFilter: string,
  unitBlockFilter: string,
  unitTypeFilter: string,
  unitSearch: string
): any[] {
  return selectedProjectUnits.filter((u) => {
    if (unitStatusFilter !== "all" && u.status !== unitStatusFilter) return false;
    if (unitBlockFilter !== "all" && String(u.block_name || "").trim() !== unitBlockFilter)
      return false;
    if (unitTypeFilter !== "all" && String(u.unit_type || "").trim() !== unitTypeFilter)
      return false;
    if (unitSearch.trim()) {
      const q = unitSearch.toLowerCase();
      const match =
        u.unit_number?.toLowerCase().includes(q) ||
        u.unit_type?.toLowerCase().includes(q) ||
        u.block_name?.toLowerCase().includes(q) ||
        u.floor_level?.toLowerCase().includes(q) ||
        u.view_direction?.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });
}

export function computeUnitTypeGroups(filteredUnits: any[], activeProjectDetail: any): any[] {
  const map = new Map<string, any>();
  filteredUnits.forEach((u) => {
    const key = `${u.project_id}__${u.unit_type}`;
    if (!map.has(key)) {
      map.set(key, {
        key,
        project_id: Number(u.project_id),
        project_name: activeProjectDetail?.name || u.project_name || "Proje",
        unit_type: u.unit_type || "Standart Ünite",
        total: 0,
        available: 0,
        negotiation: 0,
        optioned: 0,
        sold: 0,
        minPrice: Number(u.price) || 0,
        maxPrice: Number(u.price) || 0,
        grossSqm: Number(u.gross_sqm) || 0,
        netSqm: Number(u.net_sqm) || 0,
        terraceSqm: Number(u.terrace_sqm) || 0,
        blocks: new Set<string>(),
        floors: new Set<string>(),
        views: new Set<string>(),
        units: [],
      });
    }
    const grp = map.get(key)!;
    const p = Number(u.price) || 0;
    grp.total += 1;
    if (u.status === "available") grp.available += 1;
    else if (u.status === "negotiation") grp.negotiation += 1;
    else if (u.status === "optioned") grp.optioned += 1;
    else if (u.status === "sold") grp.sold += 1;
    if (p < grp.minPrice) grp.minPrice = p;
    if (p > grp.maxPrice) grp.maxPrice = p;
    if (u.block_name) grp.blocks.add(u.block_name);
    if (u.floor_level) grp.floors.add(u.floor_level);
    if (u.view_direction) grp.views.add(u.view_direction);
    grp.units.push(u);
  });
  return Array.from(map.values());
}

export function computeProjectPropertyTypes(
  selectedProjectUnits: any[],
  activeProjectDetail: any
): any[] {
  const map = new Map<string, any>();
  const vault: any[] = Array.isArray(activeProjectDetail?.media_vault)
    ? activeProjectDetail.media_vault
    : [];
  const isExplicitAllMedia = (m: any) =>
    String(m.unit_type_match || "").trim().toLowerCase() === "all";
  const isSharedOrDefaultMedia = (m: any) => {
    const t = String(m.unit_type_match || "").trim().toLowerCase();
    return !t || t === "all" || t === "__common_area__" || t === "common_areas";
  };
  const isPhotoLikeRole = (role?: string) =>
    role === "photo" ||
    role === "exterior" ||
    role === "interior" ||
    role === "window_view" ||
    role === "lifestyle" ||
    role === "masterplan";

  // Site-wide common area photos (pools, gardens, beaches, masterplans) live in "3. Ortak Alanlar"
  // and are NOT duplicated into each apartment type's photo grid.
  const generalPhotos = vault.filter(
    (m) =>
      isExplicitAllMedia(m) &&
      !isYouTubeUrl(m.url) &&
      (m.type === "photos" ||
        isPhotoLikeRole(m.media_role) ||
        String(m.category || "").toLowerCase().includes("görsel"))
  );
  const generalVideos = vault.filter(
    (m) =>
      isSharedOrDefaultMedia(m) &&
      (m.type === "video" ||
        m.media_role === "video" ||
        isYouTubeUrl(m.url) ||
        String(m.category || "").toLowerCase().includes("video"))
  );
  const generalFloorplans = vault.filter(
    (m) =>
      isExplicitAllMedia(m) &&
      (m.type === "masterplan" ||
        m.media_role === "floorplan" ||
        String(m.category || "").toLowerCase().includes("plan") ||
        String(m.name || "").toLowerCase().includes("floor"))
  );
  const generalPricelists = vault.filter(
    (m) =>
      isSharedOrDefaultMedia(m) &&
      (m.type === "pricelist" ||
        m.media_role === "pricelist" ||
        String(m.category || "").toLowerCase().includes("fiyat") ||
        String(m.name || "").toLowerCase().includes("pricelist") ||
        String(m.name || "").toLowerCase().includes("fiyat"))
  );

  const mergeUniqueMedia = (specificList: any[], defaultList: any[]) => {
    const seen = new Set<string>();
    const combined: any[] = [];
    for (const item of [...specificList, ...defaultList]) {
      const key = String(item.id || item.name || item.url || "");
      if (!key || seen.has(key)) continue;
      seen.add(key);
      combined.push(item);
    }
    return combined;
  };

  selectedProjectUnits.forEach((u) => {
    const ut = String(u.unit_type || "Standart Daire").trim();
    if (!map.has(ut)) {
      const exactPhotos = vault.filter(
        (m) =>
          String(m.unit_type_match || "").trim().toLowerCase() === ut.toLowerCase() &&
          !isYouTubeUrl(m.url) &&
          (isPhotoLikeRole(m.media_role) || m.type === "photos")
      );
      const exactVideos = vault.filter(
        (m) =>
          String(m.unit_type_match || "").trim().toLowerCase() === ut.toLowerCase() &&
          (m.media_role === "video" || m.type === "video" || isYouTubeUrl(m.url))
      );
      const exactFloorplans = vault.filter(
        (m) =>
          String(m.unit_type_match || "").trim().toLowerCase() === ut.toLowerCase() &&
          (m.media_role === "floorplan" || m.type === "masterplan")
      );
      const exactPricelists = vault.filter(
        (m) =>
          String(m.unit_type_match || "").trim().toLowerCase() === ut.toLowerCase() &&
          (m.media_role === "pricelist" ||
            m.type === "pricelist" ||
            String(m.category || "").toLowerCase().includes("fiyat") ||
            String(m.name || "").toLowerCase().includes("pricelist") ||
            String(m.name || "").toLowerCase().includes("fiyat"))
      );
      map.set(ut, {
        unit_type: ut,
        total: 0,
        available: 0,
        optioned: 0,
        sold: 0,
        minPrice: Number(u.price) || 0,
        maxPrice: Number(u.price) || 0,
        grossSqm: Number(u.gross_sqm) || 0,
        netSqm: Number(u.net_sqm) || 0,
        terraceSqm: Number(u.terrace_sqm) || 0,
        blocks: [],
        floors: [],
        views: [],
        units: [],
        matchedPhotos: mergeUniqueMedia(exactPhotos, generalPhotos),
        matchedVideos: mergeUniqueMedia(exactVideos, generalVideos),
        matchedFloorplans: mergeUniqueMedia(exactFloorplans, generalFloorplans),
        matchedPricelists: mergeUniqueMedia(exactPricelists, generalPricelists),
      });
    }
    const entry = map.get(ut)!;
    const p = Number(u.price) || 0;
    entry.total += 1;
    if (u.status === "available") entry.available += 1;
    else if (u.status === "sold") entry.sold += 1;
    else entry.optioned += 1;
    if (p < entry.minPrice) entry.minPrice = p;
    if (p > entry.maxPrice) entry.maxPrice = p;
    if (u.block_name && !entry.blocks.includes(u.block_name)) entry.blocks.push(u.block_name);
    if (u.floor_level && !entry.floors.includes(u.floor_level)) entry.floors.push(u.floor_level);
    if (u.view_direction && !entry.views.includes(u.view_direction))
      entry.views.push(u.view_direction);
    entry.units.push(u);
  });
  return Array.from(map.values());
}

export function computeBlockStackingMatrix(filteredUnits: any[], activeProjectDetail: any) {
  const blocksMap = new Map<
    string,
    { blockTitle: string; projectName: string; floorsMap: Map<string, any[]> }
  >();
  filteredUnits.forEach((u) => {
    const bKey = `${u.block_name || "A Blok"}`;
    if (!blocksMap.has(bKey)) {
      blocksMap.set(bKey, {
        blockTitle: u.block_name || "A Blok",
        projectName: activeProjectDetail?.name || u.project_name || "",
        floorsMap: new Map<string, any[]>(),
      });
    }
    const blk = blocksMap.get(bKey)!;
    const flKey = u.floor_level || "Zemin";
    if (!blk.floorsMap.has(flKey)) blk.floorsMap.set(flKey, []);
    blk.floorsMap.get(flKey)!.push(u);
  });
  return Array.from(blocksMap.values()).map((b) => ({
    blockTitle: b.blockTitle,
    projectName: b.projectName,
    floors: Array.from(b.floorsMap.entries()).map(([floorName, floorUnits]) => ({
      floorName,
      units: floorUnits,
    })),
  }));
}

export function sharePropertyTypePackage(
  pt: any,
  mode: "copy" | "whatsapp",
  activeProjectDetail: any,
  companyDisplayName: string,
  phone: string
) {
  if (!activeProjectDetail) return;
  const availDoors = pt.units
    .filter((u: any) => u.status === "available")
    .map((u: any) => u.unit_number)
    .join(", ");
  const photoLinks = pt.matchedPhotos.map((m: any) => `${m.name}: ${m.url}`).join("\n");
  const videoLinks = pt.matchedVideos.map((m: any) => `${m.name}: ${m.url}`).join("\n");
  const planLinks = pt.matchedFloorplans.map((m: any) => `${m.name}: ${m.url}`).join("\n");
  const pricelistLinks = (pt.matchedPricelists || [])
    .map((m: any) => `${m.name}: ${m.url}`)
    .join("\n");
  const text = [
    `*${companyDisplayName} — ${activeProjectDetail.name}*`,
    `Bölge: ${activeProjectDetail.sub_region} | Teslim: ${activeProjectDetail.completion_date}`,
    `*Mülk Tipi:* ${pt.unit_type}`,
    `*Alan:* ${pt.grossSqm} m² Brüt / ${pt.netSqm} m² Net (+${pt.terraceSqm} m² Teras)`,
    `*Müsait Kapı Noları (${pt.available} Adet):* ${availDoors || "Sorunuz"}`,
    `*Fiyat:* ${
      pt.minPrice === pt.maxPrice
        ? formatGbp(pt.minPrice)
        : `${formatGbp(pt.minPrice)} - ${formatGbp(pt.maxPrice)}`
    }`,
    `*Ödeme Planı:* %${activeProjectDetail.payment_plan?.down_payment_percent || 35} Peşinat, ${
      activeProjectDetail.payment_plan?.installment_months || 36
    } Ay %0 Faiz Taksit`,
    photoLinks ? `\n*Mülk Tipi Görselleri:*\n${photoLinks}` : "",
    videoLinks ? `\n*Tanıtım Videosu:*\n${videoLinks}` : "",
    planLinks ? `\n*Teknik Kat Çizimi (2D Plan):*\n${planLinks}` : "",
    pricelistLinks ? `\n*Fiyat Listesi & Klasör:*\n${pricelistLinks}` : "",
    `\nDetaylı Bilgi & Sunum: ${phone}`,
  ]
    .filter(Boolean)
    .join("\n");
  if (mode === "whatsapp") {
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  } else {
    navigator.clipboard.writeText(text);
    toast.success(`${pt.unit_type} mülk tipi bilgileri ve medya linkleri panoya kopyalandı.`);
  }
}

export function shareCommonAreasPackage(
  mode: "copy" | "whatsapp",
  activeProjectDetail: any,
  selectedProjectCommonAreaMedia: any[],
  companyDisplayName: string,
  phone: string
) {
  if (!activeProjectDetail) return;
  const allFacs = [
    ...extractFacilityItems(activeProjectDetail.lifestyle_facilities),
    ...extractFacilityItems(activeProjectDetail.architectural_specs),
  ];
  const mediaLinks = selectedProjectCommonAreaMedia
    .slice(0, 5)
    .map((m: any) => `• ${m.name}: ${m.url}`)
    .join("\n");
  const text = [
    `*${companyDisplayName} — ${activeProjectDetail.name} (Ortak Alanlar & Sosyal Tesisler)*`,
    `Lokasyon: ${activeProjectDetail.sub_region} | İnşaat: %${activeProjectDetail.construction_progress}`,
    `*Konsept:* ${activeProjectDetail.concept_tagline}`,
    `*Sosyal Tesisler & Ortak Alanlar:* ${allFacs.join(", ")}`,
    mediaLinks ? `\n*Ortak Alan Görsel, Video & Vaziyet Planları:*\n${mediaLinks}` : "",
    `\nİletişim: ${phone}`,
  ]
    .filter(Boolean)
    .join("\n");
  if (mode === "whatsapp") {
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  } else {
    navigator.clipboard.writeText(text);
    toast.success(`${activeProjectDetail.name} ortak alan bilgileri ve medya linkleri kopyalandı.`);
  }
}

export function shareMediaAsset(
  item: any,
  mode: "copy" | "whatsapp",
  activeProjectDetail: any,
  companyDisplayName: string
) {
  const rawUrl = String(item?.url || item?.cover || "").trim();
  if (!rawUrl) {
    toast.error("Paylaşılacak medya linki bulunamadı.");
    return;
  }
  const shareUrl =
    rawUrl.startsWith("/") && typeof window !== "undefined"
      ? `${window.location.origin}${rawUrl}`
      : rawUrl;
  const projName = item?.projectName || activeProjectDetail?.name || companyDisplayName;
  const assetName = item?.rawName || item?.name || "Proje Medyası";
  if (mode === "whatsapp") {
    const msg = `*${companyDisplayName} — ${projName}*\n${assetName}\n${shareUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  } else {
    navigator.clipboard.writeText(shareUrl);
    toast.success(`"${assetName}" paydaş linki panoya kopyalandı.`);
  }
}
