import React, { Suspense } from "react";
import { AnimatePresence } from "motion/react";
import { Loader2 } from "lucide-react";
import { Product, Store as StoreInfo } from "../../types";
import { BookstoreNetflixLayout } from "../../components/BookstoreNetflixLayout";
import { ShopNetflixLayout } from "../../components/ShopNetflixLayout";
import { StoreHeader } from "../../components/showcase/StoreHeader";
import { CustomerAccountView } from "../../components/showcase/CustomerAccountView";
import { StoreFooter } from "../../components/showcase/StoreFooter";
import { BasketSidebar } from "../../components/showcase/BasketSidebar";
import { CheckoutModal } from "../../components/showcase/CheckoutModal";
import { isBookstoreStore } from "../../utils/storeType";
import { getStorefrontArchitecture } from "../../utils/shopFacetEngine";
import { LegalDocType } from "../../utils/shopLegalGenerator";
import { BasketItem, ShowcasePaymentMethod } from "./useStoreShowcaseBasketCheckout";

const StoreMapSection = React.lazy(() => import("../../components/StoreMapSection").then(m => ({ default: m.StoreMapSection })));
const ProductDetailModal = React.lazy(() => import("../../components/ProductDetailModal").then(m => ({ default: m.ProductDetailModal })));
const ShopSuperAppLayout = React.lazy(() => import("../../components/themes/ShopSuperAppLayout").then(m => ({ default: m.ShopSuperAppLayout })));
const ShopLookbookFeedLayout = React.lazy(() => import("../../components/themes/ShopLookbookFeedLayout").then(m => ({ default: m.ShopLookbookFeedLayout })));
const ShopProTechLayout = React.lazy(() => import("../../components/themes/ShopProTechLayout").then(m => ({ default: m.ShopProTechLayout })));
const ShopMinimalCapsuleLayout = React.lazy(() => import("../../components/themes/ShopMinimalCapsuleLayout").then(m => ({ default: m.ShopMinimalCapsuleLayout })));
const ShopCosmeticAtelierLayout = React.lazy(() => import("../../components/themes/ShopCosmeticAtelierLayout").then(m => ({ default: m.ShopCosmeticAtelierLayout })));

interface StoreShowcaseShopRendererProps {
  store: StoreInfo;
  products: Product[];
  slug?: string;
  lang: string;
  t: any;
  navigate: any;
  searchParams: URLSearchParams;
  getStorePath: (path?: string) => string;
  theme: 'light' | 'dark';
  setTheme: React.Dispatch<React.SetStateAction<'light' | 'dark'>>;
  resolvedNetflixConfig: any;
  primaryColor: string;
  isLuxury: boolean;
  sector: string;
  isProfileView: boolean;
  isOrdersView: boolean;
  isReturnView: boolean;
  searchQuery: string;
  setSearchQuery: React.Dispatch<React.SetStateAction<string>>;
  isAccountMenuOpen: boolean;
  setIsAccountMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  accountMenuRef: React.RefObject<HTMLDivElement | null>;
  customerProfile: any;
  profileEditForm: any;
  setProfileEditForm: React.Dispatch<React.SetStateAction<any>>;
  isEditingProfile: boolean;
  setIsEditingProfile: React.Dispatch<React.SetStateAction<boolean>>;
  orders: any[];
  loadingOrders: boolean;
  customer: any;
  setCustomer: React.Dispatch<React.SetStateAction<any>>;
  customerInfo: any;
  setCustomerInfo: React.Dispatch<React.SetStateAction<any>>;
  applyAuthenticatedCustomer: (token: string, customerObj: any) => Promise<void>;
  handleSocialLoginSuccess: (data: { token: string; customer: any }) => void;
  setShowAuthModal: React.Dispatch<React.SetStateAction<boolean>>;
  setAuthMode: React.Dispatch<React.SetStateAction<"login" | "register">>;
  setShowAboutModal: React.Dispatch<React.SetStateAction<boolean>>;
  showAboutModal: boolean;
  setShowStoreLocatorModal: React.Dispatch<React.SetStateAction<boolean>>;
  setShowBlog: React.Dispatch<React.SetStateAction<boolean>>;
  setShowLegal: React.Dispatch<React.SetStateAction<LegalDocType | null>>;
  setProfileModalTab: React.Dispatch<React.SetStateAction<'profile' | 'orders'>>;
  setShowProfileModal: React.Dispatch<React.SetStateAction<boolean>>;
  selectedProduct: Product | null;
  setSelectedProduct: React.Dispatch<React.SetStateAction<Product | null>>;
  activeModalProducts: Product[];
  setActiveModalProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  handleCloseProductModal: () => void;
  basket: BasketItem[];
  setBasket: React.Dispatch<React.SetStateAction<BasketItem[]>>;
  addToBasket: (product: any) => void;
  isBasketOpen: boolean;
  setIsBasketOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isCheckoutModalOpen: boolean;
  setIsCheckoutModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  checkoutStatus: "idle" | "loading" | "success" | "error";
  setCheckoutStatus: React.Dispatch<React.SetStateAction<"idle" | "loading" | "success" | "error">>;
  basketByBranch: Record<string, BasketItem[]>;
  basketCount: number;
  basketTotal: number;
  basketSubtotal: number;
  basketShippingTotal: number;
  basketItemPrices: Record<string | number, number>;
  paymentMethod: ShowcasePaymentMethod;
  setPaymentMethod: React.Dispatch<React.SetStateAction<ShowcasePaymentMethod>>;
  selectedBankAccountId: number | null;
  setSelectedBankAccountId: React.Dispatch<React.SetStateAction<number | null>>;
  checkoutPaymentCurrency: string;
  setCheckoutPaymentCurrency: React.Dispatch<React.SetStateAction<string>>;
  availableWebPayCurrencies: string[];
  paymentReceiptData: string | null;
  setPaymentReceiptData: React.Dispatch<React.SetStateAction<string | null>>;
  paymentReceiptName: string | null;
  setPaymentReceiptName: React.Dispatch<React.SetStateAction<string | null>>;
  orderSummary: any;
  setOrderSummary: React.Dispatch<React.SetStateAction<any>>;
  iyzicoPaymentUrl: string | null;
  orderError: string | null;
  setOrderError: React.Dispatch<React.SetStateAction<string | null>>;
  handleCheckout: (e: React.FormEvent) => Promise<void>;
  sharedStorefrontModals: React.ReactNode;
}

export const StoreShowcaseShopRenderer: React.FC<StoreShowcaseShopRendererProps> = ({
  store,
  products,
  slug,
  lang,
  t,
  navigate,
  searchParams,
  getStorePath,
  theme,
  setTheme,
  resolvedNetflixConfig,
  primaryColor,
  isLuxury,
  sector,
  isProfileView,
  isOrdersView,
  isReturnView,
  searchQuery,
  setSearchQuery,
  isAccountMenuOpen,
  setIsAccountMenuOpen,
  accountMenuRef,
  customerProfile,
  profileEditForm,
  setProfileEditForm,
  isEditingProfile,
  setIsEditingProfile,
  orders,
  loadingOrders,
  customer,
  setCustomer,
  customerInfo,
  setCustomerInfo,
  applyAuthenticatedCustomer,
  handleSocialLoginSuccess,
  setShowAuthModal,
  setAuthMode,
  setShowAboutModal,
  showAboutModal,
  setShowStoreLocatorModal,
  setShowBlog,
  setShowLegal,
  setProfileModalTab,
  setShowProfileModal,
  selectedProduct,
  setSelectedProduct,
  activeModalProducts,
  setActiveModalProducts,
  handleCloseProductModal,
  basket,
  setBasket,
  addToBasket,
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
  handleCheckout,
  sharedStorefrontModals
}) => {
  const isBookstore = isBookstoreStore(store);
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

  return (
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
        ) : storefrontArch === "super_app" ? (
          <Suspense fallback={fallbackSpinner}>
            <ShopSuperAppLayout {...commonShopProps} />
          </Suspense>
        ) : storefrontArch === "lookbook_feed" ? (
          <Suspense fallback={fallbackSpinner}>
            <ShopLookbookFeedLayout {...commonShopProps} />
          </Suspense>
        ) : storefrontArch === "pro_tech" ? (
          <Suspense fallback={fallbackSpinner}>
            <ShopProTechLayout {...commonShopProps} />
          </Suspense>
        ) : storefrontArch === "minimal_capsule" ? (
          <Suspense fallback={fallbackSpinner}>
            <ShopMinimalCapsuleLayout {...commonShopProps} />
          </Suspense>
        ) : storefrontArch === "cosmetic_atelier" ? (
          <Suspense fallback={fallbackSpinner}>
            <ShopCosmeticAtelierLayout {...commonShopProps} />
          </Suspense>
        ) : (
          <ShopNetflixLayout {...commonShopProps} />
        )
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
          <Suspense fallback={null}>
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
          </Suspense>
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
  );
};
