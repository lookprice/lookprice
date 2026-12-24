import express from "express";
import * as cheerio from "cheerio";
import { pool } from "../models/db";
import { getAuthorizedStoreId, getTurkishSearchSnippet, normalizeTurkishParam } from "./store/utils";

export interface TurkeyProvinceMeta {
  plateCode: string;
  name: string;
  slug: string;
  isoCode: string;
}

export const TURKEY_PROVINCES: TurkeyProvinceMeta[] = [
  { plateCode: "01", name: "Adana", slug: "adana", isoCode: "TR-01" },
  { plateCode: "02", name: "Adıyaman", slug: "adiyaman", isoCode: "TR-02" },
  { plateCode: "03", name: "Afyonkarahisar", slug: "afyonkarahisar", isoCode: "TR-03" },
  { plateCode: "04", name: "Ağrı", slug: "agri", isoCode: "TR-04" },
  { plateCode: "05", name: "Amasya", slug: "amasya", isoCode: "TR-05" },
  { plateCode: "06", name: "Ankara", slug: "ankara", isoCode: "TR-06" },
  { plateCode: "07", name: "Antalya", slug: "antalya", isoCode: "TR-07" },
  { plateCode: "08", name: "Artvin", slug: "artvin", isoCode: "TR-08" },
  { plateCode: "09", name: "Aydın", slug: "aydin", isoCode: "TR-09" },
  { plateCode: "10", name: "Balıkesir", slug: "balikesir", isoCode: "TR-10" },
  { plateCode: "11", name: "Bilecik", slug: "bilecik", isoCode: "TR-11" },
  { plateCode: "12", name: "Bingöl", slug: "bingol", isoCode: "TR-12" },
  { plateCode: "13", name: "Bitlis", slug: "bitlis", isoCode: "TR-13" },
  { plateCode: "14", name: "Bolu", slug: "bolu", isoCode: "TR-14" },
  { plateCode: "15", name: "Burdur", slug: "burdur", isoCode: "TR-15" },
  { plateCode: "16", name: "Bursa", slug: "bursa", isoCode: "TR-16" },
  { plateCode: "17", name: "Çanakkale", slug: "canakkale", isoCode: "TR-17" },
  { plateCode: "18", name: "Çankırı", slug: "cankiri", isoCode: "TR-18" },
  { plateCode: "19", name: "Çorum", slug: "corum", isoCode: "TR-19" },
  { plateCode: "20", name: "Denizli", slug: "denizli", isoCode: "TR-20" },
  { plateCode: "21", name: "Diyarbakır", slug: "diyarbakir", isoCode: "TR-21" },
  { plateCode: "22", name: "Edirne", slug: "edirne", isoCode: "TR-22" },
  { plateCode: "23", name: "Elazığ", slug: "elazig", isoCode: "TR-23" },
  { plateCode: "24", name: "Erzincan", slug: "erzincan", isoCode: "TR-24" },
  { plateCode: "25", name: "Erzurum", slug: "erzurum", isoCode: "TR-25" },
  { plateCode: "26", name: "Eskişehir", slug: "eskisehir", isoCode: "TR-26" },
  { plateCode: "27", name: "Gaziantep", slug: "gaziantep", isoCode: "TR-27" },
  { plateCode: "28", name: "Giresun", slug: "giresun", isoCode: "TR-28" },
  { plateCode: "29", name: "Gümüşhane", slug: "gumushane", isoCode: "TR-29" },
  { plateCode: "30", name: "Hakkari", slug: "hakkari", isoCode: "TR-30" },
  { plateCode: "31", name: "Hatay", slug: "hatay", isoCode: "TR-31" },
  { plateCode: "32", name: "Isparta", slug: "isparta", isoCode: "TR-32" },
  { plateCode: "33", name: "Mersin", slug: "mersin", isoCode: "TR-33" },
  { plateCode: "34", name: "İstanbul", slug: "istanbul", isoCode: "TR-34" },
  { plateCode: "35", name: "İzmir", slug: "izmir", isoCode: "TR-35" },
  { plateCode: "36", name: "Kars", slug: "kars", isoCode: "TR-36" },
  { plateCode: "37", name: "Kastamonu", slug: "kastamonu", isoCode: "TR-37" },
  { plateCode: "38", name: "Kayseri", slug: "kayseri", isoCode: "TR-38" },
  { plateCode: "39", name: "Kırklareli", slug: "kirklareli", isoCode: "TR-39" },
  { plateCode: "40", name: "Kırşehir", slug: "kirsehir", isoCode: "TR-40" },
  { plateCode: "41", name: "Kocaeli", slug: "kocaeli", isoCode: "TR-41" },
  { plateCode: "42", name: "Konya", slug: "konya", isoCode: "TR-42" },
  { plateCode: "43", name: "Kütahya", slug: "kutahya", isoCode: "TR-43" },
  { plateCode: "44", name: "Malatya", slug: "malatya", isoCode: "TR-44" },
  { plateCode: "45", name: "Manisa", slug: "manisa", isoCode: "TR-45" },
  { plateCode: "46", name: "Kahramanmaraş", slug: "kahramanmaras", isoCode: "TR-46" },
  { plateCode: "47", name: "Mardin", slug: "mardin", isoCode: "TR-47" },
  { plateCode: "48", name: "Muğla", slug: "mugla", isoCode: "TR-48" },
  { plateCode: "49", name: "Muş", slug: "mus", isoCode: "TR-49" },
  { plateCode: "50", name: "Nevşehir", slug: "nevsehir", isoCode: "TR-50" },
  { plateCode: "51", name: "Niğde", slug: "nigde", isoCode: "TR-51" },
  { plateCode: "52", name: "Ordu", slug: "ordu", isoCode: "TR-52" },
  { plateCode: "53", name: "Rize", slug: "rize", isoCode: "TR-53" },
  { plateCode: "54", name: "Sakarya", slug: "sakarya", isoCode: "TR-54" },
  { plateCode: "55", name: "Samsun", slug: "samsun", isoCode: "TR-55" },
  { plateCode: "56", name: "Siirt", slug: "siirt", isoCode: "TR-56" },
  { plateCode: "57", name: "Sinop", slug: "sinop", isoCode: "TR-57" },
  { plateCode: "58", name: "Sivas", slug: "sivas", isoCode: "TR-58" },
  { plateCode: "59", name: "Tekirdağ", slug: "tekirdag", isoCode: "TR-59" },
  { plateCode: "60", name: "Tokat", slug: "tokat", isoCode: "TR-60" },
  { plateCode: "61", name: "Trabzon", slug: "trabzon", isoCode: "TR-61" },
  { plateCode: "62", name: "Tunceli", slug: "tunceli", isoCode: "TR-62" },
  { plateCode: "63", name: "Şanlıurfa", slug: "sanliurfa", isoCode: "TR-63" },
  { plateCode: "64", name: "Uşak", slug: "usak", isoCode: "TR-64" },
  { plateCode: "65", name: "Van", slug: "van", isoCode: "TR-65" },
  { plateCode: "66", name: "Yozgat", slug: "yozgat", isoCode: "TR-66" },
  { plateCode: "67", name: "Zonguldak", slug: "zonguldak", isoCode: "TR-67" },
  { plateCode: "68", name: "Aksaray", slug: "aksaray", isoCode: "TR-68" },
  { plateCode: "69", name: "Bayburt", slug: "bayburt", isoCode: "TR-69" },
  { plateCode: "70", name: "Karaman", slug: "karaman", isoCode: "TR-70" },
  { plateCode: "71", name: "Kırıkkale", slug: "kirikkale", isoCode: "TR-71" },
  { plateCode: "72", name: "Batman", slug: "batman", isoCode: "TR-72" },
  { plateCode: "73", name: "Şırnak", slug: "sirnak", isoCode: "TR-73" },
  { plateCode: "74", name: "Bartın", slug: "bartin", isoCode: "TR-74" },
  { plateCode: "75", name: "Ardahan", slug: "ardahan", isoCode: "TR-75" },
  { plateCode: "76", name: "Iğdır", slug: "igdir", isoCode: "TR-76" },
  { plateCode: "77", name: "Yalova", slug: "yalova", isoCode: "TR-77" },
  { plateCode: "78", name: "Karabük", slug: "karabuk", isoCode: "TR-78" },
  { plateCode: "79", name: "Kilis", slug: "kilis", isoCode: "TR-79" },
  { plateCode: "80", name: "Osmaniye", slug: "osmaniye", isoCode: "TR-80" },
  { plateCode: "81", name: "Düzce", slug: "duzce", isoCode: "TR-81" },
];

const PROVINCE_BY_SLUG = new Map<string, TurkeyProvinceMeta>(
  TURKEY_PROVINCES.map((p) => [p.slug, p])
);

const slugifyTr = (val: string): string =>
  String(val || "")
    .toLocaleLowerCase("tr-TR")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const resolveProvinceMeta = (input?: string | null): TurkeyProvinceMeta | null => {
  const raw = String(input || "").trim();
  if (!raw) return null;
  const slug = slugifyTr(raw);
  return (
    PROVINCE_BY_SLUG.get(slug) ||
    TURKEY_PROVINCES.find(
      (p) => p.plateCode === raw.padStart(2, "0") || slugifyTr(p.name) === slug
    ) ||
    null
  );
};

const normalizePharmacyCoreName = (name: string): string => {
  const cleaned = slugifyTr(name)
    .replace(/-/g, " ")
    .replace(/\b(ozel|yeni)\b/g, " ")
    .replace(/\b(eczanesi|eczane|pharmacy)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.replace(/\s+/g, "-") || slugifyTr(name);
};

const formatDisplayTitle = (val: string): string =>
  String(val || "")
    .trim()
    .replace(/\s+/g, " ")
    .split(" ")
    .filter(Boolean)
    .map((w) => {
      const lower = w.toLocaleLowerCase("tr-TR");
      return lower.charAt(0).toLocaleUpperCase("tr-TR") + lower.slice(1);
    })
    .join(" ");

const cleanPhone = (raw?: string | null): string => {
  if (!raw) return "";
  const first = String(raw).split(/[;,/]/)[0].trim();
  const digits = first.replace(/\D/g, "");
  if (digits.length < 7) return "";
  if (digits.startsWith("90") && digits.length === 12) return `+${digits}`;
  if (digits.startsWith("0") && digits.length === 11) return `+9${digits}`;
  if (digits.length === 10 && digits.startsWith("5")) return `+90${digits}`;
  if (digits.length === 10) return `+90${digits}`;
  return first.startsWith("+") ? `+${digits}` : first;
};

const buildPharmacyKey = (
  provinceSlug: string,
  districtSlug: string,
  pharmacyName: string
): string => {
  const core = normalizePharmacyCoreName(pharmacyName);
  const d = districtSlug || "merkez";
  return `${provinceSlug}__${d}__${core}`.slice(0, 240);
};

let schemaReadyPromise: Promise<void> | null = null;

export async function ensurePharmacyPoolSchema(): Promise<void> {
  if (schemaReadyPromise) return schemaReadyPromise;
  schemaReadyPromise = (async () => {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS global_pharmacy_pool (
        id SERIAL PRIMARY KEY,
        pharmacy_key TEXT UNIQUE NOT NULL,
        pharmacy_name TEXT NOT NULL,
        pharmacist_name TEXT,
        province TEXT NOT NULL,
        province_slug TEXT NOT NULL,
        plate_code VARCHAR(4),
        district TEXT,
        district_slug TEXT,
        address TEXT,
        phone TEXT,
        email TEXT,
        latitude DOUBLE PRECISION,
        longitude DOUBLE PRECISION,
        source TEXT DEFAULT 'manual',
        is_on_duty_enriched BOOLEAN DEFAULT FALSE,
        verified BOOLEAN DEFAULT TRUE,
        notes TEXT,
        last_synced_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_global_pharmacy_province_slug ON global_pharmacy_pool (province_slug);
      CREATE INDEX IF NOT EXISTS idx_global_pharmacy_district_slug ON global_pharmacy_pool (province_slug, district_slug);
      CREATE INDEX IF NOT EXISTS idx_global_pharmacy_name ON global_pharmacy_pool (pharmacy_name);
    `);
  })().catch((err) => {
    schemaReadyPromise = null;
    throw err;
  });
  return schemaReadyPromise;
}

interface ParsedPharmacyRecord {
  pharmacy_key: string;
  pharmacy_name: string;
  pharmacist_name: string;
  province: string;
  province_slug: string;
  plate_code: string;
  district: string;
  district_slug: string;
  address: string;
  phone: string;
  email: string;
  latitude: number | null;
  longitude: number | null;
  source: string;
  is_on_duty_enriched: boolean;
}

async function fetchTextSafe(url: string, headers: Record<string, string> = {}, timeoutMs = 15000): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; LookPriceDirectoryBot/1.0; +https://lookprice.net)",
        "Accept-Language": "tr-TR,tr;q=0.9,en;q=0.8",
        ...headers,
      },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchNobetciRegistryProvince(
  province: TurkeyProvinceMeta,
  districtSlug?: string
): Promise<{
  records: ParsedPharmacyRecord[];
  districtsDiscovered: Array<{ name: string; slug: string }>;
  pagesFetched: number;
}> {
  const safeDistrictSlug =
    districtSlug && /^[a-z0-9-]+$/.test(districtSlug) ? districtSlug : undefined;

  // Hardcoded host allowlist — SSRF protected
  const basePath = safeDistrictSlug
    ? `https://nobetcieczanen.com/eczaneler/${province.slug}/${safeDistrictSlug}`
    : `https://nobetcieczanen.com/eczaneler/${province.slug}`;

  const firstHtml = await fetchTextSafe(basePath);
  if (!firstHtml) {
    return { records: [], districtsDiscovered: [], pagesFetched: 0 };
  }

  const $first = cheerio.load(firstHtml);
  const districtsMap = new Map<string, string>();
  $first(`a[href^="/eczaneler/${province.slug}/"]`).each((_, el) => {
    const href = $first(el).attr("href") || "";
    const cleanPart = href.replace(`/eczaneler/${province.slug}/`, "").split(/[?#]/)[0];
    if (cleanPart && /^[a-z0-9-]+$/.test(cleanPart)) {
      const label = $first(el).clone().children().remove().end().text().trim() || cleanPart;
      if (!districtsMap.has(cleanPart)) {
        districtsMap.set(cleanPart, formatDisplayTitle(label.replace(/\d+\s*eczane.*/i, "").trim() || cleanPart));
      }
    }
  });

  // Estimate page count from meta description or title ("Hatay ilindeki 576 kayıtlı eczane...")
  const descText =
    $first('meta[name="description"]').attr("content") ||
    $first('script[type="application/ld+json"]').text() ||
    $first("body").text().slice(0, 2000);
  const totalMatch = descText.match(/(\d[\d.]*)\s+kayıtlı\s+eczaney?i/i);
  const estimatedTotal = totalMatch
    ? parseInt(totalMatch[1].replace(/\./g, ""), 10)
    : 0;
  const maxEstimatedPages = estimatedTotal > 0 ? Math.min(Math.ceil(estimatedTotal / 60), 140) : 25;

  const parsedMap = new Map<string, ParsedPharmacyRecord>();
  const parsePageHtml = (html: string): { count: number; hasNext: boolean } => {
    const $ = cheerio.load(html);
    let count = 0;
    $(".registry-row").each((_, el) => {
      const row = $(el);
      const distLink = row.find("a.district-label").first();
      const rawDistrict = distLink.text().trim() || (safeDistrictSlug || "Merkez");
      const href = distLink.attr("href") || "";
      const hrefDist = href.split("/").filter(Boolean)[2] || "";
      const dSlug =
        (hrefDist && /^[a-z0-9-]+$/.test(hrefDist) ? hrefDist : "") ||
        slugifyTr(rawDistrict) ||
        safeDistrictSlug ||
        "merkez";
      const dName = formatDisplayTitle(rawDistrict);
      const pNameRaw = row.find("h3").first().text().trim();
      if (!pNameRaw) return;
      const pName = formatDisplayTitle(pNameRaw);
      const key = buildPharmacyKey(province.slug, dSlug, pName);
      if (!parsedMap.has(key)) {
        parsedMap.set(key, {
          pharmacy_key: key,
          pharmacy_name: pName,
          pharmacist_name: "",
          province: province.name,
          province_slug: province.slug,
          plate_code: province.plateCode,
          district: dName,
          district_slug: dSlug,
          address: "",
          phone: "",
          email: "",
          latitude: null,
          longitude: null,
          source: "titck",
          is_on_duty_enriched: false,
        });
      }
      count++;
    });
    const hasNext =
      $('a[rel="next"]').length > 0 ||
      $('a[href*="sayfa="]').filter((_, a) => /sonraki|next|›|»/i.test($(a).text())).length > 0;
    return { count, hasNext };
  };

  const page1Res = parsePageHtml(firstHtml);
  let pagesFetched = 1;

  if (page1Res.count >= 60 || estimatedTotal > 60 || page1Res.hasNext) {
    const pageNumbers: number[] = [];
    for (let p = 2; p <= maxEstimatedPages; p++) {
      pageNumbers.push(p);
    }
    const BATCH_SIZE = 5;
    for (let i = 0; i < pageNumbers.length; i += BATCH_SIZE) {
      const chunk = pageNumbers.slice(i, i + BATCH_SIZE);
      const htmlResults = await Promise.all(
        chunk.map((p) => fetchTextSafe(`${basePath}?sayfa=${p}`))
      );
      let shouldStop = false;
      for (const html of htmlResults) {
        if (!html) {
          shouldStop = true;
          continue;
        }
        pagesFetched++;
        const { count } = parsePageHtml(html);
        if (count === 0) {
          shouldStop = true;
        }
      }
      if (shouldStop) break;
    }
  }

  return {
    records: Array.from(parsedMap.values()),
    districtsDiscovered: Array.from(districtsMap.entries()).map(([slug, name]) => ({ slug, name })),
    pagesFetched,
  };
}

async function fetchNobetciDutyProvince(
  province: TurkeyProvinceMeta,
  districtSlug?: string
): Promise<ParsedPharmacyRecord[]> {
  const safeDistrict =
    districtSlug && /^[a-z0-9-]+$/.test(districtSlug) ? districtSlug : undefined;
  const url = safeDistrict
    ? `https://nobetcieczanen.com/${province.slug}/${safeDistrict}`
    : `https://nobetcieczanen.com/${province.slug}`;

  const html = await fetchTextSafe(url);
  if (!html) return [];

  const $ = cheerio.load(html);
  const out: ParsedPharmacyRecord[] = [];
  $("article, .pharmacy-row").each((_, el) => {
    const card = $(el);
    const copy = card.find(".pharmacy-copy").length ? card.find(".pharmacy-copy") : card;
    const rawName = copy.find("h3").first().text().trim();
    if (!rawName) return;
    const distAnchor = copy.find("a.district-label").first();
    const rawDist = distAnchor.text().trim() || safeDistrict || "Merkez";
    const dSlug = slugifyTr(rawDist) || safeDistrict || "merkez";
    const address = copy.find("address").first().text().replace(/\s+/g, " ").trim();
    const telHref = copy.find('a[href^="tel:"]').first().attr("href") || "";
    const phone = cleanPhone(telHref.replace(/^tel:/i, "") || copy.find(".phone-link").first().text());
    const pName = formatDisplayTitle(rawName);
    out.push({
      pharmacy_key: buildPharmacyKey(province.slug, dSlug, pName),
      pharmacy_name: pName,
      pharmacist_name: "",
      province: province.name,
      province_slug: province.slug,
      plate_code: province.plateCode,
      district: formatDisplayTitle(rawDist),
      district_slug: dSlug,
      address,
      phone,
      email: "",
      latitude: null,
      longitude: null,
      source: "titck+nobet",
      is_on_duty_enriched: true,
    });
  });
  return out;
}

async function fetchOsmOverpassProvince(province: TurkeyProvinceMeta): Promise<ParsedPharmacyRecord[]> {
  const query = `
[out:json][timeout:30];
area["ISO3166-2"="${province.isoCode}"]->.searchArea;
(
  node["amenity"="pharmacy"](area.searchArea);
  way["amenity"="pharmacy"](area.searchArea);
  relation["amenity"="pharmacy"](area.searchArea);
);
out center tags;
`.trim();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 32000);
  try {
    const res = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
        "User-Agent": "LookPriceEnterpriseDirectory/1.0 (https://lookprice.net)",
      },
      body: `data=${encodeURIComponent(query)}`,
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const json: any = await res.json();
    const elements: any[] = Array.isArray(json?.elements) ? json.elements : [];
    const results: ParsedPharmacyRecord[] = [];
    for (const el of elements) {
      const tags = el?.tags || {};
      const rawName = String(tags.name || tags["name:tr"] || "").trim();
      if (!rawName) continue;
      const coreLower = normalizePharmacyCoreName(rawName);
      if (!coreLower || coreLower === "eczane" || coreLower === "eczanesi" || coreLower === "pharmacy") {
        continue;
      }

      const cityTag = String(tags["addr:city"] || "")
        .split("/")[0]
        .trim();
      const validCityAsDistrict =
        cityTag && slugifyTr(cityTag) !== province.slug ? cityTag : "";

      const rawDist = String(
        tags["addr:district"] ||
          tags["addr:town"] ||
          tags["addr:county"] ||
          tags["is_in:district"] ||
          validCityAsDistrict ||
          ""
      ).trim();
      const dSlug = rawDist ? slugifyTr(rawDist) : "";
      const dName = rawDist ? formatDisplayTitle(rawDist) : "";

      const addrParts = [
        tags["addr:full"] || tags.address,
        [
          tags["addr:neighbourhood"] ||
            tags["addr:suburb"] ||
            tags["addr:quarter"] ||
            tags["addr:place"],
          tags["addr:street"] || tags["contact:street"],
          tags["addr:housenumber"],
        ]
          .filter(Boolean)
          .join(" "),
        tags["addr:postcode"],
      ].filter((x) => typeof x === "string" && x.trim().length > 0);

      const address = Array.from(new Set(addrParts.map((s) => String(s).trim()))).join(", ");
      const phone = cleanPhone(
        tags.phone || tags["contact:phone"] || tags.mobile || tags["contact:mobile"] || ""
      );
      const email = String(tags.email || tags["contact:email"] || "").trim();
      const lat = typeof el.lat === "number" ? el.lat : typeof el.center?.lat === "number" ? el.center.lat : null;
      const lng = typeof el.lon === "number" ? el.lon : typeof el.center?.lon === "number" ? el.center.lon : null;
      const pharmacist = String(tags.operator || "").trim();
      const formattedName = formatDisplayTitle(
        /eczane/i.test(rawName) ? rawName : `${rawName} Eczanesi`
      );

      results.push({
        pharmacy_key: buildPharmacyKey(province.slug, dSlug || "merkez", formattedName),
        pharmacy_name: formattedName,
        pharmacist_name: pharmacist,
        province: province.name,
        province_slug: province.slug,
        plate_code: province.plateCode,
        district: dName || "Merkez",
        district_slug: dSlug || "merkez",
        address,
        phone,
        email,
        latitude: lat,
        longitude: lng,
        source: "osm",
        is_on_duty_enriched: false,
      });
    }
    return results;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function syncProvincePharmacies(opts: {
  provinceInput: string;
  districtSlug?: string;
  enrichDuty?: boolean;
  enrichOsm?: boolean;
}) {
  await ensurePharmacyPoolSchema();
  const province = resolveProvinceMeta(opts.provinceInput);
  if (!province) {
    throw new Error("Geçersiz Türkiye ili seçildi.");
  }

  const enrichDuty = opts.enrichDuty !== false;
  const enrichOsm = opts.enrichOsm !== false;
  const safeDistrict =
    opts.districtSlug && /^[a-z0-9-]+$/.test(opts.districtSlug) ? opts.districtSlug : undefined;

  const [registryResult, dutyRecords, osmRecords] = await Promise.all([
    fetchNobetciRegistryProvince(province, safeDistrict),
    enrichDuty ? fetchNobetciDutyProvince(province, safeDistrict) : Promise.resolve([]),
    enrichOsm && !safeDistrict ? fetchOsmOverpassProvince(province) : Promise.resolve([]),
  ]);

  const byKey = new Map<string, ParsedPharmacyRecord>();
  const byCoreName = new Map<string, ParsedPharmacyRecord[]>();

  const registerRecord = (rec: ParsedPharmacyRecord) => {
    byKey.set(rec.pharmacy_key, rec);
    const core = normalizePharmacyCoreName(rec.pharmacy_name);
    const list = byCoreName.get(core) || [];
    list.push(rec);
    byCoreName.set(core, list);
  };

  for (const r of registryResult.records) {
    registerRecord(r);
  }

  // Merge duty records (address + phone)
  let dutyMatched = 0;
  for (const d of dutyRecords) {
    const existingExact = byKey.get(d.pharmacy_key);
    if (existingExact) {
      if (d.address && d.address.length > existingExact.address.length) existingExact.address = d.address;
      if (d.phone && !existingExact.phone) existingExact.phone = d.phone;
      existingExact.is_on_duty_enriched = true;
      existingExact.source = existingExact.source.includes("nobet")
        ? existingExact.source
        : `${existingExact.source}+nobet`;
      dutyMatched++;
    } else {
      const core = normalizePharmacyCoreName(d.pharmacy_name);
      const candidates = byCoreName.get(core) || [];
      const sameDist = candidates.find((c) => c.district_slug === d.district_slug);
      const target = sameDist || (candidates.length === 1 ? candidates[0] : null);
      if (target) {
        if (d.address && d.address.length > target.address.length) target.address = d.address;
        if (d.phone && !target.phone) target.phone = d.phone;
        target.is_on_duty_enriched = true;
        dutyMatched++;
      } else {
        registerRecord(d);
      }
    }
  }

  // Merge OpenStreetMap records (phone, address, coordinates, pharmacist)
  let osmMatched = 0;
  for (const o of osmRecords) {
    const existingExact = byKey.get(o.pharmacy_key);
    let target: ParsedPharmacyRecord | null = existingExact || null;
    if (!target) {
      const core = normalizePharmacyCoreName(o.pharmacy_name);
      const candidates = byCoreName.get(core) || [];
      if (candidates.length === 1) {
        target = candidates[0];
      } else if (candidates.length > 1 && o.district_slug && o.district_slug !== "merkez") {
        target =
          candidates.find((c) => c.district_slug === o.district_slug) ||
          candidates.find((c) => c.address && o.address && slugifyTr(c.address).includes(o.district_slug)) ||
          null;
      }
    }

    if (target) {
      if (o.phone && !target.phone) target.phone = o.phone;
      if (o.address && o.address.length > target.address.length) target.address = o.address;
      if (o.email && !target.email) target.email = o.email;
      if (o.pharmacist_name && !target.pharmacist_name) target.pharmacist_name = o.pharmacist_name;
      if (o.latitude !== null && target.latitude === null) target.latitude = o.latitude;
      if (o.longitude !== null && target.longitude === null) target.longitude = o.longitude;
      if (!target.source.includes("osm")) target.source = `${target.source}+osm`;
      osmMatched++;
    } else if (!safeDistrict && (o.phone || o.address || (o.latitude !== null && o.longitude !== null))) {
      registerRecord(o);
    }
  }

  const finalList = Array.from(byKey.values());
  let upserted = 0;
  const CHUNK_SIZE = 100;

  for (let i = 0; i < finalList.length; i += CHUNK_SIZE) {
    const batch = finalList.slice(i, i + CHUNK_SIZE);
    if (batch.length === 0) continue;

    const values: any[] = [];
    const placeholders: string[] = [];
    let idx = 1;
    for (const r of batch) {
      placeholders.push(
        `($${idx}, $${idx + 1}, $${idx + 2}, $${idx + 3}, $${idx + 4}, $${idx + 5}, $${idx + 6}, $${idx + 7}, $${idx + 8}, $${idx + 9}, $${idx + 10}, $${idx + 11}, $${idx + 12}, $${idx + 13}, $${idx + 14}, TRUE, CURRENT_TIMESTAMP)`
      );
      values.push(
        r.pharmacy_key,
        r.pharmacy_name,
        r.pharmacist_name || null,
        r.province,
        r.province_slug,
        r.plate_code,
        r.district || null,
        r.district_slug || null,
        r.address || null,
        r.phone || null,
        r.email || null,
        r.latitude,
        r.longitude,
        r.source,
        r.is_on_duty_enriched
      );
      idx += 15;
    }

    await pool.query(
      `
      INSERT INTO global_pharmacy_pool (
        pharmacy_key, pharmacy_name, pharmacist_name, province, province_slug,
        plate_code, district, district_slug, address, phone, email,
        latitude, longitude, source, is_on_duty_enriched, verified, last_synced_at
      )
      VALUES ${placeholders.join(", ")}
      ON CONFLICT (pharmacy_key) DO UPDATE SET
        pharmacy_name = EXCLUDED.pharmacy_name,
        pharmacist_name = COALESCE(NULLIF(global_pharmacy_pool.pharmacist_name, ''), EXCLUDED.pharmacist_name),
        province = EXCLUDED.province,
        plate_code = COALESCE(EXCLUDED.plate_code, global_pharmacy_pool.plate_code),
        district = COALESCE(NULLIF(EXCLUDED.district, ''), global_pharmacy_pool.district),
        district_slug = COALESCE(NULLIF(EXCLUDED.district_slug, ''), global_pharmacy_pool.district_slug),
        address = CASE
          WHEN LENGTH(COALESCE(EXCLUDED.address, '')) > LENGTH(COALESCE(global_pharmacy_pool.address, '')) THEN EXCLUDED.address
          ELSE COALESCE(NULLIF(global_pharmacy_pool.address, ''), EXCLUDED.address)
        END,
        phone = COALESCE(NULLIF(EXCLUDED.phone, ''), global_pharmacy_pool.phone),
        email = COALESCE(NULLIF(global_pharmacy_pool.email, ''), global_pharmacy_pool.email),
        latitude = COALESCE(EXCLUDED.latitude, global_pharmacy_pool.latitude),
        longitude = COALESCE(EXCLUDED.longitude, global_pharmacy_pool.longitude),
        source = EXCLUDED.source,
        is_on_duty_enriched = (global_pharmacy_pool.is_on_duty_enriched OR EXCLUDED.is_on_duty_enriched),
        last_synced_at = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
      `,
      values
    );
    upserted += batch.length;
  }

  const statRes = await pool.query(
    `SELECT
       COUNT(*)::INT AS total_count,
       COUNT(*) FILTER (WHERE COALESCE(TRIM(phone), '') <> '')::INT AS with_phone_count,
       COUNT(*) FILTER (WHERE COALESCE(TRIM(address), '') <> '')::INT AS with_address_count
     FROM global_pharmacy_pool
     WHERE province_slug = $1`,
    [province.slug]
  );

  return {
    success: true,
    province: province.name,
    province_slug: province.slug,
    plate_code: province.plateCode,
    fetched_registry: registryResult.records.length,
    duty_matched: dutyMatched,
    osm_found: osmRecords.length,
    osm_matched: osmMatched,
    upserted,
    pages_fetched: registryResult.pagesFetched,
    districts_discovered: registryResult.districtsDiscovered.length,
    total_in_province: statRes.rows[0]?.total_count || 0,
    with_phone_in_province: statRes.rows[0]?.with_phone_count || 0,
    with_address_in_province: statRes.rows[0]?.with_address_count || 0,
  };
}

async function queryPharmacyPool(params: {
  provinceSlug?: string;
  district?: string;
  search?: string;
  onlyWithPhone?: boolean;
  limit?: number;
  offset?: number;
}) {
  await ensurePharmacyPoolSchema();

  const whereClauses: string[] = [];
  const sqlParams: any[] = [];
  let idx = 1;

  if (params.provinceSlug) {
    const meta = resolveProvinceMeta(params.provinceSlug);
    whereClauses.push(`province_slug = $${idx++}`);
    sqlParams.push(meta ? meta.slug : slugifyTr(params.provinceSlug));
  }

  if (params.district) {
    whereClauses.push(`(district_slug = $${idx} OR LOWER(COALESCE(district, '')) = LOWER($${idx + 1}))`);
    sqlParams.push(slugifyTr(params.district), params.district.trim());
    idx += 2;
  }

  if (params.onlyWithPhone) {
    whereClauses.push(`COALESCE(TRIM(phone), '') <> ''`);
  }

  if (params.search && params.search.trim()) {
    const normTerm = normalizeTurkishParam(params.search.trim());
    const pIdx = idx++;
    sqlParams.push(normTerm);
    whereClauses.push(
      `(${getTurkishSearchSnippet("pharmacy_name", pIdx)} OR ${getTurkishSearchSnippet("COALESCE(pharmacist_name, '')", pIdx)} OR ${getTurkishSearchSnippet("COALESCE(district, '')", pIdx)} OR ${getTurkishSearchSnippet("COALESCE(address, '')", pIdx)} OR ${getTurkishSearchSnippet("COALESCE(phone, '')", pIdx)})`
    );
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";
  const safeLimit = Math.min(Math.max(Number(params.limit) || 100, 1), 1000);
  const safeOffset = Math.max(Number(params.offset) || 0, 0);

  const [listRes, countRes, summaryRes, districtRes] = await Promise.all([
    pool.query(
      `SELECT id, pharmacy_key, pharmacy_name, pharmacist_name, province, province_slug,
              plate_code, district, district_slug, address, phone, email,
              latitude, longitude, source, is_on_duty_enriched, verified, notes,
              last_synced_at, created_at, updated_at
       FROM global_pharmacy_pool
       ${whereSql}
       ORDER BY province_slug ASC, district ASC NULLS LAST, pharmacy_name ASC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...sqlParams, safeLimit, safeOffset]
    ),
    pool.query(
      `SELECT COUNT(*)::INT AS total FROM global_pharmacy_pool ${whereSql}`,
      sqlParams
    ),
    pool.query(`
      SELECT
        COUNT(*)::INT AS total_records,
        COUNT(*) FILTER (WHERE COALESCE(TRIM(phone), '') <> '')::INT AS with_phone,
        COUNT(*) FILTER (WHERE COALESCE(TRIM(address), '') <> '')::INT AS with_address,
        COUNT(DISTINCT province_slug)::INT AS synced_provinces
      FROM global_pharmacy_pool
    `),
    params.provinceSlug
      ? pool.query(
          `SELECT DISTINCT COALESCE(NULLIF(TRIM(district), ''), 'Merkez') AS district,
                  COALESCE(NULLIF(TRIM(district_slug), ''), 'merkez') AS district_slug,
                  COUNT(*)::INT AS count
           FROM global_pharmacy_pool
           WHERE province_slug = $1
           GROUP BY 1, 2
           ORDER BY 1 ASC`,
          [resolveProvinceMeta(params.provinceSlug)?.slug || slugifyTr(params.provinceSlug)]
        )
      : Promise.resolve({ rows: [] }),
  ]);

  return {
    items: listRes.rows,
    total: countRes.rows[0]?.total || 0,
    limit: safeLimit,
    offset: safeOffset,
    summary: summaryRes.rows[0] || {
      total_records: 0,
      with_phone: 0,
      with_address: 0,
      synced_provinces: 0,
    },
    districts: districtRes.rows,
  };
}

async function getProvincesWithCounts() {
  await ensurePharmacyPoolSchema();
  const countsRes = await pool.query(`
    SELECT province_slug,
           COUNT(*)::INT AS total_count,
           COUNT(*) FILTER (WHERE COALESCE(TRIM(phone), '') <> '')::INT AS with_phone_count,
           COUNT(*) FILTER (WHERE COALESCE(TRIM(address), '') <> '')::INT AS with_address_count,
           MAX(last_synced_at) AS last_synced_at
    FROM global_pharmacy_pool
    GROUP BY province_slug
  `);
  const countsMap = new Map<string, any>();
  for (const r of countsRes.rows) {
    countsMap.set(r.province_slug, r);
  }
  return TURKEY_PROVINCES.map((p) => {
    const stat = countsMap.get(p.slug);
    return {
      plate_code: p.plateCode,
      name: p.name,
      slug: p.slug,
      iso_code: p.isoCode,
      total_count: stat?.total_count || 0,
      with_phone_count: stat?.with_phone_count || 0,
      with_address_count: stat?.with_address_count || 0,
      last_synced_at: stat?.last_synced_at || null,
    };
  });
}

// =========================================================================
// SUPERADMIN PHARMACY POOL ROUTER (/api/admin/pharmacy-pool)
// Protected globally by authenticate + isSuperAdmin in routes/admin.ts
// =========================================================================
export const adminPharmacyPoolRouter = express.Router();

adminPharmacyPoolRouter.get("/provinces", async (_req, res) => {
  try {
    const provinces = await getProvincesWithCounts();
    res.json({ provinces, total_provinces: provinces.length });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "İller yüklenemedi" });
  }
});

adminPharmacyPoolRouter.get("/", async (req: any, res) => {
  try {
    const data = await queryPharmacyPool({
      provinceSlug: req.query.province ? String(req.query.province) : undefined,
      district: req.query.district ? String(req.query.district) : undefined,
      search: req.query.search ? String(req.query.search) : undefined,
      onlyWithPhone: req.query.onlyWithPhone === "true" || req.query.onlyWithPhone === "1",
      limit: req.query.limit ? Number(req.query.limit) : 100,
      offset: req.query.offset ? Number(req.query.offset) : 0,
    });
    res.json(data);
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "Eczacı havuzu sorgulanamadı" });
  }
});

adminPharmacyPoolRouter.post("/sync-province", async (req: any, res) => {
  try {
    const provinceInput = String(req.body?.province_slug || req.body?.province || "").trim();
    const districtSlug = req.body?.district_slug ? String(req.body.district_slug).trim() : undefined;
    const enrichDuty = req.body?.enrichDuty !== false;
    const enrichOsm = req.body?.enrichOsm !== false;

    if (!provinceInput) {
      return res.status(400).json({ error: "Lütfen senkronize edilecek bir il seçiniz." });
    }

    const result = await syncProvincePharmacies({
      provinceInput,
      districtSlug,
      enrichDuty,
      enrichOsm,
    });
    res.json(result);
  } catch (e: any) {
    console.error("[PharmacyPool/Sync] Error:", e?.message || e);
    res.status(500).json({ error: e?.message || "İl eczane verileri çekilirken hata oluştu." });
  }
});

adminPharmacyPoolRouter.post("/", async (req: any, res) => {
  try {
    await ensurePharmacyPoolSchema();
    const provinceMeta = resolveProvinceMeta(req.body?.province_slug || req.body?.province);
    const pharmacyName = String(req.body?.pharmacy_name || "").trim();
    if (!pharmacyName || !provinceMeta) {
      return res.status(400).json({ error: "Eczane adı ve geçerli bir il zorunludur." });
    }
    const district = formatDisplayTitle(String(req.body?.district || "Merkez"));
    const districtSlug = slugifyTr(district) || "merkez";
    const key = buildPharmacyKey(provinceMeta.slug, districtSlug, pharmacyName);

    const inserted = await pool.query(
      `
      INSERT INTO global_pharmacy_pool (
        pharmacy_key, pharmacy_name, pharmacist_name, province, province_slug,
        plate_code, district, district_slug, address, phone, email,
        latitude, longitude, source, verified, notes, last_synced_at
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'manual',TRUE,$14,CURRENT_TIMESTAMP)
      ON CONFLICT (pharmacy_key) DO UPDATE SET
        pharmacy_name = EXCLUDED.pharmacy_name,
        pharmacist_name = COALESCE(NULLIF(EXCLUDED.pharmacist_name, ''), global_pharmacy_pool.pharmacist_name),
        address = COALESCE(NULLIF(EXCLUDED.address, ''), global_pharmacy_pool.address),
        phone = COALESCE(NULLIF(EXCLUDED.phone, ''), global_pharmacy_pool.phone),
        email = COALESCE(NULLIF(EXCLUDED.email, ''), global_pharmacy_pool.email),
        latitude = COALESCE(EXCLUDED.latitude, global_pharmacy_pool.latitude),
        longitude = COALESCE(EXCLUDED.longitude, global_pharmacy_pool.longitude),
        notes = COALESCE(NULLIF(EXCLUDED.notes, ''), global_pharmacy_pool.notes),
        updated_at = CURRENT_TIMESTAMP
      RETURNING *
      `,
      [
        key,
        formatDisplayTitle(pharmacyName),
        String(req.body?.pharmacist_name || "").trim() || null,
        provinceMeta.name,
        provinceMeta.slug,
        provinceMeta.plateCode,
        district,
        districtSlug,
        String(req.body?.address || "").trim() || null,
        cleanPhone(req.body?.phone) || String(req.body?.phone || "").trim() || null,
        String(req.body?.email || "").trim() || null,
        req.body?.latitude !== undefined && req.body?.latitude !== "" ? Number(req.body.latitude) : null,
        req.body?.longitude !== undefined && req.body?.longitude !== "" ? Number(req.body.longitude) : null,
        String(req.body?.notes || "").trim() || null,
      ]
    );
    res.json({ success: true, item: inserted.rows[0] });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "Kayıt eklenemedi." });
  }
});

adminPharmacyPoolRouter.patch("/:id", async (req: any, res) => {
  try {
    await ensurePharmacyPoolSchema();
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) {
      return res.status(400).json({ error: "Geçersiz kayıt ID" });
    }
    const existingRes = await pool.query("SELECT * FROM global_pharmacy_pool WHERE id = $1", [id]);
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ error: "Eczane kaydı bulunamadı." });
    }
    const cur = existingRes.rows[0];
    const nextProv = req.body?.province_slug || req.body?.province
      ? resolveProvinceMeta(req.body?.province_slug || req.body?.province)
      : resolveProvinceMeta(cur.province_slug);
    const provinceName = nextProv?.name || cur.province;
    const provinceSlug = nextProv?.slug || cur.province_slug;
    const plateCode = nextProv?.plateCode || cur.plate_code;
    const district = req.body?.district !== undefined ? formatDisplayTitle(String(req.body.district || "Merkez")) : cur.district;
    const districtSlug = slugifyTr(district) || "merkez";
    const pharmacyName = req.body?.pharmacy_name !== undefined ? String(req.body.pharmacy_name).trim() : cur.pharmacy_name;

    const updated = await pool.query(
      `UPDATE global_pharmacy_pool
       SET pharmacy_name = $1,
           pharmacist_name = $2,
           province = $3,
           province_slug = $4,
           plate_code = $5,
           district = $6,
           district_slug = $7,
           address = $8,
           phone = $9,
           email = $10,
           notes = $11,
           verified = $12,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $13
       RETURNING *`,
      [
        pharmacyName || cur.pharmacy_name,
        req.body?.pharmacist_name !== undefined ? (String(req.body.pharmacist_name).trim() || null) : cur.pharmacist_name,
        provinceName,
        provinceSlug,
        plateCode,
        district,
        districtSlug,
        req.body?.address !== undefined ? (String(req.body.address).trim() || null) : cur.address,
        req.body?.phone !== undefined ? (cleanPhone(req.body.phone) || String(req.body.phone).trim() || null) : cur.phone,
        req.body?.email !== undefined ? (String(req.body.email).trim() || null) : cur.email,
        req.body?.notes !== undefined ? (String(req.body.notes).trim() || null) : cur.notes,
        req.body?.verified !== undefined ? Boolean(req.body.verified) : cur.verified,
        id,
      ]
    );
    res.json({ success: true, item: updated.rows[0] });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "Güncelleme başarısız" });
  }
});

adminPharmacyPoolRouter.post("/import", async (req: any, res) => {
  try {
    await ensurePharmacyPoolSchema();
    const rows: any[] = Array.isArray(req.body?.rows) ? req.body.rows : [];
    if (rows.length === 0) {
      return res.status(400).json({ error: "İçe aktarılacak satır bulunamadı." });
    }
    let imported = 0;
    let skipped = 0;
    for (const row of rows.slice(0, 5000)) {
      const name = String(row.pharmacy_name || row.eczane || row["Eczane Adı"] || row.name || "").trim();
      const provRaw = String(row.province || row.province_slug || row.il || row["İl"] || "").trim();
      const provinceMeta = resolveProvinceMeta(provRaw);
      if (!name || !provinceMeta) {
        skipped++;
        continue;
      }
      const district = formatDisplayTitle(String(row.district || row.ilce || row["İlçe"] || "Merkez"));
      const districtSlug = slugifyTr(district) || "merkez";
      const key = buildPharmacyKey(provinceMeta.slug, districtSlug, name);
      const phone = cleanPhone(row.phone || row.telefon || row["Telefon"]) || String(row.phone || row.telefon || row["Telefon"] || "").trim();
      const address = String(row.address || row.adres || row["Adres"] || "").trim();
      const pharmacist = String(row.pharmacist_name || row.eczaci || row["Eczacı Adı"] || "").trim();
      const email = String(row.email || row.eposta || row["E-Posta"] || "").trim();

      await pool.query(
        `INSERT INTO global_pharmacy_pool (
          pharmacy_key, pharmacy_name, pharmacist_name, province, province_slug,
          plate_code, district, district_slug, address, phone, email, source, verified, last_synced_at
        )
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'excel',TRUE,CURRENT_TIMESTAMP)
        ON CONFLICT (pharmacy_key) DO UPDATE SET
          pharmacist_name = COALESCE(NULLIF(EXCLUDED.pharmacist_name, ''), global_pharmacy_pool.pharmacist_name),
          address = COALESCE(NULLIF(EXCLUDED.address, ''), global_pharmacy_pool.address),
          phone = COALESCE(NULLIF(EXCLUDED.phone, ''), global_pharmacy_pool.phone),
          email = COALESCE(NULLIF(EXCLUDED.email, ''), global_pharmacy_pool.email),
          updated_at = CURRENT_TIMESTAMP`,
        [
          key,
          formatDisplayTitle(name),
          pharmacist || null,
          provinceMeta.name,
          provinceMeta.slug,
          provinceMeta.plateCode,
          district,
          districtSlug,
          address || null,
          phone || null,
          email || null,
        ]
      );
      imported++;
    }
    res.json({ success: true, imported, skipped });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "Excel içe aktarım hatası" });
  }
});

adminPharmacyPoolRouter.delete("/:id", async (req: any, res) => {
  try {
    await ensurePharmacyPoolSchema();
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) {
      return res.status(400).json({ error: "Geçersiz ID" });
    }
    await pool.query("DELETE FROM global_pharmacy_pool WHERE id = $1", [id]);
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "Silinemedi" });
  }
});

// =========================================================================
// STORE-LEVEL PHARMACY POOL ROUTER (/api/store/pharmacy-pool)
// Strictly isolated: only shopLP retail stores with pharmacy_pool_enabled = true
// =========================================================================
export const storePharmacyPoolRouter = express.Router();

async function verifyStorePharmacyAccess(req: any, res: any): Promise<number | null> {
  const reqStoreId = req.query.storeId ? Number(req.query.storeId) : undefined;
  const authorizedStoreId = await getAuthorizedStoreId(req, reqStoreId);
  if (!authorizedStoreId) {
    res.status(403).json({ error: "Yetkisiz mağaza erişimi." });
    return null;
  }

  const storeRes = await pool.query(
    "SELECT id, store_type, sub_sector, pharmacy_pool_enabled, branding FROM stores WHERE id = $1",
    [authorizedStoreId]
  );
  if (storeRes.rows.length === 0) {
    res.status(404).json({ error: "Mağaza bulunamadı." });
    return null;
  }
  const s = storeRes.rows[0];
  let br = s.branding;
  if (typeof br === "string") {
    try { br = JSON.parse(br); } catch { br = {}; }
  } else if (!br) {
    br = {};
  }

  const sectorType = String(s.store_type || br.store_type || "product").toLowerCase();
  const isRetail = sectorType === "product" || sectorType === "shop" || sectorType === "shoplp";
  const isEnabled = Boolean(s.pharmacy_pool_enabled || br.pharmacy_pool_enabled || br.pharmacy_license_enabled);

  if (!isRetail || !isEnabled) {
    res.status(403).json({
      error: "Bu mağaza için Eczacılar Deposu modülü aktif değildir.",
    });
    return null;
  }
  return authorizedStoreId;
}

storePharmacyPoolRouter.get("/provinces", async (req: any, res) => {
  try {
    const storeId = await verifyStorePharmacyAccess(req, res);
    if (!storeId) return;
    const provinces = await getProvincesWithCounts();
    res.json({ provinces });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "İller yüklenemedi" });
  }
});

storePharmacyPoolRouter.get("/", async (req: any, res) => {
  try {
    const storeId = await verifyStorePharmacyAccess(req, res);
    if (!storeId) return;

    const data = await queryPharmacyPool({
      provinceSlug: req.query.province ? String(req.query.province) : undefined,
      district: req.query.district ? String(req.query.district) : undefined,
      search: req.query.search ? String(req.query.search) : undefined,
      onlyWithPhone: req.query.onlyWithPhone === "true" || req.query.onlyWithPhone === "1",
      limit: req.query.limit ? Number(req.query.limit) : 100,
      offset: req.query.offset ? Number(req.query.offset) : 0,
    });
    res.json(data);
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "Eczacılar deposu okunamadı" });
  }
});
