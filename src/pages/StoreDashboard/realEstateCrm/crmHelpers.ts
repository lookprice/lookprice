import { RealEstateContact } from "../../../types";

export const normalizeTr = (str: string): string =>
  (str || "")
    .replace(/İ/g, "i")
    .replace(/I/g, "ı")
    .replace(/Ş/g, "ş")
    .replace(/Ğ/g, "ğ")
    .replace(/Ü/g, "ü")
    .replace(/Ö/g, "ö")
    .replace(/Ç/g, "ç")
    .toLowerCase();

export type ContactIntentType = "satilik" | "kiralik" | "kat_karsiligi";
export type ContactPropertyType = "daire" | "villa" | "arsa" | "ticari" | "proje";
export type AuthContractTemplateId =
  | "exclusivity_agreement"
  | "rental_authorization"
  | "sales_authorization";

export interface ContactSubMeta {
  intents: ContactIntentType[];
  propertyTypes: ContactPropertyType[];
  regions: string[];
  linkedPropertiesCount: number;
  linkedProperties: any[];
}

export const INTENT_LABELS: Record<ContactIntentType, string> = {
  satilik: "Satılık",
  kiralik: "Kiralık",
  kat_karsiligi: "Kat Karşılığı",
};

export const PROPERTY_TYPE_LABELS: Record<ContactPropertyType, string> = {
  daire: "Daire / Konut",
  villa: "Villa / Müstakil",
  arsa: "Arsa / Arazi",
  ticari: "Ticari / İşyeri",
  proje: "Bina / Proje",
};

export const KKTC_REGIONS = ["Girne", "Lefkoşa", "İskele", "Gazimağusa", "Güzelyurt", "Lefke"];

export const RE_PIPELINE_STAGES = [
  "Yeni Talep / Aday",
  "Görüşme / Analiz",
  "Yer Gösterme / Sunum",
  "Teklif / Sözleşme",
  "Kazanıldı",
];

const parseJsonObj = (val: any): Record<string, any> => {
  if (!val) return {};
  if (typeof val === "object") return val;
  try {
    return JSON.parse(val);
  } catch {
    return {};
  }
};

export const getPropertyOwnerDetails = (p: any) => {
  if (!p) return { name: "", phone: "", email: "", idNumber: "" };
  const directOwner = parseJsonObj(p.owner_info);
  const sectorData = parseJsonObj(p.sector_data);
  const nestedOwner = parseJsonObj(sectorData.owner_info);
  const name = String(directOwner.fullName || nestedOwner.fullName || p.owner_name || "").trim();
  const phone = String(
    directOwner.phone || nestedOwner.phone || p.owner_phone || p.contact_phone || ""
  ).trim();
  const email = String(directOwner.email || nestedOwner.email || p.owner_email || "").trim();
  const idNumber = String(
    directOwner.idNumber ||
      nestedOwner.idNumber ||
      directOwner.tcNo ||
      nestedOwner.tcNo ||
      p.owner_id_number ||
      ""
  ).trim();
  return { name, phone, email, idNumber };
};

export const cleanContactNotes = (rawNotes?: string, linkedProps: any[] = []): string => {
  if (!rawNotes) return "";
  const lines = rawNotes
    .split(/\r?\n/)
    .map((line) => line.replace(/İlan Üzerinden Otomatik Eklendi:\s*[^|\n]+(\s*\|\s*)?/gi, "").trim())
    .filter(Boolean)
    .filter((line) => {
      const normLine = normalizeTr(line);
      for (const p of linkedProps) {
        const desc = normalizeTr(p?.description || "").trim();
        if (
          desc &&
          desc.length > 20 &&
          (desc.includes(normLine) || normLine.includes(desc.slice(0, 40)))
        ) {
          return false;
        }
      }
      return true;
    });
  return Array.from(new Set(lines)).join(" | ");
};

export const isPropertyRental = (prop: any): boolean => {
  if (!prop) return false;
  const lType = String(prop.listing_type || "").trim();
  const titleStr = String(prop.title || "").trim();
  if (/\b(kiralık|kiralik|kira|for rent)\b/i.test(lType)) return true;
  if (/\b(satılık|satilik|satış|satis|for sale)\b/i.test(lType)) return false;
  if (
    prop.listing_intent === "rent" ||
    prop.intent === "kiralik" ||
    prop.sector_data?.listing_intent === "rent"
  ) {
    return true;
  }
  if (
    /\b(kiralık|kiralik|kira|for rent)\b/i.test(titleStr) &&
    !/\b(satılık|satilik|for sale)\b/i.test(titleStr)
  ) {
    return true;
  }
  if (
    prop.listing_intent === "sale" ||
    prop.intent === "satilik" ||
    prop.sector_data?.listing_intent === "sale"
  ) {
    return false;
  }
  return false;
};

export const extractContactSubMeta = (
  contact: RealEstateContact,
  properties: any[] = []
): ContactSubMeta => {
  const intents = new Set<ContactIntentType>();
  const propertyTypes = new Set<ContactPropertyType>();
  const regions = new Set<string>();

  const normPhone = (contact.phone || "").replace(/\D/g, "").slice(-10);
  const normName = normalizeTr(contact.name || "").replace(/\s+/g, " ").trim();

  const linkedProps = (properties || []).filter((p) => {
    if (!p) return false;
    if (contact.id && String(p.owner_contact_id) === String(contact.id)) return true;
    const pOwner = getPropertyOwnerDetails(p);
    const pPhone = (pOwner.phone || "").replace(/\D/g, "").slice(-10);
    if (normPhone.length >= 7 && pPhone && pPhone === normPhone) return true;
    const pOwnerName = normalizeTr(pOwner.name || "").replace(/\s+/g, " ").trim();
    if (normName.length >= 3 && pOwnerName && pOwnerName === normName) return true;
    return false;
  });

  const analyzeText = (raw: string, includeIntents = true) => {
    const t = normalizeTr(raw);
    if (!t) return;

    if (includeIntents) {
      if (/\b(satılık|satilik|satis|satış|for sale|yatırımlık|yatirimlik)\b/i.test(t))
        intents.add("satilik");
      if (/\b(kiralık|kiralik|kira|for rent|rent)\b/i.test(t)) intents.add("kiralik");
      if (/\b(kat karşılığı|kat karsiligi|ortak proje)\b/i.test(t)) intents.add("kat_karsiligi");
    }

    if (/\b(villa|müstakil|mustakil|ikiz villa|bungalow|köşk|yalı)\b/i.test(t))
      propertyTypes.add("villa");
    if (
      /\b(daire|rezidans|residence|penthouse|stüdyo|studyo|loft|apartman|1\+0|1\+1|2\+1|3\+1|4\+1)\b/i.test(
        t
      )
    )
      propertyTypes.add("daire");
    if (/\b(arsa|tarla|arazi|parsel|zeytinlik|imarlı|imarli)\b/i.test(t)) propertyTypes.add("arsa");
    if (/\b(ticari|dükkan|dukkan|mağaza|magaza|ofis|büro|depo|fabrika|atölye|otel|restoran)\b/i.test(t))
      propertyTypes.add("ticari");
    if (/\b(bina|komple|proje|site|apart)\b/i.test(t)) propertyTypes.add("proje");

    if (
      /\b(girne|kyrenia|alsancak|lapta|çatalköy|catalkoy|ozanköy|ozankoy|bellapais|esentepe|karşıyaka|karsiyaka|karaoğlanoğlu|zeytinlik|doğanköy)\b/i.test(
        t
      )
    )
      regions.add("Girne");
    if (
      /\b(lefkoşa|lefkosa|nicosia|gönyeli|gonyeli|küçük kaymaklı|kucuk kaymakli|орtaköy|ortakoy|yenikent|hamitköy|dereboyu|kermiya|taşkınköy)\b/i.test(
        t
      )
    )
      regions.add("Lefkoşa");
    if (/\b(iskele|trikomo|long beach|boğaz|bogaz|bafra|yeni boğaziçi|ötüken)\b/i.test(t))
      regions.add("İskele");
    if (/\b(gazimağusa|gazimagusa|mağusa|magusa|famagusta|tuzla|salamis|sakarya|maraş|maras|mutluyaka)\b/i.test(t))
      regions.add("Gazimağusa");
    if (/\b(güzelyurt|guzelyurt|morphou|kalkanlı|kalkanli|zümrütköy)\b/i.test(t))
      regions.add("Güzelyurt");
    if (/\b(lefke|gemikonağı|gemikonagi|yedidalga|gaziveren)\b/i.test(t)) regions.add("Lefke");
  };

  analyzeText(`${contact.notes || ""} ${contact.address || ""}`, linkedProps.length === 0);

  for (const p of linkedProps) {
    intents.add(isPropertyRental(p) ? "kiralik" : "satilik");
    const pText = `${p.title || ""} ${p.listing_type || ""} ${p.property_type || ""} ${
      p.category || ""
    } ${p.sub_category || ""} ${p.kktc_region || ""} ${p.location || ""}`;
    analyzeText(pText, false);
  }

  return {
    intents: Array.from(intents),
    propertyTypes: Array.from(propertyTypes),
    regions: Array.from(regions),
    linkedPropertiesCount: linkedProps.length,
    linkedProperties: linkedProps,
  };
};

export type LeadStage = "new" | "contacted" | "converted" | "reviewed" | "cancelled" | "none";

export const getLeadStage = (notes?: string): LeadStage => {
  if (!notes) return "none";
  if (notes.includes("[MÜLK SAHİBİ BAŞVURUSU]") || notes.includes("[ARAÇ SAHİBİ BAŞVURUSU]"))
    return "new";
  if (
    notes.includes("[MÜLK SAHİBİ - İLETİŞİME GEÇİLDİ]") ||
    notes.includes("[ARAÇ SAHİBİ - İLETİŞİME GEÇİLDİ]")
  )
    return "contacted";
  if (
    notes.includes("[MÜLK SAHİBİ - PORTFÖYE ALINDI]") ||
    notes.includes("[ARAÇ SAHİBİ - PORTFÖYE ALINDI]")
  )
    return "converted";
  if (
    notes.includes("[MÜLK SAHİBİ - İNCELENDİ]") ||
    notes.includes("[ARAÇ SAHİBİ - İNCELENDİ]")
  )
    return "reviewed";
  if (notes.includes("[MÜLK SAHİBİ - İPTAL]") || notes.includes("[ARAÇ SAHİBİ - İPTAL]"))
    return "cancelled";
  if (notes.includes("[MÜLK SAHİBİ") || notes.includes("[ARAÇ SAHİBİ")) return "reviewed";
  return "none";
};

export const updateLeadStageInNotes = (
  existingNotes: string = "",
  newStage: LeadStage,
  isAutomotive: boolean = false
): string => {
  const cleanNotes = existingNotes
    .replace("[MÜLK SAHİBİ BAŞVURUSU]", "")
    .replace("[MÜLK SAHİBİ - İLETİŞİME GEÇİLDİ]", "")
    .replace("[MÜLK SAHİBİ - PORTFÖYE ALINDI]", "")
    .replace("[MÜLK SAHİBİ - İNCELENDİ]", "")
    .replace("[MÜLK SAHİBİ - İPTAL]", "")
    .replace("[ARAÇ SAHİBİ BAŞVURUSU]", "")
    .replace("[ARAÇ SAHİBİ - İLETİŞİME GEÇİLDİ]", "")
    .replace("[ARAÇ SAHİBİ - PORTFÖYE ALINDI]", "")
    .replace("[ARAÇ SAHİBİ - İNCELENDİ]", "")
    .replace("[ARAÇ SAHİBİ - İPTAL]", "")
    .trim();

  const prefix = isAutomotive ? "ARAÇ SAHİBİ" : "MÜLK SAHİBİ";

  switch (newStage) {
    case "new":
      return `[${prefix} BAŞVURUSU] ${cleanNotes}`.trim();
    case "contacted":
      return `[${prefix} - İLETİŞİME GEÇİLDİ] ${cleanNotes}`.trim();
    case "converted":
      return `[${prefix} - PORTFÖYE ALINDI] ${cleanNotes}`.trim();
    case "reviewed":
      return `[${prefix} - İNCELENDİ] ${cleanNotes}`.trim();
    case "cancelled":
      return `[${prefix} - İPTAL] ${cleanNotes}`.trim();
    default:
      return cleanNotes;
  }
};

export const standardizeOwnerPhone = (phone: string) => {
  if (!phone) return phone;
  let cleaned = phone.trim();
  if (cleaned.startsWith("05") && cleaned.replace(/\s/g, "").length === 11) {
    const rawDigits = cleaned.replace(/\s/g, "");
    cleaned = `+90 ${rawDigits.substring(1, 4)} ${rawDigits.substring(4, 7)} ${rawDigits.substring(7)}`;
  } else if (cleaned.startsWith("5") && cleaned.replace(/\s/g, "").length === 10) {
    const rawDigits = cleaned.replace(/\s/g, "");
    cleaned = `+90 ${rawDigits.substring(0, 3)} ${rawDigits.substring(3, 6)} ${rawDigits.substring(6)}`;
  } else if (!cleaned.startsWith("+") && !cleaned.startsWith("00")) {
    const rawDigits = cleaned.replace(/\D/g, "");
    if (rawDigits.length === 10) {
      cleaned = `+90 ${rawDigits.substring(0, 3)} ${rawDigits.substring(3, 6)} ${rawDigits.substring(6)}`;
    } else if (rawDigits.length === 11 && rawDigits.startsWith("0")) {
      cleaned = `+90 ${rawDigits.substring(1, 4)} ${rawDigits.substring(4, 7)} ${rawDigits.substring(7)}`;
    }
  }
  return cleaned;
};

export const consolidateCrmContacts = (
  contacts: RealEstateContact[],
  properties: any[]
): RealEstateContact[] => {
  const result: RealEstateContact[] = [];
  const ownerByKey = new Map<string, RealEstateContact>();

  const findExistingOwner = (
    normName: string,
    normPhone: string
  ): RealEstateContact | undefined => {
    if (normName && ownerByKey.has(`name:${normName}`)) {
      return ownerByKey.get(`name:${normName}`);
    }
    if (normPhone.length >= 7 && ownerByKey.has(`phone:${normPhone}`)) {
      return ownerByKey.get(`phone:${normPhone}`);
    }
    return undefined;
  };

  const registerOwnerKeys = (ownerObj: RealEstateContact) => {
    const nName = normalizeTr(ownerObj.name || "").replace(/\s+/g, " ").trim();
    const nPhone = String(ownerObj.phone || "").replace(/\D/g, "").slice(-10);
    if (nName) ownerByKey.set(`name:${nName}`, ownerObj);
    if (nPhone.length >= 7) ownerByKey.set(`phone:${nPhone}`, ownerObj);
  };

  for (const rawContact of contacts || []) {
    if (!rawContact) continue;
    if (rawContact.type !== "owner") {
      result.push(rawContact);
      continue;
    }

    const normName = normalizeTr(rawContact.name || "").replace(/\s+/g, " ").trim();
    const normPhone = String(rawContact.phone || "").replace(/\D/g, "").slice(-10);
    const existing = findExistingOwner(normName, normPhone);

    if (!existing) {
      const clone: RealEstateContact = {
        ...rawContact,
        notes: cleanContactNotes(rawContact.notes, properties),
      };
      result.push(clone);
      registerOwnerKeys(clone);
    } else {
      if (!existing.phone && rawContact.phone) existing.phone = rawContact.phone;
      if (!existing.email && rawContact.email) existing.email = rawContact.email;
      if (!(existing as any).id_number && (rawContact as any).id_number) {
        (existing as any).id_number = (rawContact as any).id_number;
      }
      const cleanedIncoming = cleanContactNotes(rawContact.notes, properties);
      if (cleanedIncoming && !(existing.notes || "").includes(cleanedIncoming)) {
        existing.notes = existing.notes
          ? `${existing.notes} | ${cleanedIncoming}`
          : cleanedIncoming;
      }
      registerOwnerKeys(existing);
    }
  }

  for (const prop of properties || []) {
    if (!prop) continue;
    const pOwner = getPropertyOwnerDetails(prop);
    if (!pOwner.name) continue;
    const normName = normalizeTr(pOwner.name).replace(/\s+/g, " ").trim();
    const normPhone = (pOwner.phone || "").replace(/\D/g, "").slice(-10);
    const existing = findExistingOwner(normName, normPhone);

    if (!existing) {
      const syntheticOwner: RealEstateContact = {
        id: `prop_owner_${prop.id}`,
        name: pOwner.name,
        phone: pOwner.phone || "",
        email: pOwner.email || "",
        type: "owner",
        notes: "",
        created_at: prop.created_at || new Date().toISOString(),
      };
      (syntheticOwner as any).id_number = pOwner.idNumber || "";
      result.push(syntheticOwner);
      registerOwnerKeys(syntheticOwner);
    } else {
      if (!existing.phone && pOwner.phone) existing.phone = pOwner.phone;
      if (!existing.email && pOwner.email) existing.email = pOwner.email;
      if (!(existing as any).id_number && pOwner.idNumber) {
        (existing as any).id_number = pOwner.idNumber;
      }
      registerOwnerKeys(existing);
    }
  }

  return result;
};
