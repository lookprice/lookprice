import React from "react";
import {
  CorporateWebsiteConfig,
  CorporateServiceItem,
  CorporateCustomPage,
  CorporateGalleryImage,
  getDefaultCorporateConfig,
} from "../../../components/ModernCorporateWebsiteLayout";

export type StudioSubTab =
  | "hero"
  | "services"
  | "about"
  | "pages"
  | "gallery"
  | "contact"
  | "theme_seo";

export type StudioImageUploadHandler = (
  e: React.ChangeEvent<HTMLInputElement>,
  onUploaded: (url: string) => void,
  fieldKey: string
) => void;

// Defensive normalizer that guarantees all arrays and sections are defined even if partial data exists in DB
export const getNormalizedStudioConfig = (b: any): CorporateWebsiteConfig => {
  const defaults = getDefaultCorporateConfig(b);
  const raw = b?.corporate_config;
  const parsed =
    typeof raw === "string"
      ? (() => {
          try {
            return JSON.parse(raw);
          } catch {
            return {};
          }
        })()
      : raw || {};

  const services = Array.isArray(parsed.services)
    ? parsed.services
    : Array.isArray(parsed.services_section?.items)
    ? parsed.services_section.items
    : defaults.services || [];

  const gallery = Array.isArray(parsed.gallery)
    ? parsed.gallery
    : Array.isArray(parsed.gallery_section?.images)
    ? parsed.gallery_section.images
    : defaults.gallery || [];

  const custom_pages = Array.isArray(parsed.custom_pages)
    ? parsed.custom_pages
    : defaults.custom_pages || [];

  const heroImages =
    Array.isArray(parsed.hero?.background_images) &&
    parsed.hero.background_images.length > 0
      ? parsed.hero.background_images
      : Array.isArray(parsed.hero?.hero_images) &&
        parsed.hero.hero_images.length > 0
      ? parsed.hero.hero_images
      : defaults.hero?.background_images || [];

  const heroStats =
    Array.isArray(parsed.hero?.stats) && parsed.hero.stats.length > 0
      ? parsed.hero.stats
      : defaults.hero?.stats || [];

  const aboutHighlights =
    Array.isArray(parsed.about?.highlights) && parsed.about.highlights.length > 0
      ? parsed.about.highlights
      : Array.isArray(parsed.about_section?.highlights) &&
        parsed.about_section.highlights.length > 0
      ? parsed.about_section.highlights
      : defaults.about?.highlights || [];

  return {
    ...defaults,
    ...parsed,
    header_tagline:
      parsed.header_tagline !== undefined
        ? parsed.header_tagline
        : defaults.header_tagline ?? "Kurumsal Hizmet & Tanıtım",
    typography: {
      font_family:
        parsed.typography?.font_family ||
        defaults.typography?.font_family ||
        "Inter",
      heading_weight:
        parsed.typography?.heading_weight ||
        defaults.typography?.heading_weight ||
        "bold",
      body_weight:
        parsed.typography?.body_weight ||
        defaults.typography?.body_weight ||
        "normal",
      hero_title_size:
        parsed.typography?.hero_title_size ||
        defaults.typography?.hero_title_size ||
        "lg",
      section_title_size:
        parsed.typography?.section_title_size ||
        defaults.typography?.section_title_size ||
        "md",
      highlight_underline:
        parsed.typography?.highlight_underline ||
        defaults.typography?.highlight_underline ||
        "solid",
    },
    custom_colors: {
      enabled: Boolean(parsed.custom_colors?.enabled),
      primary_color:
        parsed.custom_colors?.primary_color ||
        defaults.custom_colors?.primary_color ||
        "#059669",
      accent_color:
        parsed.custom_colors?.accent_color ||
        defaults.custom_colors?.accent_color ||
        "#10b981",
      hero_text_color:
        parsed.custom_colors?.hero_text_color ||
        defaults.custom_colors?.hero_text_color ||
        "#ffffff",
      hero_highlight_color:
        parsed.custom_colors?.hero_highlight_color ||
        defaults.custom_colors?.hero_highlight_color ||
        "#6ee7b7",
    },
    announcement: {
      enabled:
        parsed.announcement?.enabled !== undefined
          ? parsed.announcement.enabled
          : parsed.announcement_enabled !== undefined
          ? parsed.announcement_enabled
          : defaults.announcement?.enabled ?? true,
      text:
        parsed.announcement?.text ||
        parsed.announcement_text ||
        defaults.announcement?.text ||
        "",
    },
    hero: {
      ...defaults.hero,
      ...(parsed.hero || {}),
      badge:
        parsed.hero?.badge !== undefined
          ? parsed.hero.badge
          : parsed.hero?.badge_text !== undefined
          ? parsed.hero.badge_text
          : defaults.hero?.badge || "KURUMSAL GÜVEN & PROFESYONEL HİZMET",
      badge_text:
        parsed.hero?.badge !== undefined
          ? parsed.hero.badge
          : parsed.hero?.badge_text !== undefined
          ? parsed.hero.badge_text
          : defaults.hero?.badge || "KURUMSAL GÜVEN & PROFESYONEL HİZMET",
      highlight_word:
        parsed.hero?.highlight_word !== undefined
          ? parsed.hero.highlight_word
          : defaults.hero?.highlight_word || "Güvenilir Hizmet",
      title: parsed.hero?.title || defaults.hero?.title || "",
      subtitle: parsed.hero?.subtitle || defaults.hero?.subtitle || "",
      primary_cta_text:
        parsed.hero?.primary_cta_text ||
        defaults.hero?.primary_cta_text ||
        "Hizmetlerimizi İnceleyin",
      secondary_cta_text:
        parsed.hero?.secondary_cta_text ||
        defaults.hero?.secondary_cta_text ||
        "WhatsApp İletişim Hattı",
      overlay_opacity:
        typeof parsed.hero?.overlay_opacity === "number"
          ? parsed.hero.overlay_opacity
          : defaults.hero?.overlay_opacity ?? 15,
      background_images: heroImages,
      hero_images: heroImages,
      stats: heroStats,
    },
    services_section: {
      ...defaults.services_section,
      ...(parsed.services_section || {}),
      badge:
        parsed.services_section?.badge ||
        defaults.services_section?.badge ||
        "NELER YAPIYORUZ?",
      title:
        parsed.services_section?.title ||
        defaults.services_section?.title ||
        "Hizmetlerimiz",
      subtitle:
        parsed.services_section?.subtitle ||
        defaults.services_section?.subtitle ||
        "",
      items: services,
    },
    services,
    about: {
      ...defaults.about,
      ...(parsed.about || {}),
      badge:
        parsed.about?.badge ||
        parsed.about_section?.badge ||
        defaults.about?.badge ||
        "KURUMSAL KİMLİĞİMİZ",
      title:
        parsed.about?.title ||
        parsed.about_section?.title ||
        defaults.about?.title ||
        "Hakkımızda",
      subtitle:
        parsed.about?.subtitle ||
        parsed.about_section?.subtitle ||
        defaults.about?.subtitle ||
        "",
      content:
        parsed.about?.content ||
        parsed.about_section?.content ||
        defaults.about?.content ||
        "",
      mission:
        parsed.about?.mission ||
        parsed.about_section?.mission_text ||
        defaults.about?.mission ||
        "",
      vision:
        parsed.about?.vision ||
        parsed.about_section?.vision_text ||
        defaults.about?.vision ||
        "",
      image_url:
        parsed.about?.image_url ||
        parsed.about_section?.image_url ||
        defaults.about?.image_url ||
        "",
      secondary_image_url:
        parsed.about?.secondary_image_url ||
        parsed.about_section?.secondary_image_url ||
        defaults.about?.secondary_image_url ||
        "",
      experience_years:
        parsed.about?.experience_years ||
        parsed.about_section?.experience_badge_value ||
        defaults.about?.experience_years ||
        "15+",
      experience_text:
        parsed.about?.experience_text ||
        parsed.about_section?.experience_badge_label ||
        defaults.about?.experience_text ||
        "Yıllık Güven & Tecrübe",
      highlights: aboutHighlights,
    },
    about_section: {
      ...defaults.about_section,
      ...(parsed.about_section || {}),
      highlights: aboutHighlights,
    },
    custom_pages,
    gallery_section: {
      ...defaults.gallery_section,
      ...(parsed.gallery_section || {}),
      enabled:
        parsed.gallery_section?.enabled !== undefined
          ? parsed.gallery_section.enabled
          : true,
      title:
        parsed.gallery_section?.title ||
        defaults.gallery_section?.title ||
        "Fotoğraf Galerisi",
      subtitle:
        parsed.gallery_section?.subtitle ||
        defaults.gallery_section?.subtitle ||
        "",
      images: gallery,
    },
    gallery,
    contact: {
      ...defaults.contact,
      ...(parsed.contact || {}),
      phone_primary:
        parsed.contact?.phone_primary ||
        b?.phone ||
        defaults.contact?.phone_primary ||
        "",
      phone_secondary:
        parsed.contact?.phone_secondary ||
        (Array.isArray(b?.phones) && b.phones.length > 1 ? b.phones[1] : "") ||
        "",
      whatsapp:
        parsed.contact?.whatsapp ||
        b?.whatsapp_number ||
        b?.phone ||
        defaults.contact?.whatsapp ||
        "",
      email: parsed.contact?.email || b?.email || defaults.contact?.email || "",
      address:
        parsed.contact?.address || b?.address || defaults.contact?.address || "",
      working_hours:
        parsed.contact?.working_hours ||
        b?.working_hours_text ||
        defaults.contact?.working_hours ||
        "",
      latitude:
        parsed.contact?.latitude ||
        b?.latitude ||
        defaults.contact?.latitude ||
        "",
      longitude:
        parsed.contact?.longitude ||
        b?.longitude ||
        defaults.contact?.longitude ||
        "",
      map_embed_url:
        parsed.contact?.map_embed_url || defaults.contact?.map_embed_url || "",
      instagram_url: parsed.contact?.instagram_url || b?.instagram_url || "",
      facebook_url: parsed.contact?.facebook_url || b?.facebook_url || "",
      youtube_url: parsed.contact?.youtube_url || b?.youtube_url || "",
    },
    contact_section: {
      ...defaults.contact_section,
      ...(parsed.contact_section || {}),
    },
    seo_marketing: {
      ...defaults.seo_marketing,
      ...(parsed.seo_marketing || {}),
      meta_title:
        parsed.seo_marketing?.meta_title ||
        defaults.seo_marketing?.meta_title ||
        "",
      meta_description:
        parsed.seo_marketing?.meta_description ||
        defaults.seo_marketing?.meta_description ||
        "",
      meta_keywords:
        parsed.seo_marketing?.meta_keywords ||
        defaults.seo_marketing?.meta_keywords ||
        "",
      google_analytics_id:
        parsed.seo_marketing?.google_analytics_id ||
        b?.meta_settings?.ga_measurement_id ||
        "",
      google_tag_manager_id:
        parsed.seo_marketing?.google_tag_manager_id ||
        b?.meta_settings?.gtm_id ||
        "",
      google_search_console_code:
        parsed.seo_marketing?.google_search_console_code ||
        b?.meta_settings?.gsc_id ||
        "",
      meta_pixel_id:
        parsed.seo_marketing?.meta_pixel_id || b?.meta_settings?.pixel_id || "",
    },
    theme_palette:
      parsed.theme_palette ||
      parsed.theme_preset ||
      defaults.theme_palette ||
      "emerald_gold",
    theme_preset:
      parsed.theme_preset ||
      parsed.theme_palette ||
      defaults.theme_preset ||
      "emerald_gold",
  };
};

export const buildCorporateSavePayloads = (
  config: CorporateWebsiteConfig,
  branding: any
) => {
  const servicesList = config.services || [];
  const galleryList = config.gallery || [];
  const customPagesList = config.custom_pages || [];

  const updatedCorporateConfig: CorporateWebsiteConfig = {
    ...config,
    header_tagline: config.header_tagline ?? "",
    typography: config.typography,
    custom_colors: config.custom_colors,
    hero: {
      ...config.hero,
      badge: config.hero.badge,
      badge_text: config.hero.badge,
      overlay_opacity:
        typeof config.hero.overlay_opacity === "number"
          ? config.hero.overlay_opacity
          : 15,
    },
    services: servicesList,
    services_section: {
      ...config.services_section,
      items: servicesList,
    },
    gallery: galleryList,
    gallery_section: {
      ...config.gallery_section,
      images: galleryList,
    },
    custom_pages: customPagesList,
    about: {
      ...config.about,
    },
    about_section: {
      ...config.about_section,
      content: config.about?.content || "",
      badge: config.about?.badge || "",
      title: config.about?.title || "",
      subtitle: config.about?.subtitle || "",
      mission_text: config.about?.mission || "",
      vision_text: config.about?.vision || "",
      image_url: config.about?.image_url || "",
      experience_badge_value: config.about?.experience_years || "15+",
      experience_badge_label:
        config.about?.experience_text || "Yıllık Güven & Tecrübe",
      highlights: config.about?.highlights || [],
    },
    contact: {
      ...config.contact,
    },
    contact_section: {
      ...config.contact_section,
      working_hours: config.contact?.working_hours || "",
      latitude: config.contact?.latitude || "",
      longitude: config.contact?.longitude || "",
      map_embed_url: config.contact?.map_embed_url || "",
    },
    announcement: {
      ...config.announcement,
    },
    announcement_enabled: config.announcement?.enabled ?? true,
    announcement_text: config.announcement?.text || "",
    theme_preset:
      config.theme_palette || config.theme_preset || "emerald_gold",
    theme_palette:
      config.theme_palette || config.theme_preset || "emerald_gold",
  };

  const mergedPhones = [
    config.contact.phone_primary,
    config.contact.phone_secondary,
  ]
    .map((p) => (p || "").trim())
    .filter(Boolean);

  const updatedBranding = {
    ...branding,
    store_name:
      branding?.store_name || branding?.name || "Kurumsal Hizmet Merkezi",
    hero_title: `${config.hero.title} ${config.hero.highlight_word}`.trim(),
    hero_subtitle: config.hero.subtitle,
    about_text: config.about.content,
    phone: config.contact.phone_primary || branding?.phone || "",
    phones: mergedPhones.length > 0 ? mergedPhones : branding?.phones || [],
    whatsapp_number:
      config.contact.whatsapp || branding?.whatsapp_number || "",
    email: config.contact.email || branding?.email || "",
    address: config.contact.address || branding?.address || "",
    working_hours_text:
      config.contact.working_hours || branding?.working_hours_text || "",
    instagram_url:
      config.contact.instagram_url || branding?.instagram_url || "",
    facebook_url: config.contact.facebook_url || branding?.facebook_url || "",
    youtube_url: config.contact.youtube_url || branding?.youtube_url || "",
    latitude: config.contact.latitude || branding?.latitude || "",
    longitude: config.contact.longitude || branding?.longitude || "",
    meta_settings: {
      ...(branding?.meta_settings || {}),
      pixel_id: config.seo_marketing.meta_pixel_id,
      ga_measurement_id: config.seo_marketing.google_analytics_id,
      gtm_id: config.seo_marketing.google_tag_manager_id,
      gsc_id: config.seo_marketing.google_search_console_code,
      meta_title: config.seo_marketing.meta_title,
      meta_description: config.seo_marketing.meta_description,
      meta_keywords: config.seo_marketing.meta_keywords,
    },
    corporate_config: updatedCorporateConfig,
  };

  return { updatedCorporateConfig, updatedBranding };
};

export const createDefaultServiceItem = (): CorporateServiceItem => ({
  id: `srv-${Date.now()}`,
  title: "Yeni Hizmet Başlığı",
  subtitle: "Kısa Özet & Slogan",
  description:
    "Sunduğunuz bu hizmetin kapsamını, avantajlarını ve çalışma sürecinizi buraya detaylı olarak yazabilirsiniz.",
  image_url:
    "https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=1000&q=80",
  badge: "Profesyonel Hizmet",
  features: ["Uzman Ekip", "Garantili Hizmet", "7/24 Destek"],
  cta_text: "Detaylı Bilgi & WhatsApp",
  whatsapp_message: "Merhaba, hizmetiniz hakkında bilgi almak istiyorum.",
});

export const createDefaultCustomPage = (): CorporateCustomPage => {
  const id = `sayfa-${Date.now().toString().slice(-4)}`;
  return {
    id,
    slug: id,
    title: "Yeni Sayfa",
    subtitle: "Sayfa alt başlığı ve kısa açıklama",
    badge: "Bilgilendirme",
    content:
      "Bu özel sayfada müşterilerinize sunmak istediğiniz detaylı bilgileri, çalışma koşullarınızı, sertifikalarınızı veya süreçlerinizi anlatabilirsiniz.",
    image_url:
      "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80",
    bullet_points: [
      "Kurumsal ve şeffaf hizmet anlayışı",
      "Uzman kadro ile hızlı çözüm",
    ],
    show_in_nav: true,
  };
};

export const createDefaultGalleryImage = (
  url?: string
): CorporateGalleryImage => ({
  id: `gal-${Date.now()}`,
  url:
    url ||
    "https://images.unsplash.com/photo-1542744173-8e7e53415bb0?auto=format&fit=crop&w=1000&q=80",
  title: "Tesis ve Hizmet Görseli",
  category: "Genel",
});
