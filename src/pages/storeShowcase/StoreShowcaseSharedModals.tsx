import React, { Suspense } from "react";
import { AnimatePresence } from "motion/react";
import { Product, Store as StoreInfo, BlogPost } from "../../types";
import { AuthModal } from "../../components/showcase/AuthModal";
import { CustomerProfileModal } from "../../components/showcase/CustomerProfileModal";
import { FAQModal } from "../../components/showcase/FAQModal";
import { BlogModal } from "../../components/showcase/BlogModal";
import { LegalModal } from "../../components/showcase/LegalModal";
import { AboutModal } from "../../components/showcase/AboutModal";
import { OrderTrackingModal } from "../../components/showcase/OrderTrackingModal";
import { StorefrontGlobalWidgets } from "../../components/showcase/StorefrontGlobalWidgets";
import { LegalDocType } from "../../utils/shopLegalGenerator";
import { isBookstoreStore } from "../../utils/storeType";
import { getStorefrontArchitecture } from "../../utils/shopFacetEngine";

const StoreLocatorModal = React.lazy(() =>
  import("../../components/StoreLocatorModal").then(m => ({ default: m.StoreLocatorModal }))
);

interface StoreShowcaseSharedModalsProps {
  store: StoreInfo;
  products: Product[];
  lang: string;
  isTr: boolean;
  searchParams: URLSearchParams;
  isDeveloperProject: boolean;
  isCorporateWebsite: boolean;
  isCafeRestaurant: boolean;
  isPortfolio: boolean;
  customer: any;
  setCustomer: React.Dispatch<React.SetStateAction<any>>;
  customerInfo: any;
  setCustomerInfo: React.Dispatch<React.SetStateAction<any>>;
  basket: Array<Product & { quantity: number }>;
  basketItemPrices: Record<string | number, number>;
  basketSubtotal: number;
  basketShippingTotal: number;
  basketTotal: number;
  paymentMethod: string;
  addToBasket: (product: any) => void;
  setSelectedProduct: (p: Product | null) => void;
  showProfileModal: boolean;
  setShowProfileModal: React.Dispatch<React.SetStateAction<boolean>>;
  profileModalTab: 'profile' | 'orders';
  showFaq: boolean;
  setShowFaq: React.Dispatch<React.SetStateAction<boolean>>;
  showBlog: boolean;
  setShowBlog: React.Dispatch<React.SetStateAction<boolean>>;
  selectedBlogPost: BlogPost | null;
  setSelectedBlogPost: React.Dispatch<React.SetStateAction<BlogPost | null>>;
  showLegal: LegalDocType | null;
  setShowLegal: React.Dispatch<React.SetStateAction<LegalDocType | null>>;
  showAuthModal: boolean;
  setShowAuthModal: React.Dispatch<React.SetStateAction<boolean>>;
  authMode: "login" | "register";
  setAuthMode: React.Dispatch<React.SetStateAction<"login" | "register">>;
  authError: string | null;
  setAuthError: React.Dispatch<React.SetStateAction<string | null>>;
  handleCustomerLogin: (e: React.FormEvent) => Promise<void>;
  handleCustomerRegister: (e: React.FormEvent) => Promise<void>;
  handleSocialLoginSuccess: (data: { token: string; customer: any }) => void;
  showAboutModal: boolean;
  setShowAboutModal: React.Dispatch<React.SetStateAction<boolean>>;
  showStoreLocatorModal: boolean;
  setShowStoreLocatorModal: React.Dispatch<React.SetStateAction<boolean>>;
  showOrderTrackingModal: boolean;
  setShowOrderTrackingModal: React.Dispatch<React.SetStateAction<boolean>>;
  initialTrackOrderNo: string;
}

export const StoreShowcaseSharedModals: React.FC<StoreShowcaseSharedModalsProps> = ({
  store,
  products,
  lang,
  isTr,
  searchParams,
  isDeveloperProject,
  isCorporateWebsite,
  isCafeRestaurant,
  isPortfolio,
  customer,
  setCustomer,
  customerInfo,
  setCustomerInfo,
  basket,
  basketItemPrices,
  basketSubtotal,
  basketShippingTotal,
  basketTotal,
  paymentMethod,
  addToBasket,
  setSelectedProduct,
  showProfileModal,
  setShowProfileModal,
  profileModalTab,
  showFaq,
  setShowFaq,
  showBlog,
  setShowBlog,
  selectedBlogPost,
  setSelectedBlogPost,
  showLegal,
  setShowLegal,
  showAuthModal,
  setShowAuthModal,
  authMode,
  setAuthMode,
  authError,
  setAuthError,
  handleCustomerLogin,
  handleCustomerRegister,
  handleSocialLoginSuccess,
  showAboutModal,
  setShowAboutModal,
  showStoreLocatorModal,
  setShowStoreLocatorModal,
  showOrderTrackingModal,
  setShowOrderTrackingModal,
  initialTrackOrderNo
}) => {
  return (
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

      <Suspense fallback={null}>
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
      </Suspense>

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
};
