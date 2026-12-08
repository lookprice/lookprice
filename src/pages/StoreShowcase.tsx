import React, { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { useParams, useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { motion, AnimatePresence } from "motion/react";
import { getExchangeRate } from "../services/currencyService";
import {
  ShoppingBasket,
  ChevronRight,
  MessageCircle,
  Package,
  AlertCircle,
  Loader2
} from "lucide-react";
import { api } from "../services/api";
import { useLanguage } from "@/contexts/LanguageContext";
import { translations } from "@/translations";
import { ModernRealEstateLayout } from "../components/ModernRealEstateLayout";
import { ModernAutomotiveLayout } from "../components/ModernAutomotiveLayout";
import { ModernCafeRestaurantLayout } from "../components/ModernCafeRestaurantLayout";
import { BookstoreNetflixLayout } from "../components/BookstoreNetflixLayout";
import { ShopNetflixLayout } from "../components/ShopNetflixLayout";
import { ModernCorporateWebsiteLayout } from "../components/ModernCorporateWebsiteLayout";
import { ModernDeveloperProjectLayout } from "../components/ModernDeveloperProjectLayout";
import ErrorBoundary from "../components/ErrorBoundary";

// Types
import {
  Product,
  Store as StoreInfo,
  BlogPost
} from "../types";

// Modular Components
import { AuthModal } from '../components/showcase/AuthModal';
import { CustomerProfileModal } from '../components/showcase/CustomerProfileModal';
import { CheckoutModal } from '../components/showcase/CheckoutModal';
import { normalizeCurrencyCode } from '../utils/currencyConversion';
import { BasketSidebar } from '../components/showcase/BasketSidebar';
import { DiscoverModal } from '../components/showcase/DiscoverModal';
import { FAQModal } from '../components/showcase/FAQModal';
import { BlogModal } from '../components/showcase/BlogModal';
import { LegalModal } from '../components/showcase/LegalModal';
import { LegalDocType } from '../utils/shopLegalGenerator';
import { AboutModal } from '../components/showcase/AboutModal';
import { StoreHeader } from '../components/showcase/StoreHeader';
import { StoreFooter } from '../components/showcase/StoreFooter';
import { CustomerAccountView } from '../components/showcase/CustomerAccountView';
import { NewsletterSection } from '../components/showcase/NewsletterSection';
import { ShowcaseSidebar } from '../components/showcase/ShowcaseSidebar';
import { MobileFiltersModal } from '../components/showcase/MobileFiltersModal';
import { PortfolioFilters } from '../components/showcase/PortfolioFilters';
import { ProductListHeader } from '../components/showcase/ProductListHeader';
import { StoreBlogPosts } from '../components/showcase/StoreBlogPosts';
import { StoreSections } from '../components/showcase/StoreSections';
import { Pagination } from '../components/showcase/Pagination';
import { ProductCard } from "../components/ProductCard";
import { StorefrontGlobalWidgets } from "../components/showcase/StorefrontGlobalWidgets";
import { OrderTrackingModal } from "../components/showcase/OrderTrackingModal";
import { bookstoreInteraction } from "../services/bookstoreInteractionService";

// Utilities
import { getStoreType, isBookstoreStore } from "../utils/storeType";
import { matchProductSearch } from "../lib/searchUtils";
import { getLocalizedProductName, getLocalizedProductDescription, getLocalizedStoreText } from "../utils/storefrontTranslation";
import { getStorefrontArchitecture } from "../utils/shopFacetEngine";

const StoreMapSection = React.lazy(() => import("../components/StoreMapSection").then(m => ({ default: m.StoreMapSection })));
const ProductDetailModal = React.lazy(() => import("../components/ProductDetailModal").then(m => ({ default: m.ProductDetailModal })));
const StoreLocatorModal = React.lazy(() => import("../components/StoreLocatorModal").then(m => ({ default: m.StoreLocatorModal })));
const ShopSuperAppLayout = React.lazy(() => import("../components/themes/ShopSuperAppLayout").then(m => ({ default: m.ShopSuperAppLayout })));
const ShopLookbookFeedLayout = React.lazy(() => import("../components/themes/ShopLookbookFeedLayout").then(m => ({ default: m.ShopLookbookFeedLayout })));
const ShopProTechLayout = React.lazy(() => import("../components/themes/ShopProTechLayout").then(m => ({ default: m.ShopProTechLayout })));
const ShopMinimalCapsuleLayout = React.lazy(() => import("../components/themes/ShopMinimalCapsuleLayout").then(m => ({ default: m.ShopMinimalCapsuleLayout })));

interface BasketItem extends Product {
  quantity: number;
}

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
  const [isBasketOpen, setIsBasketOpen] = useState(false);
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const accountMenuRef = React.useRef<HTMLDivElement>(null);

  const brandLabel = store?.brand_label || (lang === "tr" ? "Marka" : "Brand");
  const brandsLabel = store?.brand_label ? store.brand_label.toUpperCase() : (lang === "tr" ? "MARKALAR" : "BRANDS");
  const categoriesLabel = store?.category_label ? store.category_label.toUpperCase() : (lang === "tr" ? "KATEGORİLER" : "CATEGORIES");

  const [checkoutStatus, setCheckoutStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const basketByBranch = React.useMemo(() => {
    const groups: Record<string, BasketItem[]> = {};
    basket.forEach((item) => {
      const branch = item.branch_name || store?.name || "Ana Şube";
      if (!groups[branch]) groups[branch] = [];
      groups[branch].push(item);
    });
    return groups;
  }, [basket, store?.name]);

  const [customerProfile, setCustomerProfile] = useState<any>(null);
  const [customerToken, setCustomerToken] = useState<string | null>(localStorage.getItem("customerToken"));
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileEditForm, setProfileEditForm] = useState<any>({});
  const [categorySearch, setCategorySearch] = useState("");
  const [brandSearch, setBrandSearch] = useState("");
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [showAllBrands, setShowAllBrands] = useState(false);

  // Portfolio-specific filter states
  const [portfolioType, setPortfolioType] = useState<"all" | "real_estate" | "otomobil" | "hafif_ticari" | "motorcycle" | "marine" | "construction" | "agricultural" | "other">("all");
  const [portfolioMinPrice, setPortfolioMinPrice] = useState("");
  const [portfolioMaxPrice, setPortfolioMaxPrice] = useState("");
  const [portfolioRooms, setPortfolioRooms] = useState("all");
  const [portfolioMinM2, setPortfolioMinM2] = useState("");

  const [customerInfo, setCustomerInfo] = useState({
    name: "", surname: "", phone: "", address: "", district: "", email: "", password: "", passwordConfirm: "",
    country: "", city: "", tc_id: "", is_corporate: false, marketing_email: false, marketing_sms: false,
    accept_terms: false, createAccount: false,
  });

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedSubCategory, setSelectedSubCategory] = useState<string | null>(null);
  const [selectedBrand, setSelectedBrand] = useState<string | null>(null);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [activeModalProducts, setActiveModalProducts] = useState<Product[]>([]);
  const [sortBy, setSortBy] = useState<"default" | "priceAsc" | "priceDesc">("default");
  const [paymentMethod, setPaymentMethod] = useState<"credit_card" | "bank_transfer" | "cod" | "cash_on_delivery" | "payoneer" | "paypal" | "iyzico" | "store_reservation">("credit_card");
  const [selectedBankAccountId, setSelectedBankAccountId] = useState<number | null>(null);
  const [checkoutPaymentCurrency, setCheckoutPaymentCurrency] = useState<string>("TRY");
  const [paymentReceiptData, setPaymentReceiptData] = useState<string | null>(null);
  const [paymentReceiptName, setPaymentReceiptName] = useState<string | null>(null);
  const [orderSummary, setOrderSummary] = useState<any>(null);
  const [iyzicoPaymentUrl, setIyzicoPaymentUrl] = useState<string | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);

  const storeBaseCurrency = normalizeCurrencyCode(store?.default_currency || store?.currency || "TRY");
  const availableWebPayCurrencies = React.useMemo(() => {
    if (!store) return [storeBaseCurrency];
    const ps = store.payment_settings || {};
    const allowConv = ps.allow_web_currency_conversion !== false;
    if (storeBaseCurrency === "TRY" || !allowConv) return [storeBaseCurrency];
    const publicBanks = Array.isArray((store as any).public_bank_accounts) ? (store as any).public_bank_accounts : [];
    return Array.from(
      new Set([
        storeBaseCurrency,
        ...publicBanks.map((b: any) => normalizeCurrencyCode(b.currency || storeBaseCurrency)),
        ...(ps.iyzico_enabled ? ["TRY"] : []),
      ])
    );
  }, [store, storeBaseCurrency]);

  // Sync default payment method & payment currency strictly with active payment_settings from store panel
  useEffect(() => {
    if (!store) return;
    const ps = store.payment_settings || {};
    const cardEnabled = Boolean(
      ps.iyzico_enabled ||
      ps.credit_card_enabled === true ||
      ps.paytr_enabled ||
      ps.paypal_enabled ||
      ps.payoneer_enabled
    );
    const bankEnabled = Boolean(ps.bank_transfer_enabled);
    const codEnabled = Boolean(ps.cod_enabled);
    const reservationEnabled = Boolean(ps.store_reservation);

    const isCurrentValid =
      ((paymentMethod === "credit_card" || paymentMethod === "iyzico" || paymentMethod === "paypal" || paymentMethod === "payoneer") && cardEnabled) ||
      (paymentMethod === "bank_transfer" && bankEnabled) ||
      ((paymentMethod === "cod" || paymentMethod === "cash_on_delivery") && codEnabled) ||
      (paymentMethod === "store_reservation" && reservationEnabled);

    if (!isCurrentValid) {
      if (cardEnabled) setPaymentMethod("credit_card");
      else if (bankEnabled) setPaymentMethod("bank_transfer");
      else if (codEnabled) setPaymentMethod("cod");
      else if (reservationEnabled) setPaymentMethod("store_reservation");
    }

    if (!availableWebPayCurrencies.includes(checkoutPaymentCurrency)) {
      setCheckoutPaymentCurrency(storeBaseCurrency);
    }

    const publicBanks = Array.isArray((store as any).public_bank_accounts) ? (store as any).public_bank_accounts : [];
    if (publicBanks.length > 0 && (selectedBankAccountId === null || !publicBanks.some((b: any) => b.id === selectedBankAccountId))) {
      setSelectedBankAccountId(publicBanks[0].id);
    }
  }, [store, paymentMethod, selectedBankAccountId, availableWebPayCurrencies, checkoutPaymentCurrency, storeBaseCurrency]);
  const [customer, setCustomer] = useState<any>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileModalTab, setProfileModalTab] = useState<'profile' | 'orders'>('profile');
  const [showDiscoverModal, setShowDiscoverModal] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [showFaq, setShowFaq] = useState(false);
  const [showBlog, setShowBlog] = useState(false);
  const [selectedBlogPost, setSelectedBlogPost] = useState<BlogPost | null>(null);
  const [showLegal, setShowLegal] = useState<LegalDocType | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const ITEMS_PER_PAGE = 21;
  const [orders, setOrders] = useState<any[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const [showAboutModal, setShowAboutModal] = useState(false);
  const [showStoreLocatorModal, setShowStoreLocatorModal] = useState(false);
  const [showOrderTrackingModal, setShowOrderTrackingModal] = useState(false);
  const [initialTrackOrderNo, setInitialTrackOrderNo] = useState<string>('');
  const [authError, setAuthError] = useState<string | null>(null);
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

      // Key visitor toggle by configured operator mode so operator changes in ShopThemeStudio take immediate effect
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

      // Default to light for Gap Bilişim, otherwise dark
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

  useEffect(() => {
    try {
      const savedDraft = localStorage.getItem("lookprice_checkout_customer_draft");
      if (savedDraft) {
        const draft = JSON.parse(savedDraft);
        setCustomerInfo(prev => ({
          ...prev,
          name: draft.name || prev.name || '',
          surname: draft.surname || prev.surname || '',
          email: draft.email || prev.email || '',
          phone: draft.phone || prev.phone || '',
          address: draft.address || prev.address || '',
          district: draft.district || prev.district || '',
          city: draft.city || prev.city || '',
          country: draft.country || prev.country || 'Türkiye',
          tc_id: draft.tc_id || prev.tc_id || '',
          is_corporate: Boolean(draft.is_corporate ?? prev.is_corporate),
        }));
      }
    } catch (e) {}

    const savedCustomer = localStorage.getItem("customer");
    if (savedCustomer) {
      try {
        const parsed = JSON.parse(savedCustomer);
        setCustomer(parsed);
        const fullParts = String(parsed.full_name || parsed.name || '').trim().split(/\s+/).filter(Boolean);
        const resolvedName = parsed.name || (fullParts.length > 1 ? fullParts.slice(0, -1).join(' ') : (fullParts[0] || ''));
        const resolvedSurname = parsed.surname || (fullParts.length > 1 ? fullParts[fullParts.length - 1] : '');
        const cleanEmail = parsed.email && !String(parsed.email).endsWith('.local') ? parsed.email : '';
        setCustomerInfo(prev => ({
          ...prev,
          name: resolvedName || prev.name || '',
          surname: resolvedSurname || prev.surname || '',
          email: cleanEmail || prev.email || '',
          phone: parsed.phone || prev.phone || '',
          address: parsed.address || prev.address || '',
          district: parsed.district || prev.district || '',
          city: parsed.city || prev.city || '',
          country: parsed.country || prev.country || 'Türkiye',
          tc_id: parsed.tc_id || prev.tc_id || '',
          is_corporate: Boolean(parsed.is_corporate ?? prev.is_corporate),
        }));
      } catch (e) {}
    }
    if (slug) {
      const savedBasket = localStorage.getItem(`basket_${slug}`);
      if (savedBasket) {
        try { setBasket(JSON.parse(savedBasket)); } catch (e) {}
      }
    }
  }, [slug]);

  useEffect(() => {
    try {
      const { password, passwordConfirm, ...safeDraft } = customerInfo;
      localStorage.setItem("lookprice_checkout_customer_draft", JSON.stringify(safeDraft));
    } catch (e) {}
  }, [
    customerInfo.name,
    customerInfo.surname,
    customerInfo.email,
    customerInfo.phone,
    customerInfo.address,
    customerInfo.district,
    customerInfo.city,
    customerInfo.country,
    customerInfo.tc_id,
    customerInfo.is_corporate
  ]);

  useEffect(() => {
    if (slug) {
      localStorage.setItem(`basket_${slug}`, JSON.stringify(basket));
    }
  }, [basket, slug]);

  // React Router-compliant modal and overlay history tracking (Rule 7 & UX Enhancement)
  const productParam = searchParams.get("product");
  const modalParam = searchParams.get("modal");

  // Track if product modal was initially opened or navigating internally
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
      // Only remove '?product=' when closing a previously opened product modal,
      // NEVER on initial mount while products are still being fetched from the API!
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

  // Direct modal close handler that immediately clears state and URL params on X / backdrop click
  const handleCloseProductModal = useCallback(() => {
    setSelectedProduct(null);
    isProductModalOpenRef.current = false;
    // Always navigate back to the store clean root when closing a direct product landing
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
    } else {
      if (selectedProduct) {
        setSelectedProduct(null);
        isProductModalOpenRef.current = false;
      }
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
    } else {
      if (searchParams.has("modal")) {
        setSearchParams(prev => {
          prev.delete("modal");
          return prev;
        }, { replace: true });
      }
    }
  }, [activeModalName]);

  // Sync back from URL parameter '?modal=overlayName' to state
  useEffect(() => {
    if (!modalParam) {
      // Close all non-product overlays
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
        // Find blog post if store loaded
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

  // Listen for global 'open-store-legal-modal' and 'open-store-overlay-modal' events from any sectoral layout or footer
  useEffect(() => {
    const handleOpenLegal = (e: Event) => {
      const customEvent = e as CustomEvent<LegalDocType>;
      if (customEvent.detail) {
        setShowLegal(customEvent.detail);
      }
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
  }, [customer]);

  // Sync cart with DB on change
  useEffect(() => {
    if (customer && store && basket.length > 0) {
      api.saveCustomerCart({
        customerId: customer.id,
        storeId: store.id,
        items: basket
      });
    }
  }, [basket, customer, store]);

  // Fetch cart & sync favorites on login
  useEffect(() => {
    const fetchCartAndFavorites = async () => {
      if (customer && store) {
        bookstoreInteraction.syncFavoritesWithAccount(store.id).catch(() => {});
        const res = await api.getCustomerCart(customer.id);
        if (res.items && res.items.length > 0) {
          setBasket(res.items);
        }
      }
    };
    fetchCartAndFavorites();
  }, [customer, store]);

  const applyAuthenticatedCustomer = useCallback(async (token: string, customerObj: any) => {
    localStorage.setItem("customerToken", token);
    localStorage.setItem("customer", JSON.stringify(customerObj));
    setCustomerToken(token);
    setCustomer(customerObj);
    setShowAuthModal(false);
    setAuthError(null);

    if (store?.id) {
      bookstoreInteraction.syncFavoritesWithAccount(store.id).catch(() => {});
    }

    try {
      const cartRes = await api.getCustomerCart(customerObj.id);
      if (cartRes.items && cartRes.items.length > 0) {
        setBasket((prev: any[]) => (prev && prev.length > 0 ? prev : cartRes.items));
      }
    } catch {}

    const fullParts = String(customerObj.full_name || customerObj.name || '').trim().split(/\s+/).filter(Boolean);
    const resolvedName = customerObj.name || (fullParts.length > 1 ? fullParts.slice(0, -1).join(' ') : (fullParts[0] || ''));
    const resolvedSurname = customerObj.surname || (fullParts.length > 1 ? fullParts[fullParts.length - 1] : '');
    const cleanEmail = customerObj.email && !String(customerObj.email).endsWith('.local') ? customerObj.email : '';

    setCustomerInfo(prev => ({
      ...prev,
      name: resolvedName || prev.name || '',
      surname: resolvedSurname || prev.surname || '',
      email: cleanEmail || prev.email || '',
      phone: customerObj.phone || prev.phone || '',
      address: customerObj.address || prev.address || '',
      district: customerObj.district || prev.district || '',
      city: customerObj.city || prev.city || '',
      country: customerObj.country || prev.country || 'Türkiye',
      tc_id: (customerObj.tc_id && customerObj.tc_id !== '11111111111' ? customerObj.tc_id : '') || prev.tc_id || '',
      is_corporate: Boolean(customerObj.is_corporate ?? prev.is_corporate),
    }));
  }, [store?.id]);

  // Exchange single-use cross-domain/mobile OAuth handoff code (?social_auth_code=...) & support ?track= deep-link
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const socialAuthCode = params.get("social_auth_code");
    const trackParam = params.get("track");

    if (socialAuthCode) {
      params.delete("social_auth_code");
      const nextUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}${window.location.hash || ''}`;
      window.history.replaceState({}, '', nextUrl);
      api.exchangeCustomerOAuthCode(socialAuthCode)
        .then((res: any) => {
          if (res?.token && res?.customer) {
            applyAuthenticatedCustomer(res.token, res.customer);
          }
        })
        .catch(() => {});
    }

    if (trackParam) {
      setInitialTrackOrderNo(trackParam.replace(/^#/, '').trim());
      setShowOrderTrackingModal(true);
    }

    let bc: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        bc = new BroadcastChannel('lookprice_customer_oauth');
        bc.onmessage = (event) => {
          if (event.data?.type === 'CUSTOMER_SOCIAL_AUTH_SUCCESS' && event.data?.token && event.data?.customer) {
            applyAuthenticatedCustomer(event.data.token, event.data.customer);
          }
        };
      }
    } catch {}

    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'lookprice_social_auth_sync' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed?.data?.token && parsed?.data?.customer) {
            applyAuthenticatedCustomer(parsed.data.token, parsed.data.customer);
          }
        } catch {}
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      if (bc) bc.close();
      window.removeEventListener('storage', handleStorage);
    };
  }, [applyAuthenticatedCustomer]);

  const handleSocialLoginSuccess = useCallback((data: { token: string; customer: any }) => {
    if (data?.token && data?.customer) {
      applyAuthenticatedCustomer(data.token, data.customer);
    }
  }, [applyAuthenticatedCustomer]);

  const handleCustomerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!store) return;
    setAuthError(null);
    try {
      const identifier = String(customerInfo.email || '').trim();
      const res = await api.customerLogin({
        storeId: store.id,
        identifier,
        email: identifier,
        password: customerInfo.password,
      });
      if (res.error) throw new Error(res.error);
      if (res.token) {
        await applyAuthenticatedCustomer(res.token, res.customer);
      }
    } catch (err: any) {
      setAuthError(err.message || (lang === "tr" ? "Giriş başarısız. Bilgilerinizi kontrol edin." : "Login failed."));
    }
  };

  const handleCustomerRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!store) return;
    setAuthError(null);
    if (!customerInfo.password || customerInfo.password.length < 6) {
      setAuthError(lang === "tr" ? "Şifre en az 6 karakter olmalıdır." : "Password must be at least 6 characters.");
      return;
    }
    if (customerInfo.password !== customerInfo.passwordConfirm) {
      setAuthError(lang === "tr" ? "Girdiğiniz şifreler eşleşmiyor." : "Passwords do not match.");
      return;
    }
    try {
      const res = await api.customerRegister({
        storeId: store.id,
        name: customerInfo.name,
        surname: customerInfo.surname,
        email: customerInfo.email,
        password: customerInfo.password,
        phone: customerInfo.phone,
        address: customerInfo.address,
        city: customerInfo.city,
        country: customerInfo.country,
        tc_id: customerInfo.tc_id,
        is_corporate: customerInfo.is_corporate,
        marketing_email: customerInfo.marketing_email,
        marketing_sms: customerInfo.marketing_sms,
      });
      if (res.error) throw new Error(res.error);
      if (res.token && res.customer) {
        await applyAuthenticatedCustomer(res.token, res.customer);
      } else {
        setAuthMode("login");
      }
    } catch (err: any) {
      setAuthError(err.message || (lang === "tr" ? "Kayıt başarısız." : "Registration failed."));
    }
  };

  useEffect(() => {
    if (!store) return;
    
    const metaSettings = typeof store.meta_settings === 'string' ? JSON.parse(store.meta_settings) : (store.meta_settings || {});
    const sType = metaSettings.sector || 'general';
    const isRealEstate = store.name.toLowerCase().includes("emlak") || 
                         store.name.toLowerCase().includes("investment") || 
                         store.name.toLowerCase().includes("gayrimenkul") || 
                         store.name.toLowerCase().includes("portfolio") || 
                         sType === "real_estate";
    
    const isAutomotive = store.name.toLowerCase().includes("oto") || 
                         store.name.toLowerCase().includes("galeri") ||
                         sType === "automotive";

    let titleSuffix = store.hero_title;
    if (!titleSuffix) {
      if (isRealEstate) titleSuffix = "Seçkin Gayrimenkul & Yatırım Portföyü";
      else if (isAutomotive) titleSuffix = "Güvenilir Otomotiv & Araç Portföyü";
      else titleSuffix = "Online Katalog & Alışveriş";
    }

    if (selectedProduct) {
      document.title = `${selectedProduct.name} | ${store.name}`;
    } else {
      document.title = `${store.name} | ${titleSuffix}`;
    }
  }, [selectedProduct, store]);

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
          try { parsedLayout = JSON.parse(parsedLayout); } catch (e) { parsedLayout = null; }
        }

        const defaultSections = [{ id: 'hero', type: 'hero', enabled: true }, { id: 'featured', type: 'featured', enabled: true }, { id: 'blog', type: 'blog', enabled: true }, { id: 'about', type: 'about', enabled: true }, { id: 'contact', type: 'contact', enabled: true }];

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
          try { storeRes.menu_links = JSON.parse(storeRes.menu_links); } catch (e) { storeRes.menu_links = []; }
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

        // Set rich default storefront title
        const metaSettings = typeof storeRes.meta_settings === 'string' ? JSON.parse(storeRes.meta_settings) : (storeRes.meta_settings || {});
        const sector = metaSettings.sector || 'general';
        const isRealEstate = storeRes.name.toLowerCase().includes("emlak") || 
                             storeRes.name.toLowerCase().includes("investment") || 
                             storeRes.name.toLowerCase().includes("gayrimenkul") || 
                             storeRes.name.toLowerCase().includes("portfolio") || 
                             sector === "real_estate";
        
        const isAutomotive = storeRes.name.toLowerCase().includes("oto") || 
                             storeRes.name.toLowerCase().includes("galeri") ||
                             sector === "automotive";

        let titleSuffix = storeRes.hero_title;
        if (!titleSuffix) {
          if (isRealEstate) titleSuffix = "Seçkin Gayrimenkul & Yatırım Portföyü";
          else if (isAutomotive) titleSuffix = "Güvenilir Otomotiv & Araç Portföyü";
          else titleSuffix = "Online Katalog & Alışveriş";
        }
        document.title = `${storeRes.name} | ${titleSuffix}`;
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

  const addToBasket = (product: Product & { selectedVariant?: any; selected_variant_name?: string; selected_variant_id?: any }) => {
    setBasket((prev) => {
      const variantObj = product.selectedVariant || null;
      const variantName = product.selected_variant_name || (variantObj ? variantObj.name : null);
      const variantId = product.selected_variant_id || (variantObj ? variantObj.id : null);
      const variantPrice = product.price;

      const cartKey = `${product.id}_${variantName || 'default'}_${product.branch_name || 'main'}`;

      const existingIndex = prev.findIndex((item: any) => 
        (item.cart_key ? item.cart_key === cartKey : (item.id === product.id && item.selected_variant_name === variantName))
      );

      if (existingIndex > -1) {
        return prev.map((item: any, idx: number) => 
          idx === existingIndex ? { ...item, quantity: item.quantity + 1 } : item
        );
      }

      const displayName = variantName ? `${product.name} (${variantName})` : product.name;

      return [...prev, {
        ...product,
        cart_key: cartKey,
        title: displayName,
        name: displayName,
        price: variantPrice,
        quantity: 1,
        selectedVariant: variantObj,
        selected_variant_name: variantName,
        selected_variant_id: variantId,
        variant_barcode: variantObj?.barcode || null
      }];
    });
  };

  const [basketTotal, setBasketTotal] = useState(0);
  const [basketSubtotal, setBasketSubtotal] = useState(0);
  const [basketShippingTotal, setBasketShippingTotal] = useState(0);
  const basketCount = basket.reduce((sum, item) => sum + item.quantity, 0);
  const [basketItemPrices, setBasketItemPrices] = useState<Record<string | number, number>>({});

  useEffect(() => {
    const calculateTotal = async () => {
      if (!store?.currency) return;
      let subtotal = 0;
      let maxShippingCost = 0;
      const newPrices: Record<string | number, number> = {};

      for (const item of basket) {
        const itemPrice = Number(item.price) || 0;
        let shippingCost = 0;
        let matchedProfile: any = null;

        if (item.shipping_profile_id && store.shipping_profiles) {
          matchedProfile = store.shipping_profiles.find((p: any) => String(p.id) === String(item.shipping_profile_id));
        }

        if (!matchedProfile && store.shipping_profiles) {
          const itemCat = String(item.category || "").trim().toLowerCase();
          const itemSubcat = String(item.sub_category || "").trim().toLowerCase();
          for (const p of store.shipping_profiles) {
            if (p.sub_categories_str && itemSubcat) {
              const subcats = p.sub_categories_str.split(",").map((s: string) => s.trim().toLowerCase()).filter(Boolean);
              if (subcats.includes(itemSubcat)) { matchedProfile = p; break; }
            }
            if (p.categories_str && itemCat) {
              const cats = p.categories_str.split(",").map((s: string) => s.trim().toLowerCase()).filter(Boolean);
              if (cats.includes(itemCat)) matchedProfile = p;
            }
          }
        }

        if (matchedProfile) {
          let profileCost = Number(matchedProfile.cost) || 0;
          if (matchedProfile.currency && matchedProfile.currency !== store.currency) {
            const sRate = await getExchangeRate(matchedProfile.currency, store.currency);
            profileCost = profileCost * sRate;
          }
          shippingCost = profileCost;
        }

        if (shippingCost > maxShippingCost) maxShippingCost = shippingCost;
        let convertedItemPrice = itemPrice;
        if (item.currency && item.currency !== store.currency) {
          const rate = await getExchangeRate(item.currency, store.currency);
          convertedItemPrice = itemPrice * rate;
        }
        const itemKey = (item as any).cart_key || item.id;
        newPrices[itemKey] = convertedItemPrice;
        subtotal += convertedItemPrice * item.quantity;
      }

      setBasketItemPrices(newPrices);
      setBasketSubtotal(subtotal);
      setBasketShippingTotal(maxShippingCost);
      setBasketTotal(subtotal + maxShippingCost);
    };
    calculateTotal();
  }, [basket, store?.currency, store?.shipping_profiles]);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!store || basket.length === 0) return;
    const formData = new FormData(e.target as HTMLFormElement);
    const selectedLocation = formData.get("selected_store_location");

    if (paymentMethod === "store_reservation" && ((store?.locations && store.locations.length > 0) || (store?.branches && store.branches.length > 0)) && !selectedLocation) {
      setOrderError(lang === "tr" ? "Lütfen bir mağaza seçin." : "Please select a store.");
      return;
    }

    if (
      paymentMethod === "bank_transfer" &&
      store?.payment_settings?.bank_transfer_receipt_mode === "required" &&
      !paymentReceiptData
    ) {
      setOrderError(
        lang === "tr"
          ? "Banka havalesi ile siparişi tamamlamak için lütfen ödeme dekontunuzu yükleyin."
          : "Please upload your bank transfer receipt to complete the order."
      );
      return;
    }

    // Check if customer is already logged in (via state or localStorage)
    const activeCustomer = customer || (typeof window !== "undefined" && localStorage.getItem("customer") ? JSON.parse(localStorage.getItem("customer") || "null") : null);
    if (!activeCustomer) {
      const phoneDigits = String(customerInfo.phone || "").replace(/\D/g, "");
      if (phoneDigits.length < 10) {
        setOrderError(
          lang === "tr"
            ? "Siparişinizi ve kargonuzu takip edebilmeniz için lütfen geçerli bir cep telefonu numarası girin."
            : "Please enter a valid mobile phone number to track your order."
        );
        return;
      }
      if (!customerInfo.password || String(customerInfo.password).trim().length < 4) {
        setOrderError(
          lang === "tr"
            ? "Sipariş takip hesabınız için lütfen en az 4 karakterli bir şifre / PIN belirleyin."
            : "Please set a password or PIN of at least 4 characters for your order tracking account."
        );
        return;
      }
    }

    setCheckoutStatus("loading");
    setOrderError(null);
    setOrderSummary(null);
    try {
      const itemsWithConvertedPrices = await Promise.all(basket.map(async (item: any) => {
        let finalPrice = Number(item.price) || 0;
        if (item.currency && item.currency !== store.currency) {
          const rate = await getExchangeRate(item.currency, store.currency);
          finalPrice = finalPrice * rate;
        }
        return {
          productId: item.id,
          name: item.name,
          barcode: item.variant_barcode || item.barcode,
          quantity: item.quantity,
          price: finalPrice,
          original_price: Number(item.price) || 0,
          original_currency: item.currency || store.currency || "TRY",
          tax_rate: item.tax_rate !== undefined && item.tax_rate !== null && item.tax_rate !== "" ? Number(item.tax_rate) : undefined,
          branch_name: item.branch_name,
          branch_id: item.store_id,
          selected_variant_id: item.selected_variant_id || item.selectedVariant?.id || null,
          selected_variant_name: item.selected_variant_name || item.selectedVariant?.name || null,
        };
      }));

      if (basketShippingTotal > 0) {
        itemsWithConvertedPrices.push({
          productId: null as any, name: lang === "tr" ? "Kargo Ücreti" : "Shipping Fee", barcode: "SHIPPING",
          quantity: 1, price: basketShippingTotal,
          original_price: basketShippingTotal,
          original_currency: store.currency || "TRY",
          tax_rate: store?.default_tax_rate !== undefined && store?.default_tax_rate !== null ? Number(store.default_tax_rate) : undefined,
          branch_name: "", branch_id: 0,
          selected_variant_id: null, selected_variant_name: null,
        });
      }

      const publicBanks = Array.isArray((store as any).public_bank_accounts) ? (store as any).public_bank_accounts : [];
      const effectiveBankAccountId =
        paymentMethod === "bank_transfer"
          ? (selectedBankAccountId ?? publicBanks[0]?.id ?? null)
          : null;

      const effectiveCheckoutPayCurr =
        paymentMethod === "credit_card" && Boolean(store?.payment_settings?.iyzico_enabled) && storeBaseCurrency !== "TRY"
          ? "TRY"
          : checkoutPaymentCurrency;

      const res = await api.createPublicSale({
        storeId: store.id, items: itemsWithConvertedPrices,
        customerName: `${customerInfo.name} ${customerInfo.surname}`.trim(),
        customerPhone: customerInfo.phone, customerEmail: customerInfo.email,
        customerPassword: !customer ? customerInfo.password : undefined,
        customerAddress: paymentMethod === "store_reservation" ? `Mağazadan Teslim: ${selectedLocation}` : customerInfo.address,
        customerDistrict: customerInfo.district,
        customerCity: customerInfo.city, customerCountry: customerInfo.country, customerTcId: customerInfo.tc_id,
        total: basketTotal, currency: storeBaseCurrency, paymentCurrency: effectiveCheckoutPayCurr, paymentMethod: paymentMethod,
        createAccount: !customer ? true : customerInfo.createAccount, customerId: customer?.id,
        selectedBankAccountId: effectiveBankAccountId,
        paymentReceiptData: paymentMethod === "bank_transfer" ? paymentReceiptData : null,
        paymentReceiptName: paymentMethod === "bank_transfer" ? paymentReceiptName : null,
      });

      if (res.error) throw new Error(res.error);

      // Immediately persist auto-created/linked customer session so customer stays logged in even across Iyzico 3DS redirect
      if (res.authToken && res.customer) {
        await applyAuthenticatedCustomer(res.authToken, res.customer);
      }

      if (res.paymentProvider === "iyzico" && res.initializeUrl) {
        const initRes = await fetch(res.initializeUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ saleId: res.saleId, paymentMethod: "iyzico" }),
        });
        const initData = await initRes.json();
        if (initData.success && (initData.paymentPageUrl || initData.payWithIyzicoPageUrl)) {
          const redirectUrl = initData.paymentPageUrl || initData.payWithIyzicoPageUrl;
          window.location.href = redirectUrl;
          return;
        } else {
          const detailedErr = initData.details ? `${initData.error || ''} (${initData.details})`.trim() : (initData.error || (lang === "tr" ? "İyzico Sanal POS hizmetimiz şu anda bakım / güncelleme aşamasındadır. Lütfen Banka Havalesi veya Kapıda Ödeme gibi alternatif ödeme yöntemlerimizi tercih ediniz." : "Iyzico payment could not be initialized. Please choose an alternative payment method."));
          throw new Error(detailedErr);
        }
      }

      if (res.redirectUrl) { window.location.href = res.redirectUrl; return; }
      setOrderSummary({
        saleId: res.saleId,
        items: itemsWithConvertedPrices,
        totalAmount: basketTotal,
        payableTotal: res.payableTotal ?? basketTotal,
        payableCurrency: res.payableCurrency || effectiveCheckoutPayCurr,
        originalTotal: res.originalTotal ?? basketTotal,
        originalCurrency: res.originalCurrency || storeBaseCurrency,
        appliedDisplayRate: res.appliedDisplayRate,
        paymentMethod,
        orderStatus: res.orderStatus || "pending",
        receiptStatus: res.receiptStatus || (paymentReceiptData ? "uploaded" : "none"),
        customerPhone: customerInfo.phone,
        customerEmail: customerInfo.email,
        selectedBankAccountId: effectiveBankAccountId,
      });
      setCheckoutStatus("success");
      setBasket([]);
      setPaymentReceiptData(null);
      setPaymentReceiptName(null);
      if (paymentMethod !== "bank_transfer") {
        setTimeout(() => { setIsCheckoutModalOpen(false); setCheckoutStatus("idle"); }, 3500);
      }
    } catch (err: any) {
      setCheckoutStatus("error");
      console.error("Checkout error:", err);
      // Explanatory messages for the user
      let userMessage = err.message || (lang === "tr" ? "Ödeme işlemi sırasında bir hata oluştu." : "An error occurred during payment.");
      if (!userMessage || userMessage.toLowerCase().includes("failed to fetch")) {
        userMessage = lang === "tr" 
          ? "İyzico Sanal POS hizmetimiz şu anda bakım / güncelleme aşamasındadır. Lütfen Banka Havalesi veya Kapıda Ödeme gibi alternatif ödeme yöntemlerimizi tercih ediniz."
          : "Our virtual POS payment service is currently under maintenance. Please choose an alternative payment method such as Bank Transfer or Cash on Delivery.";
      }
      setOrderError(userMessage);
    }
  };

  const storeType = getStoreType(store);
  const isDeveloperProject =
    storeType === "developer_project" ||
    store?.store_type === "developer_project" ||
    store?.page_layout_settings?.sector === "developer_project" ||
    String(store?.slug || "").toLowerCase().includes("cyprus-constructions");
  const isPortfolio = storeType === "real_estate" || storeType === "automotive";
  const isCafeRestaurant = storeType === "cafe_restaurant" || sector === "cafe_restaurant";
  const isCorporateWebsite = storeType === "corporate_website" || sector === "corporate_website";

  const operatorCatMeta = React.useMemo(() => {
    const raw = store?.branding?.operator_categories || store?.operator_categories;
    const orderedCats: string[] = [];
    const hiddenCats = new Set<string>();
    const subOrderByCat = new Map<string, string[]>();
    const hiddenSubsByCat = new Map<string, Set<string>>();

    if (Array.isArray(raw)) {
      raw.forEach((item: any) => {
        if (typeof item === "string") {
          const clean = item.trim();
          if (clean) orderedCats.push(clean);
        } else if (item && typeof item === "object" && item.name) {
          const catName = String(item.name).trim();
          if (!catName) return;
          const catKey = catName.toLocaleLowerCase("tr-TR");
          if (item.is_visible === false) {
            hiddenCats.add(catKey);
          } else {
            orderedCats.push(catName);
          }
          const subMeta = item.sub_category_meta && typeof item.sub_category_meta === "object" ? item.sub_category_meta : {};
          const hiddenSubSet = new Set<string>();
          Object.entries(subMeta).forEach(([subName, meta]: [string, any]) => {
            if (meta && meta.is_visible === false) {
              hiddenSubSet.add(subName.trim().toLocaleLowerCase("tr-TR"));
            }
          });
          if (hiddenSubSet.size > 0) hiddenSubsByCat.set(catKey, hiddenSubSet);
          if (Array.isArray(item.sub_categories)) {
            subOrderByCat.set(
              catKey,
              item.sub_categories
                .map((s: any) => String(s || "").trim())
                .filter((s: string) => s && !hiddenSubSet.has(s.toLocaleLowerCase("tr-TR")))
            );
          }
        }
      });
    }
    return { orderedCats, hiddenCats, subOrderByCat, hiddenSubsByCat };
  }, [store]);

  const categories = React.useMemo(() => {
    const rawCats = new Map<string, Set<string>>();
    products.forEach((p) => {
      if (p.is_web_sale === false) return;
      const cat = (p.category || "").trim() || t.dashboard.uncategorized;
      const catKey = cat.toLocaleLowerCase("tr-TR");
      if (p.category && operatorCatMeta.hiddenCats.has(catKey)) return;
      if (p.sub_category) {
        const subKey = String(p.sub_category).trim().toLocaleLowerCase("tr-TR");
        if (operatorCatMeta.hiddenSubsByCat.get(catKey)?.has(subKey)) return;
      }
      if (!rawCats.has(cat)) rawCats.set(cat, new Set());
      if (p.sub_category) rawCats.get(cat)!.add(p.sub_category);
    });

    const ordered = new Map<string, Set<string>>();
    const byLower = new Map<string, string>();
    rawCats.forEach((_, k) => byLower.set(k.toLocaleLowerCase("tr-TR"), k));

    const appendCat = (catName: string) => {
      const rawSubs = Array.from(rawCats.get(catName) || []);
      const opSubs = operatorCatMeta.subOrderByCat.get(catName.toLocaleLowerCase("tr-TR")) || [];
      const orderedSubs = new Set<string>();
      const subByLower = new Map<string, string>();
      rawSubs.forEach((s) => subByLower.set(s.toLocaleLowerCase("tr-TR"), s));
      opSubs.forEach((os) => {
        const matched = subByLower.get(os.toLocaleLowerCase("tr-TR"));
        if (matched) orderedSubs.add(matched);
      });
      rawSubs.forEach((s) => orderedSubs.add(s));
      ordered.set(catName, orderedSubs);
    };

    const used = new Set<string>();
    operatorCatMeta.orderedCats.forEach((opCat) => {
      const matched = byLower.get(opCat.toLocaleLowerCase("tr-TR"));
      if (matched && !used.has(matched)) {
        used.add(matched);
        appendCat(matched);
      }
    });
    rawCats.forEach((_, k) => {
      if (!used.has(k)) {
        used.add(k);
        appendCat(k);
      }
    });

    return ordered;
  }, [products, t, operatorCatMeta]);

  const brands = React.useMemo(() => {
    const b = new Set<string>();
    products.forEach((p) => {
      if (selectedCategory && (p.category || t.dashboard.uncategorized) !== selectedCategory && p.category_2 !== selectedCategory) return;
      if (selectedSubCategory && p.sub_category !== selectedSubCategory && (p as any).sub_category_2 !== selectedSubCategory) return;
      if (p.brand && String(p.brand).trim()) b.add(String(p.brand).trim());
    });
    return Array.from(b).sort();
  }, [products, selectedCategory, selectedSubCategory, t]);

  useEffect(() => {
    if (selectedBrand && !brands.includes(selectedBrand)) {
      setSelectedBrand(null);
    }
  }, [brands, selectedBrand]);

  const sortedAndFilteredProducts = React.useMemo(() => {
    let result = products.filter((p) => {
      if (p.is_web_sale === false) return false;
      if (p.status && (p.status === 'inactive' || p.status === 'draft' || p.status === 'passive')) return false;
      if (p.is_active === false) return false;
      if (p.barcode === '5704174182528') return false;

      if (p.category) {
        const catKey = String(p.category).trim().toLocaleLowerCase("tr-TR");
        if (operatorCatMeta.hiddenCats.has(catKey)) return false;
        if (p.sub_category) {
          const subKey = String(p.sub_category).trim().toLocaleLowerCase("tr-TR");
          if (operatorCatMeta.hiddenSubsByCat.get(catKey)?.has(subKey)) return false;
        }
      }

      const matchesSearch = matchProductSearch(p, searchQuery);

      const productCategory = p.category || t.dashboard.uncategorized;
      const matchesCategory = !selectedCategory || productCategory === selectedCategory;
      const matchesSubCategory = !selectedSubCategory || p.sub_category === selectedSubCategory;
      const matchesBrand = !selectedBrand || p.brand === selectedBrand;

      let matchesPortfolioType = true;
      if (isPortfolio) {
        if (portfolioType === "real_estate") matchesPortfolioType = p.type === "real_estate";
        else if (portfolioType !== "all") matchesPortfolioType = p.sector_data?.sub_sector === portfolioType;
      }

      let matchesMinPrice = !portfolioMinPrice || p.price >= Number(portfolioMinPrice);
      let matchesMaxPrice = !portfolioMaxPrice || p.price <= Number(portfolioMaxPrice);
      let matchesRooms = true;
      if (portfolioRooms !== "all" && p.type === "real_estate") {
        const pRooms = Number(p.sector_data?.rooms);
        if (portfolioRooms === "1") matchesRooms = pRooms === 1;
        else if (portfolioRooms === "2") matchesRooms = pRooms === 2;
        else if (portfolioRooms === "3") matchesRooms = pRooms === 3;
        else if (portfolioRooms === "4+") matchesRooms = pRooms >= 4;
      }
      let matchesMinM2 = !portfolioMinM2 || (p.type === "real_estate" && Number(p.sector_data?.square_meters) >= Number(portfolioMinM2));

      return matchesSearch && matchesCategory && matchesSubCategory && matchesBrand && matchesPortfolioType && matchesMinPrice && matchesMaxPrice && matchesRooms && matchesMinM2;
    });

    if (sortBy === "priceAsc") result.sort((a, b) => a.price - b.price);
    else if (sortBy === "priceDesc") result.sort((a, b) => b.price - a.price);
    return result;
  }, [products, searchQuery, selectedCategory, selectedSubCategory, selectedBrand, sortBy, portfolioType, portfolioMinPrice, portfolioMaxPrice, portfolioRooms, portfolioMinM2, t, operatorCatMeta]);

  const totalPages = Math.ceil(sortedAndFilteredProducts.length / ITEMS_PER_PAGE);
  const paginatedProducts = React.useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return sortedAndFilteredProducts.slice(start, start + ITEMS_PER_PAGE);
  }, [sortedAndFilteredProducts, currentPage]);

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

  const originUrl = typeof window !== "undefined" ? window.location.origin : "https://lookprice.net";
  const baseStoreHref = customSlug ? originUrl : `${originUrl}/s/${store.slug || slug}`;
  const rawMetaSettings = store.meta_settings || store.branding?.meta_settings || {};
  const resolvedMetaSettings = (() => {
    if (typeof rawMetaSettings === "string") {
      try { return JSON.parse(rawMetaSettings); } catch { return {}; }
    }
    return rawMetaSettings && typeof rawMetaSettings === "object" ? rawMetaSettings : {};
  })();

  const customMetaTitle = getLocalizedStoreText(store, "meta_title", lang) || String(resolvedMetaSettings.meta_title || store.branding?.meta_title || "").trim();
  const customMetaDescription = String(
    getLocalizedStoreText(store, "meta_description", lang) ||
    resolvedMetaSettings.meta_description ||
    store.branding?.meta_description ||
    getLocalizedStoreText(store, "about_text", lang) ||
    getLocalizedStoreText(store, "hero_subtitle", lang) ||
    (isTr
      ? `${store.name} resmi web sitesi ve dijital vitrini.`
      : `${store.name} official website and online store.`)
  ).trim();
  const customMetaKeywords = String(resolvedMetaSettings.meta_keywords || store.branding?.meta_keywords || "").trim();
  const gaMeasurementId = String(resolvedMetaSettings.ga_measurement_id || "").trim();
  const gtmId = String(resolvedMetaSettings.gtm_id || "").trim();
  const gscVerificationId = String(resolvedMetaSettings.gsc_id || "").trim();
  const fbPixelId = String(resolvedMetaSettings.pixel_id || store.branding?.pixel_id || "").trim();

  const localizedSelectedName = selectedProduct ? getLocalizedProductName(selectedProduct, lang) : "";
  const localizedSelectedDesc = selectedProduct ? getLocalizedProductDescription(selectedProduct, lang) : "";
  const localizedHeroTitle = getLocalizedStoreText(store, "hero_title", lang);

  const activeSeoTitle = selectedProduct
    ? `${localizedSelectedName} | ${store.name}`
    : customMetaTitle || `${store.name} | ${localizedHeroTitle || (
        storeType === "real_estate"
          ? (isTr ? "Seçkin Gayrimenkul & Yatırım Portföyü" : "Exclusive Real Estate & Investment Portfolio")
          : storeType === "automotive"
            ? (isTr ? "Güvenilir Otomotiv & Araç Portföyü" : "Trusted Automotive & Vehicle Portfolio")
            : isCafeRestaurant
              ? (isTr ? "Dijital Menü & Konaklama" : "Digital Menu & Hospitality")
              : (isTr ? "Resmi Online Mağaza & Ürün Kataloğu" : "Official Online Store & Product Catalog")
      )}`;
  const activeSeoDescription = selectedProduct
    ? String(localizedSelectedDesc || `${localizedSelectedName} - ${store.name}`).slice(0, 160)
    : customMetaDescription.slice(0, 160);
  const activeSeoImage = selectedProduct?.image_url || store.logo_url || store.hero_image_url || undefined;
  const activeSeoCanonical = selectedProduct
    ? `${baseStoreHref}/p/${encodeURIComponent(selectedProduct.barcode || selectedProduct.id)}`
    : baseStoreHref;

  const clientSchemaData = selectedProduct
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        "name": localizedSelectedName,
        "sku": String(selectedProduct.barcode || selectedProduct.id),
        "description": localizedSelectedDesc || localizedSelectedName,
        "image": selectedProduct.image_url || store.logo_url || undefined,
        "url": activeSeoCanonical,
        "brand": { "@type": "Brand", "name": selectedProduct.brand || store.name },
        "offers": {
          "@type": "Offer",
          "price": Number(selectedProduct.price || 0).toFixed(2),
          "priceCurrency": selectedProduct.currency || store.currency || "TRY",
          "availability": Number(selectedProduct.stock_quantity) > 0 || isPortfolio || isCafeRestaurant ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          "url": activeSeoCanonical
        }
      }
    : {
        "@context": "https://schema.org",
        "@type": "ItemList",
        "name": `${store.name} Ürün ve Portföy Kataloğu`,
        "itemListElement": products.slice(0, 24).map((p, idx) => ({
          "@type": "ListItem",
          "position": idx + 1,
          "url": `${baseStoreHref}/p/${encodeURIComponent(p.barcode || p.id)}`,
          "name": p.name
        }))
      };

  const seoHelmetNode = (
    <Helmet>
      <title>{activeSeoTitle}</title>
      <link rel="canonical" href={activeSeoCanonical} />
      <meta name="description" content={activeSeoDescription} />
      {customMetaKeywords && <meta name="keywords" content={customMetaKeywords} />}
      {gscVerificationId && <meta name="google-site-verification" content={gscVerificationId} />}
      <meta property="og:title" content={activeSeoTitle} />
      <meta property="og:description" content={activeSeoDescription} />
      <meta property="og:url" content={activeSeoCanonical} />
      {activeSeoImage && <meta property="og:image" content={activeSeoImage} />}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={activeSeoTitle} />
      <meta name="twitter:description" content={activeSeoDescription} />
      <script type="application/ld+json">{JSON.stringify(clientSchemaData)}</script>
      {gaMeasurementId && (
        <script async src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaMeasurementId)}`} />
      )}
      {gaMeasurementId && (
        <script>{`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${gaMeasurementId.replace(/[^a-zA-Z0-9_-]/g, "")}');
        `}</script>
      )}
      {gtmId && (
        <script>{`
          (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
          new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
          j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
          'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
          })(window,document,'script','dataLayer','${gtmId.replace(/[^a-zA-Z0-9_-]/g, "")}');
        `}</script>
      )}
      {fbPixelId && (
        <script>{`
          !function(f,b,e,v,n,t,s)
          {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
          n.callMethod.apply(n,arguments):n.queue.push(arguments)};
          if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
          n.queue=[];t=b.createElement(e);t.async=!0;
          t.src=v;s=b.getElementsByTagName(e)[0];
          s.parentNode.insertBefore(t,s)}(window, document,'script',
          'https://connect.facebook.net/en_US/fbevents.js');
          fbq('init', '${fbPixelId.replace(/[^0-9]/g, "")}');
          fbq('track', 'PageView');
        `}</script>
      )}
    </Helmet>
  );

  const sharedStorefrontModals = (
    <>
      <CustomerProfileModal
        isOpen={showProfileModal}
        onClose={() => {
          if (searchParams.get("modal") === "profile") {
            window.history.back();
          } else {
            setShowProfileModal(false);
          }
        }}
        customer={customer}
        lang={lang}
        initialTab={profileModalTab}
        products={products}
        storeId={store?.id}
        addToBasket={addToBasket}
        onViewProduct={(p) => setSelectedProduct(p)}
        onLogout={() => {
          setCustomer(null);
          localStorage.removeItem("customer");
          localStorage.removeItem("customerToken");
          setShowProfileModal(false);
        }}
      />

      <FAQModal
        isOpen={showFaq}
        onClose={() => {
          if (searchParams.get("modal") === "faq") {
            window.history.back();
          } else {
            setShowFaq(false);
          }
        }}
        faq={store?.faq || store?.branding?.faq || []}
        lang={lang}
      />

      <BlogModal
        isOpen={showBlog}
        onClose={() => {
          if (searchParams.get("modal") === "blog") {
            window.history.back();
          } else {
            setShowBlog(false);
          }
        }}
        lang={lang}
        isTr={isTr}
        selectedBlogPost={selectedBlogPost}
        setSelectedBlogPost={setSelectedBlogPost}
        blogPosts={store?.blog_posts || store?.branding?.blog_posts}
      />

      <LegalModal
        isOpen={showLegal}
        onClose={() => setShowLegal(null)}
        onSwitchTab={(tab) => setShowLegal(tab)}
        lang={lang}
        store={store}
        legalPages={store?.legal_pages || store?.branding?.legal_pages}
        buyerContext={{
          buyerName: [customerInfo.name, customerInfo.surname].filter(Boolean).join(" ").trim() || undefined,
          buyerEmail: customerInfo.email || undefined,
          buyerPhone: customerInfo.phone || undefined,
          buyerAddress: [customerInfo.address, customerInfo.city, customerInfo.country].filter(Boolean).join(" / ").trim() || undefined,
          items: basket.map((item) => ({
            name: item.name || (item as any).title || "Ürün",
            quantity: item.quantity || 1,
            price: Number(basketItemPrices[item.id] ?? item.price ?? 0),
            currency: store?.default_currency || store?.currency || "TRY",
          })),
          subtotal: basketSubtotal,
          shipping: basketShippingTotal,
          total: basketTotal,
          currency: store?.default_currency || store?.currency || "TRY",
          paymentMethod:
            paymentMethod === "credit_card" || paymentMethod === "iyzico"
              ? "Kredi / Banka Kartı (iyzico Güvenli Ödeme)"
              : paymentMethod === "bank_transfer"
              ? "Banka Havalesi / EFT"
              : paymentMethod === "cod" || paymentMethod === "cash_on_delivery"
              ? "Kapıda Ödeme"
              : "Online Ödeme",
        }}
      />

      <AnimatePresence>
        {showAuthModal && (
          <AuthModal
            isOpen={showAuthModal}
            onClose={() => {
              if (searchParams.get("modal") === "auth") {
                window.history.back();
              } else {
                setShowAuthModal(false);
              }
            }}
            authMode={authMode}
            setAuthMode={setAuthMode}
            lang={lang}
            customerInfo={customerInfo}
            setCustomerInfo={setCustomerInfo}
            onLogin={handleCustomerLogin}
            onRegister={handleCustomerRegister}
            authError={authError}
            onClearAuthError={() => setAuthError(null)}
            onSocialLoginSuccess={handleSocialLoginSuccess}
            store={store}
            theme={{}}
          />
        )}
      </AnimatePresence>

      <AboutModal
        isOpen={showAboutModal}
        onClose={() => {
          if (searchParams.get("modal") === "about") {
            window.history.back();
          } else {
            setShowAboutModal(false);
          }
        }}
        lang={lang}
        store={store}
      />

      <StoreLocatorModal
        isOpen={showStoreLocatorModal}
        onClose={() => {
          if (searchParams.get("modal") === "store_locator") {
            window.history.back();
          } else {
            setShowStoreLocatorModal(false);
          }
        }}
        store={store}
        locations={store?.locations || store?.branding?.locations || []}
        lang={lang}
      />

      <OrderTrackingModal
        isOpen={showOrderTrackingModal}
        onClose={() => setShowOrderTrackingModal(false)}
        store={store}
        lang={lang}
        initialOrderNumber={initialTrackOrderNo}
        onOpenLogin={() => {
          setShowOrderTrackingModal(false);
          setAuthMode("login");
          setShowAuthModal(true);
        }}
      />

      <StorefrontGlobalWidgets
        store={store}
        lang={lang}
        onOpenPrivacy={() => setShowLegal("privacy")}
        onOpenOrderTracking={() => setShowOrderTrackingModal(true)}
        hasMobileBottomNav={
          !isDeveloperProject &&
          !isCorporateWebsite &&
          !isCafeRestaurant &&
          !isPortfolio &&
          !isBookstoreStore(store) &&
          getStorefrontArchitecture(store) !== "netflix"
        }
      />
    </>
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
              <ProductDetailModal
                product={selectedProduct} store={store} t={t} slug={slug}
                onClose={handleCloseProductModal} addToBasket={addToBasket}
                primaryColor={primaryColor} isLuxury={isLuxury} sector={sector}
                showAboutModal={showAboutModal} setShowAboutModal={setShowAboutModal}
                allProducts={products} onNavigateProduct={setSelectedProduct}
              />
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
              <ProductDetailModal
                product={selectedProduct} store={store} t={t} slug={slug}
                onClose={handleCloseProductModal} addToBasket={addToBasket}
                primaryColor={primaryColor} isLuxury={isLuxury} sector={sector}
                showAboutModal={showAboutModal} setShowAboutModal={setShowAboutModal}
                allProducts={products} onNavigateProduct={setSelectedProduct}
              />
            )}
          </AnimatePresence>
          {sharedStorefrontModals}
        </div>
      </ErrorBoundary>
    );
  }

  const isBookstore = isBookstoreStore(store);

  return (
    <ErrorBoundary lang={lang}>
      {seoHelmetNode}
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans">
        {!isProfileView && !isOrdersView && !isReturnView ? (
          isBookstore ? (
            <BookstoreNetflixLayout
              store={store}
              products={products}
              onViewProduct={(p, rowProds) => {
                setActiveModalProducts(rowProds && rowProds.length > 0 ? rowProds : products);
                setSelectedProduct(p);
              }}
              addToBasket={addToBasket}
              basket={basket}
              setBasket={setBasket}
              basketTotal={basketTotal}
              basketSubtotal={basketSubtotal}
              basketShippingTotal={basketShippingTotal}
              onCheckout={() => setIsCheckoutModalOpen(true)}
              lang={lang}
              t={t}
              customer={customer}
              onOpenProfile={(tab) => {
                setProfileModalTab(tab === 'orders' ? 'orders' : 'profile');
                setShowProfileModal(true);
              }}
              onLogout={() => {
                setCustomer(null);
                localStorage.removeItem("customer");
              }}
              setShowAboutModal={setShowAboutModal}
              setShowStoreLocatorModal={setShowStoreLocatorModal}
              setShowAuthModal={setShowAuthModal}
            />
          ) : (() => {
            const storefrontArch = getStorefrontArchitecture(store);
            const commonShopProps = {
              store,
              products,
              theme,
              setTheme,
              onToggleTheme: () => {
                const next = theme === 'dark' ? 'light' : 'dark';
                setTheme(next);
                const configuredModeKey =
                  resolvedNetflixConfig.theme_mode ||
                  store?.branding?.theme_mode ||
                  (store as any)?.theme_mode ||
                  'default';
                const storeKey = `store_theme_${slug || store?.slug || store?.id || 'default'}_${configuredModeKey}`;
                localStorage.setItem(storeKey, next);
              },
              onViewProduct: (p: Product, rowProds?: Product[]) => {
                setActiveModalProducts(rowProds && rowProds.length > 0 ? rowProds : products);
                setSelectedProduct(p);
              },
              addToBasket,
              basket,
              setBasket,
              basketTotal,
              basketSubtotal,
              basketShippingTotal,
              onCheckout: () => setIsCheckoutModalOpen(true),
              lang,
              t,
              customer,
              onOpenProfile: (tab?: string) => {
                setProfileModalTab(tab === 'orders' ? 'orders' : 'profile');
                setShowProfileModal(true);
              },
              onLogout: () => {
                setCustomer(null);
                localStorage.removeItem("customer");
              },
              setShowAboutModal,
              setShowStoreLocatorModal,
              setShowAuthModal,
            };

            const fallbackSpinner = (
              <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
              </div>
            );

            if (storefrontArch === "super_app") {
              return (
                <Suspense fallback={fallbackSpinner}>
                  <ShopSuperAppLayout {...commonShopProps} />
                </Suspense>
              );
            }
            if (storefrontArch === "lookbook_feed") {
              return (
                <Suspense fallback={fallbackSpinner}>
                  <ShopLookbookFeedLayout {...commonShopProps} />
                </Suspense>
              );
            }
            if (storefrontArch === "pro_tech") {
              return (
                <Suspense fallback={fallbackSpinner}>
                  <ShopProTechLayout {...commonShopProps} />
                </Suspense>
              );
            }
            if (storefrontArch === "minimal_capsule") {
              return (
                <Suspense fallback={fallbackSpinner}>
                  <ShopMinimalCapsuleLayout {...commonShopProps} />
                </Suspense>
              );
            }
            return <ShopNetflixLayout {...commonShopProps} />;
          })()
        ) : (
          <>
            <StoreHeader
              store={store} lang={lang} basketCount={basketCount}
              setIsBasketOpen={setIsBasketOpen} isAccountMenuOpen={isAccountMenuOpen}
              setIsAccountMenuOpen={setIsAccountMenuOpen} customer={customer}
              handleLogout={() => { setCustomer(null); localStorage.removeItem("customer"); }}
              getStorePath={getStorePath} setShowAuthModal={setShowAuthModal}
              setAuthMode={setAuthMode} primaryColor={primaryColor}
              t={t} searchQuery={searchQuery} setSearchQuery={setSearchQuery}
              accountMenuRef={accountMenuRef} setShowBlog={setShowBlog}
              onOpenProfile={(tab) => {
                setProfileModalTab(tab as any);
                setShowProfileModal(true);
              }}
              theme={theme}
              setTheme={setTheme}
            />
            <CustomerAccountView
              isProfileView={isProfileView} isOrdersView={isOrdersView} isReturnView={isReturnView}
              customerProfile={customerProfile} profileEditForm={profileEditForm} setProfileEditForm={setProfileEditForm}
              isEditingProfile={isEditingProfile} setIsEditingProfile={setIsEditingProfile}
              handleProfileUpdate={async () => {}} orders={orders} loadingOrders={loadingOrders}
              lang={lang} t={t} navigate={navigate} handleLogout={() => {}} getStorePath={getStorePath}
            />
            <StoreFooter 
              store={store} 
              lang={lang} 
              setShowAboutModal={setShowAboutModal} 
              setShowStoreLocatorModal={setShowStoreLocatorModal} 
              onOpenLegal={(type) => setShowLegal(type)}
              onOpenProfile={(tab) => {
                setProfileModalTab(tab as any);
                setShowProfileModal(true);
              }}
            />
          </>
        )}

        <AnimatePresence>
          {isBasketOpen && (
            <BasketSidebar
              isOpen={isBasketOpen} onClose={() => setIsBasketOpen(false)} basket={basket}
              setBasket={setBasket} basketCount={basketCount} basketItemPrices={basketItemPrices}
              basketSubtotal={basketSubtotal} basketShippingTotal={basketShippingTotal}
              basketTotal={basketTotal} store={store} t={t} theme={{}}
              onCheckout={() => { setIsBasketOpen(false); setIsCheckoutModalOpen(true); }}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {selectedProduct && (
            <ProductDetailModal
              product={selectedProduct} store={store} t={t} slug={slug}
              onClose={handleCloseProductModal} addToBasket={addToBasket}
              primaryColor={primaryColor} isLuxury={isLuxury} sector={sector}
              showAboutModal={showAboutModal} setShowAboutModal={setShowAboutModal}
              allProducts={activeModalProducts.length > 0 ? activeModalProducts : products} onNavigateProduct={setSelectedProduct}
              onSelectAuthor={isBookstore ? (authorName) => {
                window.dispatchEvent(new CustomEvent("bookstore-filter-author", { detail: authorName }));
              } : undefined}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {isCheckoutModalOpen && (
            <CheckoutModal
              isOpen={isCheckoutModalOpen} onClose={() => {
                setCheckoutStatus("idle");
                if (searchParams.get("modal") === "checkout") {
                  window.history.back();
                } else {
                  setIsCheckoutModalOpen(false);
                }
              }} store={store}
              lang={lang} currency={store?.currency || 'TL'} customerInfo={customerInfo}
              setCustomerInfo={setCustomerInfo} basketByBranch={basketByBranch} basketTotal={basketTotal}
              basketSubtotal={basketSubtotal} basketShippingTotal={basketShippingTotal} setBasket={setBasket}
              paymentMethod={paymentMethod} setPaymentMethod={setPaymentMethod} checkoutStatus={checkoutStatus}
              orderError={orderError} orderSummary={orderSummary} handleCheckout={handleCheckout}
              iyzicoPaymentUrl={iyzicoPaymentUrl}
              selectedBankAccountId={selectedBankAccountId}
              setSelectedBankAccountId={setSelectedBankAccountId}
              paymentCurrency={checkoutPaymentCurrency}
              onChangePaymentCurrency={setCheckoutPaymentCurrency}
              availablePaymentCurrencies={availableWebPayCurrencies}
              paymentReceiptData={paymentReceiptData}
              paymentReceiptName={paymentReceiptName}
              onReceiptChange={(data, name) => {
                setPaymentReceiptData(data);
                setPaymentReceiptName(name);
                if (data) setOrderError(null);
              }}
              onPostOrderReceiptUploaded={(updated) => {
                setOrderSummary((prev: any) =>
                  prev
                    ? {
                        ...prev,
                        orderStatus: updated.orderStatus || prev.orderStatus,
                        receiptStatus: updated.receiptStatus || "uploaded",
                      }
                    : prev
                );
              }}
              customer={customer}
              onOpenAuthModal={(mode) => {
                setAuthMode(mode);
                setShowAuthModal(true);
              }}
              onSocialLoginSuccess={handleSocialLoginSuccess}
              onInlineLoginSuccess={(token, custObj) => {
                applyAuthenticatedCustomer(token, custObj);
              }}
              theme={{}}
            />
          )}
        </AnimatePresence>

        {store && (
          <div className="max-w-7xl mx-auto px-4 lg:px-8 mb-24">
            <Suspense fallback={null}>
              <StoreMapSection store={store} />
            </Suspense>
          </div>
        )}

        {sharedStorefrontModals}
      </div>
    </ErrorBoundary>
  );
};

export default StoreShowcase;
