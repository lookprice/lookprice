import { MarketplaceCategory, normalizeCategoryText } from "./types";
import { COMMON_MARKETPLACE_ATTRIBUTES, getAttributesForCategory } from "./attributes";

// Extracts root stem for Turkish suffix variations & consonant softening in category search
export function getCategorySearchStem(token: string): string {
  if (!token) return "";
  let stem = token.toLowerCase();
  const suffixes = [
    "cilik", "culuk", "lari", "leri", "lik", "luk", "lar", "ler",
    "sasi", "sida", "sinde", "sini", "sunu", "si", "su", "ci", "cu",
    "gi", "gu", "i", "u", "a", "e"
  ];
  for (const suf of suffixes) {
    if (stem.length - suf.length >= 3 && stem.endsWith(suf)) {
      stem = stem.slice(0, stem.length - suf.length);
      break;
    }
  }
  // Handle common Turkish consonant softening at stem boundary (e.g. dolab->dolap, kapag->kapak, yastig->yastik)
  if (stem.length >= 4) {
    if (stem.endsWith("g")) stem = stem.slice(0, -1) + "k";
    else if (stem.endsWith("b")) stem = stem.slice(0, -1) + "p";
  }
  return stem;
}

// Flexible Turkish category search matcher supporting stemmed tokens and prefixes
export function matchCategorySearchToken(catText: string, token: string): boolean {
  if (!token || !catText) return false;
  if (catText.includes(token)) return true;

  const stem = getCategorySearchStem(token);
  if (stem && stem.length >= 3 && catText.includes(stem)) {
    return true;
  }

  return false;
}

/**
 * Fast, pre-normalized multi-word token scorer for marketplace category search.
 * Matches EVERY query word independently (in any order) across leaf name and full breadcrumb path,
 * returning 0 for non-matches or a relevance score > 0 for matches.
 */
export function scoreCategorySearchMatch(
  normName: string,
  normFull: string,
  catIdStr: string,
  rawQueryTrimmed: string,
  normQuery: string,
  queryTokens: string[]
): number {
  if (!rawQueryTrimmed) return 1;

  // Exact ID match always ranks #1
  if (catIdStr && catIdStr === rawQueryTrimmed) {
    return 10000;
  }
  if (queryTokens.length === 0) {
    return catIdStr && catIdStr.includes(rawQueryTrimmed) ? 5000 : 1;
  }

  // Every search word must match independently (full text = leaf name + displayName + paths + ID)
  let score = 0;
  let leafMatchCount = 0;
  let leafPrefixCount = 0;

  for (let i = 0; i < queryTokens.length; i++) {
    const token = queryTokens[i];
    const inFullDirect = normFull.includes(token);
    let matchedToken = inFullDirect ? token : "";

    if (!inFullDirect) {
      const stem = getCategorySearchStem(token);
      if (stem && stem.length >= 3 && normFull.includes(stem)) {
        matchedToken = stem;
      } else if (catIdStr && catIdStr.includes(token)) {
        matchedToken = token;
      } else {
        return 0; // Multi-word AND semantics: every word must match
      }
    }

    // Score boost when token matches directly in the leaf category name
    if (normName.includes(matchedToken)) {
      leafMatchCount++;
      score += inFullDirect ? 120 : 85;
      if (normName.startsWith(matchedToken) || normName.includes(` ${matchedToken}`)) {
        leafPrefixCount++;
        score += 45;
      }
    } else {
      // Matched in parent breadcrumb path
      score += inFullDirect ? 45 : 30;
      if (normFull.startsWith(matchedToken) || normFull.includes(` ${matchedToken}`)) {
        score += 15;
      }
    }
  }

  // Strong bonuses for exact / phrase / all-tokens-in-leaf matches
  if (normName === normQuery) {
    score += 2000;
  } else if (normName.startsWith(normQuery)) {
    score += 700;
  } else if (normName.includes(normQuery)) {
    score += 450;
  }

  if (leafMatchCount === queryTokens.length) {
    score += 350;
  }
  if (leafPrefixCount === queryTokens.length) {
    score += 150;
  }

  // Slightly favor concise, specific leaf category names over verbose paths
  score += Math.max(0, 60 - normName.length);

  return score;
}

// Smart Auto-Match Algorithm
export function suggestMarketplaceCategory(
  localCategoryName: string,
  marketplaceCategories: MarketplaceCategory[]
): { bestMatch: MarketplaceCategory | null; score: number } {
  if (!localCategoryName || !marketplaceCategories || marketplaceCategories.length === 0) {
    return { bestMatch: null, score: 0 };
  }

  // Handle hierarchical path like "BELLEK&HAFIZA KARTLARI > USB BELLEK"
  const rawParts = localCategoryName.split('>').map((p) => p.trim()).filter(Boolean);
  const leafName = rawParts[rawParts.length - 1] || localCategoryName;
  const parentName = rawParts.length > 1 ? rawParts[0] : '';

  const localNorm = normalizeCategoryText(localCategoryName);
  const leafNorm = normalizeCategoryText(leafName);
  const parentNorm = parentName ? normalizeCategoryText(parentName) : '';

  const stopWords = ["ve", "ile", "de", "da", "icin", "sistemleri", "urunleri", "ekipmanlari", "aksesuarlari"];
  const localTokens = localNorm.split(" ").filter((t) => t.length > 1 && !stopWords.includes(t));
  const leafTokens = leafNorm.split(" ").filter((t) => t.length > 1 && !stopWords.includes(t) && !/^\d+$/.test(t));
  const effectiveLeafTokens = leafTokens.length > 0 ? leafTokens : leafNorm.split(" ").filter((t) => t.length > 1);
  const parentTokens = parentNorm ? parentNorm.split(" ").filter((t) => t.length > 1 && !stopWords.includes(t)) : [];

  const localAttrSchema = getAttributesForCategory(leafName, rawParts);
  const isSpecializedSchema = localAttrSchema !== COMMON_MARKETPLACE_ATTRIBUTES.general;

  let bestMatch: MarketplaceCategory | null = null;
  let bestScore = 0;

  for (const cat of marketplaceCategories) {
    const catNameNorm = normalizeCategoryText(cat.name || "");
    const fullPathNorm = normalizeCategoryText(`${cat.name} ${(cat.paths || []).join(" ")} ${cat.displayName || ""}`);

    // Exact leaf match (e.g. "USB BELLEK" -> "USB Flash Bellekler" or exact)
    if (catNameNorm === leafNorm || catNameNorm === localNorm) {
      return { bestMatch: cat, score: 100 };
    }

    let score = 0;

    // Substring containment for leaf subcategory
    if (leafNorm.length >= 3 && (catNameNorm.includes(leafNorm) || leafNorm.includes(catNameNorm))) {
      score += 70;
    } else if (localNorm.length >= 3 && (catNameNorm.includes(localNorm) || localNorm.includes(catNameNorm))) {
      score += 60;
    } else if (leafNorm.length >= 3 && fullPathNorm.includes(leafNorm)) {
      score += 55;
    }

    // Leaf token matching (higher weight, supports Turkish suffix stemming via matchCategorySearchToken)
    let matchedLeafTokens = 0;
    for (const token of effectiveLeafTokens) {
      if (catNameNorm.includes(token) || matchCategorySearchToken(catNameNorm, token)) {
        matchedLeafTokens += 3;
      } else if (fullPathNorm.includes(token) || matchCategorySearchToken(fullPathNorm, token)) {
        matchedLeafTokens += 2;
      }
    }
    if (effectiveLeafTokens.length > 0) {
      score += (matchedLeafTokens / (effectiveLeafTokens.length * 3)) * 45;
    }

    // Parent context bonus if parent tokens match path or category
    if (parentTokens.length > 0) {
      let matchedParentTokens = 0;
      for (const pToken of parentTokens) {
        if (catNameNorm.includes(pToken) || matchCategorySearchToken(catNameNorm, pToken)) {
          matchedParentTokens += 2;
        } else if (fullPathNorm.includes(pToken) || matchCategorySearchToken(fullPathNorm, pToken)) {
          matchedParentTokens += 1.5;
        }
      }
      score += (matchedParentTokens / (parentTokens.length * 2)) * 25;
    }

    // Combined local tokens match bonus
    if (localTokens.length > 0) {
      let matchedAll = 0;
      for (const token of localTokens) {
        if (fullPathNorm.includes(token) || matchCategorySearchToken(fullPathNorm, token)) {
          matchedAll += 1;
        }
      }
      score += (matchedAll / localTokens.length) * 15;
    }

    // Semantic Child Category Attribute Schema Alignment Bonus
    if (isSpecializedSchema) {
      const catAttrSchema = getAttributesForCategory(cat.name, cat.paths || [], cat.id);
      if (catAttrSchema === localAttrSchema) {
        score += 35;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestMatch = cat;
    }
  }

  return {
    bestMatch: bestScore >= 35 ? bestMatch : null,
    score: Math.min(100, Math.round(bestScore))
  };
}

