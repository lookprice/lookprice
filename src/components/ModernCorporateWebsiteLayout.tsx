import React, { useState, useEffect, useMemo } from "react";
import { Helmet } from "react-helmet-async";
import { Store as StoreInfo, BlogPost } from "../types";
import { getLocalizedFaqItems, getLocalizedBlogPost } from "../utils/storefrontTranslation";
import {
  CorporateServiceItem,
  CorporateCustomPage,
  CorporateGalleryImage,
  CorporateWebsiteConfig,
  THEME_PALETTES,
  getDefaultCorporateConfig,
  mergeCorporateWebsiteConfig,
  resolveCorporateTypography,
} from "./corporateWebsite/corporateConfigAndTheme";
import { CorporateHeaderAndNav } from "./corporateWebsite/CorporateHeaderAndNav";
import { CorporateHeroSection } from "./corporateWebsite/CorporateHeroSection";
import { CorporateContentSections } from "./corporateWebsite/CorporateContentSections";
import {
  CorporateContactSection,
  CorporateFooterAndFloating,
} from "./corporateWebsite/CorporateContactAndFooter";
import {
  CorporateCustomPageView,
  CorporateOverlaysModals,
} from "./corporateWebsite/CorporateModalsAndCustomPage";

export type {
  CorporateServiceItem,
  CorporateCustomPage,
  CorporateGalleryImage,
  CorporateWebsiteConfig,
};
export { getDefaultCorporateConfig };

interface ModernCorporateWebsiteLayoutProps {
  store: StoreInfo | any;
  lang?: string;
}

export const ModernCorporateWebsiteLayout: React.FC<ModernCorporateWebsiteLayoutProps> = ({
  store,
  lang = "tr",
}) => {
  const config: CorporateWebsiteConfig = useMemo(
    () => mergeCorporateWebsiteConfig(store, lang),
    [store, lang]
  );

  const palette =
    THEME_PALETTES[config.theme_preset || (config as any).theme_palette || "emerald_gold"] ||
    THEME_PALETTES.emerald_gold;

  const { fontFamilyStyle, headingWeightClass, bodyWeightClass, heroTitleSizeClass } = useMemo(
    () => resolveCorporateTypography(config.typography),
    [config.typography]
  );

  const customColors = config.custom_colors;
  const hasCustomColors = Boolean(customColors?.enabled);

  // Color Mode (Light/Dark)
  const [colorMode, setColorMode] = useState<"light" | "dark">(() => {
    return config.default_color_mode || "light";
  });

  useEffect(() => {
    if (config.default_color_mode) {
      setColorMode(config.default_color_mode);
    }
  }, [config.default_color_mode]);

  const isDark = colorMode === "dark";

  // Display store name (Rule 1: Never show raw lookprice slug)
  const displayStoreName = useMemo(() => {
    const rawStoreName = (store?.branding?.store_name || store?.store_name || "").trim();
    const rawName = (store?.name || store?.branding?.name || "").trim();
    if (rawStoreName && !/^lookprice$/i.test(rawStoreName)) return rawStoreName;
    if (rawName && !/^lookprice$/i.test(rawName)) return rawName;
    return "Seçkin Kurumsal Hizmetler";
  }, [store]);

  const logoUrl = store?.logo_url || store?.branding?.logo_url || store?.branding?.logo || "";
  const faviconUrl = store?.favicon_url || store?.branding?.favicon_url || logoUrl;

  // Contact numbers & WhatsApp
  const primaryPhone = useMemo(() => {
    const corpPrimary = (config as any).contact?.phone_primary;
    if (corpPrimary && String(corpPrimary).trim()) return String(corpPrimary).trim();
    const phones = store?.phones || store?.branding?.phones;
    if (Array.isArray(phones) && phones.filter(Boolean).length > 0) return phones.filter(Boolean)[0];
    return store?.phone || store?.branding?.phone || "";
  }, [store, config]);

  const secondaryPhone = useMemo(() => {
    const corpSecondary = (config as any).contact?.phone_secondary;
    if (corpSecondary && String(corpSecondary).trim()) return String(corpSecondary).trim();
    const phones = store?.phones || store?.branding?.phones;
    if (Array.isArray(phones) && phones.filter(Boolean).length > 1) return phones.filter(Boolean)[1];
    return "";
  }, [store, config]);

  const allPhones: string[] = useMemo(() => {
    const list: string[] = [];
    if (primaryPhone) list.push(primaryPhone);
    if (secondaryPhone && !list.includes(secondaryPhone)) list.push(secondaryPhone);
    const phones = store?.phones || store?.branding?.phones;
    if (Array.isArray(phones)) {
      phones.filter(Boolean).forEach((p: string) => {
        const trimmed = String(p).trim();
        if (trimmed && !list.includes(trimmed)) list.push(trimmed);
      });
    }
    return list;
  }, [store, primaryPhone, secondaryPhone]);

  const whatsappNumber = useMemo(() => {
    const raw =
      (config as any).contact?.whatsapp ||
      store?.whatsapp_number ||
      store?.branding?.whatsapp_number ||
      primaryPhone ||
      "";
    return String(raw).replace(/[^0-9]/g, "");
  }, [store, config, primaryPhone]);

  const primaryEmail = useMemo(() => {
    const corpEmail = (config as any).contact?.email;
    if (corpEmail && String(corpEmail).trim()) return String(corpEmail).trim();
    const emails = store?.emails || store?.branding?.emails;
    if (Array.isArray(emails) && emails.filter(Boolean).length > 0) return emails.filter(Boolean)[0];
    return store?.email || store?.branding?.email || "";
  }, [store, config]);

  const storeAddress = useMemo(() => {
    return (config as any).contact?.address || store?.address || store?.branding?.address || "";
  }, [store, config]);

  const getWhatsAppUrl = (customMsg?: string) => {
    const msg =
      customMsg ||
      config.floating_actions?.whatsapp_welcome_text ||
      `Merhaba ${displayStoreName}, web siteniz üzerinden bilgi almak istiyorum.`;
    if (!whatsappNumber) return "#iletisim";
    return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(msg)}`;
  };

  // Hero Slider State
  const heroImages = config.hero?.hero_images || [];
  const [currentHeroIdx, setCurrentHeroIdx] = useState(0);

  useEffect(() => {
    if (heroImages.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentHeroIdx((prev) => (prev + 1) % heroImages.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [heroImages.length]);

  // Active Navigation / Custom Page / Modal State
  const [activeCustomPage, setActiveCustomPage] = useState<CorporateCustomPage | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedServiceModal, setSelectedServiceModal] = useState<CorporateServiceItem | null>(null);
  const [lightboxImage, setLightboxImage] = useState<CorporateGalleryImage | null>(null);
  const [galleryCategory, setGalleryCategory] = useState<string>("all");
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [selectedBlogPost, setSelectedBlogPost] = useState<BlogPost | null>(null);

  // Contact Form State
  const [leadName, setLeadName] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadSubject, setLeadSubject] = useState("");
  const [leadMessage, setLeadMessage] = useState("");
  const [leadSubmitted, setLeadSubmitted] = useState(false);

  const handleLeadFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const formattedMsg = `*Yeni Web Sitesi İletişim Formu*\n*İsim:* ${leadName}\n*Telefon:* ${leadPhone}\n*Konu / Hizmet:* ${leadSubject || "Genel Bilgi"}\n*Mesaj:* ${leadMessage}`;
    if (whatsappNumber) {
      window.open(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(formattedMsg)}`, "_blank");
    }
    setLeadSubmitted(true);
    setTimeout(() => setLeadSubmitted(false), 5000);
  };

  const scrollToSection = (sectionId: string) => {
    setActiveCustomPage(null);
    setMobileMenuOpen(false);
    setTimeout(() => {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }, 60);
  };

  // FAQ & Blog items from store
  const faqList: Array<{ q?: string; question?: string; a?: string; answer?: string }> = useMemo(() => {
    const raw = store?.faq || store?.branding?.faq;
    if (Array.isArray(raw) && raw.length > 0) return getLocalizedFaqItems(raw, lang);
    if (lang !== "tr") {
      return [
        {
          question: "How can I book an appointment or use your services?",
          answer:
            "You can reach us 24/7 via our phone numbers or WhatsApp line on our website to receive detailed information and schedule an appointment immediately.",
        },
        {
          question: "Can we visit your facility in person?",
          answer:
            "Of course. You are welcome to visit us during working hours 7 days a week and inspect our operations on-site. You can get one-click directions from Google Maps in our contact section.",
        },
        {
          question: "Can we request service from outside the city or abroad?",
          answer:
            "Yes, we provide transparent remote coordination via video calls and video updates for guests outside the city or abroad, keeping you informed step by step.",
        },
      ];
    }
    return [
      {
        question: "Hizmetlerinizden nasıl yararlanabilirim ve randevu alabilir miyim?",
        answer:
          "Web sitemiz üzerindeki telefon numaralarımızdan veya WhatsApp hattımızdan 7/24 bizimle iletişime geçerek anında detaylı bilgi ve randevu alabilirsiniz.",
      },
      {
        question: "Tesisinizi yerinde ziyaret edebilir miyiz?",
        answer:
          "Elbette. Haftanın 7 günü çalışma saatlerimiz içerisinde tesisimizi ziyaret edebilir, süreçlerimizi yerinde inceleyebilirsiniz. İletişim bölümümüzdeki Google Harita konumundan tek tıkla yol tarifi alabilirsiniz.",
      },
      {
        question: "Şehir dışından veya yurt dışından hizmet talep edebilir miyiz?",
        answer:
          "Evet, şehir dışında veya yurt dışında bulunan misafirlerimiz için görüntülü görüşme ve video kaydı ile tam şeffaf şekilde hizmet veriyor, tüm süreci adım adım paylaşıyoruz.",
      },
    ];
  }, [store, lang]);

  const blogPosts: BlogPost[] = useMemo(() => {
    const raw = store?.blog_posts || store?.branding?.blog_posts;
    return Array.isArray(raw) ? raw.map((post) => getLocalizedBlogPost(post, lang)) : [];
  }, [store, lang]);

  const galleryCategories = useMemo(() => {
    const cats = new Set<string>();
    (config.gallery_section?.images || []).forEach((img) => {
      if (img.category) cats.add(img.category);
    });
    return Array.from(cats);
  }, [config.gallery_section?.images]);

  const filteredGalleryImages = useMemo(() => {
    const imgs = config.gallery_section?.images || [];
    if (galleryCategory === "all") return imgs;
    return imgs.filter((i) => i.category === galleryCategory);
  }, [config.gallery_section?.images, galleryCategory]);

  // Google Maps Embed & Directions URLs
  const resolvedMapEmbedUrl = useMemo(() => {
    const customUrl = (config.contact_section?.map_embed_url || "").trim();
    if (customUrl) {
      const srcMatch = customUrl.match(/src=["']([^"']+)["']/i);
      if (srcMatch && srcMatch[1]) return srcMatch[1];
      if (customUrl.startsWith("http")) return customUrl;
    }
    const lat = config.contact_section?.latitude || store?.latitude || store?.branding?.latitude;
    const lng = config.contact_section?.longitude || store?.longitude || store?.branding?.longitude;
    if (lat && lng) {
      return `https://maps.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
    }
    if (storeAddress) {
      return `https://maps.google.com/maps?q=${encodeURIComponent(storeAddress)}&t=&z=14&ie=UTF8&iwloc=&output=embed`;
    }
    return `https://maps.google.com/maps?q=${encodeURIComponent(displayStoreName + " Türkiye")}&t=&z=12&ie=UTF8&iwloc=&output=embed`;
  }, [config.contact_section, store, storeAddress, displayStoreName]);

  const directionsUrl = useMemo(() => {
    const lat = config.contact_section?.latitude || store?.latitude || store?.branding?.latitude;
    const lng = config.contact_section?.longitude || store?.longitude || store?.branding?.longitude;
    if (lat && lng) {
      return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
    }
    if (storeAddress) {
      return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(storeAddress)}`;
    }
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(displayStoreName)}`;
  }, [config.contact_section, store, storeAddress, displayStoreName]);

  // Marketing & Analytics IDs
  const metaSettings = useMemo(() => {
    const ms = store?.meta_settings || store?.branding?.meta_settings;
    if (typeof ms === "string") {
      try {
        return JSON.parse(ms);
      } catch {
        return {};
      }
    }
    return ms || {};
  }, [store]);

  const gaMeasurementId = (config as any).seo_marketing?.google_analytics_id || metaSettings?.ga_measurement_id || "";
  const gtmId = (config as any).seo_marketing?.google_tag_manager_id || metaSettings?.gtm_id || "";
  const gscId = (config as any).seo_marketing?.google_search_console_code || metaSettings?.gsc_id || "";
  const metaPixelId = (config as any).seo_marketing?.meta_pixel_id || metaSettings?.pixel_id || "";

  const seoTitle = (config as any).seo_marketing?.meta_title
    ? (config as any).seo_marketing.meta_title
    : activeCustomPage
    ? `${activeCustomPage.title} | ${displayStoreName}`
    : `${displayStoreName} | ${config.hero?.title || "Kurumsal Tanıtım ve Hizmet Web Sitesi"}`;

  const seoDescription = (config as any).seo_marketing?.meta_description
    ? (config as any).seo_marketing.meta_description
    : activeCustomPage
    ? activeCustomPage.subtitle || activeCustomPage.content?.slice(0, 160)
    : config.hero?.subtitle || `${displayStoreName} resmi web sitesi. Hizmetlerimiz, hakkımızda ve iletişim bilgilerimiz.`;

  return (
    <div
      style={{ fontFamily: fontFamilyStyle }}
      className={`min-h-screen transition-colors duration-300 selection:bg-emerald-600 selection:text-white ${bodyWeightClass} ${
        isDark ? "bg-slate-950 text-slate-100" : "bg-stone-50 text-slate-900"
      }`}
    >
      <Helmet>
        <title>{seoTitle}</title>
        <meta name="description" content={seoDescription} />
        <meta property="og:title" content={seoTitle} />
        <meta property="og:description" content={seoDescription} />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=Montserrat:wght@300;400;500;600;700;800;900&family=Playfair+Display:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=Poppins:wght@300;400;500;600;700;800;900&display=swap"
        />
        {heroImages[0] && <meta property="og:image" content={heroImages[0]} />}
        {faviconUrl && <link rel="icon" href={faviconUrl} />}
        {gscId && <meta name="google-site-verification" content={gscId} />}

        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "LocalBusiness",
            name: displayStoreName,
            description: seoDescription,
            telephone: primaryPhone,
            email: primaryEmail || undefined,
            image: heroImages[0] || logoUrl || undefined,
            address: storeAddress
              ? {
                  "@type": "PostalAddress",
                  streetAddress: storeAddress,
                }
              : undefined,
          })}
        </script>

        {gaMeasurementId && (
          <script async src={`https://www.googletagmanager.com/gtag/js?id=${gaMeasurementId}`} />
        )}
        {gaMeasurementId && (
          <script>
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${gaMeasurementId}');
            `}
          </script>
        )}

        {gtmId && (
          <script>
            {`
              (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
              new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
              j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
              'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
              })(window,document,'script','dataLayer','${gtmId}');
            `}
          </script>
        )}

        {metaPixelId && (
          <script>
            {`
              !function(f,b,e,v,n,t,s)
              {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
              n.callMethod.apply(n,arguments):n.queue.push(arguments)};
              if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
              n.queue=[];t=b.createElement(e);t.async=!0;
              t.src=v;s=b.getElementsByTagName(e)[0];
              s.parentNode.insertBefore(t,s)}(window, document,'script',
              'https://connect.facebook.net/en_US/fbevents.js');
              fbq('init', '${metaPixelId}');
              fbq('track', 'PageView');
            `}
          </script>
        )}
      </Helmet>

      <CorporateHeaderAndNav
        config={config}
        palette={palette}
        isDark={isDark}
        setColorMode={setColorMode}
        displayStoreName={displayStoreName}
        logoUrl={logoUrl}
        headingWeightClass={headingWeightClass}
        primaryPhone={primaryPhone}
        whatsappNumber={whatsappNumber}
        getWhatsAppUrl={getWhatsAppUrl}
        activeCustomPage={activeCustomPage}
        setActiveCustomPage={setActiveCustomPage}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        faqCount={faqList.length}
        scrollToSection={scrollToSection}
      />

      {activeCustomPage ? (
        <CorporateCustomPageView
          activeCustomPage={activeCustomPage}
          setActiveCustomPage={setActiveCustomPage}
          isDark={isDark}
          palette={palette}
          primaryPhone={primaryPhone}
          whatsappNumber={whatsappNumber}
          getWhatsAppUrl={getWhatsAppUrl}
        />
      ) : (
        <main>
          <CorporateHeroSection
            config={config}
            palette={palette}
            displayStoreName={displayStoreName}
            heroImages={heroImages}
            currentHeroIdx={currentHeroIdx}
            setCurrentHeroIdx={setCurrentHeroIdx}
            heroTitleSizeClass={heroTitleSizeClass}
            headingWeightClass={headingWeightClass}
            bodyWeightClass={bodyWeightClass}
            hasCustomColors={hasCustomColors}
            customColors={customColors}
            primaryPhone={primaryPhone}
            whatsappNumber={whatsappNumber}
            storeAddress={storeAddress}
            getWhatsAppUrl={getWhatsAppUrl}
            scrollToSection={scrollToSection}
          />

          <CorporateContentSections
            config={config}
            palette={palette}
            isDark={isDark}
            lang={lang}
            displayStoreName={displayStoreName}
            getWhatsAppUrl={getWhatsAppUrl}
            setSelectedServiceModal={setSelectedServiceModal}
            setActiveCustomPage={setActiveCustomPage}
            galleryCategories={galleryCategories}
            galleryCategory={galleryCategory}
            setGalleryCategory={setGalleryCategory}
            filteredGalleryImages={filteredGalleryImages}
            setLightboxImage={setLightboxImage}
            blogPosts={blogPosts}
            setSelectedBlogPost={setSelectedBlogPost}
            faqList={faqList}
            openFaqIdx={openFaqIdx}
            setOpenFaqIdx={setOpenFaqIdx}
          />

          <CorporateContactSection
            store={store}
            config={config}
            palette={palette}
            isDark={isDark}
            displayStoreName={displayStoreName}
            allPhones={allPhones}
            whatsappNumber={whatsappNumber}
            primaryEmail={primaryEmail}
            storeAddress={storeAddress}
            getWhatsAppUrl={getWhatsAppUrl}
            resolvedMapEmbedUrl={resolvedMapEmbedUrl}
            directionsUrl={directionsUrl}
            leadName={leadName}
            setLeadName={setLeadName}
            leadPhone={leadPhone}
            setLeadPhone={setLeadPhone}
            leadSubject={leadSubject}
            setLeadSubject={setLeadSubject}
            leadMessage={leadMessage}
            setLeadMessage={setLeadMessage}
            leadSubmitted={leadSubmitted}
            handleLeadFormSubmit={handleLeadFormSubmit}
          />
        </main>
      )}

      <CorporateFooterAndFloating
        store={store}
        config={config}
        palette={palette}
        displayStoreName={displayStoreName}
        logoUrl={logoUrl}
        primaryPhone={primaryPhone}
        allPhones={allPhones}
        whatsappNumber={whatsappNumber}
        primaryEmail={primaryEmail}
        storeAddress={storeAddress}
        getWhatsAppUrl={getWhatsAppUrl}
        scrollToSection={scrollToSection}
        setActiveCustomPage={setActiveCustomPage}
      />

      <CorporateOverlaysModals
        isDark={isDark}
        palette={palette}
        displayStoreName={displayStoreName}
        primaryPhone={primaryPhone}
        whatsappNumber={whatsappNumber}
        getWhatsAppUrl={getWhatsAppUrl}
        selectedServiceModal={selectedServiceModal}
        setSelectedServiceModal={setSelectedServiceModal}
        lightboxImage={lightboxImage}
        setLightboxImage={setLightboxImage}
        selectedBlogPost={selectedBlogPost}
        setSelectedBlogPost={setSelectedBlogPost}
      />
    </div>
  );
};
