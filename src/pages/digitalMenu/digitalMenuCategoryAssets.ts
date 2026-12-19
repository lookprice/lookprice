import catMezeler from "../../assets/images/cat_mezeler_1797693935278.jpg";
import catDenizUrunleri from "../../assets/images/cat_deniz_urunleri_1797693935007.jpg";
import catKebaplar from "../../assets/images/cat_kebaplar_1797693936410.jpg";
import catYemekler from "../../assets/images/cat_yemekler_1797693935215.jpg";
import catSalatalar from "../../assets/images/cat_salatalar_1797693937068.jpg";
import catIcecekler from "../../assets/images/cat_icecekler_1797693938522.jpg";
import { DigitalMenuLang, getProductImage } from "./digitalMenuHelpers";

const isValidMediaUrl = (val: unknown): val is string =>
  typeof val === "string" &&
  val.trim() !== "" &&
  !val.includes("undefined") &&
  !val.includes("null");

export interface OperatorCategoryMeta {
  name: string;
  description?: string;
  image_url?: string;
  is_visible?: boolean;
}

export function getOperatorCategoryMetaMap(store: any): Map<string, OperatorCategoryMeta> {
  const map = new Map<string, OperatorCategoryMeta>();
  const raw = store?.branding?.operator_categories || store?.operator_categories;
  if (Array.isArray(raw)) {
    raw.forEach((item: any) => {
      if (item && typeof item === "object" && item.name) {
        const key = String(item.name).trim().toLocaleLowerCase("tr-TR");
        if (key) {
          map.set(key, {
            name: String(item.name).trim(),
            description: typeof item.description === "string" ? item.description.trim() : "",
            image_url: typeof item.image_url === "string" ? item.image_url.trim() : "",
            is_visible: item.is_visible !== false,
          });
        }
      }
    });
  }
  return map;
}

export function matchDefaultCategoryImage(categoryName: string): string {
  const norm = String(categoryName || "")
    .trim()
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  if (
    /meze|baslangic|starter|appetiz|tapas|ara sicak|ordovr|tursu|humus|cacik|dip|atistirmalik/.test(
      norm
    )
  ) {
    return catMezeler;
  }
  if (/deniz|balik|fish|seafood|karides|kalamar|ahtapot|midye|somon|levrek|cupra|sea/.test(norm)) {
    return catDenizUrunleri;
  }
  if (/kebap|kebab|izgara|grill|mangal|ocakbasi|bbq|kofte|sis|pirzola|steak|et/.test(norm)) {
    return catKebaplar;
  }
  if (/salata|salad|yesillik|bowl|diyet|saglikli|healthy|mezze salad/.test(norm)) {
    return catSalatalar;
  }
  if (
    /icecek|drink|beverage|bar|kokteyl|cocktail|kahve|coffee|cay|tea|mesrubat|alkol|sarap|wine|bira|beer|su|water|smoothie|juice|soft/.test(
      norm
    )
  ) {
    return catIcecekler;
  }
  if (
    /yemek|ana yemek|main|makarna|pasta|pizza|burger|pide|lahmacun|tavuk|chicken|ev yemek|corba|soup|guvec|tencere|sulu/.test(
      norm
    )
  ) {
    return catYemekler;
  }
  return "";
}

/**
 * Resolves the highest-priority banner image for a digital menu category card:
 * 1) Explicit operator_categories[].image_url
 * 2) Built-in high-craft generated banner matching category keywords
 * 3) First valid product image in that category
 * 4) Empty string (UI renders styled theme fallback / store logo)
 */
export function resolveCategoryBannerImage(
  categoryName: string,
  opMeta: OperatorCategoryMeta | undefined,
  categoryProducts: any[]
): string {
  if (opMeta?.image_url && isValidMediaUrl(opMeta.image_url)) {
    return opMeta.image_url.trim();
  }

  const matchedDefault = matchDefaultCategoryImage(categoryName);
  if (matchedDefault) {
    return matchedDefault;
  }

  const firstProdWithImg = categoryProducts.find((p) => Boolean(getProductImage(p)));
  if (firstProdWithImg) {
    return getProductImage(firstProdWithImg);
  }

  return "";
}

export function getCategorySubtitle(
  categoryName: string,
  opDescription: string | undefined,
  lang: DigitalMenuLang
): string {
  if (opDescription && opDescription.trim()) {
    return opDescription.trim();
  }

  const norm = String(categoryName || "")
    .trim()
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  const pick = (tr: string, en: string, el: string) =>
    lang === "en" ? en : lang === "el" ? el : tr;

  if (/meze|baslangic|starter|appetiz|ara sicak|ordovr|tursu/.test(norm)) {
    return pick(
      "Sofrayı paylaşmak için taze soğuk ve sıcak başlangıçlar",
      "Fresh cold and hot starters crafted for sharing",
      "Φρέσκα κρύα και ζεστά ορεκτικά για μοίρασμα"
    );
  }
  if (/deniz|balik|fish|seafood|karides|kalamar/.test(norm)) {
    return pick(
      "Günlük taze deniz ürünleri ve Akdeniz lezzetleri",
      "Daily fresh seafood and Mediterranean specialties",
      "Καθημερινά φρέσκα θαλασσινά και μεσογειακές γεύσεις"
    );
  }
  if (/kebap|kebab|izgara|grill|mangal|ocakbasi|bbq|kofte|sis|pirzola|steak/.test(norm)) {
    return pick(
      "Köz ateşinde ustalıkla pişirilmiş seçkin ızgaralar",
      "Charcoal-grilled classics prepared to perfection",
      "Εκλεκτά ψητά στα κάρβουνα"
    );
  }
  if (/salata|salad|bowl/.test(norm)) {
    return pick(
      "Mevsim yeşillikleri ve zeytinyağlı hafif seçenekler",
      "Seasonal greens and crisp olive-oil dressings",
      "Εποχικές σαλάτες με παρθένο ελαιόλαδο"
    );
  }
  if (/icecek|drink|beverage|bar|kokteyl|cocktail|kahve|cay|mesrubat|alkol|sarap|bira/.test(norm)) {
    return pick(
      "Ferahlatan soğuk içecekler, kokteyller ve sıcak kahveler",
      "Refreshing cold drinks, cocktails and warm brews",
      "Δροσιστικά ποτά, κοκτέιλ και ζεστοί καφέδες"
    );
  }
  if (/tatli|dessert|meyve|fruit|pasta|baklava|dondurma/.test(norm)) {
    return pick(
      "Yemeğinizi tatlandıran özenli sunumlar ve mevsim meyveleri",
      "Delicate sweets and fresh seasonal fruits",
      "Εκλεκτά επιδόρπια και φρέσκα φρούτα εποχής"
    );
  }
  if (/cocuk|kid|junior/.test(norm)) {
    return pick(
      "Küçük misafirlerimiz için sevilen özel tabaklar",
      "Kid-friendly favorites made fresh",
      "Αγαπημένες επιλογές για τους μικρούς μας φίλους"
    );
  }
  if (/yemek|ana yemek|main|makarna|pizza|burger|pide|tavuk|corba/.test(norm)) {
    return pick(
      "Şefimizin özenle hazırladığı doyurucu ana yemekler",
      "Hearty signature mains crafted by our chef",
      "Χορταστικά κυρίως πιάτα από τον σεφ μας"
    );
  }

  return pick(
    "Özenle seçilmiş taze lezzetler",
    "Carefully curated fresh selections",
    "Επιλεγμένες φρέσκες γεύσεις"
  );
}
