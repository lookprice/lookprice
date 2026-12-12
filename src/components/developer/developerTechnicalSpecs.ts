export type WebLangCode = "tr" | "en" | "ru";

export interface TechnicalSpecSection {
  code: string;
  key: string;
  title_tr: string;
  title_en: string;
  title_ru: string;
  items_tr: string[];
  items_en: string[];
  items_ru: string[];
}

export const STANDARD_PROJECT_TECHNICAL_SECTIONS: TechnicalSpecSection[] = [
  {
    code: "01",
    key: "structural_system",
    title_tr: "Taşıyıcı sistem",
    title_en: "Structural system",
    title_ru: "Несущая система",
    items_tr: [
      "Betonarme karkas sistem",
      "25 cm dış tuğla duvarlar",
      "Ses yalıtımlı iç tuğla duvarlar",
    ],
    items_en: [
      "Reinforced concrete frame structure",
      "25 cm exterior thermal brick walls",
      "Sound-insulated interior brick partitions",
    ],
    items_ru: [
      "Монолитно-железобетонный каркас",
      "Наружные кирпичные стены толщиной 25 см",
      "Внутренние стены со звукоизоляцией",
    ],
  },
  {
    code: "02",
    key: "facade_insulation",
    title_tr: "Cephe ve yalıtım",
    title_en: "Facade & insulation",
    title_ru: "Фасад и теплоизоляция",
    items_tr: [
      "Çatıda ısı ve su yalıtımı",
      "Silikon esaslı dış cephe boyası",
      "PVC doğramalı çift camlı alüminyum pencere ve balkon kapıları",
    ],
    items_en: [
      "Thermal and waterproofing roof insulation",
      "Silicone-based exterior facade paint",
      "Double-glazed aluminum & insulated PVC window and balcony doors",
    ],
    items_ru: [
      "Тепло- и гидроизоляция кровли",
      "Фасадная краска на силиконовой основе",
      "Окна и балконные двери с двойным стеклопакетом (ПВХ и алюминий)",
    ],
  },
  {
    code: "03",
    key: "interiors_finishes",
    title_tr: "İç mekân ve bitişler",
    title_en: "Interiors & finishes",
    title_ru: "Интерьер и отделка",
    items_tr: [
      "Doğal bej mermer merdiven basamakları",
      "İç duvarlarda alçı sıva üzerine üç kat mat plastik boya",
      "Küp tavan kenarlarında plastik boya",
      "Alüminyum ve cam merdiven/balkon korkulukları",
      "Renk seçeneğine sahip MDF veya profilli mutfak dolapları",
      "Paslanmaz çelik evye",
      "TSE belgeli birinci sınıf banyo seramikleri",
      "Çelik giriş kapısı",
      "Amerikan press iç kapılar",
    ],
    items_en: [
      "Natural beige marble staircase steps",
      "Three coats of matte interior paint over gypsum plaster walls",
      "Clean plaster cornice ceiling edge finishes",
      "Tempered glass and aluminum staircase/balcony railings",
      "Custom color-option MDF or profiled kitchen cabinetry",
      "Stainless steel kitchen sink",
      "First-class TSE-certified bathroom ceramics",
      "High-security steel entrance door",
      "American panel interior doors",
    ],
    items_ru: [
      "Ступени лестниц из натурального бежевого мрамора",
      "Трёхслойная матовая покраска по гипсовой штукатурке",
      "Декоративные потолочные плинтусы",
      "Перила лестниц и балконов из алюминия и закалённого стекла",
      "Кухонные шкафы из МДФ с выбором цветовой палитры",
      "Мойка из нержавеющей стали",
      "Первоклассная керамическая плитка в санузлах (сертификат TSE)",
      "Усиленная стальная входная дверь",
      "Межкомнатные двери American Press",
    ],
  },
  {
    code: "04",
    key: "building_systems",
    title_tr: "Bina sistemleri",
    title_en: "Building systems",
    title_ru: "Инженерные системы",
    items_tr: [
      "Tüm odalarda klima ve TV altyapısı",
      "Birinci sınıf TSE belgeli sıhhi tesisat ve elektrik malzemeleri",
      "Hidrofor sistemi",
      "Her konut için bir güneş paneli",
    ],
    items_en: [
      "Air conditioning and satellite/TV infrastructure in all rooms",
      "First-class TSE-certified plumbing and electrical installations",
      "Pressurized booster water pump system (hydrofor)",
      "Dedicated solar water heating panel for every residence",
    ],
    items_ru: [
      "Инфраструктура для кондиционеров и ТВ во всех комнатах",
      "Первоклассная сантехника и электрика (сертификат TSE)",
      "Насосная система поддержания давления воды (гидрофор)",
      "Индивидуальная солнечная панель для каждой квартиры",
    ],
  },
  {
    code: "05",
    key: "exterior_spaces",
    title_tr: "Dış alanlar",
    title_en: "Exterior spaces",
    title_ru: "Придомовая территория",
    items_tr: [
      "Teras ve balkonlarda seramik zemin",
      "Alüminyum ve cam korkuluklar",
      "Peyzaj",
      "Dış aydınlatma",
      "Havuz başı şezlongları",
    ],
    items_en: [
      "Non-slip ceramic flooring on terraces and balconies",
      "Architectural aluminum and glass balustrades",
      "Mediterranean landscaped gardens",
      "Exterior architectural pathway & facade lighting",
      "Poolside sun loungers & relaxation deck",
    ],
    items_ru: [
      "Керамическое покрытие на террасах и балконах",
      "Алюминиевые и стеклянные ограждения",
      "Средиземноморский ландшафтный дизайн",
      "Наружное архитектурное освещение",
      "Шезлонги у бассейна и зона отдыха",
    ],
  },
  {
    code: "06",
    key: "warranties",
    title_tr: "Garantiler",
    title_en: "Warranties",
    title_ru: "Гарантии",
    items_tr: [
      "5 yıl inşaat / işçilik garantisi",
      "Tamamlanmadan itibaren ana taşıyıcı sistem için 5 yıl garanti",
    ],
    items_en: [
      "5-year construction & workmanship warranty",
      "5-year structural frame warranty starting from project completion",
    ],
    items_ru: [
      "5 лет гарантии на строительство и отделочные работы",
      "5 лет гарантии на несущую конструкцию со дня сдачи комплекса",
    ],
  },
];

export function cloneDefaultTechnicalSections(): TechnicalSpecSection[] {
  return STANDARD_PROJECT_TECHNICAL_SECTIONS.map((sec) => ({
    ...sec,
    items_tr: [...sec.items_tr],
    items_en: [...sec.items_en],
    items_ru: [...sec.items_ru],
  }));
}

export function resolveTechnicalSectionsForProject(project: any): TechnicalSpecSection[] {
  const raw = project?.technical_specs_sections;
  if (Array.isArray(raw) && raw.length > 0) {
    return raw.map((sec: any, idx: number) => {
      const std = STANDARD_PROJECT_TECHNICAL_SECTIONS[idx] || STANDARD_PROJECT_TECHNICAL_SECTIONS[0];
      const itemsTr = Array.isArray(sec?.items_tr) && sec.items_tr.length > 0
        ? sec.items_tr
        : Array.isArray(sec?.items) && sec.items.length > 0
        ? sec.items
        : std.items_tr;
      const itemsEn = Array.isArray(sec?.items_en) && sec.items_en.length > 0
        ? sec.items_en
        : std.items_en;
      const itemsRu = Array.isArray(sec?.items_ru) && sec.items_ru.length > 0
        ? sec.items_ru
        : std.items_ru;
      return {
        code: String(sec?.code || String(idx + 1).padStart(2, "0")),
        key: String(sec?.key || std.key),
        title_tr: String(sec?.title_tr || sec?.title || std.title_tr),
        title_en: String(sec?.title_en || std.title_en),
        title_ru: String(sec?.title_ru || std.title_ru),
        items_tr: itemsTr.map((s: any) => String(s || "").trim()).filter(Boolean),
        items_en: itemsEn.map((s: any) => String(s || "").trim()).filter(Boolean),
        items_ru: itemsRu.map((s: any) => String(s || "").trim()).filter(Boolean),
      };
    });
  }
  return cloneDefaultTechnicalSections();
}
