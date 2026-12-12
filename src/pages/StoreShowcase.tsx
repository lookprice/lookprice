import React, { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { useParams, useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { AnimatePresence } from "motion/react";
import { AlertCircle, Loader2 } from "lucide-react";
import { api } from "../services/api";
import { useLanguage } from "@/contexts/LanguageContext";
import { translations } from "@/translations";
import { ModernRealEstateLayout } from "../components/ModernRealEstateLayout";
import { ModernAutomotiveLayout } from "../components/ModernAutomotiveLayout";
import { ModernCafeRestaurantLayout } from "../components/ModernCafeRestaurantLayout";
import { ModernCorporateWebsiteLayout } from "../components/ModernCorporateWebsiteLayout";
import { ModernDeveloperProjectLayout } from "../components/ModernDeveloperProjectLayout";
import ErrorBoundary from "../components/ErrorBoundary";
import { Product, Store as StoreInfo, BlogPost } from "../types";
import { LegalDocType } from "../utils/shopLegalGenerator";
import { getStoreType } from "../utils/storeType";
import {
  StoreShowcaseSeoHelmet,
  buildStoreDocumentTitle
} from "./storeShowcase/StoreShowcaseSeoHelmet";
import { StoreShowcaseSharedModals } from "./storeShowcase/StoreShowcaseSharedModals";
import {
  useStoreShowcaseBasketCheckout,
  BasketItem
} from "./storeShowcase/useStoreShowcaseBasketCheckout";
import { useStoreShowcaseAuth } from "./storeShowcase/useStoreShowcaseAuth";
import { StoreShowcaseShopRenderer } from "./storeShowcase/StoreShowcaseShopRenderer";

const ProductDetailModal = React.lazy(() =>
  import("../components/ProductDetailModal").then(m => ({ default: m.ProductDetailModal }))
);

const StoreShowcase: React.FC<{ customSlug?: string }> = ({ customSlug }) => {
  const { slug: urlSlug, barcode: urlBarcode } = useParams<{
    slug: string;
    barcode?: string;
  }>();
  const slug = customSlug || urlSlug;
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { lang } = useLanguage();
  const t = translations[lang];
  const isTr = lang === "tr";

  const getStorePath = (path: string = "") => {
    if (customSlug) return path.startsWith("/") ? path : `/${path}`;
    const cleanPath = path.startsWith("/") ? path : `/${path}`;
    return `/s/${slug}${cleanPath === "/" ? "" : cleanPath}`;
  };

  const isProfileView = location.pathname.endsWith("/profile");
  const isOrdersView = location.pathname.endsWith("/orders");
  const isReturnView = location.pathname.endsWith("/return");

  const [store, setStore] = useState<StoreInfo | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [radarNews, setRadarNews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [basket, setBasket] = useState<BasketItem[]>([]);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  const [customerProfile] = useState<any>(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileEditForm, setProfileEditForm] = useState<any>({});
  const [orders] = useState<any[]>([]);
  const [loadingOrders] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [activeModalProducts, setActiveModalProducts] = useState<Product[]>([]);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileModalTab, setProfileModalTab] = useState<'profile' | 'orders'>('profile');
  const [showDiscoverModal, setShowDiscoverModal] = useState(false);
  const [showFaq, setShowFaq] = useState(false);
  const [showBlog, setShowBlog] = useState(false);
  const [selectedBlogPost, setSelectedBlogPost] = useState<BlogPost | null>(null);
  const [showLegal, setShowLegal] = useState<LegalDocType | null>(null);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [showStoreLocatorModal, setShowStoreLocatorModal] = useState(false);
  const [showOrderTrackingModal, setShowOrderTrackingModal] = useState(false);
  const [initialTrackOrderNo, setInitialTrackOrderNo] = useState<string>('');

  const handleOpenOrderTrackingFromUrl = useCallback((orderNo: string) => {
    setInitialTrackOrderNo(orderNo);
    setShowOrderTrackingModal(true);
  }, []);

  const {
    customer,
    setCustomer,
    customerInfo,
    setCustomerInfo,
    showAuthModal,
    setShowAuthModal,
    authMode,
    setAuthMode,
    authError,
    setAuthError,
    applyAuthenticatedCustomer,
    handleSocialLoginSuccess,
    handleCustomerLogin,
    handleCustomerRegister
  } = useStoreShowcaseAuth({
    store,
    slug,
    lang,
    setBasket,
    onOpenOrderTrackingFromUrl: handleOpenOrderTrackingFromUrl
  });

  const {
    isBasketOpen,
    setIsBasketOpen,
    isCheckoutModalOpen,
    setIsCheckoutModalOpen,
    checkoutStatus,
    setCheckoutStatus,
    basketByBranch,
    basketCount,
    basketTotal,
    basketSubtotal,
    basketShippingTotal,
    basketItemPrices,
    paymentMethod,
    setPaymentMethod,
    selectedBankAccountId,
    setSelectedBankAccountId,
    checkoutPaymentCurrency,
    setCheckoutPaymentCurrency,
    availableWebPayCurrencies,
    paymentReceiptData,
    setPaymentReceiptData,
    paymentReceiptName,
    setPaymentReceiptName,
    orderSummary,
    setOrderSummary,
    iyzicoPaymentUrl,
    orderError,
    setOrderError,
    addToBasket,
    handleCheckout
  } = useStoreShowcaseBasketCheckout({
    store,
    slug,
    lang,
    basket,
    setBasket,
    customer,
    customerInfo,
    applyAuthenticatedCustomer
  });

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const isGapUrl = typeof slug === 'string' && slug.toLowerCase().includes('gap');
    const localSaved = slug ? localStorage.getItem(`store_theme_${slug}`) : null;
    if (localSaved === 'light' || localSaved === 'dark') return localSaved;
    return isGapUrl ? 'light' : 'dark';
  });

  // Load theme preference from store config & user preferences
  useEffect(() => {
    if (store) {
      let netflixConfig: any = {};
      const rawNetflix =
        store.branding?.netflix_config ||
        (store as any).netflix_config ||
        store.page_layout_settings?.netflix_config ||
        store.branding?.page_layout_settings?.netflix_config;
      if (typeof rawNetflix === 'string') {
        try { netflixConfig = JSON.parse(rawNetflix); } catch {}
      } else if (rawNetflix && typeof rawNetflix === 'object') {
        netflixConfig = rawNetflix;
      }

      const config = store.theme_config || store.branding?.theme_config || {};
      const rawThemeMode = netflixConfig.theme_mode || store.branding?.theme_mode || (store as any).theme_mode || config.theme;

      const configuredModeKey = rawThemeMode || 'default';
      const storeKey = `store_theme_${slug || store.slug || store.id}_${configuredModeKey}`;
      const localSaved = localStorage.getItem(storeKey);
      if (localSaved === 'light' || localSaved === 'dark') {
        setTheme(localSaved);
        return;
      }

      if (rawThemeMode === 'light' || rawThemeMode === 'dark') {
        setTheme(rawThemeMode);
        return;
      }

      if (rawThemeMode === 'auto') {
        const prefersDark = typeof window !== 'undefined' && window.matchMedia
          ? window.matchMedia('(prefers-color-scheme: dark)').matches
          : true;
        setTheme(prefersDark ? 'dark' : 'light');
        return;
      }

      const isGapStore = (
        store.name?.toLowerCase().includes("gap") ||
        store.slug?.toLowerCase().includes("gap") ||
        store.slug === 'gap-bilisim' ||
        store.slug === 'gap_bilisim' ||
        store.slug === 'gapbilisim' ||
        String(store.id) === 'gap-bilisim' ||
        (typeof slug === 'string' && slug.toLowerCase().includes("gap"))
      );
      setTheme(isGapStore ? 'light' : 'dark');
    }
  }, [store, slug]);

  // Apply theme class to documentElement and body
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      document.body.classList.add('dark');
    } else {
      root.classList.remove('dark');
      document.body.classList.remove('dark');
    }
  }, [theme]);

  const layoutSettings = React.useMemo(() => store?.page_layout_settings || {
    show_announcement: true,
    show_stories: true,
    show_campaigns: true,
    show_testimonials: true,
    show_newsletter: true,
    enable_live_activity: true,
    theme_variety: "modern",
    sector: "general",
  }, [store]);

  const resolvedNetflixConfig = React.useMemo(() => {
    const raw =
      store?.branding?.netflix_config ||
      (store as any)?.netflix_config ||
      store?.page_layout_settings?.netflix_config ||
      store?.branding?.page_layout_settings?.netflix_config;
    if (typeof raw === 'string') {
      try { return JSON.parse(raw); } catch { return {}; }
    }
    return raw && typeof raw === 'object' ? raw : {};
  }, [store]);

  const primaryColor =
    resolvedNetflixConfig.cart_button_color ||
    resolvedNetflixConfig.accent_color ||
    store?.branding?.accent_color ||
    (store as any)?.accent_color ||
    store?.primary_color ||
    (layoutSettings.theme_variety === "luxury" ? "#8B7355" : "#3b82f6");
  const isLuxury = layoutSettings.theme_variety === "luxury" || layoutSettings.theme_variety === "minimal";
  const sector = layoutSettings.sector || "general";

  // React Router-compliant modal and overlay history tracking
  const productParam = searchParams.get("product");
  const modalParam = searchParams.get("modal");
  const isProductModalOpenRef = useRef(false);

  // Sync selectedProduct with URL parameter '?product=id'
  useEffect(() => {
    if (selectedProduct) {
      const currentId = String(selectedProduct.id);
      if (searchParams.get("product") !== currentId) {
        setSearchParams(prev => {
          const next = new URLSearchParams(prev);
          next.set("product", currentId);
          return next;
        }, { replace: isProductModalOpenRef.current });
      }
      isProductModalOpenRef.current = true;
    } else if (isProductModalOpenRef.current) {
      isProductModalOpenRef.current = false;
      if (searchParams.has("product")) {
        setSearchParams(prev => {
          const next = new URLSearchParams(prev);
          next.delete("product");
          return next;
        }, { replace: true });
      }
    }
  }, [selectedProduct]);

  const handleCloseProductModal = useCallback(() => {
    setSelectedProduct(null);
    isProductModalOpenRef.current = false;
    navigate(getStorePath("/"), { replace: true });
  }, [navigate, customSlug, slug]);

  // Sync back from URL parameter '?product=id' or route '/p/:barcode' to state
  useEffect(() => {
    const targetIdentifier = productParam || urlBarcode;
    if (targetIdentifier) {
      const cleanTarget = String(targetIdentifier).trim().toLowerCase();
      const strippedTarget = cleanTarget.replace(/^(re_|v_)/, "");
      if (
        !selectedProduct ||
        (String(selectedProduct.id).toLowerCase() !== cleanTarget &&
          String(selectedProduct.id).toLowerCase() !== `re_${strippedTarget}` &&
          String(selectedProduct.barcode || "").trim().toLowerCase() !== cleanTarget)
      ) {
        const found = products.find((p: any) => {
          const pId = String(p.id || "").trim().toLowerCase();
          const pBarcode = String(p.barcode || "").trim().toLowerCase();
          const pDbId = String(p.db_id || "").trim().toLowerCase();
          const pRefNo = String(p.reference_no || p.sector_data?.reference_no || "").trim().toLowerCase();
          return (
            pId === cleanTarget ||
            pId === `re_${strippedTarget}` ||
            pId === strippedTarget ||
            (pBarcode && pBarcode === cleanTarget) ||
            (pRefNo && pRefNo === cleanTarget) ||
            (pDbId && (`re_${pDbId}` === cleanTarget || `v_${pDbId}` === cleanTarget || pDbId === cleanTarget || pDbId === strippedTarget))
          );
        });
        if (found) {
          setSelectedProduct(found);
          isProductModalOpenRef.current = true;
        }
      }
    } else if (selectedProduct) {
      setSelectedProduct(null);
      isProductModalOpenRef.current = false;
    }
  }, [productParam, urlBarcode, products]);

  // Map of other active modals/overlays to '?modal=overlayName'
  const activeModalName = showProfileModal ? 'profile'
                        : selectedBlogPost ? 'blog_post'
                        : showDiscoverModal ? 'discover'
                        : showAboutModal ? 'about'
                        : showStoreLocatorModal ? 'store_locator'
                        : showFaq ? 'faq'
                        : showBlog ? 'blog'
                        : showLegal ? `legal_${showLegal}`
                        : isCheckoutModalOpen ? 'checkout'
                        : showAuthModal ? 'auth'
                        : null;

  useEffect(() => {
    if (activeModalName) {
      if (searchParams.get("modal") !== activeModalName) {
        setSearchParams(prev => {
          prev.set("modal", activeModalName);
          return prev;
        }, { replace: false });
      }
    } else if (searchParams.has("modal")) {
      setSearchParams(prev => {
        prev.delete("modal");
        return prev;
      }, { replace: true });
    }
  }, [activeModalName]);

  // Sync back from URL parameter '?modal=overlayName' to state
  useEffect(() => {
    if (!modalParam) {
      setShowProfileModal(false);
      setSelectedBlogPost(null);
      setShowDiscoverModal(false);
      setShowAboutModal(false);
      setShowStoreLocatorModal(false);
      setShowFaq(false);
      setShowBlog(false);
      setShowLegal(null);
      setIsCheckoutModalOpen(false);
      setShowAuthModal(false);
    } else {
      if (modalParam === "profile" && !showProfileModal) setShowProfileModal(true);
      if (modalParam === "blog_post" && !selectedBlogPost) {
        const found = store?.blog_posts?.find((b: any) => String(b.id) === modalParam || b.slug === modalParam);
        if (found) setSelectedBlogPost(found);
      }
      if (modalParam === "discover" && !showDiscoverModal) setShowDiscoverModal(true);
      if (modalParam === "about" && !showAboutModal) setShowAboutModal(true);
      if (modalParam === "store_locator" && !showStoreLocatorModal) setShowStoreLocatorModal(true);
      if (modalParam === "faq" && !showFaq) setShowFaq(true);
      if (modalParam === "blog" && !showBlog) setShowBlog(true);
      if (modalParam === "checkout" && !isCheckoutModalOpen) setIsCheckoutModalOpen(true);
      if (modalParam === "auth" && !showAuthModal) setShowAuthModal(true);
      if (modalParam.startsWith("legal_")) {
        const type = modalParam.replace("legal_", "") as LegalDocType;
        if (showLegal !== type) setShowLegal(type);
      }
    }
  }, [modalParam, store?.blog_posts]);

  // Listen for global 'open-store-legal-modal' and 'open-store-overlay-modal' events
  useEffect(() => {
    const handleOpenLegal = (e: Event) => {
      const customEvent = e as CustomEvent<LegalDocType>;
      if (customEvent.detail) setShowLegal(customEvent.detail);
    };
    const handleOpenOverlay = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      const target = customEvent.detail;
      if (target === "faq") setShowFaq(true);
      else if (target === "blog") setShowBlog(true);
      else if (target === "about") setShowAboutModal(true);
      else if (target === "contact" || target === "store_locator") setShowStoreLocatorModal(true);
      else if (target === "track-order") setShowOrderTrackingModal(true);
      else if (target === "auth") {
        setAuthMode("login");
        setShowAuthModal(true);
      } else if (target === "register") {
        setAuthMode("register");
        setShowAuthModal(true);
      } else if (target === "profile" || target === "favorites") {
        if (customer || localStorage.getItem("customer")) {
          setProfileModalTab("profile");
          setShowProfileModal(true);
        } else {
          setAuthMode("login");
          setShowAuthModal(true);
        }
      } else if (target === "orders") {
        if (customer || localStorage.getItem("customer")) {
          setProfileModalTab("orders");
          setShowProfileModal(true);
        } else {
          setAuthMode("login");
          setShowAuthModal(true);
        }
      }
    };
    window.addEventListener("open-store-legal-modal", handleOpenLegal);
    window.addEventListener("open-store-overlay-modal", handleOpenOverlay);
    return () => {
      window.removeEventListener("open-store-legal-modal", handleOpenLegal);
      window.removeEventListener("open-store-overlay-modal", handleOpenOverlay);
    };
  }, [customer, setAuthMode, setShowAuthModal]);

  // Sync document title
  useEffect(() => {
    if (!store) return;
    document.title = buildStoreDocumentTitle(store, selectedProduct);
  }, [selectedProduct, store]);

  // Fetch public store, products & radar news
  useEffect(() => {
    const fetchData = async () => {
      if (!slug) return;
      setLoading(true);
      try {
        const [storeRes, productsRes, radarNewsRes] = await Promise.all([
          api.getPublicStore(slug),
          api.getPublicStoreProducts(slug),
          api.getPublicRadarNews(slug).catch(() => [])
        ]);

        if (storeRes.redirect) {
          navigate(storeRes.redirect, { replace: true });
          return;
        }

        if (storeRes.error) throw new Error(storeRes.error);
        if (productsRes.error) throw new Error(productsRes.error);

        let parsedLayout = storeRes.page_layout;
        if (typeof parsedLayout === "string" && parsedLayout) {
          try { parsedLayout = JSON.parse(parsedLayout); } catch { parsedLayout = null; }
        }

        const defaultSections = [
          { id: 'hero', type: 'hero', enabled: true },
          { id: 'featured', type: 'featured', enabled: true },
          { id: 'blog', type: 'blog', enabled: true },
          { id: 'about', type: 'about', enabled: true },
          { id: 'contact', type: 'contact', enabled: true }
        ];

        if (parsedLayout) {
          storeRes.page_layout_full = parsedLayout;
          const defaultSectionIds = ['hero', 'search', 'stats', 'portfolio', 'news', 'blog', 'team', 'financing', 'calculator', 'map', 'social'];
          if (parsedLayout && typeof parsedLayout === "object" && !Array.isArray(parsedLayout)) {
            storeRes.page_layout = Array.isArray(parsedLayout.sections)
              ? parsedLayout.sections.map((s: any) => ({ id: s.id || s.type, type: s.type || s.id, enabled: s.enabled !== false }))
              : defaultSectionIds.map(defId => ({ id: defId, type: defId, enabled: true }));
          } else if (Array.isArray(parsedLayout) && parsedLayout.length > 0) {
            storeRes.page_layout = parsedLayout.map((s: any) => ({ id: s.id || s.type, type: s.type || s.id, enabled: s.enabled !== false }));
          } else {
            storeRes.page_layout = defaultSections;
          }
        } else {
          storeRes.page_layout = defaultSections;
        }

        if (typeof storeRes.menu_links === "string") {
          try { storeRes.menu_links = JSON.parse(storeRes.menu_links); } catch { storeRes.menu_links = []; }
        }

        storeRes.currency = storeRes.default_currency || "TRY";
        setStore(storeRes);

        const faviconUrl = storeRes.favicon_url || storeRes.logo_url;
        if (faviconUrl) {
          const link = (document.querySelector("link[rel~='icon']") as HTMLLinkElement) || document.createElement("link");
          link.rel = "icon";
          link.href = faviconUrl;
          document.head.appendChild(link);
        }

        document.title = buildStoreDocumentTitle(storeRes, null);
        setProducts(productsRes.filter((p: Product) => p.is_web_sale !== false));

        const currentSector = storeRes.store_type === 'motor_vehicle' || storeRes.store_type === 'automotive' ? 'automotive' : 'real_estate';
        setRadarNews(Array.isArray(radarNewsRes) ? radarNewsRes.filter((n: any) => !n.sector || n.sector === currentSector || (currentSector === 'automotive' && n.sector === 'motor_vehicle')) : []);

        const initialTarget = searchParams.get("product") || urlBarcode;
        if (initialTarget) {
          const cleanTarget = String(initialTarget).trim().toLowerCase();
          const strippedTarget = cleanTarget.replace(/^(re_|v_)/, "");
          const product = productsRes.find((p: any) => {
            const pId = String(p.id || "").trim().toLowerCase();
            const pBarcode = String(p.barcode || "").trim().toLowerCase();
            const pDbId = String(p.db_id || "").trim().toLowerCase();
            const pRefNo = String(p.reference_no || p.sector_data?.reference_no || "").trim().toLowerCase();
            return (
              pId === cleanTarget ||
              pId === `re_${strippedTarget}` ||
              pId === `v_${strippedTarget}` ||
              pId === strippedTarget ||
              (pDbId && pDbId === strippedTarget) ||
              (pBarcode && pBarcode === cleanTarget) ||
              (pRefNo && pRefNo === cleanTarget)
            );
          });
          if (product) setSelectedProduct(product);
        }

        if (customer) {
          setCustomerInfo(prev => ({
            ...prev, name: customer.name || "", surname: customer.surname || "", phone: customer.phone || "",
            address: customer.address || "", email: customer.email || "", country: customer.country || "",
            city: customer.city || "", tc_id: customer.tc_id || "", is_corporate: customer.is_corporate || false,
          }));
        }
      } catch (err: any) {
        setError(err.message || t.dashboard.storeLoadingError);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [slug, customer?.id]);

  const storeType = getStoreType(store);
  const isDeveloperProject =
    storeType === "developer_project" ||
    store?.store_type === "developer_project" ||
    store?.page_layout_settings?.sector === "developer_project" ||
    String(store?.slug || "").toLowerCase().includes("cyprus-constructions");
  const isPortfolio = storeType === "real_estate" || storeType === "automotive";
  const isCafeRestaurant = storeType === "cafe_restaurant" || sector === "cafe_restaurant";
  const isCorporateWebsite = storeType === "corporate_website" || sector === "corporate_website";

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
        <p className="text-gray-600 font-medium">{t.dashboard.storeLoading}</p>
      </div>
    </div>
  );

  if (!store || error) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center">
        <AlertCircle className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">{t.dashboard.errorOccurred}</h2>
        <p className="text-gray-600 mb-6">{error || t.dashboard.storeNotFound}</p>
        <button onClick={() => navigate("/")} className="w-full py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-colors">
          {t.dashboard.backToHome}
        </button>
      </div>
    </div>
  );

  const seoHelmetNode = (
    <StoreShowcaseSeoHelmet
      store={store}
      products={products}
      selectedProduct={selectedProduct}
      customSlug={customSlug}
      slug={slug}
      lang={lang}
      isTr={isTr}
      storeType={storeType}
      isPortfolio={isPortfolio}
      isCafeRestaurant={isCafeRestaurant}
    />
  );

  const sharedStorefrontModals = (
    <StoreShowcaseSharedModals
      store={store}
      products={products}
      lang={lang}
      isTr={isTr}
      searchParams={searchParams}
      isDeveloperProject={isDeveloperProject}
      isCorporateWebsite={isCorporateWebsite}
      isCafeRestaurant={isCafeRestaurant}
      isPortfolio={isPortfolio}
      customer={customer}
      setCustomer={setCustomer}
      customerInfo={customerInfo}
      setCustomerInfo={setCustomerInfo}
      basket={basket}
      basketItemPrices={basketItemPrices}
      basketSubtotal={basketSubtotal}
      basketShippingTotal={basketShippingTotal}
      basketTotal={basketTotal}
      paymentMethod={paymentMethod}
      addToBasket={addToBasket}
      setSelectedProduct={setSelectedProduct}
      showProfileModal={showProfileModal}
      setShowProfileModal={setShowProfileModal}
      profileModalTab={profileModalTab}
      showFaq={showFaq}
      setShowFaq={setShowFaq}
      showBlog={showBlog}
      setShowBlog={setShowBlog}
      selectedBlogPost={selectedBlogPost}
      setSelectedBlogPost={setSelectedBlogPost}
      showLegal={showLegal}
      setShowLegal={setShowLegal}
      showAuthModal={showAuthModal}
      setShowAuthModal={setShowAuthModal}
      authMode={authMode}
      setAuthMode={setAuthMode}
      authError={authError}
      setAuthError={setAuthError}
      handleCustomerLogin={handleCustomerLogin}
      handleCustomerRegister={handleCustomerRegister}
      handleSocialLoginSuccess={handleSocialLoginSuccess}
      showAboutModal={showAboutModal}
      setShowAboutModal={setShowAboutModal}
      showStoreLocatorModal={showStoreLocatorModal}
      setShowStoreLocatorModal={setShowStoreLocatorModal}
      showOrderTrackingModal={showOrderTrackingModal}
      setShowOrderTrackingModal={setShowOrderTrackingModal}
      initialTrackOrderNo={initialTrackOrderNo}
    />
  );

  if (isDeveloperProject) {
    return (
      <ErrorBoundary lang={lang}>
        {seoHelmetNode}
        <ModernDeveloperProjectLayout store={store} products={products} lang={lang} />
        {sharedStorefrontModals}
      </ErrorBoundary>
    );
  }

  if (isCorporateWebsite) {
    return (
      <ErrorBoundary lang={lang}>
        {seoHelmetNode}
        <ModernCorporateWebsiteLayout store={store} lang={lang} />
        {sharedStorefrontModals}
      </ErrorBoundary>
    );
  }

  if (isCafeRestaurant) {
    return (
      <ErrorBoundary lang={lang}>
        {seoHelmetNode}
        <div className="relative min-h-screen bg-stone-50 overflow-x-hidden font-sans">
          <ModernCafeRestaurantLayout
            store={store}
            products={products}
            onViewProduct={setSelectedProduct}
            lang={lang}
            t={t}
          />
          <AnimatePresence>
            {selectedProduct && (
              <Suspense fallback={null}>
                <ProductDetailModal
                  product={selectedProduct} store={store} t={t} slug={slug}
                  onClose={handleCloseProductModal} addToBasket={addToBasket}
                  primaryColor={primaryColor} isLuxury={isLuxury} sector={sector}
                  showAboutModal={showAboutModal} setShowAboutModal={setShowAboutModal}
                  allProducts={products} onNavigateProduct={setSelectedProduct}
                />
              </Suspense>
            )}
          </AnimatePresence>
          {sharedStorefrontModals}
        </div>
      </ErrorBoundary>
    );
  }

  if (isPortfolio) {
    return (
      <ErrorBoundary lang={lang}>
        {seoHelmetNode}
        <div className="relative min-h-screen bg-slate-50 overflow-x-hidden font-sans">
          {storeType === "automotive" ? (
            <ModernAutomotiveLayout store={store} products={products} radarNews={radarNews} onViewProduct={setSelectedProduct} />
          ) : (
            <ModernRealEstateLayout store={store} products={products} radarNews={radarNews} onViewProduct={setSelectedProduct} />
          )}
          <AnimatePresence>
            {selectedProduct && (
              <Suspense fallback={null}>
                <ProductDetailModal
                  product={selectedProduct} store={store} t={t} slug={slug}
                  onClose={handleCloseProductModal} addToBasket={addToBasket}
                  primaryColor={primaryColor} isLuxury={isLuxury} sector={sector}
                  showAboutModal={showAboutModal} setShowAboutModal={setShowAboutModal}
                  allProducts={products} onNavigateProduct={setSelectedProduct}
                />
              </Suspense>
            )}
          </AnimatePresence>
          {sharedStorefrontModals}
        </div>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary lang={lang}>
      {seoHelmetNode}
      <StoreShowcaseShopRenderer
        store={store}
        products={products}
        slug={slug}
        lang={lang}
        t={t}
        navigate={navigate}
        searchParams={searchParams}
        getStorePath={getStorePath}
        theme={theme}
        setTheme={setTheme}
        resolvedNetflixConfig={resolvedNetflixConfig}
        primaryColor={primaryColor}
        isLuxury={isLuxury}
        sector={sector}
        isProfileView={isProfileView}
        isOrdersView={isOrdersView}
        isReturnView={isReturnView}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        isAccountMenuOpen={isAccountMenuOpen}
        setIsAccountMenuOpen={setIsAccountMenuOpen}
        accountMenuRef={accountMenuRef}
        customerProfile={customerProfile}
        profileEditForm={profileEditForm}
        setProfileEditForm={setProfileEditForm}
        isEditingProfile={isEditingProfile}
        setIsEditingProfile={setIsEditingProfile}
        orders={orders}
        loadingOrders={loadingOrders}
        customer={customer}
        setCustomer={setCustomer}
        customerInfo={customerInfo}
        setCustomerInfo={setCustomerInfo}
        applyAuthenticatedCustomer={applyAuthenticatedCustomer}
        handleSocialLoginSuccess={handleSocialLoginSuccess}
        setShowAuthModal={setShowAuthModal}
        setAuthMode={setAuthMode}
        setShowAboutModal={setShowAboutModal}
        showAboutModal={showAboutModal}
        setShowStoreLocatorModal={setShowStoreLocatorModal}
        setShowBlog={setShowBlog}
        setShowLegal={setShowLegal}
        setProfileModalTab={setProfileModalTab}
        setShowProfileModal={setShowProfileModal}
        selectedProduct={selectedProduct}
        setSelectedProduct={setSelectedProduct}
        activeModalProducts={activeModalProducts}
        setActiveModalProducts={setActiveModalProducts}
        handleCloseProductModal={handleCloseProductModal}
        basket={basket}
        setBasket={setBasket}
        addToBasket={addToBasket}
        isBasketOpen={isBasketOpen}
        setIsBasketOpen={setIsBasketOpen}
        isCheckoutModalOpen={isCheckoutModalOpen}
        setIsCheckoutModalOpen={setIsCheckoutModalOpen}
        checkoutStatus={checkoutStatus}
        setCheckoutStatus={setCheckoutStatus}
        basketByBranch={basketByBranch}
        basketCount={basketCount}
        basketTotal={basketTotal}
        basketSubtotal={basketSubtotal}
        basketShippingTotal={basketShippingTotal}
        basketItemPrices={basketItemPrices}
        paymentMethod={paymentMethod}
        setPaymentMethod={setPaymentMethod}
        selectedBankAccountId={selectedBankAccountId}
        setSelectedBankAccountId={setSelectedBankAccountId}
        checkoutPaymentCurrency={checkoutPaymentCurrency}
        setCheckoutPaymentCurrency={setCheckoutPaymentCurrency}
        availableWebPayCurrencies={availableWebPayCurrencies}
        paymentReceiptData={paymentReceiptData}
        setPaymentReceiptData={setPaymentReceiptData}
        paymentReceiptName={paymentReceiptName}
        setPaymentReceiptName={setPaymentReceiptName}
        orderSummary={orderSummary}
        setOrderSummary={setOrderSummary}
        iyzicoPaymentUrl={iyzicoPaymentUrl}
        orderError={orderError}
        setOrderError={setOrderError}
        handleCheckout={handleCheckout}
        sharedStorefrontModals={sharedStorefrontModals}
      />
    </ErrorBoundary>
  );
};

export default StoreShowcase;
