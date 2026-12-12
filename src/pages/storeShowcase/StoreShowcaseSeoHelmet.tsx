import React from "react";
import { Helmet } from "react-helmet-async";
import { Product, Store as StoreInfo } from "../../types";
import {
  getLocalizedProductName,
  getLocalizedProductDescription,
  getLocalizedStoreText
} from "../../utils/storefrontTranslation";

export const buildStoreDocumentTitle = (store: StoreInfo, selectedProduct?: Product | null): string => {
  let metaSettings: any = {};
  if (typeof store.meta_settings === 'string') {
    try { metaSettings = JSON.parse(store.meta_settings); } catch { metaSettings = {}; }
  } else if (store.meta_settings && typeof store.meta_settings === 'object') {
    metaSettings = store.meta_settings;
  }

  const sType = metaSettings.sector || 'general';
  const lowerName = (store.name || '').toLowerCase();
  const isRealEstate =
    lowerName.includes("emlak") ||
    lowerName.includes("investment") ||
    lowerName.includes("gayrimenkul") ||
    lowerName.includes("portfolio") ||
    sType === "real_estate";

  const isAutomotive =
    lowerName.includes("oto") ||
    lowerName.includes("galeri") ||
    sType === "automotive";

  let titleSuffix = store.hero_title;
  if (!titleSuffix) {
    if (isRealEstate) titleSuffix = "Seçkin Gayrimenkul & Yatırım Portföyü";
    else if (isAutomotive) titleSuffix = "Güvenilir Otomotiv & Araç Portföyü";
    else titleSuffix = "Online Katalog & Alışveriş";
  }

  if (selectedProduct) {
    return `${selectedProduct.name} | ${store.name}`;
  }
  return `${store.name} | ${titleSuffix}`;
};

interface StoreShowcaseSeoHelmetProps {
  store: StoreInfo;
  products: Product[];
  selectedProduct: Product | null;
  customSlug?: string;
  slug?: string;
  lang: string;
  isTr: boolean;
  storeType: string;
  isPortfolio: boolean;
  isCafeRestaurant: boolean;
}

export const StoreShowcaseSeoHelmet: React.FC<StoreShowcaseSeoHelmetProps> = ({
  store,
  products,
  selectedProduct,
  customSlug,
  slug,
  lang,
  isTr,
  storeType,
  isPortfolio,
  isCafeRestaurant
}) => {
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

  return (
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
};
