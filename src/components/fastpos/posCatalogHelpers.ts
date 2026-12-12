import { matchesSearch, normalizeSearch } from "../../lib/searchUtils";

export const computeOrderedCategories = (
  allProducts: any[],
  backendCategories: { category: string; sub_categories: string[] }[]
): string[] => {
  const catsInProducts = new Set<string>();
  allProducts.forEach((p) => {
    if (p.category && p.category.trim()) catsInProducts.add(p.category.trim());
    if (p.category_2 && p.category_2.trim()) catsInProducts.add(p.category_2.trim());
  });
  if (backendCategories.length > 0) {
    const ordered: string[] = [];
    const added = new Set<string>();
    backendCategories.forEach((bc) => {
      if (bc.category && catsInProducts.has(bc.category) && !added.has(bc.category)) {
        added.add(bc.category);
        ordered.push(bc.category);
      }
    });
    catsInProducts.forEach((c) => {
      if (!added.has(c)) {
        added.add(c);
        ordered.push(c);
      }
    });
    if (ordered.length > 0) return ordered;
  }
  return Array.from(catsInProducts);
};

export const computeOrderedSubCategories = (
  selectedCategory: string,
  allProducts: any[],
  backendCategories: { category: string; sub_categories: string[] }[]
): string[] => {
  if (selectedCategory === "all") return [];
  const subsInProducts = new Set<string>();
  allProducts.forEach((p) => {
    if (p.category === selectedCategory || p.category_2 === selectedCategory) {
      if (p.category === selectedCategory && p.sub_category && p.sub_category.trim()) {
        subsInProducts.add(p.sub_category.trim());
      }
      if (p.category_2 === selectedCategory && p.sub_category_2 && p.sub_category_2.trim()) {
        subsInProducts.add(p.sub_category_2.trim());
      }
    }
  });
  if (backendCategories.length > 0) {
    const match = backendCategories.find((bc) => bc.category === selectedCategory);
    if (match && Array.isArray(match.sub_categories)) {
      const ordered: string[] = [];
      const added = new Set<string>();
      match.sub_categories.forEach((s) => {
        if (s && subsInProducts.has(s) && !added.has(s)) {
          added.add(s);
          ordered.push(s);
        }
      });
      subsInProducts.forEach((s) => {
        if (!added.has(s)) {
          added.add(s);
          ordered.push(s);
        }
      });
      if (ordered.length > 0) return ordered;
    }
  }
  return Array.from(subsInProducts);
};

export const filterPosProducts = ({
  allProducts,
  searchResults,
  searchTerm,
  selectedCategory,
  selectedSubCategory,
}: {
  allProducts: any[];
  searchResults: any[];
  searchTerm: string;
  selectedCategory: string;
  selectedSubCategory: string;
}): any[] => {
  const trimmed = searchTerm.trim();

  if (trimmed.length > 0) {
    const mergedMap = new Map<any, any>();
    allProducts.forEach((p: any) => {
      if (p?.id !== undefined) mergedMap.set(p.id, p);
    });
    searchResults.forEach((p: any) => {
      if (p?.id !== undefined) mergedMap.set(p.id, p);
    });
    const sourceList =
      mergedMap.size > 0
        ? Array.from(mergedMap.values())
        : allProducts.length > 0
        ? allProducts
        : searchResults;
    let list = sourceList.filter((p) => {
      const basicMatch = matchesSearch(p, trimmed, [
        "name",
        "barcode",
        "sku",
        "product_code",
        "category",
        "sub_category",
        "category_2",
        "sub_category_2",
        "description",
        "brand",
        "author",
        "sector_data.author",
        "sector_data.writer",
        "sector_data.translator",
        "sector_data.publisher",
      ]);
      if (basicMatch) return true;

      if (Array.isArray(p.variants)) {
        const normTerm = normalizeSearch(trimmed);
        const varMatch = p.variants.some(
          (v: any) =>
            normalizeSearch(v.name || "").includes(normTerm) ||
            normalizeSearch(v.barcode || "").includes(normTerm)
        );
        if (varMatch) return true;
      }

      if (Array.isArray(p.labels)) {
        const normTerm = normalizeSearch(trimmed);
        const labelMatch = p.labels.some((lbl: any) => normalizeSearch(String(lbl)).includes(normTerm));
        if (labelMatch) return true;
      }

      return false;
    });

    if (list.length === 0 && searchResults.length > 0) {
      list = searchResults;
    }

    return list;
  }

  let list =
    selectedCategory !== "all" || searchTerm.trim().length > 0
      ? searchResults
      : allProducts.length > 0
      ? allProducts
      : searchResults;
  if (selectedCategory !== "all") {
    list = list.filter((p) => p.category === selectedCategory || p.category_2 === selectedCategory);
    if (selectedSubCategory !== "all") {
      list = list.filter(
        (p) =>
          (p.category === selectedCategory && p.sub_category === selectedSubCategory) ||
          (p.category_2 === selectedCategory && p.sub_category_2 === selectedSubCategory)
      );
    }
  }
  return list;
};
