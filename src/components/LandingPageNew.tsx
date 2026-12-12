import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useLanguage } from "../contexts/LanguageContext";
import { api } from "../services/api";
import SEO from "./SEO";
import { LandingReferencesAndPartners } from "./LandingReferencesAndPartners";
import {
  createLandingTxt,
  getDefaultVideoTabs,
  getLandingProducts,
  getLandingSliderData,
  getLandingSchemaData,
  LandingLang,
} from "./landing/landingData";
import { LandingHeroSection } from "./landing/LandingHeroSection";
import { LandingProductsAndVideoSection } from "./landing/LandingProductsAndVideoSection";
import { LandingDemoModal, LandingDemoFormState } from "./landing/LandingDemoModal";
import { LandingContactAndFooter } from "./landing/LandingContactAndFooter";

export const LandingPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { lang, setLang } = useLanguage();
  const currentLang = lang as LandingLang;
  const txt = createLandingTxt(currentLang);

  const [showDemoModal, setShowDemoModal] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [demoForm, setDemoForm] = useState<LandingDemoFormState>({
    name: "",
    storeName: "",
    phone: "",
    email: "",
    notes: "",
    storeType: "real_estate",
  });
  const [demoStatus, setDemoStatus] = useState({ type: "", text: "" });

  const [activeVideoTab, setActiveVideoTab] = useState(0);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [dbVideos, setDbVideos] = useState<any[]>([]);
  const [demoLoginLoading, setDemoLoginLoading] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    api
      .getPublicVideos("lookprice_net")
      .then((res) => {
        if (isMounted && res && Array.isArray(res) && res.length > 0) {
          setDbVideos(res);
        }
      })
      .catch((err) => {
        console.warn("Could not load custom videos, using defaults:", err?.message || err);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const videoTabs = React.useMemo(() => {
    if (dbVideos.length > 0) {
      return dbVideos.map((v) => ({
        id: v.product_key,
        title: v.title,
        tag: v.product_key.toUpperCase(),
        description: v.description || "",
        youtubeId: v.youtube_id,
        duration: v.duration || "1:00",
        isLive: v.is_live,
        coverImg:
          v.cover_img ||
          "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80",
      }));
    }
    return getDefaultVideoTabs(currentLang);
  }, [dbVideos, currentLang]);

  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    if (location.state?.openDemo || searchParams.get("openDemo") === "true") {
      setShowDemoModal(true);
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [location]);

  useEffect(() => {
    if (isHovered) return;
    const interval = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % 6);
    }, 4500);
    return () => clearInterval(interval);
  }, [isHovered]);

  const handleDemoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDemoStatus({ type: "loading", text: txt("Gönderiliyor...", "Sending...", "Στέλνεται...") });

    try {
      const data = await api.requestDemo(demoForm);
      if (data.success) {
        setDemoStatus({
          type: "success",
          text: txt(
            "Talebiniz alındı! En kısa sürede sizinle iletişime geçeceğiz.",
            "Request received! We will contact you shortly.",
            "Το αίτημά σας ελήφθη! Θα επικοινωνήσουμε μαζί σας σύντομα."
          ),
        });
        setDemoForm({
          name: "",
          storeName: "",
          phone: "",
          email: "",
          notes: "",
          storeType: "real_estate",
        });
        setTimeout(() => {
          setShowDemoModal(false);
          setDemoStatus({ type: "", text: "" });
        }, 3000);
      } else {
        setDemoStatus({
          type: "error",
          text: txt(
            "Bir hata oluştu. Lütfen tekrar deneyin.",
            "An error occurred. Please try again.",
            "Παρουσιάστηκε σφάλμα. Παρακαλώ προσπαθήστε ξανά."
          ),
        });
      }
    } catch {
      setDemoStatus({
        type: "error",
        text: txt("Bağlantı hatası.", "Connection error.", "Σφάλμα σύνδεσης."),
      });
    }
  };

  const handleQuickDemoLogin = async (
    email: string,
    pass: string,
    targetPath: string = "/store"
  ) => {
    try {
      setDemoLoginLoading(email);
      const res = await api.login({ email, password: pass });
      if (res && res.token) {
        localStorage.setItem("token", res.token);
        localStorage.setItem("user", JSON.stringify(res.user));
        window.dispatchEvent(new Event("lookprice-auth-changed"));
        navigate(targetPath);
      }
    } catch (err: any) {
      console.error("Demo login error:", err);
      alert(err.response?.data?.error || err.message || "Giriş yapılamadı.");
    } finally {
      setDemoLoginLoading(null);
    }
  };

  const products = getLandingProducts(currentLang);
  const sliderData = getLandingSliderData(currentLang);
  const schemaData = getLandingSchemaData(currentLang);

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-indigo-500/30">
      <SEO
        title={
          lang === "tr"
            ? "LookPrice | Sektörünüze Özel Akıllı Yönetim Çözümleri"
            : "LookPrice | Industry-Specific Smart Business Suites"
        }
        description={
          lang === "tr"
            ? "LookPrice ile işletmenizin sektörüne özel tasarlanmış otomasyon sistemlerini keşfedin. Otomotiv, Emlak, Perakende, Kitap & Yayınevi, Cafe/Restoran ve Otel çözümleri."
            : "Discover automation suites customized for your industry. Premium solutions for Automotive, Real Estate, Retail, Bookstores, Cafe/Restaurants, and Hotels."
        }
        keywords="pos, crm, emlak crm, oto galeri yazilimi, restorant pos, kktc pos, lookprice, otel programi, yayinevi sistemi"
        schemaData={schemaData}
      />

      {/* Top Navigation */}
      <header className="fixed top-0 left-0 right-0 z-[100] px-6 md:px-12 py-3.5 flex items-center justify-between bg-[#050505]/85 backdrop-blur-xl border-b border-white/5">
        <div className="flex items-center space-x-3 cursor-pointer group" onClick={() => navigate("/")}>
          <div className="relative">
            <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-blue-500 rounded-xl blur opacity-25 group-hover:opacity-50 transition duration-500"></div>
            <div className="relative w-11 h-11 bg-white rounded-xl p-1 flex items-center justify-center group-hover:scale-105 transition-transform shadow-lg overflow-hidden">
              <img
                src="/assets/aistudio/1784196421165-Photoroom__3__8e18c7da.png"
                alt="LookPrice.net"
                className="w-full h-full object-contain"
              />
            </div>
          </div>
          <div className="flex items-baseline">
            <span className="text-xl font-black tracking-tighter text-white">
              Look<span className="text-indigo-500">Price</span>
            </span>
            <span className="text-xs font-bold text-slate-400 ml-0.5">.net</span>
          </div>
        </div>

        <div className="flex items-center space-x-3 md:space-x-5">
          {/* Quick Scroll Navigation Links */}
          <nav className="hidden md:flex items-center gap-5 mr-2">
            <a
              href="#referanslarimiz"
              className="text-xs font-black uppercase tracking-wider text-white/70 hover:text-indigo-400 transition-colors"
            >
              {txt("Referanslarımız", "References", "Πελάτες")}
            </a>
            <a
              href="#is-ortaklarimiz"
              className="text-xs font-black uppercase tracking-wider text-white/70 hover:text-amber-400 transition-colors"
            >
              {txt("İş Ortaklıklarımız", "Partnerships", "Συνεργασίες")}
            </a>
            <a
              href="#iletisim"
              className="text-xs font-black uppercase tracking-wider text-white/70 hover:text-emerald-400 transition-colors"
            >
              {txt("İletişim", "Contact", "Επικοινωνία")}
            </a>
          </nav>

          {/* Language Switcher */}
          <div className="flex items-center bg-white/5 p-1 rounded-full border border-white/10">
            {(["tr", "en", "el"] as const).map((l) => (
              <button
                key={l}
                onClick={() => setLang(l)}
                className={`w-8 h-8 flex items-center justify-center rounded-full text-[10px] font-black transition-all ${
                  lang === l
                    ? "bg-white text-black shadow-xl"
                    : "text-white/40 hover:text-white hover:bg-white/5"
                }`}
              >
                {l === "el" ? "GR" : l.toUpperCase()}
              </button>
            ))}
          </div>

          <button
            onClick={() => navigate("/login")}
            className="px-6 py-2.5 bg-white text-black hover:bg-indigo-600 hover:text-white rounded-full text-xs font-black uppercase tracking-widest transition-all"
          >
            {txt("Giriş", "Login", "Σύνδεση")}
          </button>
        </div>
      </header>

      <LandingHeroSection
        lang={currentLang}
        sliderData={sliderData}
        activeSlide={activeSlide}
        setActiveSlide={setActiveSlide}
        isHovered={isHovered}
        setIsHovered={setIsHovered}
        onOpenDemoModal={() => setShowDemoModal(true)}
        onNavigate={navigate}
      />

      <LandingProductsAndVideoSection
        lang={currentLang}
        products={products}
        videoTabs={videoTabs}
        activeVideoTab={activeVideoTab}
        setActiveVideoTab={setActiveVideoTab}
        isVideoPlaying={isVideoPlaying}
        setIsVideoPlaying={setIsVideoPlaying}
        onNavigate={navigate}
      />

      {/* Customer Reference Websites & Official Partners / Integrations Showcase */}
      <LandingReferencesAndPartners lang={lang} />

      <LandingDemoModal
        lang={currentLang}
        showDemoModal={showDemoModal}
        onClose={() => setShowDemoModal(false)}
        demoLoginLoading={demoLoginLoading}
        onQuickDemoLogin={handleQuickDemoLogin}
        demoForm={demoForm}
        setDemoForm={setDemoForm}
        demoStatus={demoStatus}
        onDemoSubmit={handleDemoSubmit}
      />

      <LandingContactAndFooter lang={currentLang} onNavigate={navigate} />
    </div>
  );
};
