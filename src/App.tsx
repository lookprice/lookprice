import Logo from "./components/Logo";
import { LandingPage } from "./components/LandingPageNew";
import Navbar from "./components/Navbar";
import { User } from "./types";
import { Toaster } from "sonner";
import React, { useState, useEffect } from "react";
import { Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import { useLanguage } from "./contexts/LanguageContext";
import { translations } from "./translations";
import { useParams } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import { AlertProvider } from "./contexts/AlertContext";
import ScrollToTopButton from "./components/ScrollToTopButton";

// Lazy load pages for optimum initial bundle size and near-instant load speed
const CustomerScanPage = React.lazy(() => import("./pages/CustomerScan"));
const ForgotPasswordPage = React.lazy(() => import("./pages/ForgotPassword"));
const RegisterPage = React.lazy(() => import("./pages/RegisterPage"));
const ProfilePage = React.lazy(() => import("./pages/ProfilePage"));
const OrderTrackingPage = React.lazy(() => import("./pages/OrderTrackingPage"));
const ReturnExchangePage = React.lazy(() => import("./pages/ReturnExchange"));
const GuestCheckoutPage = React.lazy(() => import("./pages/GuestCheckoutPage"));
const LoginPage = React.lazy(() => import("./pages/Login"));
const ResetPasswordPage = React.lazy(() => import("./pages/ResetPassword"));
const SuperAdminDashboard = React.lazy(() => import("./pages/SuperAdmin"));
const PublicQuotation = React.lazy(() => import("./pages/PublicQuotation"));
const CheckoutStatus = React.lazy(() => import("./pages/CheckoutStatus"));
const DirectCheckoutRedirect = React.lazy(() => import("./pages/DirectCheckoutRedirect"));
const PaymentGatewayPage = React.lazy(() => import("./pages/PaymentGatewayPage"));
const StoreShowcase = React.lazy(() => import("./pages/StoreShowcase"));
const Marketplace = React.lazy(() => import("./pages/Marketplace").then(m => ({ default: m.Marketplace })));
const StoreDashboard = React.lazy(() => import("./pages/StoreDashboard/index"));
const LegalPage = React.lazy(() => import("./pages/Legal"));
const ContractSignPage = React.lazy(() => import("./pages/ContractSignPage"));
const DigitalMenuPage = React.lazy(() => import("./pages/DigitalMenu"));
const PublicReconciliationPage = React.lazy(() => import("./pages/PublicReconciliationPage"));
const HoReCaLanding = React.lazy(() => import("./pages/HoReCaLanding"));
const AutoLanding = React.lazy(() => import("./pages/AutoLanding"));
const REstateLanding = React.lazy(() => import("./pages/REstateLanding"));
const ShopLanding = React.lazy(() => import("./pages/ShopLanding"));
const PropertyTrackingPage = React.lazy(() => import("./pages/PropertyTrackingPage"));
const EmployeePortalPage = React.lazy(() => import("./pages/EmployeePortalPage"));
const B2BAgencyContractSignPage = React.lazy(() => import("./components/developer/b2b/B2BAgencyContractSignPage"));
const DeveloperB2BDataRoomPage = React.lazy(() => import("./components/developer/b2b/DeveloperB2BDataRoomPage"));
const ProjeLPExecutiveBrochure = React.lazy(() => import("./components/developer/brochure/ProjeLPExecutiveBrochure"));

const SuspenseLoader = () => (
  <div className="flex items-center justify-center min-h-screen bg-slate-50">
    <div className="flex flex-col items-center gap-3">
      <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      <p className="text-sm font-semibold text-slate-500 animate-pulse">Yükleniyor...</p>
    </div>
  </div>
);

// --- Types ---
// User interface is imported from ./types

const NavigateWithParams = () => {
  const { slug } = useParams();
  return <Navigate to={`/scan/${slug}`} replace />;
};

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const isDashboardRoute = location.pathname.startsWith('/dashboard') || location.pathname.startsWith('/admin') || location.pathname.startsWith('/superadmin');
  const { lang } = useLanguage();
  const initialHostname = typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : '';
  const cachedDomainSlug = typeof window !== 'undefined' ? sessionStorage.getItem(`detected_slug_${initialHostname}`) : null;

  const [detectedSlug, setDetectedSlug] = useState<string | null>(() => {
    if (typeof window !== 'undefined' && (window as any).__CUSTOM_STORE_SLUG__) {
      return (window as any).__CUSTOM_STORE_SLUG__;
    }
    if (cachedDomainSlug) return cachedDomainSlug;
    if (initialHostname === "enrakipsiz.com" || initialHostname === "www.enrakipsiz.com") return "__portal__";
    return null;
  });

  const [isCheckingDomain, setIsCheckingDomain] = useState(() => {
    if (!initialHostname) return false;
    if (typeof window !== 'undefined' && (window as any).__CUSTOM_STORE_SLUG__) return false;
    if (cachedDomainSlug) return false;
    if (initialHostname === "enrakipsiz.com" || initialHostname === "www.enrakipsiz.com") return false;
    const mainDomains = [
      "lookprice.net",
      "www.lookprice.net",
      "ais-dev-fw5matlno23z7prjfvwxwu-416165499277.europe-west2.run.app",
      "ais-pre-fw5matlno23z7prjfvwxwu-416165499277.europe-west2.run.app",
      "localhost",
      "0.0.0.0",
      "127.0.0.1",
      "onrender.com"
    ];
    const isMainDomain = mainDomains.some(d => initialHostname === d || initialHostname.endsWith(`.${d}`)) || 
                        initialHostname.includes(".run.app") || 
                        initialHostname.includes(".google.com") ||
                        initialHostname.includes("webcontainer");
    return !isMainDomain;
  });

  useEffect(() => {
    if (!isCheckingDomain) return; // Skip if already determined synchronously to be on main domain

    let isMounted = true;
    const checkDomain = async (retries = 2) => {
      const hostname = window.location.hostname;
      try {
        const res = await fetch(`/api/public/stores/by-domain?domain=${encodeURIComponent(hostname)}`);
        if (res.ok) {
          const data = await res.json();
          if (data && data.slug && isMounted) {
            setDetectedSlug(data.slug);
            try {
              sessionStorage.setItem(`detected_slug_${hostname.toLowerCase()}`, data.slug);
            } catch {}
            setIsCheckingDomain(false);
            return;
          }
        }
        if (retries > 0 && isMounted) {
          setTimeout(() => checkDomain(retries - 1), 600);
          return;
        }
      } catch (e) {
        if (retries > 0 && isMounted) {
          setTimeout(() => checkDomain(retries - 1), 600);
          return;
        }
        console.error("Domain detection failed", e);
      } finally {
        if (retries === 0 && isMounted) {
          setIsCheckingDomain(false);
        }
      }
    };

    checkDomain();
    return () => { isMounted = false; };
  }, [isCheckingDomain]);

  useEffect(() => {
    const isPortal = window.location.hostname.includes("enrakipsiz.com");
    const isStoreOrListing = location.pathname.startsWith("/s/") || 
                             location.pathname.startsWith("/p/") ||
                             location.pathname.startsWith("/store/") ||
                             location.pathname.endsWith("-landing") ||
                             location.pathname.startsWith("/portal") ||
                             location.pathname.startsWith("/digital-menu") ||
                             location.pathname.startsWith("/personel") ||
                             location.pathname.startsWith("/b2b-contract") ||
                             location.pathname.startsWith("/b2b-portal") ||
                             location.pathname.startsWith("/sunum");
    const isCustomDomain = detectedSlug && detectedSlug !== "__portal__";

    if (!isPortal && !isStoreOrListing && !isCustomDomain) {
      document.title = translations[lang].meta.title;
    }
    document.documentElement.lang = lang;
  }, [lang, detectedSlug, location.pathname]);

  const [token, setToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem("token");
    } catch (e) {
      return null;
    }
  });

  const [user, setUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem("user");
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      console.error("Error parsing user from localStorage", e);
      return null;
    }
  });

  useEffect(() => {
    const syncAuthFromStorage = () => {
      try {
        const nextToken = localStorage.getItem("token");
        const savedUser = localStorage.getItem("user");
        const nextUser = savedUser ? JSON.parse(savedUser) : null;
        setToken(nextToken);
        setUser(nextUser);
      } catch {
        setToken(null);
        setUser(null);
      }
    };

    const refreshActiveUser = async () => {
      const currentToken = localStorage.getItem("token");
      if (!currentToken) return;
      try {
        const res = await api.getMe();
        if (res?.user && !res?.error) {
          setUser(res.user);
          localStorage.setItem("user", JSON.stringify(res.user));
        } else if (
          res?.error === "store_suspended" ||
          res?.error === "Invalid token" ||
          res?.error === "Unauthorized"
        ) {
          setToken(null);
          setUser(null);
          localStorage.removeItem("token");
          localStorage.removeItem("user");
        }
      } catch {
        // Silent fallback to cached user on transient network failure
      }
    };

    refreshActiveUser();

    const handleStorage = (e: StorageEvent) => {
      if (e.key === "token" || e.key === "user" || e.key === null) {
        syncAuthFromStorage();
      }
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener("lookprice-auth-changed", syncAuthFromStorage);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("lookprice-auth-changed", syncAuthFromStorage);
    };
  }, []);

  const handleLogin = (newToken: string, newUser: User) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem("token", newToken);
    localStorage.setItem("user", JSON.stringify(newUser));
    window.dispatchEvent(new Event("lookprice-auth-changed"));

    const redirectParam = new URLSearchParams(location.search).get("redirect");
    if (redirectParam && redirectParam.startsWith("/")) {
      if (newUser.role === "superadmin" && (redirectParam.startsWith("/dashboard/") || redirectParam === "/admin")) {
        navigate(redirectParam);
        return;
      }
      if (
        newUser.store_slug &&
        redirectParam.toLowerCase().startsWith(`/dashboard/${newUser.store_slug.toLowerCase()}`)
      ) {
        navigate(redirectParam);
        return;
      }
    }

    // Redirect based on role and store
    if (newUser.role === 'superadmin') {
      navigate("/admin");
    } else if (newUser.store_slug) {
      navigate(`/dashboard/${newUser.store_slug}`);
    } else {
      navigate("/dashboard");
    }
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.dispatchEvent(new Event("lookprice-auth-changed"));
  };

  if (isCheckingDomain) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <RefreshCw className="h-8 w-8 text-indigo-600 animate-spin" />
      </div>
    );
  }

  // If we are on a custom domain, we treat the root and other paths as store paths
  if (detectedSlug && 
      !location.pathname.startsWith('/api') && 
      !location.pathname.startsWith('/admin') && 
      !location.pathname.startsWith('/superadmin') && 
      !location.pathname.startsWith('/dashboard')) {
    // Special case for Mega Portal (Enrakipsiz.com)
    if (detectedSlug === "__portal__") {
      return (
        <div className="min-h-screen bg-gray-50 font-sans">
          <React.Suspense fallback={<SuspenseLoader />}>
            <Toaster position="top-center" richColors />
            <Routes>
              {/* Support viewing specific store showcase and products directly on portal domain */}
              <Route path="/s/:slug/p/:barcode" element={<StoreShowcase />} />
              <Route path="/s/:slug" element={<StoreShowcase />} />
              <Route path="/store/:slug/p/:barcode" element={<StoreShowcase />} />
              <Route path="/store/:slug" element={<StoreShowcase />} />
              <Route path="/s/:slug/profile" element={<StoreShowcase />} />
              <Route path="/s/:slug/orders" element={<StoreShowcase />} />
              <Route path="/s/:slug/return" element={<StoreShowcase />} />
              <Route path="/privacy" element={<LegalPage type="privacy" />} />
              <Route path="/terms" element={<LegalPage type="terms" />} />
              <Route path="/data-deletion" element={<LegalPage type="deletion" />} />
              
              {/* Default fallback is the Marketplace portal */}
              <Route path="*" element={<Marketplace />} />
            </Routes>
          <ScrollToTopButton />
        </React.Suspense>
        </div>
      );
    }

    return (
      <div className={`${isDashboardRoute ? 'h-screen h-[100dvh] overflow-hidden dashboard-root-wrapper' : 'min-h-screen'} bg-gray-50 font-sans`}>
        <React.Suspense fallback={<SuspenseLoader />}>
          <Routes>
            {/* Scan Routes */}
            <Route path="/scan/:slug?" element={<CustomerScanPage customSlug={detectedSlug || undefined} />} />
            <Route path="/mulk-takip/:code" element={<PropertyTrackingPage />} />
            <Route path="/login" element={<LoginPage onLogin={handleLogin} />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/profile" element={<StoreShowcase customSlug={detectedSlug} />} />
            <Route path="/orders" element={<StoreShowcase customSlug={detectedSlug} />} />
            <Route path="/return" element={<StoreShowcase customSlug={detectedSlug} />} />
            <Route path="/checkout/success" element={<CheckoutStatus />} />
            <Route path="/checkout/cancel" element={<CheckoutStatus />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
            <Route path="/contract/sign/:id" element={<ContractSignPage />} />
            <Route path="/b2b-contract/:token" element={<B2BAgencyContractSignPage />} />
            <Route path="/b2b-portal/:slug" element={<DeveloperB2BDataRoomPage />} />
            <Route path="/sunum/atoll" element={<ProjeLPExecutiveBrochure />} />
            <Route path="/sunum/projelp" element={<ProjeLPExecutiveBrochure />} />
            <Route path="/sunum/:slug" element={<ProjeLPExecutiveBrochure />} />
            <Route path="/digital-menu/:storeId" element={<DigitalMenuPage />} />
            <Route path="/digital-menu/:storeId/:tableId" element={<DigitalMenuPage />} />
            <Route path="/personel/:slug" element={<EmployeePortalPage />} />
            <Route path="/s/:slug/personel" element={<EmployeePortalPage />} />
            <Route path="/privacy" element={<LegalPage type="privacy" />} />
            <Route path="/terms" element={<LegalPage type="terms" />} />
            <Route path="/data-deletion" element={<LegalPage type="deletion" />} />
            <Route path="/dashboard/:slug?" element={
              token && user ? (
                <StoreDashboard user={user} onLogout={handleLogout} />
              ) : <Navigate to="/login" />
            } />
            <Route path="/admin" element={
              token && user?.role === 'superadmin' ? (
                <SuperAdminDashboard token={token} onLogout={handleLogout} />
              ) : <Navigate to="/login" />
            } />
            <Route path="/s/:slug/p/:barcode" element={<StoreShowcase customSlug={detectedSlug} />} />
            <Route path="/p/:barcode" element={<StoreShowcase customSlug={detectedSlug} />} />
            <Route path="/s/:slug" element={<StoreShowcase customSlug={detectedSlug} />} />
            <Route path="*" element={<StoreShowcase customSlug={detectedSlug} />} />
          </Routes>
        <ScrollToTopButton />
        </React.Suspense>
      </div>
    );
  }

  return (
    <div className={`${isDashboardRoute ? 'h-screen h-[100dvh] overflow-hidden dashboard-root-wrapper' : 'min-h-screen'} bg-gray-50 font-sans`}>
      <Toaster position="top-center" richColors />
      <React.Suspense fallback={<SuspenseLoader />}>
        <Routes>
            <Route path="/horeca-landing" element={<React.Suspense fallback={<SuspenseLoader />}><HoReCaLanding /></React.Suspense>} />
            <Route path="/auto-landing" element={<React.Suspense fallback={<SuspenseLoader />}><AutoLanding /></React.Suspense>} />
            <Route path="/restate-landing" element={<React.Suspense fallback={<SuspenseLoader />}><REstateLanding /></React.Suspense>} />
            <Route path="/shop-landing" element={<React.Suspense fallback={<SuspenseLoader />}><ShopLanding /></React.Suspense>} />
            {/* Public Routes */}
            <Route path="/scan/:slug" element={<CustomerScanPage />} />
            <Route path="/s/:slug" element={<StoreShowcase />} />
            <Route path="/s/:slug/p/:barcode" element={<StoreShowcase />} />
            <Route path="/store/:slug" element={<StoreShowcase />} />
            <Route path="/store/:slug/p/:barcode" element={<StoreShowcase />} />
            <Route path="/magaza/:slug" element={<StoreShowcase />} />
            <Route path="/p/:barcode" element={<Marketplace />} />
            <Route path="/checkout/success" element={<CheckoutStatus />} />
            <Route path="/checkout/cancel" element={<CheckoutStatus />} />
            <Route path="/payment-gateway" element={<PaymentGatewayPage />} />
            <Route path="/s/:slug/quotation/:id" element={<PublicQuotation />} />
            <Route path="/quotation/:id" element={<PublicQuotation />} />
            <Route path="/s/:slug/checkout" element={<GuestCheckoutPage />} />
            <Route path="/guest-checkout-public" element={<GuestCheckoutPage />} />
            <Route path="/s/:slug/direct-checkout" element={<DirectCheckoutRedirect />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
            <Route path="/contract/sign/:id" element={<ContractSignPage />} />
            <Route path="/b2b-contract/:token" element={<B2BAgencyContractSignPage />} />
            <Route path="/b2b-portal/:slug" element={<DeveloperB2BDataRoomPage />} />
            <Route path="/sunum/atoll" element={<ProjeLPExecutiveBrochure />} />
            <Route path="/sunum/projelp" element={<ProjeLPExecutiveBrochure />} />
            <Route path="/sunum/:slug" element={<ProjeLPExecutiveBrochure />} />
            <Route path="/digital-menu/:storeId" element={<DigitalMenuPage />} />
            <Route path="/digital-menu/:storeId/:tableId" element={<DigitalMenuPage />} />
            <Route path="/personel/:slug" element={<EmployeePortalPage />} />
            <Route path="/s/:slug/personel" element={<EmployeePortalPage />} />
            <Route path="/privacy" element={<LegalPage type="privacy" />} />
            <Route path="/terms" element={<LegalPage type="terms" />} />
            <Route path="/data-deletion" element={<LegalPage type="deletion" />} />
            <Route path="/reconciliation/:reconId" element={<React.Suspense fallback={<SuspenseLoader />}><PublicReconciliationPage /></React.Suspense>} />
            <Route path="/mulk-takip/:code" element={<PropertyTrackingPage />} />
            <Route path="/s/:slug/mulk-takip/:code" element={<PropertyTrackingPage />} />
            
            {/* Auth Routes */}
            <Route path="/login" element={
              token ? (
                user?.role === 'superadmin' ? <Navigate to="/admin" /> : 
                user?.store_slug ? <Navigate to={`/dashboard/${user.store_slug}`} /> : <Navigate to="/dashboard" />
              ) : (
                <LoginPage onLogin={handleLogin} />
              )
            } />
            <Route path="/register" element={
              token ? (
                user?.role === 'superadmin' ? <Navigate to="/admin" /> : 
                user?.store_slug ? <Navigate to={`/dashboard/${user.store_slug}`} /> : <Navigate to="/dashboard" />
              ) : (
                <RegisterPage />
              )
            } />
            <Route path="/profile" element={
              token ? (
                <ProfilePage />
              ) : <Navigate to="/login" />
            } />
            <Route path="/s/:slug/profile" element={<StoreShowcase />} />
            <Route path="/orders" element={
              token ? (
                <OrderTrackingPage />
              ) : <Navigate to="/login" />
            } />
            <Route path="/s/:slug/orders" element={<StoreShowcase />} />
            <Route path="/return" element={
              token ? (
                <ReturnExchangePage />
              ) : <Navigate to="/login" />
            } />
            <Route path="/s/:slug/return" element={<StoreShowcase />} />
            <Route path="/guest-checkout" element={
              token ? (
                <GuestCheckoutPage />
              ) : <Navigate to="/login" />
            } />

            {/* Protected Routes */}
            <Route path="/dashboard/:slug?" element={
              token && user ? (
                <StoreDashboard user={user} onLogout={handleLogout} />
              ) : <Navigate to="/login" />
            } />

            <Route path="/admin" element={
              token && user?.role === 'superadmin' ? (
                <SuperAdminDashboard token={token} onLogout={handleLogout} />
              ) : <Navigate to="/login" />
            } />
            <Route path="/superadmin" element={<Navigate to="/admin" replace />} />

            <Route path="/" element={
              <LandingPage />
            } />
            
            <Route path="/portal" element={
              <Marketplace />
            } />
        </Routes>
      <ScrollToTopButton />
        </React.Suspense>
    </div>
  );
}
