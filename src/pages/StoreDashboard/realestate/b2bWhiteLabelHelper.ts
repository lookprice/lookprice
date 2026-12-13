export interface B2BMediaItem {
  id?: string;
  title?: string;
  label?: string;
  url: string;
  category?: string;
  type?: string;
  unit_id?: number | string | null;
  unit_number?: string | null;
  unit_type?: string | null;
  scope?: string | null;
}

export interface B2BProject {
  id: number;
  project_code: string;
  name: string;
  region: string;
  sub_region?: string;
  concept_tagline?: string;
  status?: string;
  completion_date?: string;
  construction_progress?: number;
  total_units?: number;
  available_units?: number;
  optioned_units?: number;
  sold_units?: number;
  starting_price?: number;
  currency?: string;
  default_commission_rate?: number;
  cover_image?: string;
  architectural_specs?: string[];
  lifestyle_facilities?: Record<string, any>;
  payment_plan?: Record<string, any>;
  investment_metrics?: Record<string, any>;
  media_vault?: B2BMediaItem[];
  technical_specs_sections?: any[];
}

export interface B2BUnit {
  id: number;
  project_id: number;
  project_name: string;
  project_code: string;
  block_name: string;
  floor_level: string;
  unit_number: string;
  unit_type: string;
  gross_sqm: number;
  net_sqm: number;
  terrace_sqm: number;
  pool_access?: string;
  view_direction?: string;
  facade_orientation?: string;
  position_tag?: string;
  price: number;
  currency: string;
  status: string;
  floor_plan_url?: string;
  updated_at?: string;
}

export interface B2BContractMeta {
  id: number;
  agency_code: string;
  contract_number: string;
  contract_status: string;
  contract_language_pair: string;
  contract_valid_until: string;
  commission_rate: number;
  bonus_commission_rate: number;
  tier: string;
  access_enabled: boolean;
  signed_at?: string;
  permissions?: Record<string, boolean>;
}

export interface ContractedDeveloper {
  store_id: number;
  slug: string;
  company_name: string;
  headquarters: string;
  license_grade?: string;
  contact_director?: string;
  phone?: string;
  email?: string;
  logo_url?: string;
  accent_color?: string;
  default_commission_rate: number;
  bonus_commission_rate: number;
  lead_protection_days: number;
  option_hold_hours: number;
  contract: B2BContractMeta | null;
  stats: {
    projects_count: number;
    total_units: number;
    available_units: number;
  };
  projects: B2BProject[];
  units: B2BUnit[];
}

export interface CategorizedWhiteLabelPhoto {
  url: string;
  label: string;
  sourceTag: 'Üniteye Özel' | 'Daire Tipi' | 'Site Ortak Alan' | 'Kat Planı';
}

const KNOWN_DEVELOPER_BRANDS = [
  'Atoll Development',
  'Atoll Construction',
  'Atoll Rain',
  'Atoll Park',
  'Atoll',
  'Cyprus Constructions',
  'Cyprus Construction',
  'Döveç Construction Group',
  'Döveç Group',
  'Döveç',
  'Noyanlar Group Construction',
  'Noyanlar Group',
  'Noyanlar',
  'Maldives Homes',
  'Mykonos Homes',
  'Hawaii Homes',
  'Bahamas Homes',
  'Aloha Beach Resort',
  'Phuket Health & Wellness',
  'Sun Valley',
  'Ilgaz Village',
  'Mountain Hill',
  'Plan B Residences',
  'Skyline Residences',
  'ProjectLP',
  'ProjeLP',
  'LookPrice'
];

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function extractForbiddenBrandTerms(
  developer?: Pick<ContractedDeveloper, 'company_name' | 'slug'> | null,
  project?: Pick<B2BProject, 'name' | 'project_code'> | null
): string[] {
  const rawTerms = new Set<string>(KNOWN_DEVELOPER_BRANDS);

  if (developer?.company_name) {
    const clean = developer.company_name.trim();
    if (clean.length >= 3) rawTerms.add(clean);
    const firstWord = clean.split(/\s+/)[0];
    if (firstWord && firstWord.length >= 4 && !/^(cyprus|kıbrıs|kuzey|north|group|inşaat|yapı)$/i.test(firstWord)) {
      rawTerms.add(firstWord);
    }
  }

  if (project?.name) {
    const cleanProj = project.name.trim();
    if (cleanProj.length >= 3) rawTerms.add(cleanProj);
  }

  if (project?.project_code) {
    const code = project.project_code.trim();
    if (code.length >= 3) rawTerms.add(code);
  }

  return Array.from(rawTerms)
    .filter((t) => t.trim().length >= 3)
    .sort((a, b) => b.length - a.length);
}

export function stripDeveloperBrandText(text: string, forbiddenTerms: string[]): string {
  if (!text) return '';
  let result = String(text);

  for (const term of forbiddenTerms) {
    if (!term || term.length < 3) continue;
    const pattern = new RegExp(`\\b${escapeRegExp(term)}\\b`, 'gi');
    result = result.replace(pattern, '');
  }

  // Clean up punctuation artifacts left after stripping brand words
  result = result
    .replace(/\s*[-–—|·]\s*[-–—|·]\s*/g, ' · ')
    .replace(/^\s*[-–—|·,:]+\s*/g, '')
    .replace(/\s*[-–—|·,:]+\s*$/g, '')
    .replace(/\(\s*\)/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return result;
}

export function detectBrandLeaks(texts: string[], forbiddenTerms: string[]): string[] {
  const combined = texts.filter(Boolean).join(' ');
  if (!combined) return [];
  const found: string[] = [];
  for (const term of forbiddenTerms) {
    if (!term || term.length < 3) continue;
    const pattern = new RegExp(`\\b${escapeRegExp(term)}\\b`, 'i');
    if (pattern.test(combined)) {
      // Avoid redundant sub-matches if a longer parent term is already matched
      if (!found.some((existing) => existing.toLowerCase().includes(term.toLowerCase()))) {
        found.push(term);
      }
    }
  }
  return found;
}

export function isCleanDisplayImageUrl(url?: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (/youtube\.com|youtu\.be|vimeo\.com|\.pdf($|\?)|\.mp4($|\?)|\.mov($|\?)/i.test(trimmed)) return false;
  if (/logo|watermark|favicon/i.test(trimmed)) return false;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function collectUnitWhiteLabelMedia(
  project: B2BProject,
  unit: B2BUnit,
  forbiddenTerms: string[]
): CategorizedWhiteLabelPhoto[] {
  const seen = new Set<string>();
  const unitSpecific: CategorizedWhiteLabelPhoto[] = [];
  const unitTypePhotos: CategorizedWhiteLabelPhoto[] = [];
  const floorPlans: CategorizedWhiteLabelPhoto[] = [];
  const commonArea: CategorizedWhiteLabelPhoto[] = [];

  const vault = Array.isArray(project.media_vault) ? project.media_vault : [];
  const normUnitNo = String(unit.unit_number || '').trim().toLowerCase();
  const normUnitType = String(unit.unit_type || '').trim().toLowerCase();

  const pushUnique = (target: CategorizedWhiteLabelPhoto[], url: string, rawLabel: string, sourceTag: CategorizedWhiteLabelPhoto['sourceTag']) => {
    if (!isCleanDisplayImageUrl(url)) return;
    if (seen.has(url)) return;
    seen.add(url);
    const cleanLabel = stripDeveloperBrandText(rawLabel, forbiddenTerms) || sourceTag;
    target.push({ url, label: cleanLabel, sourceTag });
  };

  // 1. Unit's own floor plan if image
  if (unit.floor_plan_url && isCleanDisplayImageUrl(unit.floor_plan_url)) {
    pushUnique(floorPlans, unit.floor_plan_url, `${unit.unit_type} Kat Planı`, 'Kat Planı');
  }

  for (const item of vault) {
    if (!item || !isCleanDisplayImageUrl(item.url)) continue;
    const cat = String(item.category || item.type || '').toLowerCase();
    const scope = String(item.scope || '').toLowerCase();
    const itemUnitType = String(item.unit_type || '').trim().toLowerCase();
    const itemUnitNo = String(item.unit_number || '').trim().toLowerCase();
    const rawLabel = String(item.title || item.label || '').trim();

    if (cat.includes('brochure') || cat.includes('pdf') || cat.includes('video') || cat.includes('sketch')) {
      continue;
    }

    // Specific to this door number
    if (
      (item.unit_id && Number(item.unit_id) === Number(unit.id)) ||
      (itemUnitNo && normUnitNo && itemUnitNo === normUnitNo)
    ) {
      pushUnique(unitSpecific, item.url, rawLabel || 'Ünite İçi & Manzara', 'Üniteye Özel');
      continue;
    }

    // Specific to this unit type (e.g. "1+1 Bahçe Katı")
    if (
      itemUnitType &&
      itemUnitType !== '__common_area__' &&
      normUnitType &&
      (itemUnitType === normUnitType || normUnitType.includes(itemUnitType) || itemUnitType.includes(normUnitType))
    ) {
      if (cat.includes('floor') || cat.includes('plan')) {
        pushUnique(floorPlans, item.url, rawLabel || `${unit.unit_type} Kat Planı`, 'Kat Planı');
      } else {
        pushUnique(unitTypePhotos, item.url, rawLabel || `${unit.unit_type} İç Mekan`, 'Daire Tipi');
      }
      continue;
    }

    // Common area / site lifestyle photos (pool, beach, exterior, landscape)
    if (
      itemUnitType === '__common_area__' ||
      scope === 'common_area' ||
      !itemUnitType ||
      cat.includes('render') ||
      cat.includes('exterior') ||
      cat.includes('common') ||
      cat.includes('facility') ||
      cat.includes('photo')
    ) {
      pushUnique(commonArea, item.url, rawLabel || 'Site Ortak Alan & Peyzaj', 'Site Ortak Alan');
    }
  }

  // Fallback to project cover image as site exterior photo
  if (project.cover_image && isCleanDisplayImageUrl(project.cover_image)) {
    pushUnique(commonArea, project.cover_image, 'Site Dış Mimari Görünüm', 'Site Ortak Alan');
  }

  return [...unitSpecific, ...unitTypePhotos, ...commonArea, ...floorPlans].slice(0, 14);
}

export function inferPropertyTypeAndRooms(unitType: string): {
  propertyType: string;
  subtype: string;
  roomCount: string;
  cleanTypeLabel: string;
} {
  const lower = String(unitType || '').toLowerCase();
  let propertyType = 'Daire';
  let subtype = 'Rezidans Dairesi';

  if (lower.includes('villa') || lower.includes('müstakil')) {
    propertyType = 'Villa';
    subtype = 'Lüks Villa';
  } else if (lower.includes('penthouse') || lower.includes('çatı')) {
    propertyType = 'Daire';
    subtype = 'Penthouse';
  } else if (lower.includes('loft')) {
    propertyType = 'Daire';
    subtype = 'Loft Daire';
  } else if (lower.includes('bungalov') || lower.includes('bungalow')) {
    propertyType = 'Villa';
    subtype = 'Bungalov';
  } else if (lower.includes('bahçe') || lower.includes('garden')) {
    propertyType = 'Daire';
    subtype = 'Bahçe Katı Daire';
  } else if (lower.includes('stüdyo') || lower.includes('studio')) {
    propertyType = 'Daire';
    subtype = 'Stüdyo Daire';
  }

  const roomMatch = lower.match(/(\d+\s*\+\s*\d+)/);
  let roomCount = '1+1';
  if (roomMatch) {
    roomCount = roomMatch[1].replace(/\s+/g, '');
  } else if (lower.includes('stüdyo') || lower.includes('studio')) {
    roomCount = 'Stüdyo';
  } else if (propertyType === 'Villa') {
    roomCount = '3+1';
  }

  const cleanTypeLabel = unitType?.trim() || `${roomCount} ${subtype}`;
  return { propertyType, subtype, roomCount, cleanTypeLabel };
}

export function generateAgencyReferenceCode(region: string, unitId: number): string {
  const regionMap: Record<string, string> = {
    girne: 'GRN',
    iskele: 'ISK',
    lefkoşa: 'LFK',
    lefkosa: 'LFK',
    gazimağusa: 'GZM',
    gazimagusa: 'GZM',
    güzelyurt: 'GZL',
    lefke: 'LFK'
  };
  const key = String(region || 'girne').toLowerCase().trim();
  const prefix = regionMap[key] || 'KKT';
  const suffix = String(1000 + ((Number(unitId) * 137) % 8999));
  return `REF-${prefix}-${suffix}`;
}

export function normalizeKKTCRegion(region?: string): string {
  const r = String(region || '').toLowerCase();
  if (r.includes('iskele') || r.includes('long beach') || r.includes('boğaz') || r.includes('bafra')) return 'İskele';
  if (r.includes('mağusa') || r.includes('magusa') || r.includes('famagusta')) return 'Gazimağusa';
  if (r.includes('lefkoşa') || r.includes('lefkosa') || r.includes('nicosia')) return 'Lefkoşa';
  if (r.includes('lefke') || r.includes('gaziveren')) return 'Lefke';
  if (r.includes('güzelyurt') || r.includes('guzelyurt')) return 'Güzelyurt';
  return 'Girne';
}

export function buildWhiteLabelPropertyPayload(params: {
  developer: ContractedDeveloper;
  project: B2BProject;
  unit: B2BUnit;
  agencyName: string;
  selectedImages?: string[];
  overrides?: {
    title?: string;
    description?: string;
    price?: number;
    currency?: string;
    reference_no?: string;
    kktc_region?: string;
    kktc_sub_region?: string;
    room_count?: string;
    type?: string;
    square_meters?: number;
    sqm_gross?: number;
    status?: string;
  };
}) {
  const { developer, project, unit, agencyName, selectedImages, overrides } = params;
  const forbiddenTerms = extractForbiddenBrandTerms(developer, project);

  const safeAgencyName = /lookprice/i.test(agencyName || '')
    ? 'Seçkin Emlak'
    : (agencyName || 'Seçkin Emlak').trim();

  const kktcRegion = overrides?.kktc_region || normalizeKKTCRegion(project.region);
  const rawSubRegion = stripDeveloperBrandText(project.sub_region || '', forbiddenTerms);
  const kktcSubRegion = overrides?.kktc_sub_region ?? (rawSubRegion || `${kktcRegion} Sahil Aksı`);
  const { propertyType, subtype, roomCount, cleanTypeLabel } = inferPropertyTypeAndRooms(unit.unit_type);

  const cleanView = stripDeveloperBrandText(unit.view_direction || 'Deniz & Doğa Manzaralı', forbiddenTerms);
  const cleanTagline = stripDeveloperBrandText(project.concept_tagline || '', forbiddenTerms);
  const netSqm = Number(overrides?.square_meters ?? (unit.net_sqm || unit.gross_sqm || 65));
  const grossSqm = Number(overrides?.sqm_gross ?? (unit.gross_sqm || unit.net_sqm || 75));
  const terraceSqm = Number(unit.terrace_sqm || 0);

  // Build 100% developer-brand-free public title
  const locationHeadline = kktcSubRegion && !kktcSubRegion.toLowerCase().includes(kktcRegion.toLowerCase())
    ? `${kktcRegion} ${kktcSubRegion}`
    : kktcRegion;

  const autoTitleRaw = `${locationHeadline} · ${cleanTypeLabel}${cleanView ? ` · ${cleanView}` : ''} (${grossSqm} m²)`;
  const autoTitle = stripDeveloperBrandText(autoTitleRaw, forbiddenTerms);

  // Payment plan summary (brand-free)
  const pp = project.payment_plan || {};
  const paymentLines: string[] = [];
  if (pp.down_payment || pp.downPayment) {
    paymentLines.push(`• Peşinat: ${stripDeveloperBrandText(String(pp.down_payment || pp.downPayment), forbiddenTerms)}`);
  }
  if (pp.installments || pp.installment_plan || pp.installmentPlan) {
    paymentLines.push(`• Taksit Planı: ${stripDeveloperBrandText(String(pp.installments || pp.installment_plan || pp.installmentPlan), forbiddenTerms)}`);
  }
  if (pp.handover || pp.delivery) {
    paymentLines.push(`• Teslim Ödemesi: ${stripDeveloperBrandText(String(pp.handover || pp.delivery), forbiddenTerms)}`);
  }
  if (paymentLines.length === 0) {
    paymentLines.push('• Esnek %35 peşinat ve teslimata kadar %0 faizsiz ödeme planı seçenekleri mevcuttur.');
  }

  // Facilities summary (brand-free)
  const facilitiesRaw = project.lifestyle_facilities || {};
  const facilityItems: string[] = [];
  if (Array.isArray(facilitiesRaw.amenities)) {
    facilityItems.push(...facilitiesRaw.amenities.map((x: any) => stripDeveloperBrandText(String(x), forbiddenTerms)));
  } else {
    Object.values(facilitiesRaw).forEach((val: any) => {
      if (Array.isArray(val)) {
        val.forEach((v) => facilityItems.push(stripDeveloperBrandText(String(v), forbiddenTerms)));
      } else if (typeof val === 'string' && val.trim()) {
        facilityItems.push(stripDeveloperBrandText(val, forbiddenTerms));
      }
    });
  }
  const cleanFacilities = Array.from(new Set(facilityItems.filter((f) => f && f.length > 2))).slice(0, 8);

  const deliveryInfo = stripDeveloperBrandText(project.completion_date || 'Esnek Teslimat', forbiddenTerms);
  const defaultDescriptionParts = [
    `${locationHeadline} bölgesinde, yüksek kira getirisi ve yaşam kalitesi sunan seçkin site içerisinde ${cleanTypeLabel} portföyümüz satışa sunulmuştur.`,
    cleanTagline ? cleanTagline : '',
    '',
    'Öne Çıkan Mülk Özellikleri:',
    `• Oda / Plan: ${overrides?.room_count || roomCount} (${subtype})`,
    `• Alan: ${grossSqm} m² Brüt / ${netSqm} m² Net${terraceSqm > 0 ? ` + ${terraceSqm} m² Teras` : ''}`,
    `• Kat & Cephe: ${unit.floor_level || 'Zemin / Ara Kat'}${unit.facade_orientation ? ` · ${stripDeveloperBrandText(unit.facade_orientation, forbiddenTerms)}` : ''}`,
    `• Manzara & Havuz: ${cleanView || 'Deniz & Doğa'}${unit.pool_access ? ` · ${stripDeveloperBrandText(unit.pool_access, forbiddenTerms)}` : ''}`,
    `• Teslimat Durumu: ${deliveryInfo}`,
    '',
    'Ödeme & Yatırım Avantajları:',
    ...paymentLines,
    cleanFacilities.length > 0 ? '' : '',
    cleanFacilities.length > 0 ? `Site İçi Sosyal Olanaklar: ${cleanFacilities.join(', ')}.` : '',
    '',
    `Detaylı sunum, güncel müsaitlik ve yerinde/online gösterim randevusu için ${safeAgencyName} portföy danışmanlarımızla iletişime geçebilirsiniz.`
  ];

  const autoDescription = stripDeveloperBrandText(
    defaultDescriptionParts.filter((line, idx, arr) => !(line === '' && arr[idx - 1] === '')).join('\n'),
    forbiddenTerms
  );

  const autoMedia = collectUnitWhiteLabelMedia(project, unit, forbiddenTerms);
  const finalImages = (selectedImages && selectedImages.length > 0
    ? selectedImages
    : autoMedia.map((m) => m.url)
  ).filter((u) => isCleanDisplayImageUrl(u));

  const referenceNo = overrides?.reference_no?.trim() || generateAgencyReferenceCode(kktcRegion, unit.id);
  const finalTitle = stripDeveloperBrandText(overrides?.title || autoTitle, forbiddenTerms) || autoTitle;
  const finalDescription = stripDeveloperBrandText(overrides?.description || autoDescription, forbiddenTerms) || autoDescription;

  const commissionRate = Number(developer.contract?.commission_rate ?? developer.default_commission_rate ?? 8);
  const bonusRate = Number(developer.contract?.bonus_commission_rate ?? developer.bonus_commission_rate ?? 2);

  return {
    title: finalTitle,
    description: finalDescription,
    price: Number(overrides?.price ?? unit.price ?? project.starting_price ?? 0),
    currency: overrides?.currency || unit.currency || project.currency || 'GBP',
    location: `${kktcRegion}, ${kktcSubRegion}`,
    address: `${kktcSubRegion}, ${kktcRegion}, KKTC`,
    type: overrides?.type || propertyType,
    subtype,
    room_count: overrides?.room_count || roomCount,
    square_meters: netSqm,
    sqm_gross: grossSqm,
    floor: unit.floor_level || '1',
    facade: stripDeveloperBrandText(unit.facade_orientation || 'Kuzey Deniz Cephesi', forbiddenTerms),
    building_age: project.construction_progress && project.construction_progress >= 95 ? '0 (Sıfır)' : 'Yapım Aşamasında',
    heating: 'VRF / Merkezi Klima Altyapısı',
    furnished: false,
    in_gated_community: true,
    country: 'KKTC',
    kktc_region: kktcRegion,
    kktc_sub_region: kktcSubRegion,
    kktc_title_type: 'Eşdeğer Koçan',
    kdv_status: '%5 KDV Hariç',
    trafo_bedeli: 'Alıcıya Ait',
    cati_terasi: terraceSqm > 0 || /penthouse|çatı|roof/i.test(unit.unit_type || ''),
    images: finalImages,
    status: overrides?.status && overrides.status !== 'available' ? overrides.status : 'active',
    listing_intent: 'sale',
    reference_no: referenceNo,
    sharing_scope: 'shared_pool',
    // INTERNAL AGENCY METADATA ONLY — NEVER RENDERED ON PUBLIC WEBSITE
    sector_data: {
      white_label_verified: true,
      terrace_sqm: terraceSqm,
      delivery_date: deliveryInfo,
      b2b_source: {
        developer_store_id: developer.store_id,
        developer_slug: developer.slug,
        developer_name: developer.company_name,
        contract_id: developer.contract?.id || null,
        contract_number: developer.contract?.contract_number || '',
        commission_rate: commissionRate,
        bonus_commission_rate: bonusRate,
        project_id: project.id,
        project_code: project.project_code,
        project_name: project.name,
        unit_id: unit.id,
        unit_number: unit.unit_number,
        block_name: unit.block_name,
        floor_level: unit.floor_level,
        unit_type: unit.unit_type,
        imported_at: new Date().toISOString()
      }
    }
  };
}
