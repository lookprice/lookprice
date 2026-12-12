import React, { useState, useMemo, useEffect } from "react";
import { Product, Store as StoreInfo } from "../types";
import { NetflixBookRow } from "./bookstore/NetflixBookRow";
import { BookstoreNetflixHeader } from "./bookstore/BookstoreNetflixHeader";
import { BookstoreNetflixHero } from "./bookstore/BookstoreNetflixHero";
import { BookstoreNetflixCatalogView } from "./bookstore/BookstoreNetflixCatalogView";
import { StoreFooter } from "./showcase/StoreFooter";
import { BOOKSTORE_CATEGORIES, getBookstoreSubcategories } from "../data/bookstoreCategories";
import { bookstoreInteraction } from "../services/bookstoreInteractionService";
import { hasBookstoreBadge } from "../data/bookstoreBadges";
import { getBookstoreThemeConfig, BookstoreThemeConfig } from "../data/bookstoreThemePresets";
import { matchProductSearch, normalizeSearch } from "../lib/searchUtils";
import { useVisitorCurrency } from "../services/currencyService";
import {
  isStoreCurrencyConverterEnabled,
  translateStoreCategory,
  translateStoreSectionTitle,
} from "../utils/storefrontTranslation";

const getBookSectorData = (p: any): Record<string, any> => {
  const raw = p?.sector_data;
  if (typeof raw === "string") {
    try { return JSON.parse(raw); } catch { return {}; }
  }
  return raw && typeof raw === "object" ? raw : {};
};

interface BookstoreNetflixLayoutProps {
  store: StoreInfo | null;
  products: Product[];
  onViewProduct: (product: Product, rowProducts?: Product[]) => void;
  addToBasket: (product: Product) => void;
  basket: any[];
  setBasket: (b: any[]) => void;
  basketTotal: number;
  basketSubtotal: number;
  basketShippingTotal: number;
  onCheckout: () => void;
  lang: string;
  t: any;
  customer: any;
  onOpenProfile: (tab?: string) => void;
  onLogout: () => void;
  setShowAboutModal: (s: boolean) => void;
  setShowStoreLocatorModal: (s: boolean) => void;
  setShowAuthModal: (s: boolean) => void;
}

export const BookstoreNetflixLayout: React.FC<BookstoreNetflixLayoutProps> = ({
  store,
  products: rawProducts,
  onViewProduct,
  addToBasket,
  basket,
  onCheckout,
  lang,
  customer,
  onOpenProfile,
  setShowAboutModal,
  setShowStoreLocatorModal,
  setShowAuthModal,
}) => {
  const isTr = lang === "tr";
  const converterEnabled = isStoreCurrencyConverterEnabled(store);
  const { formatConvertedPrice } = useVisitorCurrency(
    store?.default_currency || store?.currency || "TRY",
    (store as any)?.currency_rates || (store as any)?.branding?.currency_rates
  );

  // Deduplicate products across main store & branch stores by ISBN/barcode or normalized name
  const products = useMemo(() => {
    const seen = new Set<string>();
    const result: Product[] = [];
    for (const p of rawProducts || []) {
      const dedupKey =
        p.barcode && p.barcode.trim() ? `bc:${p.barcode.trim()}` : `id:${p.id}`;
      if (!seen.has(dedupKey)) {
        seen.add(dedupKey);
        result.push(p);
      }
    }
    return result;
  }, [rawProducts]);

  // Load initial states from URL search params to preserve operator workflow on refresh (Rule 7)
  const [searchQuery, setSearchQuery] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("q") || "";
  });
  const [selectedCategory, setSelectedCategory] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("category") || "all";
  });
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("sub_category") || "all";
  });
  const [selectedAuthor, setSelectedAuthor] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("author") || "all";
  });
  const [selectedPublisher, setSelectedPublisher] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("publisher") || "all";
  });
  const [selectedBadge, setSelectedBadge] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("badge") || "all";
  });
  const [activeTab, setActiveTab] = useState<"home" | "catalog" | "bestsellers">((() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");
    if (tab === "home" || tab === "catalog" || tab === "bestsellers") return tab;
    return "home";
  })());

  const [favCount, setFavCount] = useState<number>(
    () => bookstoreInteraction.getFavorites(store?.id).length
  );
  const [visibleCount, setVisibleCount] = useState<number>(30);
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState<boolean>(false);

  // Synchronize state changes to URL search params (Rule 7: Operator UX Continuity & Persistence)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    if (searchQuery) params.set("q", searchQuery); else params.delete("q");
    if (selectedCategory && selectedCategory !== "all") params.set("category", selectedCategory); else params.delete("category");
    if (selectedSubCategory && selectedSubCategory !== "all") params.set("sub_category", selectedSubCategory); else params.delete("sub_category");
    if (selectedAuthor && selectedAuthor !== "all") params.set("author", selectedAuthor); else params.delete("author");
    if (selectedPublisher && selectedPublisher !== "all") params.set("publisher", selectedPublisher); else params.delete("publisher");
    if (selectedBadge && selectedBadge !== "all") params.set("badge", selectedBadge); else params.delete("badge");
    if (activeTab && activeTab !== "home") params.set("tab", activeTab); else params.delete("tab");

    const newSearch = params.toString();
    const newUrl = `${window.location.pathname}${newSearch ? "?" + newSearch : ""}`;
    window.history.replaceState(window.history.state, "", newUrl);
  }, [searchQuery, selectedCategory, selectedSubCategory, selectedAuthor, selectedPublisher, selectedBadge, activeTab]);

  // Reset visibleCount on filter change
  useEffect(() => {
    setVisibleCount(30);
  }, [searchQuery, selectedCategory, selectedSubCategory, selectedAuthor, selectedPublisher, selectedBadge, activeTab]);

  // Sync favorites count
  useEffect(() => {
    const updateFavs = () => {
      setFavCount(bookstoreInteraction.getFavorites(store?.id).length);
    };
    updateFavs();
    window.addEventListener("bookstore-favorites-changed", updateFavs);
    return () => window.removeEventListener("bookstore-favorites-changed", updateFavs);
  }, [store?.id]);

  const storeName =
    store?.branding?.store_name || store?.name || (isTr ? "Seçkin Kitabevi" : "Elite Bookstore");
  const storeLogo = store?.branding?.logo_url || store?.logo_url;

  // Active theme configuration from store branding
  const themeConfig: BookstoreThemeConfig = useMemo(() => {
    return getBookstoreThemeConfig(store?.branding);
  }, [store?.branding]);

  // Extract distinct categories, subcategories, authors, publishers
  const categories = useMemo(() => {
    const opCats = Array.isArray(store?.branding?.operator_categories)
      ? store.branding.operator_categories
      : [];
    const hidden = new Set<string>();
    const ordered: string[] = [];

    opCats.forEach((cat: any) => {
      if (typeof cat === "string" && cat.trim()) {
        ordered.push(cat.trim());
      } else if (cat && typeof cat === "object" && cat.name) {
        const clean = String(cat.name).trim();
        if (!clean) return;
        if (cat.is_visible === false) hidden.add(clean);
        else ordered.push(clean);
      }
    });

    const set = new Set<string>(ordered);
    BOOKSTORE_CATEGORIES.forEach((c) => {
      if (!hidden.has(c.mainCategory)) set.add(c.mainCategory);
    });
    products.forEach((p) => {
      if ((p as any).is_web_sale === false) return;
      if (p.category && p.category.trim()) {
        const clean = p.category.trim();
        if (!hidden.has(clean)) set.add(clean);
      }
    });
    return Array.from(set);
  }, [products, store?.branding?.operator_categories]);

  const subCategories = useMemo(() => {
    if (!selectedCategory || selectedCategory === "all") {
      return [];
    }
    const opCats = Array.isArray(store?.branding?.operator_categories)
      ? store.branding.operator_categories
      : [];
    const hiddenSubs = new Set<string>();
    const orderedSubs: string[] = [];

    opCats.forEach((cat: any) => {
      if (cat && typeof cat === "object" && cat.name) {
        const catName = String(cat.name).trim();
        if (catName === selectedCategory) {
          const subMeta =
            cat.sub_category_meta && typeof cat.sub_category_meta === "object"
              ? cat.sub_category_meta
              : {};
          if (Array.isArray(cat.sub_categories)) {
            cat.sub_categories.forEach((s: any) => {
              const cleanSub = String(s || "").trim();
              if (!cleanSub) return;
              if (subMeta[cleanSub]?.is_visible === false) hiddenSubs.add(cleanSub);
              else orderedSubs.push(cleanSub);
            });
          }
        }
      }
    });

    const set = new Set<string>(orderedSubs);
    getBookstoreSubcategories(selectedCategory).forEach((sub) => {
      if (!hiddenSubs.has(sub)) set.add(sub);
    });
    products.forEach((p) => {
      if ((p as any).is_web_sale === false) return;
      const sec = getBookSectorData(p);
      if (p.category?.trim() === selectedCategory || p.category_2?.trim() === selectedCategory) {
        const sub =
          p.category?.trim() === selectedCategory
            ? p.sub_category || sec.genre || (p as any).genre
            : (p as any).sub_category_2 || p.sub_category;
        if (sub && typeof sub === "string" && sub.trim()) {
          const cleanSub = sub.trim();
          if (!hiddenSubs.has(cleanSub)) set.add(cleanSub);
        }
      }
    });
    return Array.from(set);
  }, [products, selectedCategory, store?.branding?.operator_categories]);

  const authors = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      const sec = getBookSectorData(p);
      const a = p.author || sec.author || sec.writer;
      if (a && String(a).trim()) set.add(String(a).trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "tr"));
  }, [products]);

  const publishers = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      const sec = getBookSectorData(p);
      const pub = p.brand || sec.publisher;
      if (pub && String(pub).trim()) set.add(String(pub).trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "tr"));
  }, [products]);

  // Weekly Picks (Haftanın Eserleri) for Hero Banner
  const weeklyBooks = useMemo(() => {
    if (!products || products.length === 0) return [];
    const picked = products.filter((p) => {
      const s = (p as any).sector_data;
      return (
        (p as any).is_weekly_pick ||
        s?.is_weekly_pick ||
        (p as any).is_featured_weekly ||
        s?.is_featured_weekly ||
        (p as any).weekly_featured
      );
    });
    if (picked.length > 0) return picked;
    const best = products.filter((p) => p.is_bestseller || (p as any).is_featured);
    return best.length > 0 ? best.slice(0, 5) : products.slice(0, 5);
  }, [products]);

  const [currentHeroIdx, setCurrentHeroIdx] = useState(0);
  const [isHeroHovered, setIsHeroHovered] = useState(false);

  // Auto rotate weekly picks (configurable duration)
  useEffect(() => {
    if (weeklyBooks.length <= 1 || isHeroHovered) return;
    const rotateSeconds = themeConfig.hero_auto_rotate_seconds || 4;
    const interval = setInterval(() => {
      setCurrentHeroIdx((prev) => (prev + 1) % weeklyBooks.length);
    }, rotateSeconds * 1000);
    return () => clearInterval(interval);
  }, [weeklyBooks.length, isHeroHovered, themeConfig.hero_auto_rotate_seconds]);

  const heroBook = weeklyBooks[currentHeroIdx] || weeklyBooks[0] || products[0];

  // Background Theme Class
  const bgThemeClass = useMemo(() => {
    switch (themeConfig.background_mode) {
      case "library_dark":
        return "bg-[#0d0907] text-[#f4efe6]";
      case "navy_dark":
        return "bg-[#060b14] text-[#e8f0fe]";
      case "emerald_dark":
        return "bg-[#040f0a] text-[#e6f4ed]";
      case "burgundy_dark":
        return "bg-[#100406] text-[#fbe8ea]";
      case "parchment_warm":
        return "bg-[#14120e] text-[#f8f5ee]";
      case "midnight":
      default:
        return "bg-slate-950 text-slate-100";
    }
  }, [themeConfig.background_mode]);

  // Collage background book images (sample up to 12 cover images)
  const collageImages = useMemo(() => {
    const valid = products.map((p) => p.image_url).filter(Boolean) as string[];
    return valid.length > 0 ? valid.slice(0, 12) : [];
  }, [products]);

  // Categorized Rows for Netflix Home based on selectable bookstore badges
  const bestsellerBooks = useMemo(() => {
    const tagged = products.filter((p) => hasBookstoreBadge(p, "bestseller") || p.is_bestseller);
    if (tagged.length > 0) return tagged;
    return products.filter((p) => p.is_bestseller || (p.stock_quantity && p.stock_quantity > 10));
  }, [products]);

  const featuredWeekBooks = useMemo(() => {
    return products.filter((p) => hasBookstoreBadge(p, "featured_week"));
  }, [products]);

  const dealBooks = useMemo(() => {
    return products.filter((p) => hasBookstoreBadge(p, "deal"));
  }, [products]);

  const awardWinningBooks = useMemo(() => {
    return products.filter((p) => hasBookstoreBadge(p, "award_winning"));
  }, [products]);

  const editorsPickBooks = useMemo(() => {
    return products.filter((p) => hasBookstoreBadge(p, "editors_pick"));
  }, [products]);

  const newArrivalBooks = useMemo(() => {
    const tagged = products.filter((p) => hasBookstoreBadge(p, "new_release"));
    if (tagged.length > 0) return tagged;
    return [...products].reverse();
  }, [products]);

  const comingSoonBooks = useMemo(() => {
    return products.filter((p) => hasBookstoreBadge(p, "coming_soon"));
  }, [products]);

  // Catalog filtered products
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const sec = getBookSectorData(p);
      const pAuthorRaw = String(p.author || sec.author || sec.writer || "").trim();
      const pPublisherRaw = String(p.brand || sec.publisher || "").trim();
      const pSub = String(
        p.sub_category || (p as any).sub_category_2 || sec.genre || (p as any).genre || ""
      ).trim();

      const matchesSearch = matchProductSearch({ ...p, sector_data: sec }, searchQuery);
      const matchesCategory = selectedCategory === "all" || p.category === selectedCategory;
      const matchesSubCategory =
        selectedSubCategory === "all" || pSub === selectedSubCategory || p.sub_category === selectedSubCategory;
      const matchesAuthor =
        selectedAuthor === "all" || normalizeSearch(pAuthorRaw) === normalizeSearch(selectedAuthor);
      const matchesPublisher =
        selectedPublisher === "all" || normalizeSearch(pPublisherRaw) === normalizeSearch(selectedPublisher);
      const matchesBadge = selectedBadge === "all" || hasBookstoreBadge(p, selectedBadge);

      return matchesSearch && matchesCategory && matchesSubCategory && matchesAuthor && matchesPublisher && matchesBadge;
    });
  }, [products, searchQuery, selectedCategory, selectedSubCategory, selectedAuthor, selectedPublisher, selectedBadge]);

  const resetAllFiltersAndGoHome = () => {
    setActiveTab("home");
    setSearchQuery("");
    setSelectedCategory("all");
    setSelectedSubCategory("all");
    setSelectedAuthor("all");
    setSelectedPublisher("all");
    setSelectedBadge("all");
  };

  const handleSelectAuthor = (authorName: string) => {
    const clean = String(authorName || "").trim();
    if (!clean) return;
    setActiveTab("catalog");
    setSelectedCategory("all");
    setSelectedSubCategory("all");
    setSelectedAuthor("all");
    setSelectedPublisher("all");
    setSelectedBadge("all");
    setSearchQuery(clean);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  useEffect(() => {
    const handleExternalAuthorFilter = (e: any) => {
      if (e?.detail) {
        handleSelectAuthor(String(e.detail));
      }
    };
    window.addEventListener("bookstore-filter-author", handleExternalAuthorFilter);
    return () => window.removeEventListener("bookstore-filter-author", handleExternalAuthorFilter);
  }, []);

  const isSearchActive =
    searchQuery.trim().length > 0 ||
    selectedCategory !== "all" ||
    selectedSubCategory !== "all" ||
    selectedAuthor !== "all" ||
    selectedPublisher !== "all" ||
    selectedBadge !== "all" ||
    activeTab === "catalog";

  const basketItemCount = useMemo(() => {
    return basket.reduce((acc, item) => acc + (item.quantity || 1), 0);
  }, [basket]);

  const sharedRowProps = {
    store,
    lang,
    onViewProduct,
    addToBasket,
    primaryColor: themeConfig.primary_color,
    secondaryColor: themeConfig.secondary_color,
    enableCardFlip: themeConfig.enable_card_flip,
    showCardSynopsis: themeConfig.show_card_synopsis,
    showCardBadges: themeConfig.show_card_badges,
    showCardRating: themeConfig.show_card_rating,
    showCardQuickAdd: themeConfig.show_card_quick_add,
    onSelectAuthor: handleSelectAuthor,
  };

  return (
    <div
      className={`min-h-screen ${bgThemeClass} font-sans transition-colors duration-300 selection:bg-red-600 selection:text-white`}
    >
      <BookstoreNetflixHeader
        isTr={isTr}
        storeName={storeName}
        storeLogo={storeLogo}
        themeConfig={themeConfig}
        activeTab={activeTab}
        isSearchActive={isSearchActive}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        setActiveTab={setActiveTab}
        setSelectedCategory={setSelectedCategory}
        setSelectedBadge={setSelectedBadge}
        resetAllFiltersAndGoHome={resetAllFiltersAndGoHome}
        favCount={favCount}
        basketItemCount={basketItemCount}
        customer={customer}
        onOpenProfile={onOpenProfile}
        onCheckout={onCheckout}
        setShowAboutModal={setShowAboutModal}
        setShowStoreLocatorModal={setShowStoreLocatorModal}
        setShowAuthModal={setShowAuthModal}
      />

      {/* Main Content Area */}
      {!isSearchActive && activeTab === "home" ? (
        <main>
          {themeConfig.show_hero_billboard !== false && heroBook && (
            <BookstoreNetflixHero
              isTr={isTr}
              lang={lang}
              store={store}
              themeConfig={themeConfig}
              heroBook={heroBook}
              weeklyBooks={weeklyBooks}
              collageImages={collageImages}
              currentHeroIdx={currentHeroIdx}
              setCurrentHeroIdx={setCurrentHeroIdx}
              setIsHeroHovered={setIsHeroHovered}
              converterEnabled={converterEnabled}
              formatConvertedPrice={formatConvertedPrice}
              onViewProduct={onViewProduct}
              addToBasket={addToBasket}
              handleSelectAuthor={handleSelectAuthor}
            />
          )}

          {/* Horizontal Netflix Rows (with clean positive breathing margin) */}
          <div className="relative z-20 mt-6 sm:mt-8 space-y-4 pb-16">
            {themeConfig.show_row_bestsellers !== false && (
              <NetflixBookRow
                title={translateStoreSectionTitle(
                  themeConfig.title_bestsellers || (isTr ? "Çok Satan Eserler" : "Top Bestsellers"),
                  lang
                )}
                subtitle={
                  isTr
                    ? themeConfig.subtitle_bestsellers ||
                      "Okurlarımız tarafından en çok tercih edilen ve okunan başyapıtlar"
                    : "Most popular books chosen by readers"
                }
                badge="TOP 10"
                products={bestsellerBooks.length > 0 ? bestsellerBooks : products.slice(0, 10)}
                {...sharedRowProps}
              />
            )}

            {featuredWeekBooks.length > 0 && (
              <NetflixBookRow
                title={translateStoreSectionTitle(
                  themeConfig.title_weekly_picks ||
                    (isTr ? "Haftanın Öne Çıkan Eserleri" : "Books of the Week"),
                  lang
                )}
                subtitle={
                  isTr
                    ? themeConfig.subtitle_weekly_picks ||
                      "Bu haftanın vitrin manşetinde yer alan özel edebi seçki"
                    : "Handpicked weekly spotlight on our hero showcase"
                }
                badge={isTr ? "HAFTANIN ESERİ" : "WEEKLY PICK"}
                products={featuredWeekBooks}
                {...sharedRowProps}
              />
            )}

            {themeConfig.show_row_discounted !== false && dealBooks.length > 0 && (
              <NetflixBookRow
                title={translateStoreSectionTitle(
                  themeConfig.title_discounted ||
                    (isTr ? "Haftanın Fırsat & İndirimli Eserleri" : "Special Deals & Discounts"),
                  lang
                )}
                subtitle={
                  isTr
                    ? themeConfig.subtitle_discounted ||
                      "Sınırlı süreye özel avantajlı fiyatlar ve haftanın indirimli seçkin eserleri"
                    : "Limited-time deals and advantageous prices on selected books"
                }
                badge={isTr ? "FIRSAT" : "DEAL"}
                products={dealBooks}
                {...sharedRowProps}
              />
            )}

            {themeConfig.show_row_award_winning !== false && awardWinningBooks.length > 0 && (
              <NetflixBookRow
                title={translateStoreSectionTitle(
                  themeConfig.title_award_winning ||
                    (isTr ? "Ödüllü Eserler & Başyapıtlar" : "Award-Winning Masterpieces"),
                  lang
                )}
                subtitle={
                  isTr
                    ? themeConfig.subtitle_award_winning ||
                      "Ulusal ve uluslararası prestijli edebiyat ödülleriyle taçlandırılmış eserler"
                    : "Books honored with prestigious national & international literary awards"
                }
                badge={isTr ? "ÖDÜLLÜ" : "AWARD"}
                products={awardWinningBooks}
                {...sharedRowProps}
              />
            )}

            {themeConfig.show_row_editors_pick !== false && editorsPickBooks.length > 0 && (
              <NetflixBookRow
                title={translateStoreSectionTitle(
                  themeConfig.title_editors_pick ||
                    (isTr ? "Editörün Seçimi Eserler" : "Editor's Choice"),
                  lang
                )}
                subtitle={
                  isTr
                    ? themeConfig.subtitle_editors_pick ||
                      "Edebiyat danışmanlarımız ve editörlerimiz tarafından özenle seçilen özel seçki"
                    : "Carefully curated selections by our literary editors"
                }
                badge={isTr ? "EDİTÖR" : "CURATED"}
                products={editorsPickBooks}
                {...sharedRowProps}
              />
            )}

            {themeConfig.show_row_new_arrivals !== false && (
              <NetflixBookRow
                title={translateStoreSectionTitle(
                  themeConfig.title_new_arrivals ||
                    (isTr ? "Yeni Çıkanlar & Raflarda" : "New Releases & Just In"),
                  lang
                )}
                subtitle={
                  isTr
                    ? themeConfig.subtitle_new_arrivals ||
                      "Bu hafta raflarımızda yerini alan en taze edebi yayınlar"
                    : "Fresh literary publications that arrived this week"
                }
                badge={isTr ? "YENİ" : "NEW"}
                products={newArrivalBooks}
                {...sharedRowProps}
              />
            )}

            {themeConfig.show_row_coming_soon !== false && comingSoonBooks.length > 0 && (
              <NetflixBookRow
                title={translateStoreSectionTitle(
                  themeConfig.title_coming_soon ||
                    (isTr ? "Yakında Raflarda & Ön Sipariş" : "Coming Soon & Pre-Order"),
                  lang
                )}
                subtitle={
                  isTr
                    ? themeConfig.subtitle_coming_soon ||
                      "Baskı aşamasında olan ve merakla beklenen yeni yayınlar"
                    : "Upcoming anticipated releases and pre-orders"
                }
                badge={isTr ? "YAKINDA" : "COMING SOON"}
                products={comingSoonBooks}
                {...sharedRowProps}
              />
            )}

            {themeConfig.show_row_categories !== false &&
              categories.map((catName) => {
                const catProducts = products.filter((p) => p.category === catName);
                if (catProducts.length === 0) return null;
                const displayCat = translateStoreCategory(catName, lang);
                return (
                  <NetflixBookRow
                    key={`cat-row-${catName}`}
                    title={displayCat}
                    subtitle={
                      isTr
                        ? `${displayCat} kategorisindeki seçkin kitaplar`
                        : `Curated books in ${displayCat}`
                    }
                    products={catProducts}
                    {...sharedRowProps}
                  />
                );
              })}
          </div>
        </main>
      ) : (
        <BookstoreNetflixCatalogView
          isTr={isTr}
          lang={lang}
          store={store}
          themeConfig={themeConfig}
          products={products}
          filteredProducts={filteredProducts}
          visibleCount={visibleCount}
          setVisibleCount={setVisibleCount}
          isMobileFiltersOpen={isMobileFiltersOpen}
          setIsMobileFiltersOpen={setIsMobileFiltersOpen}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          selectedSubCategory={selectedSubCategory}
          setSelectedSubCategory={setSelectedSubCategory}
          selectedAuthor={selectedAuthor}
          setSelectedAuthor={setSelectedAuthor}
          selectedPublisher={selectedPublisher}
          setSelectedPublisher={setSelectedPublisher}
          selectedBadge={selectedBadge}
          setSelectedBadge={setSelectedBadge}
          categories={categories}
          subCategories={subCategories}
          authors={authors}
          publishers={publishers}
          onViewProduct={onViewProduct}
          addToBasket={addToBasket}
          handleSelectAuthor={handleSelectAuthor}
        />
      )}

      {/* Footer */}
      <StoreFooter
        store={store}
        lang={lang}
        setShowAboutModal={setShowAboutModal}
        setShowStoreLocatorModal={setShowStoreLocatorModal}
        onOpenProfile={(tab) => onOpenProfile(tab)}
      />
    </div>
  );
};
