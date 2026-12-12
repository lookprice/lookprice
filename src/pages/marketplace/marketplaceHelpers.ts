import { getListingIntent } from "../../utils/marketplace";
import { normalizeVehicleCategory } from "../../utils/formatUtils";

export type MainTab = "real_estate" | "vehicle";
export type ViewMode = "rich" | "list";
export type SortByOption = "newest" | "price_asc" | "price_desc";

// High quality short video reels for story bar
export const DEFAULT_STORIES = [
  {
    id: "story-1",
    storeName: "Seçkin Gayrimenkul",
    storeSlug: "seckin-emlak",
    title: "Lüks Havuzlu Dubleks Villa — Girne",
    price: "385.000 GBP",
    category: "Villa",
    type: "real_estate",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-modern-luxury-house-exterior-42930-large.mp4",
    poster: "https://images.unsplash.com/photo-1613977257363-707ba9348227?w=600&auto=format&fit=crop"
  },
  {
    id: "story-2",
    storeName: "Prestij Oto Galeri",
    storeSlug: "prestij-oto",
    title: "Mercedes-Benz E200 AMG Line 2023",
    price: "2.450.000 TL",
    category: "Otomobil",
    type: "vehicle",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-luxury-black-car-driving-at-night-41527-large.mp4",
    poster: "https://images.unsplash.com/photo-1555215695-3004980ad54e?w=600&auto=format&fit=crop"
  },
  {
    id: "story-3",
    storeName: "Kampüs Emlak & Öğrenci",
    storeSlug: "kampus-emlak",
    title: "Üniversite Yakını Eşyalı 1+1 Daire",
    price: "18.500 TL/Ay",
    category: "Daire",
    type: "real_estate",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-interior-of-a-modern-living-room-41528-large.mp4",
    poster: "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=600&auto=format&fit=crop"
  },
  {
    id: "story-4",
    storeName: "Bora Motors VIP",
    storeSlug: "bora-motors",
    title: "Porsche Cayenne Coupe GTS 2024",
    price: "4.850.000 TL",
    category: "SUV",
    type: "vehicle",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-white-car-driving-on-the-highway-41524-large.mp4",
    poster: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=600&auto=format&fit=crop"
  },
  {
    id: "story-5",
    storeName: "Kıbrıs Premium Land",
    storeSlug: "kibris-land",
    title: "Deniz Manzaralı İmarlı Arsa — Alsancak",
    price: "195.000 GBP",
    category: "Arsa",
    type: "real_estate",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-aerial-view-of-a-beach-and-the-ocean-41529-large.mp4",
    poster: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=600&auto=format&fit=crop"
  }
];

// Helper to format Category / Type accurately (Arsa, Tarla, Dükkan, Daire, Villa, etc.)
export function formatCategory(listing: any) {
  if (!listing) return "İlan";
  if (listing.listing_type === "vehicle") {
    return listing.brand || listing.category || listing.sector_data?.model || "Vasıta";
  }

  const sec = listing.sector_data || {};
  const rawCatList = [
    sec.property_type,
    sec.propertyType,
    sec.type,
    sec.re_type,
    sec.category,
    sec.sub_category,
    listing.sub_category,
    listing.category,
    listing.type
  ].filter(Boolean).map(s => String(s));

  const rawCat = rawCatList.join(" ");
  const titleLower = (listing.title || "").toLowerCase();
  const rawLower = (rawCat || "").toLowerCase();

  // 1. House Indicators
  const hasHouseIndicator = titleLower.includes("müstakil") || titleLower.includes("mustakil") || titleLower.includes("villa") || titleLower.includes("ev") || titleLower.includes("daire") || titleLower.includes("penthouse") || titleLower.includes("1+1") || titleLower.includes("2+1") || titleLower.includes("3+1") || titleLower.includes("4+1") || titleLower.includes("apartman") || titleLower.includes("stüdyo") || titleLower.includes("studio") || titleLower.includes("rezidans");

  // 2. Arsa Check
  if (rawLower.includes("arsa") || (titleLower.includes("arsa") && !hasHouseIndicator) || sec.type === 'land' || sec.property_type === 'land' || listing.type === 'land') {
    if (!rawLower.includes("residence") && !rawLower.includes("konut") && !rawLower.includes("villa") && !rawLower.includes("müstakil")) {
      return listing.subtype || sec.subtype || "Arsa";
    }
  }

  // 3. Tarla / Arazi Check
  if (rawLower.includes("tarla") || (titleLower.includes("tarla") && !hasHouseIndicator) || rawLower.includes("arazi") || (titleLower.includes("arazi") && !hasHouseIndicator) || titleLower.includes("dönüm") || titleLower.includes("donum")) {
    if (!rawLower.includes("residence") && !rawLower.includes("konut") && !rawLower.includes("villa") && !rawLower.includes("müstakil")) {
      return "Tarla / Arazi";
    }
  }

  // 4. Ticari / Dükkan / İşyeri / Ofis Check
  if (
    rawLower.includes("dükkan") || rawLower.includes("dukkan") ||
    rawLower.includes("ofis") || rawLower.includes("işyeri") || rawLower.includes("isyeri") ||
    rawLower.includes("mağaza") || rawLower.includes("magaza") || rawLower.includes("ticari") ||
    sec.type === 'commercial' || titleLower.includes("dükkan") || titleLower.includes("dukkan") ||
    titleLower.includes("ofis") || titleLower.includes("işyeri") || titleLower.includes("isyeri") ||
    titleLower.includes("ticari") || titleLower.includes("mağaza")
  ) {
    return "Ticari / Dükkan";
  }

  // 5. Müstakil / Villa Check
  if (
    rawLower.includes("villa") || rawLower.includes("müstakil") || rawLower.includes("mustakil") || rawLower.includes("müstaki̇l") ||
    titleLower.includes("villa") || titleLower.includes("müstakil") || titleLower.includes("mustakil") || titleLower.includes("müstaki̇l") ||
    sec.type === 'villa' || titleLower.includes("müstakil ev") || titleLower.includes("müstaki̇l ev")
  ) {
    return "Müstakil Ev / Villa";
  }

  // 6. Daire / Konut Check
  if (
    rawLower.includes("daire") || titleLower.includes("daire") ||
    rawLower.includes("penthouse") || titleLower.includes("penthouse") ||
    rawLower.includes("stüdyo") || titleLower.includes("stüdyo") ||
    rawLower.includes("1+1") || rawLower.includes("2+1") || rawLower.includes("3+1") ||
    titleLower.includes("1+1") || titleLower.includes("2+1") || titleLower.includes("3+1") ||
    rawLower.includes("konut") || titleLower.includes("konut")
  ) {
    return "Daire";
  }

  // 6. Bina Check
  if (rawLower.includes("bina") || titleLower.includes("bina")) return "Bina";

  if (sec.property_type && typeof sec.property_type === 'string' && sec.property_type.trim() && sec.property_type.toLowerCase() !== "emlak") {
    return sec.property_type;
  }

  return "Daire";
}

export function getSquareMeters(listing: any) {
  const sec = listing.sector_data || {};
  const structured = listing.square_meters || sec.net_m2 || sec.m2 || listing.sqm_gross || sec.gross_m2;
  if (structured) return structured;

  // Try to find m2 in description with even more robust regex
  const desc = (listing.description || "").toLowerCase().replace('²', '2').replace('metrekare', 'm2');
  // Match things like 90m2, 90 m2, 90.0 m2, 90,5 m2, 90 m 2
  const match = desc.match(/(\d+([.,]\d+)?)\s*m\s*2/);

  return match ? match[1].replace(',', '.') : null;
}

// Helper to format upper and lower location (City / District)
export function formatLocation(listing: any) {
  if (!listing) return "LEFKOŞA / Küçük Kaymaklı";
  const sec = listing.sector_data || {};
  let city = sec.kktc_region || sec.city || listing.city || "";
  let district = sec.district || sec.region || sec.neighborhood || listing.district || "";

  if (!city && listing.location && typeof listing.location === "string") {
    const parts = listing.location.split("/").map((s: string) => s.trim());
    if (parts.length >= 2) {
      city = parts[0];
      district = parts[1];
    } else if (parts.length === 1 && !parts[0].toLowerCase().includes("istanbul")) {
      city = parts[0];
    }
  }

  if (!city || city.toLowerCase() === "istanbul") {
    const titleLower = (listing.title || "").toLowerCase();
    if (titleLower.includes("girne") || titleLower.includes("alsancak") || titleLower.includes("lapta") || titleLower.includes("ozanköy")) {
      city = "GİRNE";
      district = titleLower.includes("alsancak") ? "Alsancak" : titleLower.includes("lapta") ? "Lapta" : titleLower.includes("ozanköy") ? "Ozanköy" : "Merkez";
    } else if (titleLower.includes("magusa") || titleLower.includes("mağusa") || titleLower.includes("iskele") || titleLower.includes("yeniboğaziçi")) {
      city = "GAZİMAĞUSA";
      district = titleLower.includes("iskele") ? "İskele" : titleLower.includes("yeniboğaziçi") ? "Yeniboğaziçi" : "Merkez";
    } else if (titleLower.includes("kadıköy") || titleLower.includes("beşiktaş") || titleLower.includes("şişli")) {
      city = "İSTANBUL";
      district = titleLower.includes("kadıköy") ? "Kadıköy" : titleLower.includes("beşiktaş") ? "Beşiktaş" : "Şişli";
    } else {
      city = "LEFKOŞA";
      district = "Küçük Kaymaklı";
    }
  }

  city = city.toUpperCase();
  if (district) {
    return `${city} / ${district}`;
  }
  return city;
}

export interface MarketplaceFilterParams {
  mainTab: MainTab;
  searchQuery: string;
  reFihristTab: string;
  vehFihristTab: string;
  rePropertyType: string;
  reSubPropertyType: string;
  reSubPropertyTypes: string[];
  activeTags: string[];
  minPrice: string;
  maxPrice: string;
  reRegion: string;
  reSubRegions: string[];
  reType: string;
  reRooms: string[] | string;
  priceRange: string;
  reFurnished: string;
  reKocanType: string;
  activeVehicleCategory: string;
  activeVehicleBrand: string;
  activeVehicleModel: string;
  activeVehicleTransmission: string;
  activeVehicleFuel: string;
  activeVehicleYear: string;
  activeVehicleBodyType: string;
  activeVehicleTradeIn: string;
  sortBy: SortByOption;
}

export function filterAndSortMarketplaceListings(listings: any[], params: MarketplaceFilterParams): any[] {
  const {
    mainTab,
    searchQuery,
    reFihristTab,
    vehFihristTab,
    rePropertyType,
    reSubPropertyType,
    reSubPropertyTypes,
    activeTags,
    minPrice,
    maxPrice,
    reRegion,
    reSubRegions,
    reType,
    reRooms,
    priceRange,
    reFurnished,
    reKocanType,
    activeVehicleCategory,
    activeVehicleBrand,
    activeVehicleModel,
    activeVehicleTransmission,
    activeVehicleFuel,
    activeVehicleYear,
    activeVehicleBodyType,
    activeVehicleTradeIn,
    sortBy,
  } = params;

  return (Array.isArray(listings) ? listings : []).filter(item => {
    if (item.status && item.status !== 'active') return false;
    if (item.listing_type === "product") return false;

    // Primary Sector Filter
    if (mainTab === "real_estate" && item.listing_type !== "real_estate") return false;
    if (mainTab === "vehicle" && item.listing_type !== "vehicle") return false;

    // Search Query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const title = (item.title || "").toLowerCase();
      const desc = (item.description || "").toLowerCase();
      const store = (item.store_name || "").toLowerCase();
      const brand = (item.brand || "").toLowerCase();
      const city = (item.sector_data?.city || item.location || "").toLowerCase();
      if (!title.includes(q) && !desc.includes(q) && !store.includes(q) && !brand.includes(q) && !city.includes(q)) {
        return false;
      }
    }

    // Fihrist Sub-Tab Filtering for Emlak
    if (mainTab === "real_estate") {
      const itemIntent = getListingIntent(item);
      const category = (item.category || "").toLowerCase();
      const title = (item.title || "").toLowerCase();
      const desc = (item.description || "").toLowerCase();
      const secData = item.sector_data || {};

      // SATILIK vs KİRALIK
      if (reFihristTab === "satilik" && itemIntent !== "satilik") {
        return false;
      }
      if (reFihristTab === "kiralik" && itemIntent !== "kiralik") {
        return false;
      }

      // Mülk Tipi Filter (residence, commercial, land)
      if (rePropertyType !== "all") {
        const catLower = (item.type || item.category || "").toLowerCase();
        const titleLower = (item.title || item.name || "").toLowerCase();
        const secType = String(secData.type || secData.property_type || secData.re_type || "").toLowerCase();

        // Let's normalize catLower to either 'residence', 'commercial', or 'land'
        let normCat = "residence";
        const hasHouseIndicator = titleLower.includes("müstakil") || titleLower.includes("mustakil") || titleLower.includes("villa") || titleLower.includes("ev") || titleLower.includes("daire") || titleLower.includes("penthouse") || titleLower.includes("1+1") || titleLower.includes("2+1") || titleLower.includes("3+1") || titleLower.includes("4+1") || titleLower.includes("apartman") || titleLower.includes("stüdyo") || titleLower.includes("studio") || titleLower.includes("rezidans");

        if (catLower.includes("land") || catLower.includes("arsa") || catLower.includes("tarla") || catLower.includes("arazi") || secType.includes("land") || secType.includes("arsa") || (titleLower.includes("arsa") && !hasHouseIndicator)) {
          normCat = "land";
        } else if (catLower.includes("commercial") || catLower.includes("ticari") || catLower.includes("dükkan") || catLower.includes("dukkan") || catLower.includes("isyeri") || catLower.includes("işyeri") || catLower.includes("ofis") || secType.includes("commercial") || titleLower.includes("dükkan") || titleLower.includes("ofis") || titleLower.includes("işyeri") || titleLower.includes("ticari")) {
          normCat = "commercial";
        } else {
          normCat = "residence";
        }

        if (normCat !== rePropertyType) {
          return false;
        }
      }

      // Sub-Property Type Dynamic Filtering (Multi-Select & Single-Select compatibility)
      const selectedSubTypes: string[] = Array.isArray(reSubPropertyTypes) && reSubPropertyTypes.length > 0
        ? reSubPropertyTypes
        : (reSubPropertyType && reSubPropertyType !== "all" ? [reSubPropertyType] : []);

      if (selectedSubTypes.length > 0) {
        const itemSub = (item.subtype || secData.subtype || "").trim().toLowerCase();
        const titleLower = (item.title || item.name || "").toLowerCase();
        const descLower = (item.description || "").toLowerCase();

        const matchesAnySub = selectedSubTypes.some(st => {
          const subLower = st.toLowerCase();
          return itemSub.includes(subLower) || titleLower.includes(subLower) || descLower.includes(subLower);
        });

        if (!matchesAnySub) {
          return false;
        }
      }

      // Tag Filtering
      if (activeTags.length > 0) {
        for (const tag of activeTags) {
          if (tag === "öğrenci") {
            const m = title.includes("öğrenci") || title.includes("stüdyo") || title.includes("1+1") || title.includes("eşyalı") || secData.furnished || desc.includes("öğrenci") || desc.includes("kampüs");
            if (!m) return false;
          } else if (tag === "eşyalı") {
            const m = secData.furnished || title.includes("eşyalı") || desc.includes("eşyalı") || category.includes("eşyalı");
            if (!m) return false;
          } else if (tag === "kampüs") {
            const m = title.includes("kampüs") || title.includes("üniversite") || title.includes("ydü") || title.includes("daü") || title.includes("gau") || desc.includes("kampüs") || desc.includes("üniversite");
            if (!m) return false;
          } else if (tag === "hemen") {
            const m = title.includes("hemen") || title.includes("hazır") || desc.includes("hemen") || desc.includes("hazır");
            if (!m) return false;
          } else if (tag === "plaza") {
            const m = title.includes("plaza") || title.includes("işevi") || category.includes("ofis") || desc.includes("plaza");
            if (!m) return false;
          } else if (tag === "deniz") {
            const m = title.includes("deniz") || title.includes("sahil") || desc.includes("deniz") || (item.location || "").toLowerCase().includes("long beach");
            if (!m) return false;
          } else if (tag === "cadde") {
            const m = title.includes("cadde") || title.includes("bulvar") || desc.includes("cadde");
            if (!m) return false;
          } else if (tag === "kredi") {
            const m = title.includes("kredi") || desc.includes("kredi") || secData.deed_type === "Türk Koçanlı" || category.includes("kredi");
            if (!m) return false;
          } else if (tag === "koçan") {
            const isRent = item.listing_intent === "rent" || item.intent === "rent" || secData.listing_intent === "rent" || secData.intent === "rent" || item.fihrist_type === "kiralik" || reFihristTab === "kiralik";
            if (isRent) return false;
            const m = item.kocan_type || item.kktc_title_type || secData.kocan_type || secData.kktc_title_type || secData.deed_type || title.includes("koçan") || title.includes("tapu") || desc.includes("koçan");
            if (!m) return false;
          } else if (tag === "otopark") {
            const m = title.includes("otopark") || desc.includes("otopark") || secData.parking;
            if (!m) return false;
          } else if (tag === "havuz") {
            const m = title.includes("havuz") || desc.includes("havuz") || secData.pool;
            if (!m) return false;
          } else if (tag === "manzara") {
            const m = title.includes("manzara") || desc.includes("manzara");
            if (!m) return false;
          } else if (tag === "sıfır") {
            const m = title.includes("sıfır") || title.includes("proje") || title.includes("yeni") || desc.includes("sıfır");
            if (!m) return false;
          }
        }
      }
    }

    if (mainTab === "vehicle") {
      const isPriceDrop = item.sector_data?.price_drop || item.price_dropped;
      const isLowBudget = Number(item.price) > 0 && Number(item.price) <= 650000;
      const fuelRaw = (item.fuel_type || item.fuel || item.sector_data?.fuel_type || item.sector_data?.fuel || "").toLowerCase();
      const isEcoFuel = fuelRaw.includes("dizel") || fuelRaw.includes("diesel") || fuelRaw.includes("hibrit") || fuelRaw.includes("hybrid") || fuelRaw.includes("elektrik") || fuelRaw.includes("electric");
      const category = (item.category || "").toLowerCase();

      if (vehFihristTab === "fiyati-dusen" && !isPriceDrop) return false;
      if (vehFihristTab === "ilk-arabam" && !isLowBudget) return false;
      if (vehFihristTab === "az-yakan" && !isEcoFuel) return false;
      if (vehFihristTab === "suv-ticari") {
        const isSuvOrCommercial = category.includes("suv") || category.includes("ticari") || category.includes("pickup") || category.includes("van");
        if (!isSuvOrCommercial) return false;
      }
    }

    // Detailed Filter Drawer Checks
    if (minPrice && Number(item.price) < Number(minPrice)) return false;
    if (maxPrice && Number(item.price) > Number(maxPrice)) return false;

    if (mainTab === "real_estate") {
      const secData = item.sector_data || {};
      const titleLower = (item.title || "").toLowerCase();
      const descLower = (item.description || "").toLowerCase();

      if (reRegion !== "all") {
        const reg = (secData.kktc_region || secData.city || item.location || item.brand || "").toLowerCase();
        if (!reg.includes(reRegion.toLowerCase())) return false;
      }

      // Sub-Regions Multi-Select Filtering
      const selectedSubs: string[] = Array.isArray(reSubRegions) ? reSubRegions : [];

      if (selectedSubs.length > 0) {
        const subReg = (secData.kktc_sub_region || secData.district || secData.neighborhood || item.location || "").toLowerCase();
        const matchesAnySubRegion = selectedSubs.some(sub => {
          const target = sub.toLowerCase();
          return subReg.includes(target) || titleLower.includes(target) || descLower.includes(target);
        });
        if (!matchesAnySubRegion) return false;
      }

      if (reType !== "all") {
        const t = (item.category || "").toLowerCase();
        if (!t.includes(reType.toLowerCase())) return false;
      }

      // Room Counts Multi-Select Filtering
      const selectedRoomList: string[] = Array.isArray(reRooms)
        ? reRooms
        : (typeof reRooms === 'string' && reRooms !== "all" && reRooms !== "" ? [reRooms] : []);

      if (selectedRoomList.length > 0) {
        const r = String(secData.rooms || secData.room_count || item.rooms || item.room_count || "").toLowerCase();
        const matchesAnyRoom = selectedRoomList.some(room => {
          if (room === "5+") {
            return r.includes("5") || r.includes("6") || r.includes("7") || titleLower.includes("5+1") || titleLower.includes("6+1");
          } else if (room === "Penthouse") {
            return titleLower.includes("penthouse") || String(secData.subtype || "").toLowerCase().includes("penthouse");
          } else if (room === "1+0") {
            return r.includes("1+0") || r.includes("stüdyo") || titleLower.includes("1+0") || titleLower.includes("stüdyo") || titleLower.includes("studio");
          } else {
            return r.includes(room.toLowerCase()) || titleLower.includes(room.toLowerCase());
          }
        });
        if (!matchesAnyRoom) return false;
      }

      if (priceRange !== "all") {
        const p = Number(item.price) || 0;
        if (priceRange === "0-150000" && p > 150000) return false;
        if (priceRange === "150000-300000" && (p < 150000 || p > 300000)) return false;
        if (priceRange === "300000-500000" && (p < 300000 || p > 500000)) return false;
        if (priceRange === "500000+" && p < 500000) return false;
      }

      if (reFurnished !== "all") {
        const isFurnished = secData.furnished || titleLower.includes("eşyalı") || descLower.includes("eşyalı");
        if (reFurnished === "yes" && !isFurnished) return false;
        if (reFurnished === "no" && isFurnished) return false;
      }

      if (reKocanType !== "all" && reFihristTab !== "kiralik") {
        const isRent = item.listing_intent === "rent" || item.intent === "rent" || secData.listing_intent === "rent" || secData.intent === "rent" || item.fihrist_type === "kiralik";
        if (!isRent) {
          const deed = (item.kocan_type || item.kktc_title_type || item.deed_type || secData.kocan_type || secData.kktc_title_type || secData.deed_type || secData.kocan || "").toLowerCase();
          const target = reKocanType.toLowerCase();
          if (!deed.includes(target) && !titleLower.includes(target) && !descLower.includes(target)) return false;
        }
      }
    }

    if (mainTab === "vehicle") {
      const secData = item.sector_data || {};
      const titleLower = (item.title || "").toLowerCase();
      const descLower = (item.description || "").toLowerCase();

      if (activeVehicleCategory !== "all") {
        const targetCat = normalizeVehicleCategory(activeVehicleCategory);
        const itemCat = normalizeVehicleCategory(item.category || secData.category || secData.vehicle_category || item.sub_sector || secData.sub_sector || item.vehicle_category || item.body_type || secData.body_type || "");
        if (itemCat !== targetCat && !itemCat.includes(targetCat) && !targetCat.includes(itemCat)) {
          return false;
        }
      }
      if (activeVehicleBrand !== "all") {
        const b = (item.brand || secData.brand || secData.brand_name || "").toLowerCase();
        if (b !== activeVehicleBrand.toLowerCase()) return false;
      }
      if (activeVehicleModel !== "all") {
        const m = (item.model || secData.model || secData.model_name || secData.series || "").toLowerCase();
        if (m !== activeVehicleModel.toLowerCase()) return false;
      }
      if (activeVehicleTransmission !== "all") {
        const t = (item.transmission || secData.transmission || secData.vites || "").toLowerCase();
        const target = activeVehicleTransmission.toLowerCase();
        const isAuto = target === "automatic" || target === "otomatik";
        const isMan = target === "manual" || target === "manuel";
        const isSemi = target === "semi_automatic" || target === "semi-automatic" || target.includes("yarı");
        if (isSemi) {
          if (!t.includes("semi") && !t.includes("yarı")) return false;
        } else if (isAuto) {
          if (!t.includes("auto") && !t.includes("otomatik")) return false;
        } else if (isMan) {
          if (!t.includes("man")) return false;
        } else if (!t.includes(target)) return false;
      }
      if (activeVehicleFuel !== "all") {
        const f = (item.fuel_type || item.fuel || secData.fuel_type || secData.fuel || "").toLowerCase();
        const target = activeVehicleFuel.toLowerCase();
        const isGas = target === "gasoline" || target === "benzin";
        const isDiesel = target === "diesel" || target === "dizel";
        const isHybrid = target === "hybrid" || target === "hibrit";
        const isElec = target === "electric" || target === "elektrik";
        const isLpg = target === "lpg";
        if (isGas) {
          if (!f.includes("gas") && !f.includes("benzin")) return false;
        } else if (isDiesel) {
          if (!f.includes("diesel") && !f.includes("dizel")) return false;
        } else if (isHybrid) {
          if (!f.includes("hyb") && !f.includes("hibrit")) return false;
        } else if (isElec) {
          if (!f.includes("elec") && !f.includes("elektrik")) return false;
        } else if (isLpg) {
          if (!f.includes("lpg")) return false;
        } else if (!f.includes(target)) return false;
      }
      if (activeVehicleYear !== "all") {
        const y = String(item.year || secData.year || secData.model_year || "");
        if (y !== activeVehicleYear) return false;
      }
      if (activeVehicleBodyType !== "all") {
        const bt = (item.body_type || secData.body_type || secData.kasa_tipi || "").toLowerCase();
        if (!bt.includes(activeVehicleBodyType.toLowerCase())) return false;
      }
      if (activeVehicleTradeIn === "yes") {
        const tradeIn = item.is_trade_in_available || secData.is_trade_in_available || secData.takas || titleLower.includes("takas") || descLower.includes("takas");
        if (!tradeIn) return false;
      }
    }

    return true;
  }).sort((a, b) => {
    if (sortBy === "price_asc") return (Number(a.price) || 0) - (Number(b.price) || 0);
    if (sortBy === "price_desc") return (Number(b.price) || 0) - (Number(a.price) || 0);
    return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
  });
}

export function computeMarketplaceStats(listings: any[]) {
  const list = Array.isArray(listings) ? listings : [];
  const activeListings = list.filter(i => (!i.status || i.status === 'active') && i.listing_type !== 'product');
  let reCount = 0;
  let vehCount = 0;

  activeListings.forEach(i => {
    if (i.listing_type === 'vehicle' || i.type === 'vehicle' || (i.category && i.category.toLowerCase().includes('vasıta')) || (i.category && i.category.toLowerCase().includes('otomobil'))) {
      vehCount++;
    } else {
      reCount++;
    }
  });

  return {
    total: activeListings.length,
    properties: reCount || (list.length > 0 ? list.length - vehCount : 0),
    vehicles: vehCount,
  };
}

export function getVehicleListings(listings: any[]) {
  const list = Array.isArray(listings) ? listings : [];
  return list.filter(i => {
    return i.listing_type === 'vehicle' || i.type === 'vehicle' || (i.category && (i.category.toLowerCase().includes('vasıta') || i.category.toLowerCase().includes('otomobil') || i.category.toLowerCase().includes('araç') || i.category.toLowerCase().includes('suv') || i.category.toLowerCase().includes('pickup') || i.category.toLowerCase().includes('ticari')));
  });
}

export function getVehicleCategories(vehicleListings: any[]) {
  const defaultCategories = ['otomobil', 'suv', 'hafif_ticari', 'pickup'];
  const dynamicList = vehicleListings.map(p => {
    const cat = p.category || p.sector_data?.category || p.sub_sector || p.vehicle_category || "";
    return normalizeVehicleCategory(cat);
  }).filter(c => c && !['vasıta', 'oto galeri', 'vehicle', 'all'].includes(c));
  return Array.from(new Set([...defaultCategories, ...dynamicList]));
}

export function getVehicleBrands(vehicleListings: any[], activeVehicleCategory: string): string[] {
  let filtered = vehicleListings;
  if (activeVehicleCategory !== "all") {
    const targetCat = normalizeVehicleCategory(activeVehicleCategory);
    filtered = filtered.filter(p => {
      const c = normalizeVehicleCategory(p.category || p.sector_data?.category || p.sub_sector || p.vehicle_category || p.body_type || "");
      return c === targetCat || c.includes(targetCat) || targetCat.includes(c);
    });
  }
  const list = filtered.map(p => p.brand || p.sector_data?.brand || p.sector_data?.brand_name).filter(Boolean);
  return Array.from(new Set(list)).sort((a: any, b: any) => a.localeCompare(b));
}

export function getVehicleModels(vehicleListings: any[], activeVehicleCategory: string, activeVehicleBrand: string): string[] {
  let filtered = vehicleListings;
  if (activeVehicleCategory !== "all") {
    const targetCat = normalizeVehicleCategory(activeVehicleCategory);
    filtered = filtered.filter(p => {
      const c = normalizeVehicleCategory(p.category || p.sector_data?.category || p.sub_sector || p.vehicle_category || p.body_type || "");
      return c === targetCat || c.includes(targetCat) || targetCat.includes(c);
    });
  }
  if (activeVehicleBrand !== "all") {
    filtered = filtered.filter(p => {
      const b = (p.brand || p.sector_data?.brand || p.sector_data?.brand_name || "").toLowerCase();
      return b === activeVehicleBrand.toLowerCase();
    });
  }
  const list = filtered.map(p => p.model || p.sector_data?.model || p.sector_data?.model_name || p.sector_data?.series).filter(Boolean);
  return Array.from(new Set(list)).sort((a: any, b: any) => a.localeCompare(b));
}

export function getVehicleYears(vehicleListings: any[]): string[] {
  const list = vehicleListings.map(p => String(p.year || p.sector_data?.year || p.sector_data?.model_year || "")).filter(Boolean);
  return Array.from(new Set(list)).sort((a, b) => Number(b) - Number(a));
}
