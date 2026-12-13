import { DeveloperCustomCopy } from "./developerThemesAndHelpers";

export type WebLang = "tr" | "en" | "ru";

export const DEVELOPER_WEBSITE_COPY_I18N: Record<
  WebLang,
  {
    nav: {
      projects: string;
      inventory: string;
      payment: string;
      lifestyle: string;
      contact: string;
      b2bPortal: string;
      vipCta: string;
      livePriceBtn: string;
      startingLabel: string;
      progressLabel: string;
      exploreProjectBtn: string;
      locationsBtn: string;
      sketchLabel: string;
      drawingLabel: string;
      photoLabel: string;
      autoLabel: string;
      startAutoLabel: string;
      filmLabel: string;
      promoFilmCategory: string;
      promoFilmTitleSuffix: string;
      prevProject: string;
      nextProject: string;
    };
    defaults: {
      header_badge: string;
      hero_eyebrow: string;
      hero_subtitle: string;
      hero_cta_primary: string;
      hero_cta_secondary: string;
      kpi_1_label: string;
      kpi_2_label: string;
      kpi_3_value: string;
      kpi_3_label: string;
      kpi_4_label: string;
      portfolio_eyebrow: string;
      portfolio_heading: string;
      lifestyle_heading: string;
      contact_title: string;
      contact_subtitle: string;
      office_title: string;
      office_address: string;
      footer_tagline: string;
    };
    portfolio: {
      regionLabel: string;
      allRegions: string;
      projectLabel: string;
      constructionLabel: string;
      startingLabel: string;
      deliveryLabel: string;
      availableSuffix: string;
      downPaymentSuffix: string;
      activeMasterplan: string;
      inspectPlan: string;
      openInShowcase: string;
      inspectShort: string;
      prevMasterplan: string;
      nextMasterplan: string;
      fullScreenInspect: string;
      progressGuarantee: string;
      annualYield: string;
      appreciation: string;
      avgOccupancy: string;
      availableUnitsSuffix: string;
      watchVideo: string;
      goToUnitList: string;
      requestCatalog: string;
      locationAdvantages: string;
      docsAndPlansTitle: string;
      defaultCategory: string;
      defaultMediaTitle: string;
      mainMasterplanSuffix: string;
      mapSectionEyebrow: string;
      mapSectionTitle: string;
      mapSectionSubtitle: string;
      directionsBtn: string;
      exactCoordsLabel: string;
      regionCoordsLabel: string;
      selectPinHint: string;
      projectMapCardTitle: string;
      openInGoogleMaps: string;
      hideMapBtn: string;
      showMapBtn: string;
      techSpecsTitle: string;
      specsColumnLabel: string;
      expandAllLabel: string;
      collapseAllLabel: string;
      allDocUnits: string;
      generalProjectDoc: string;
      downloadPdfDossierBtn: string;
    };
    inventory: {
      eyebrow: string;
      headingSuffix: string;
      allTypes: string;
      allStatuses: string;
      currencyTitle: string;
      emptyMsg: string;
      showAllUnits: string;
      colUnitBlock: string;
      colType: string;
      colArea: string;
      colFloorView: string;
      colPrice: string;
      colStatus: string;
      colAction: string;
      grossShort: string;
      netShort: string;
      selectedUnitBtn: string;
      inspectUnitBtn: string;
      selectedShowcaseEyebrow: string;
      zoomLabel: string;
      prevImage: string;
      nextImage: string;
      tabExterior: string;
      tabInterior: string;
      tabFloorplan: string;
      tabLifestyle: string;
      blockFloor: string;
      grossNetArea: string;
      terraceGarden: string;
      privateOpenArea: string;
      viewAspect: string;
      requestOfferBtn: string;
      selectPrompt: string;
      finEyebrow: string;
      finFileSuffix: string;
      finPlanSuffix: string;
      tabZeroInterest: string;
      tabSideCosts: string;
      calcBudgetLabel: string;
      downRatioLabel: string;
      installmentTermLabel: string;
      monthUnit: string;
      perMonth: string;
      perYear: string;
      depositRow: string;
      contractDownRow: string;
      remainingRow: string;
      fixedInstallmentRow: string;
      estRentalRow: string;
      firstHomeBtn: string;
      foreignBuyerBtn: string;
      legalFeeLabel: string;
      stampDutyRow: string;
      vatRow: string;
      deedTransferRow: string;
      transformerRow: string;
      legalFeeRow: string;
      totalSideCostsRow: string;
      turnkeyBudgetRow: string;
      convertOfferBtn: string;
    };
    availableShowcase: {
      eyebrow: string;
      heading: string;
      subtitle: string;
      countBadge: (count: number) => string;
      allProjects: string;
      allRegions: string;
      allTypes: string;
      resetFilters: string;
      emptyText: string;
      availableBadge: string;
      inspectBtnTitle: string;
      waBtnTitle: string;
      returnToWebsite: string;
    };
    lifestyle: {
      eyebrow: string;
      coastalTag: string;
      coastalHeadline: string;
      facilitiesHeadingSuffix: string;
      facilitiesDesc: string;
      trustEyebrow: string;
      trustHeading: string;
      trustBadges: string;
      galleryEyebrow: string;
      galleryHeading: string;
      fullScreen: string;
      openHighRes: string;
      conciergeEyebrow: string;
      conciergeHeading: string;
      conciergeDesc: string;
      directLineLabel: string;
      leadSuccessTitle: string;
      leadSuccessBody: (name: string, proj: string, unit: string, pref: string) => string;
      newLeadBtn: string;
      fullNameLabel: string;
      fullNamePh: string;
      phoneLabel: string;
      emailLabel: string;
      emailPh: string;
      preferredProjectLabel: string;
      presentationTypeLabel: string;
      presOnline: string;
      presSite: string;
      presPdf: string;
      submitBtn: string;
      footerProjects: string;
      footerInventory: string;
      footerPayment: string;
      footerContact: string;
      footerRights: string;
      followUsLabel: string;
    };
    lightbox: {
      close: string;
      ytNote: string;
      highResNote: string;
      copyLink: string;
      copiedToast: string;
      waShare: string;
      watchYoutube: string;
      openOriginal: string;
      downloadPdfBtn: string;
    };
    statuses: Record<string, string>;
  }
> = {
  tr: {
    nav: {
      projects: "Projeler",
      inventory: "Canlı Müsaitlik",
      payment: "Ödeme Planı",
      lifestyle: "Yaşam & Konum",
      contact: "İletişim",
      b2bPortal: "B2B Acente Portalı",
      vipCta: "VIP Sunum",
      livePriceBtn: "Canlı Fiyat & Stok",
      startingLabel: "Başlangıç",
      progressLabel: "İnşaat",
      exploreProjectBtn: "Projeyi Keşfet",
      locationsBtn: "Konumlar",
      sketchLabel: "Eskiz",
      drawingLabel: "Çizim",
      photoLabel: "Fotoğraf",
      autoLabel: "Otomatik",
      startAutoLabel: "Başlat",
      filmLabel: "Film",
      promoFilmCategory: "Tanıtım Videosu",
      promoFilmTitleSuffix: "Proje Tanıtım Filmi",
      prevProject: "Önceki Proje",
      nextProject: "Sonraki Proje",
    },
    defaults: {
      header_badge: "GİRNE · ALSANCAK · LAPTA · KARAOĞLANOĞLU",
      hero_eyebrow: "KKTC MİMARİ GELİŞTİRME & SAHİL REZİDANSLARI",
      hero_subtitle:
        "Akdeniz kıyı hattında mimari kalitesi, canlı kapı numarası müsaitliği ve şeffaf şirket içi ödeme planlarıyla öne çıkan yaşam projeleri.",
      hero_cta_primary: "Projeleri & Müsaitliği İncele",
      hero_cta_secondary: "VIP Yatırım Görüşmesi",
      kpi_1_label: "Aktif Proje Portföyü",
      kpi_2_label: "Müsait Bağımsız Bölüm",
      kpi_3_value: "%0",
      kpi_3_label: "Şirket İçi Faizsiz Vade",
      kpi_4_label: "Başlangıç Fiyatı (GBP)",
      portfolio_eyebrow: "GÜNCEL PORTFÖY & CANLI STOK",
      portfolio_heading: "Mimari Eskizden Gerçeğe: Seçkin Projelerimiz",
      lifestyle_heading: "Akdeniz Yaşam & Yatırım Standardı",
      contact_title: "Özel Yatırım & Online Sunum Talebi",
      contact_subtitle:
        "Seçtiğiniz proje veya bağımsız bölüm için güncel kat planı, ödeme takvimi ve saha turu planlayalım.",
      office_title: "Merkez Satış Ofisi",
      office_address: "Karaoğlanoğlu Caddesi, Girne, Kuzey Kıbrıs",
      footer_tagline: "Resmi Proje Portföyü ve Canlı Müsaitlik Vitrini",
    },
    portfolio: {
      regionLabel: "Bölge:",
      allRegions: "Tüm Bölgeler",
      projectLabel: "Proje",
      constructionLabel: "İnşaat",
      startingLabel: "Başlangıç",
      deliveryLabel: "Teslim",
      availableSuffix: "Müsait Bölüm",
      downPaymentSuffix: "Peşinat",
      activeMasterplan: "Aktif Masterplan Vitrini",
      inspectPlan: "Projeyi & Kat Planlarını İncele",
      openInShowcase: "Vitrinde Açık",
      inspectShort: "İncele",
      prevMasterplan: "Önceki Masterplan Görseli",
      nextMasterplan: "Sonraki Masterplan Görseli",
      fullScreenInspect: "Tam Ekran İncele",
      progressGuarantee: "İnşaat İlerleme & Teslim Güvencesi",
      annualYield: "Yıllık Kira Getirisi",
      appreciation: "Değer Artışı",
      avgOccupancy: "Doluluk Ort.",
      availableUnitsSuffix: "Müsait Bağımsız Bölüm",
      watchVideo: "Tanıtım Videosu",
      goToUnitList: "Fiyat Listesi",
      requestCatalog: "İletişime Geç",
      locationAdvantages: "Konum & Stratejik Mesafe Avantajları",
      docsAndPlansTitle: "Proje Dokümanları, Videolar & Kat Planları",
      defaultCategory: "Mimari Doküman",
      defaultMediaTitle: "Proje Medyası",
      mainMasterplanSuffix: "Ana Masterplan Görünümü",
      mapSectionEyebrow: "COĞRAFİ KONUM & SAHİL HATTI HARİTASI",
      mapSectionTitle: "Tüm Projelerimizin Canlı Kıyı Konum Haritası",
      mapSectionSubtitle: "Kuzey Kıbrıs haritasından veya listeden bir proje seçerek konumunu, koordinatlarını ve yol tarifini anında inceleyin.",
      directionsBtn: "Yol Tarifi Al",
      exactCoordsLabel: "Onaylı GPS Koordinatı",
      regionCoordsLabel: "Bölge Konumu",
      selectPinHint: "Haritada görmek istediğiniz projeye tıklayın",
      projectMapCardTitle: "Proje Harita Konumu & Navigasyon",
      openInGoogleMaps: "Google Maps'te Aç",
      hideMapBtn: "Haritayı Gizle",
      showMapBtn: "Haritayı Göster",
      techSpecsTitle: "Projenin eksiksiz teknik özellikleri",
      specsColumnLabel: "Özellikler",
      expandAllLabel: "Tümünü Aç",
      collapseAllLabel: "Tümünü Daralt",
      allDocUnits: "Tümü",
      generalProjectDoc: "Genel Proje",
      downloadPdfDossierBtn: "PDF Föy İndir",
    },
    inventory: {
      eyebrow: "02. Canlı Envanter, Seçili Mülk Vitrini & Finansal Mühendislik",
      headingSuffix: "Bağımsız Bölüm & Fiyat Listesi",
      allTypes: "Tüm Mülk Tipleri",
      allStatuses: "Tüm Statüler",
      currencyTitle: "Gösterim Para Birimi",
      emptyMsg: "Seçili mülk tipi veya durum filtresine uygun bağımsız bölüm bulunamadı.",
      showAllUnits: "Tüm Üniteleri Göster",
      colUnitBlock: "Kapı No & Blok",
      colType: "Mülk Tipi",
      colArea: "Alan (Brüt / Net / Teras)",
      colFloorView: "Kat & Manzara",
      colPrice: "Liste Fiyatı",
      colStatus: "Durum",
      colAction: "Mülkü İncele & Hesapla",
      grossShort: "Brüt",
      netShort: "Net",
      selectedUnitBtn: "Seçili Mülk",
      inspectUnitBtn: "Mülkü Gör & Hesapla",
      selectedShowcaseEyebrow: "Seçili Bağımsız Bölüm Vitrini",
      zoomLabel: "Büyüt",
      prevImage: "Önceki Görsel",
      nextImage: "Sonraki Görsel",
      tabExterior: "Dış Cephe",
      tabInterior: "İç Mekan",
      tabFloorplan: "3B Kat Planı",
      tabLifestyle: "Sahil & Havuz",
      blockFloor: "Blok & Kat",
      grossNetArea: "Brüt / Net Alan",
      terraceGarden: "Teras & Bahçe",
      privateOpenArea: "Özel Açık Alan",
      viewAspect: "Manzara & Cephe",
      requestOfferBtn: "Bu Mülk İçin Teklif & Kat Planı İste",
      selectPrompt: "Detaylarını görmek için yukarıdaki listeden bir bağımsız bölüm seçin.",
      finEyebrow: "Finansal Mühendislik & Şeffaf Maliyet Analizi",
      finFileSuffix: "Finansman Dosyası",
      finPlanSuffix: "Planı",
      tabZeroInterest: "%0 Faiz Ödeme Planı",
      tabSideCosts: "Yan Maliyet & Vergiler",
      calcBudgetLabel: "Hesaplanan Mülk Bedeli (GBP £):",
      downRatioLabel: "Peşinat Oranı",
      installmentTermLabel: "Faizsiz Taksit Vadesi",
      monthUnit: "A",
      perMonth: "Ay",
      perYear: "Yıl",
      depositRow: "Rezervasyon Kapora Depozitosu (Opsiyon Kilidi):",
      contractDownRow: "Sözleşme Peşinatı",
      remainingRow: "Şirket İçi Faizsiz Kalan Anapara",
      fixedInstallmentRow: "Ay Sabit Taksit (%0 Faiz):",
      estRentalRow: "Tahmini Yıllık Kira Getirisi",
      firstHomeBtn: "İlk Konut / Standart Tapu (%6)",
      foreignBuyerBtn: "Yabancı / İkinci Konut (%12)",
      legalFeeLabel: "Hukuki Tescil (£1.500)",
      stampDutyRow: "Sözleşme Damga Pulu (%0,5 — Sözleşme Aşaması):",
      vatRow: "Konut KDV Bedeli (%5 — Anahtar Tesliminde):",
      deedTransferRow: "Tapu Devir Harcı (Koçan Devri):",
      transformerRow: "Trafo & Altyapı Katkı Payı (Teslimde):",
      legalFeeRow: "Avukatlık & Tapu İzin Takip Ücreti (Tahmini):",
      totalSideCostsRow: "Toplam Resmi Vergi & Yan Maliyetler:",
      turnkeyBudgetRow: "Anahtar Teslim Toplam Yatırım Bütçesi:",
      convertOfferBtn: "Bu Ödeme & Maliyet Dosyasını Resmi Teklife Dönüştür",
    },
    availableShowcase: {
      eyebrow: "TÜM PROJELERDEN CANLI VİTRİN",
      heading: "Tüm Projelerdeki Müsait Bağımsız Bölümler",
      subtitle: "Portföyümüzdeki tüm projelerde satışa açık daire, loft ve villaları tek ekranda filtreleyip kat planı ve ödeme simülatörüyle inceleyin.",
      countBadge: (count: number) => `${count} Müsait Bölüm`,
      allProjects: "Tüm Projeler",
      allRegions: "Tüm Bölgeler",
      allTypes: "Tüm Tipler",
      resetFilters: "Filtreleri Sıfırla",
      emptyText: "Seçili filtrelere uygun müsait bağımsız bölüm bulunamadı.",
      availableBadge: "MÜSAİT",
      inspectBtnTitle: "Mülkü İncele & Ödeme Planı Hesapla",
      waBtnTitle: "WhatsApp ile Teklif İste",
      returnToWebsite: "Web Sitesine Dön",
    },
    lifestyle: {
      eyebrow: "03. Bölgeyi & Yaşam Tarzını Deneyimleyin",
      coastalTag: "Bölge & Yaşam Tarzı",
      coastalHeadline: "Dört Mevsim Akdeniz Resort Ayrıcalığı",
      facilitiesHeadingSuffix: "Sosyal Tesisler & Mimari Standartlar",
      facilitiesDesc:
        "Özel kum plajlar, ısıtmalı kapalı havuzlar, spa & wellness merkezleri ve açık hava sinemasıyla yüksek kira doluluğu sağlayan entegre yaşam konsepti.",
      trustEyebrow: "04. Kurumsal Güven & Teslimat Kanıtı",
      trustHeading: "Tamamlanmış Projeler & Şeffaf Şantiye İlerleme Raporu",
      trustBadges: "1. Sınıf Müteahhitlik Lisansı · Onaylı İnşaat İzinleri & Tapu Güvencesi",
      galleryEyebrow: "05. Mimari Görsel, Kat Kesiti & İç Mekan Tasarım Galerisi",
      galleryHeading: "Dış Cephe Konsepti, Kat Kesiti & İç Mekan Tasarımı",
      fullScreen: "Tam Ekran İncele",
      openHighRes: "Yüksek Çözünürlüklü Görseli Aç",
      conciergeEyebrow: "06. VIP Yatırımcı İlişkileri & Mimari Sunum Merkezi",
      conciergeHeading: "Özel Proje Sunumu & Yerinde İnceleme Randevusu",
      conciergeDesc:
        "mimari ve yatırım danışmanlarımızla çevrimiçi 3D sunum planlayın veya merkez satış ofisimizde projelerimizi yerinde deneyimleyin.",
      directLineLabel: "Doğrudan Satış & Yatırımcı Hattı",
      leadSuccessTitle: "Talebiniz Kaydedildi",
      leadSuccessBody: (name, proj, unit, pref) =>
        `Sayın ${name}, ${proj} ${unit ? `(${unit})` : ""} projesi için ${pref} talebiniz alınmıştır. Yatırım ekibimiz en kısa sürede sizinle iletişime geçecektir.`,
      newLeadBtn: "Yeni Talep Oluştur",
      fullNameLabel: "Adınız Soyadınız *",
      fullNamePh: "Örn: Ahmet Yılmaz",
      phoneLabel: "Telefon / WhatsApp *",
      emailLabel: "Kurumsal E-Posta",
      emailPh: "ornek@eposta.com",
      preferredProjectLabel: "İlgilendiğiniz Masterplan Proje",
      presentationTypeLabel: "Sunum Tercihi",
      presOnline: "Canlı 3D Mimari Sunum & Online Görüşme",
      presSite: "Kuzey Kıbrıs VIP Karşılama & Yerinde Proje Gezisi",
      presPdf: "PDF Masterplan Katalog & Fiyat Listesi Gönderimi",
      submitBtn: "VIP Sunum & Fiyat Dosyası Talep Et",
      footerProjects: "Masterplan Projeler",
      footerInventory: "Canlı Envanter & Mülkler",
      footerPayment: "Ödeme & Vergi Motoru",
      footerContact: "İletişim",
      footerRights: "Tüm hakları saklıdır.",
      followUsLabel: "Resmi Sosyal Medya Kanalları",
    },
    lightbox: {
      close: "Kapat",
      ytNote: "YouTube canlı akışı — bağlantıyı kopyalayabilir veya WhatsApp ile paylaşabilirsiniz.",
      highResNote: "Yüksek çözünürlüklü mimari proje görseli ve doküman görünümü.",
      copyLink: "Linki Kopyala",
      copiedToast: "Bağlantı panoya kopyalandı.",
      waShare: "WhatsApp Paylaş",
      watchYoutube: "YouTube'da İzle",
      openOriginal: "Orijinal Dosyayı Aç",
      downloadPdfBtn: "PDF Föy İndir / Yazdır",
    },
    statuses: {
      available: "Müsait",
      negotiation: "Sonuçlanmakta",
      optioned: "Opsiyonlu",
      sold: "Satıldı",
    },
  },
  en: {
    nav: {
      projects: "Projects",
      inventory: "Live Availability",
      payment: "Payment Plan",
      lifestyle: "Lifestyle",
      contact: "Contact",
      b2bPortal: "B2B Agency Portal",
      vipCta: "VIP Consultation",
      livePriceBtn: "Live Inventory",
      startingLabel: "Starting From",
      progressLabel: "Construction",
      exploreProjectBtn: "Explore Project",
      locationsBtn: "Locations",
      sketchLabel: "Sketch",
      drawingLabel: "Drawing",
      photoLabel: "Photo",
      autoLabel: "Auto",
      startAutoLabel: "Play",
      filmLabel: "Film",
      promoFilmCategory: "Promotional Video",
      promoFilmTitleSuffix: "Project Showcase Film",
      prevProject: "Previous Project",
      nextProject: "Next Project",
    },
    defaults: {
      header_badge: "KYRENIA · ALSANCAK · LAPTA · KARAOGLANOGLU",
      hero_eyebrow: "NORTH CYPRUS ARCHITECTURAL DEVELOPMENT & COASTAL RESIDENCES",
      hero_subtitle:
        "Signature Mediterranean coastal living featuring precision architecture, real-time unit availability, and transparent interest-free developer payment plans.",
      hero_cta_primary: "Explore Projects & Availability",
      hero_cta_secondary: "VIP Investment Call",
      kpi_1_label: "Signature Kyrenia & Lapta Projects",
      kpi_2_label: "Available Coastal Residences",
      kpi_3_value: "0%",
      kpi_3_label: "Up to 48 Months Interest-Free Plan",
      kpi_4_label: "Starting Price & GBP Rental Yield",
      portfolio_eyebrow: "LIVE PORTFOLIO & INVENTORY",
      portfolio_heading: "From Architectural Sketch to Reality: Signature Developments",
      lifestyle_heading: "Mediterranean Living & Investment Standard",
      contact_title: "Private Investment & Live Presentation Request",
      contact_subtitle:
        "Schedule a private floorplan walkthrough, bespoke payment calculation, or on-site tour in Kyrenia.",
      office_title: "Head Sales Office",
      office_address: "Karaoglanoglu Avenue, Kyrenia, North Cyprus",
      footer_tagline: "Official Project Portfolio & Live Unit Availability",
    },
    portfolio: {
      regionLabel: "Region:",
      allRegions: "All Regions",
      projectLabel: "Project",
      constructionLabel: "Progress",
      startingLabel: "From",
      deliveryLabel: "Handover",
      availableSuffix: "Units Available",
      downPaymentSuffix: "Down Payment",
      activeMasterplan: "Active Masterplan Showcase",
      inspectPlan: "Inspect Project & Floorplans",
      openInShowcase: "Viewing Now",
      inspectShort: "Inspect",
      prevMasterplan: "Previous Masterplan Image",
      nextMasterplan: "Next Masterplan Image",
      fullScreenInspect: "Full Screen",
      progressGuarantee: "Construction Progress & Delivery Assurance",
      annualYield: "Annual Rental Yield",
      appreciation: "Capital Growth",
      avgOccupancy: "Avg. Occupancy",
      availableUnitsSuffix: "Available Units",
      watchVideo: "Promo Video",
      goToUnitList: "Price List",
      requestCatalog: "Contact Us",
      locationAdvantages: "Location & Strategic Distance Highlights",
      docsAndPlansTitle: "Project Documents, Videos & Floor Plans",
      defaultCategory: "Architectural Document",
      defaultMediaTitle: "Project Media",
      mainMasterplanSuffix: "Main Masterplan View",
      mapSectionEyebrow: "COASTLINE GEOLOCATION & INTERACTIVE MAP",
      mapSectionTitle: "Interactive Coastal Location Map of All Projects",
      mapSectionSubtitle: "Select any project pin or card to inspect exact GPS coordinates, coastline orientation, and Google Maps directions.",
      directionsBtn: "Get Directions",
      exactCoordsLabel: "Verified GPS Pin",
      regionCoordsLabel: "District Pin",
      selectPinHint: "Click any project pin to center the map",
      projectMapCardTitle: "Project Location Map & Directions",
      openInGoogleMaps: "Open in Google Maps",
      hideMapBtn: "Hide Map",
      showMapBtn: "Show Map",
      techSpecsTitle: "Complete technical specifications",
      specsColumnLabel: "Specifications",
      expandAllLabel: "Expand all",
      collapseAllLabel: "Collapse all",
      allDocUnits: "All",
      generalProjectDoc: "General Project",
      downloadPdfDossierBtn: "Download PDF",
    },
    inventory: {
      eyebrow: "02. Live Unit Matrix, Selected Residence Showcase & Financial Engine",
      headingSuffix: "Unit Inventory & Price List",
      allTypes: "All Unit Types",
      allStatuses: "All Statuses",
      currencyTitle: "Display Currency",
      emptyMsg: "No units match the selected property type or status filter.",
      showAllUnits: "Show All Units",
      colUnitBlock: "Unit & Block",
      colType: "Unit Type",
      colArea: "Area (Gross / Net / Terrace)",
      colFloorView: "Floor & View",
      colPrice: "List Price",
      colStatus: "Status",
      colAction: "Inspect & Calculate",
      grossShort: "Gross",
      netShort: "Net",
      selectedUnitBtn: "Selected",
      inspectUnitBtn: "View & Calculate",
      selectedShowcaseEyebrow: "Selected Residence Showcase",
      zoomLabel: "Expand",
      prevImage: "Previous Visual",
      nextImage: "Next Visual",
      tabExterior: "Exterior",
      tabInterior: "Interior",
      tabFloorplan: "3D Floorplan",
      tabLifestyle: "Beach & Pool",
      blockFloor: "Block & Floor",
      grossNetArea: "Gross / Net Area",
      terraceGarden: "Terrace & Garden",
      privateOpenArea: "Private Open Space",
      viewAspect: "Aspect & View",
      requestOfferBtn: "Request Offer & Floorplan for This Unit",
      selectPrompt: "Select a unit from the list above to inspect visuals and financing.",
      finEyebrow: "Financial Engineering & Transparent Cost Breakdown",
      finFileSuffix: "Financing File",
      finPlanSuffix: "Plan",
      tabZeroInterest: "0% Interest Plan",
      tabSideCosts: "Taxes & Closing Costs",
      calcBudgetLabel: "Selected Property Price (GBP £):",
      downRatioLabel: "Down Payment Ratio",
      installmentTermLabel: "Interest-Free Term",
      monthUnit: "M",
      perMonth: "Mo",
      perYear: "Year",
      depositRow: "Reservation Deposit (Option Hold):",
      contractDownRow: "Contract Down Payment",
      remainingRow: "Interest-Free Remaining Balance",
      fixedInstallmentRow: "Months Fixed Installment (0% Interest):",
      estRentalRow: "Estimated Annual Rental Income",
      firstHomeBtn: "First Home / Standard Deed (6%)",
      foreignBuyerBtn: "Foreign / Second Home (12%)",
      legalFeeLabel: "Legal Conveyancing (£1,500)",
      stampDutyRow: "Contract Stamp Duty (0.5% — At Signing):",
      vatRow: "Property VAT (5% — Upon Handover):",
      deedTransferRow: "Title Deed Transfer Fee:",
      transformerRow: "Utility & Transformer Connection (Handover):",
      legalFeeRow: "Estimated Legal & Permission to Purchase Fee:",
      totalSideCostsRow: "Total Taxes & Closing Costs:",
      turnkeyBudgetRow: "Total Turnkey Investment Budget:",
      convertOfferBtn: "Convert This Payment Plan Into an Official Offer",
    },
    availableShowcase: {
      eyebrow: "PORTFOLIO-WIDE LIVE SHOWCASE",
      heading: "Available Units Across All Projects",
      subtitle: "Filter ready and off-plan residences currently open for sale across our entire North Cyprus portfolio.",
      countBadge: (count: number) => `${count} Available Units`,
      allProjects: "All Projects",
      allRegions: "All Regions",
      allTypes: "All Unit Types",
      resetFilters: "Reset Filters",
      emptyText: "No available units match the selected filters.",
      availableBadge: "AVAILABLE",
      inspectBtnTitle: "Inspect Unit & Payment Simulator",
      waBtnTitle: "Request Offer via WhatsApp",
      returnToWebsite: "Back to Website",
    },
    lifestyle: {
      eyebrow: "03. Experience the Coast & Lifestyle",
      coastalTag: "Destination & Lifestyle",
      coastalHeadline: "Four-Season Mediterranean Resort Privilege",
      facilitiesHeadingSuffix: "Resort Facilities & Architectural Standards",
      facilitiesDesc:
        "Integrated coastal living designed for high year-round rental occupancy with sandy beaches, heated indoor pools, spa wellness centers, and landscaped olive groves.",
      trustEyebrow: "04. Corporate Credibility & Delivery Track Record",
      trustHeading: "Completed Milestones & Transparent Construction Progress",
      trustBadges: "Class-1 Contractor License · Approved Building Permits & Title Deed Security",
      galleryEyebrow: "05. Architectural Visualization, Cutaway Plans & Interiors",
      galleryHeading: "Exterior Concepts, 3D Sections & Interior Design",
      fullScreen: "Full Screen",
      openHighRes: "Open High-Resolution Visual",
      conciergeEyebrow: "06. VIP Investor Relations & Architectural Concierge",
      conciergeHeading: "Book a Private Project Briefing or On-Site Tour",
      conciergeDesc:
        "Schedule a live 3D architectural briefing online or visit our Kyrenia headquarters for a guided project tour.",
      directLineLabel: "Direct Sales & Investor Line",
      leadSuccessTitle: "Request Received",
      leadSuccessBody: (name, proj, unit, pref) =>
        `Dear ${name}, your request for ${proj} ${unit ? `(${unit})` : ""} (${pref}) has been registered. Our investment advisory desk will contact you shortly.`,
      newLeadBtn: "Create New Inquiry",
      fullNameLabel: "Full Name *",
      fullNamePh: "e.g. David Miller",
      phoneLabel: "Phone / WhatsApp *",
      emailLabel: "Email Address",
      emailPh: "name@company.com",
      preferredProjectLabel: "Project of Interest",
      presentationTypeLabel: "Preferred Briefing",
      presOnline: "Live 3D Architectural Presentation & Video Call",
      presSite: "North Cyprus VIP Airport Meet & On-Site Tour",
      presPdf: "Send PDF Masterplan Brochure & Live Price List",
      submitBtn: "Request VIP Briefing & Price Dossier",
      footerProjects: "Masterplan Projects",
      footerInventory: "Live Inventory",
      footerPayment: "Payment & Tax Engine",
      footerContact: "Contact",
      footerRights: "All rights reserved.",
      followUsLabel: "Official Social Channels",
    },
    lightbox: {
      close: "Close",
      ytNote: "YouTube stream — copy the direct link or share via WhatsApp.",
      highResNote: "High-resolution architectural visualization and technical document viewer.",
      copyLink: "Copy Link",
      copiedToast: "Link copied to clipboard.",
      waShare: "Share on WhatsApp",
      watchYoutube: "Watch on YouTube",
      openOriginal: "Open Original File",
      downloadPdfBtn: "Download / Print PDF Dossier",
    },
    statuses: {
      available: "Available",
      negotiation: "In Negotiation",
      optioned: "Reserved / Optioned",
      sold: "Sold",
    },
  },
  ru: {
    nav: {
      projects: "Проекты",
      inventory: "Наличие",
      payment: "Рассрочка",
      lifestyle: "Локация",
      contact: "Контакты",
      b2bPortal: "B2B Портал",
      vipCta: "VIP Консультация",
      livePriceBtn: "Прайс и наличие",
      startingLabel: "От",
      progressLabel: "Готовность",
      exploreProjectBtn: "Изучить проект",
      locationsBtn: "Локации",
      sketchLabel: "Эскиз",
      drawingLabel: "Чертёж",
      photoLabel: "Фото",
      autoLabel: "Авто",
      startAutoLabel: "Старт",
      filmLabel: "Видео",
      promoFilmCategory: "Промо-видео",
      promoFilmTitleSuffix: "Презентационный фильм проекта",
      prevProject: "Предыдущий проект",
      nextProject: "Следующий проект",
    },
    defaults: {
      header_badge: "КИРЕНИЯ · АЛСАНДЖАК · ЛАПТА · КАРАОГЛАНОГЛУ",
      hero_eyebrow: "АРХИТЕКТУРНЫЙ ДЕВЕЛОПМЕНТ И ПОБЕРЕЖЬЕ СЕВЕРНОГО КИПРА",
      hero_subtitle:
        "Прибрежные жилые комплексы в Кирении, Алсанджаке и Лапте с актуальной матрицей наличия объектов и прозрачной беспроцентной рассрочкой от застройщика.",
      hero_cta_primary: "Смотреть проекты и наличие",
      hero_cta_secondary: "VIP Консультация",
      kpi_1_label: "Проектов в Кирении и Лапте",
      kpi_2_label: "Объектов в продаже и строительстве",
      kpi_3_value: "0%",
      kpi_3_label: "Рассрочка от застройщика до 48 мес.",
      kpi_4_label: "Стартовая цена и доходность в GBP",
      portfolio_eyebrow: "ПОРТФЕЛЬ ПРОЕКТОВ И ЖИВОЕ НАЛИЧИЕ",
      portfolio_heading: "От архитектурного эскиза к реальности: проекты Atoll",
      lifestyle_heading: "Средиземноморский стиль жизни и инвестиций",
      contact_title: "Запрос индивидуальной онлайн-презентации",
      contact_subtitle:
        "Получите актуальные планировки, индивидуальный график рассрочки или запланируйте VIP-просмотр на Северном Кипре.",
      office_title: "Центральный офис продаж",
      office_address: "Ул. Караогланоглу, Кирения, Северный Кипр",
      footer_tagline: "Официальный портфель проектов и матрица наличия объектов",
    },
    portfolio: {
      regionLabel: "Регион:",
      allRegions: "Все регионы",
      projectLabel: "Проект",
      constructionLabel: "Готовность",
      startingLabel: "От",
      deliveryLabel: "Сдача",
      availableSuffix: "свободно",
      downPaymentSuffix: "первый взнос",
      activeMasterplan: "Открыт в обзоре",
      inspectPlan: "Планировки и детали проекта",
      openInShowcase: "Открыто",
      inspectShort: "Открыть",
      prevMasterplan: "Предыдущее изображение",
      nextMasterplan: "Следующее изображение",
      fullScreenInspect: "На весь экран",
      progressGuarantee: "Ход строительства и гарантия сдачи",
      annualYield: "Доход от аренды",
      appreciation: "Рост цены",
      avgOccupancy: "Загрузка",
      availableUnitsSuffix: "Свободных объектов",
      watchVideo: "Промо-видео",
      goToUnitList: "Прайс-лист",
      requestCatalog: "Связаться",
      locationAdvantages: "Расположение и ключевые расстояния",
      docsAndPlansTitle: "Документы, видео и планировки проекта",
      defaultCategory: "Архитектурный файл",
      defaultMediaTitle: "Медиа проекта",
      mainMasterplanSuffix: "Главный вид мастер-плана",
      mapSectionEyebrow: "ГЕОЛОКАЦИЯ И ИНТЕРАКТИВНАЯ КАРТА ПОБЕРЕЖЬЯ",
      mapSectionTitle: "Интерактивная карта расположения всех проектов",
      mapSectionSubtitle: "Выберите пин или проект из списка, чтобы увидеть точные координаты на побережье и построить маршрут в Google Maps.",
      directionsBtn: "Маршрут",
      exactCoordsLabel: "Точные GPS-координаты",
      regionCoordsLabel: "Локация района",
      selectPinHint: "Нажмите на проект, чтобы увидеть его на карте",
      projectMapCardTitle: "Карта расположения и маршрут",
      openInGoogleMaps: "Открыть в Google Maps",
      hideMapBtn: "Скрыть карту",
      showMapBtn: "Показать карту",
      techSpecsTitle: "Полные технические характеристики проекта",
      specsColumnLabel: "Характеристики",
      expandAllLabel: "Развернуть все",
      collapseAllLabel: "Свернуть все",
      allDocUnits: "Все",
      generalProjectDoc: "Общий проект",
      downloadPdfDossierBtn: "Скачать PDF",
    },
    inventory: {
      eyebrow: "02. Матрица наличия, карточка объекта и финансовый калькулятор",
      headingSuffix: "Свободные объекты и прайс-лист",
      allTypes: "Все типы объектов",
      allStatuses: "Все статусы",
      currencyTitle: "Валюта отображения",
      emptyMsg: "По выбранным фильтрам объекты не найдены.",
      showAllUnits: "Показать все объекты",
      colUnitBlock: "Номер и блок",
      colType: "Тип объекта",
      colArea: "Площадь (Брутто / Нетто / Терраса)",
      colFloorView: "Этаж и вид",
      colPrice: "Цена по прайсу",
      colStatus: "Статус",
      colAction: "Детали и расчёт",
      grossShort: "Брутто",
      netShort: "Нетто",
      selectedUnitBtn: "Выбран",
      inspectUnitBtn: "Смотреть и рассчитать",
      selectedShowcaseEyebrow: "Выбранный объект",
      zoomLabel: "Увеличить",
      prevImage: "Назад",
      nextImage: "Вперёд",
      tabExterior: "Экстерьер",
      tabInterior: "Интерьер",
      tabFloorplan: "3D План",
      tabLifestyle: "Пляж и бассейн",
      blockFloor: "Блок и этаж",
      grossNetArea: "Площадь Брутто / Нетто",
      terraceGarden: "Терраса и сад",
      privateOpenArea: "Личная открытая зона",
      viewAspect: "Вид и ориентация",
      requestOfferBtn: "Запросить планировку и расчёт по объекту",
      selectPrompt: "Выберите объект из таблицы выше для просмотра планировки и расчёта.",
      finEyebrow: "Финансовое моделирование и расчёт налогов",
      finFileSuffix: "Финансовый план",
      finPlanSuffix: "План оплаты",
      tabZeroInterest: "Рассрочка 0%",
      tabSideCosts: "Налоги и сборы",
      calcBudgetLabel: "Стоимость объекта (GBP £):",
      downRatioLabel: "Первый взнос",
      installmentTermLabel: "Срок рассрочки (0%)",
      monthUnit: "М",
      perMonth: "Мес",
      perYear: "Год",
      depositRow: "Резервационный депозит (бронь):",
      contractDownRow: "Первый взнос по договору",
      remainingRow: "Остаток в рассрочку под 0%",
      fixedInstallmentRow: "Мес. фиксированный платёж (0%):",
      estRentalRow: "Прогноз годового дохода от аренды",
      firstHomeBtn: "Первое жильё / Стандарт (6%)",
      foreignBuyerBtn: "Иностранный покупатель (12%)",
      legalFeeLabel: "Юридическое сопровождение (£1,500)",
      stampDutyRow: "Гербовый сбор (0.5% — при подписании):",
      vatRow: "НДС на недвижимость (5% — при сдаче):",
      deedTransferRow: "Налог на перевод титула:",
      transformerRow: "Подключение коммуникаций (при сдаче):",
      legalFeeRow: "Оформление титула и разрешения на покупку:",
      totalSideCostsRow: "Итого налоги и сопутствующие сборы:",
      turnkeyBudgetRow: "Итого бюджет покупки «под ключ»:",
      convertOfferBtn: "Отправить расчёт для получения официального предложения",
    },
    availableShowcase: {
      eyebrow: "ВИТРИНА ВСЕХ ПРОЕКТОВ",
      heading: "Свободные объекты во всех проектах",
      subtitle: "Фильтруйте все доступные к продаже апартаменты, лофты и виллы по всему портфелю на единой витрине.",
      countBadge: (count: number) => `${count} Свободно`,
      allProjects: "Все проекты",
      allRegions: "Все регионы",
      allTypes: "Все типы",
      resetFilters: "Сбросить фильтры",
      emptyText: "По выбранным фильтрам свободные объекты не найдены.",
      availableBadge: "СВОБОДНО",
      inspectBtnTitle: "Открыть карточку объекта и калькулятор",
      waBtnTitle: "Запросить предложение в WhatsApp",
      returnToWebsite: "На сайт",
    },
    lifestyle: {
      eyebrow: "03. Инфраструктура побережья и стиль жизни",
      coastalTag: "Регион и образ жизни",
      coastalHeadline: "Круглогодичный курортный комфорт на Средиземном море",
      facilitiesHeadingSuffix: "Инфраструктура и стандарты строительства",
      facilitiesDesc:
        "Песчаные пляжи, подогреваемые крытые бассейны, спа-центры и зелёные оливковые сады для высокой заполняемости и круглогодичной аренды.",
      trustEyebrow: "04. Надёжность застройщика и этапы реализации",
      trustHeading: "Готовые комплексы и прозрачный контроль готовности",
      trustBadges: "Лицензия застройщика 1-го класса · Разрешения и гарантия титула",
      galleryEyebrow: "05. Архитектурная визуализация, разрезы и интерьеры",
      galleryHeading: "Концепция фасадов, 3D-планировки и дизайн интерьеров",
      fullScreen: "На весь экран",
      openHighRes: "Открыть в высоком разрешении",
      conciergeEyebrow: "06. VIP Отдел по работе с инвесторами",
      conciergeHeading: "Запись на онлайн-презентацию или просмотр объекта",
      conciergeDesc:
        "Забронируйте живую 3D-презентацию онлайн или посетите наш центральный офис продаж в Кирении.",
      directLineLabel: "Прямая линия отдела продаж",
      leadSuccessTitle: "Заявка успешно отправлена",
      leadSuccessBody: (name, proj, unit, pref) =>
        `Уважаемый(ая) ${name}, ваш запрос по проекту ${proj} ${unit ? `(${unit})` : ""} (${pref}) зарегистрирован. Наша команда свяжется с вами в ближайшее время.`,
      newLeadBtn: "Создать новый запрос",
      fullNameLabel: "Имя и фамилия *",
      fullNamePh: "Например: Алексей Соколов",
      phoneLabel: "Телефон / WhatsApp *",
      emailLabel: "Электронная почта",
      emailPh: "name@company.com",
      preferredProjectLabel: "Интересующий проект",
      presentationTypeLabel: "Формат презентации",
      presOnline: "Живая 3D-презентация и видеозвонок",
      presSite: "VIP-встреча на Северном Кипре и тур по объектам",
      presPdf: "Отправить PDF-брошюру и актуальный прайс-лист",
      submitBtn: "Запросить VIP-презентацию и прайс",
      footerProjects: "Проекты",
      footerInventory: "Наличие и цены",
      footerPayment: "Калькулятор и налоги",
      footerContact: "Контакты",
      footerRights: "Все права защищены.",
      followUsLabel: "Официальные соцсети",
    },
    lightbox: {
      close: "Закрыть",
      ytNote: "Трансляция YouTube — скопируйте ссылку или поделитесь в WhatsApp.",
      highResNote: "Архитектурная визуализация и документация в высоком разрешении.",
      copyLink: "Копировать ссылку",
      copiedToast: "Ссылка скопирована.",
      waShare: "Поделиться в WhatsApp",
      watchYoutube: "Смотреть на YouTube",
      openOriginal: "Открыть оригинал",
      downloadPdfBtn: "Скачать / Печать PDF",
    },
    statuses: {
      available: "Свободно",
      negotiation: "В переговорах",
      optioned: "На опционе (Бронь)",
      sold: "Продано",
    },
  },
};

const TR_DEFAULT_STRINGS: Record<string, string[]> = {
  header_badge: ["GİRNE · ALSANCAK · LAPTA · KARAOĞLANOĞLU"],
  hero_eyebrow: ["KKTC MİMARİ GELİŞTİRME & SAHİL REZİDANSLARI"],
  hero_subtitle: [
    "Akdeniz kıyı hattında mimari kalitesi, canlı kapı numarası müsaitliği ve şeffaf şirket içi ödeme planlarıyla öne çıkan yaşam projeleri.",
    "Girne, Alsancak ve Lapta hattında doğayla uyumlu mimari, canlı kapı numarası müsaitliği ve şeffaf yatırım planlarıyla Akdeniz’in seçkin yaşam projeleri.",
  ],
  hero_cta_primary: ["Projeleri & Müsaitliği İncele"],
  hero_cta_secondary: ["VIP Yatırım Görüşmesi"],
  kpi_1_label: ["Aktif Proje Portföyü", "Seçkin Girne & Lapta Projesi"],
  kpi_2_label: ["Müsait Bağımsız Bölüm", "Teslim & Devam Eden Bağımsız Bölüm"],
  kpi_3_value: ["%0"],
  kpi_3_label: ["Şirket İçi Faizsiz Vade", "48 Aya Varan Şirket İçi Faizsiz Vade"],
  kpi_4_label: ["Başlangıç Fiyatı (GBP)", "Başlangıç Fiyatı & Sterlin Kira Getirisi"],
  portfolio_eyebrow: ["GÜNCEL PORTFÖY & CANLI STOK", "01. GÜNCEL PORTFÖY & CANLI STOK"],
  portfolio_heading: [
    "Mimari Eskizden Gerçeğe: Seçkin Projelerimiz",
    "Mimari Eskizden Akdeniz Gerçeğine: Atoll Projeleri",
  ],
  lifestyle_heading: [
    "Akdeniz Yaşam & Yatırım Standardı",
    "Girne Batı Kıyı Şeridi: Yaşam & Yatırım Standardı",
  ],
  contact_title: ["Özel Yatırım & Online Sunum Talebi"],
  contact_subtitle: [
    "Seçtiğiniz proje veya bağımsız bölüm için güncel kat planı, ödeme takvimi ve saha turu planlayalım.",
    "Seçtiğiniz proje veya bağımsız bölüm için güncel kat planı, ödeme takvimi ve canlı saha turu planlayalım.",
  ],
  office_title: ["Merkez Satış Ofisi"],
  office_address: [
    "Karaoğlanoğlu Caddesi, Girne, Kuzey Kıbrıs",
    "Karaoğlanoğlu Caddesi, Girne / KKTC",
  ],
  footer_tagline: [
    "Resmi Proje Portföyü ve Canlı Müsaitlik Vitrini",
    "Atoll Development · Girne, Kuzey Kıbrıs — ProjeLP Canlı Altyapısı",
  ],
};

export function resolveLocalizedCustomCopy(
  copy: DeveloperCustomCopy,
  webLang: WebLang
): DeveloperCustomCopy {
  if (webLang === "tr") return copy;
  const d = DEVELOPER_WEBSITE_COPY_I18N[webLang].defaults;
  const pick = (key: keyof typeof d, currentVal?: string): string => {
    const val = String(currentVal || "").trim();
    if (!val) return d[key];
    const defaultsForKey = TR_DEFAULT_STRINGS[key as string] || [];
    if (defaultsForKey.some((t) => t.trim() === val)) {
      return d[key];
    }
    return val;
  };
  return {
    ...copy,
    header_badge: pick("header_badge", copy.header_badge),
    hero_eyebrow: pick("hero_eyebrow", copy.hero_eyebrow),
    hero_subtitle: pick("hero_subtitle", copy.hero_subtitle),
    hero_cta_primary: pick("hero_cta_primary", copy.hero_cta_primary),
    hero_cta_secondary: pick("hero_cta_secondary", copy.hero_cta_secondary),
    kpi_1_label: pick("kpi_1_label", copy.kpi_1_label),
    kpi_2_label: pick("kpi_2_label", copy.kpi_2_label),
    kpi_3_value: pick("kpi_3_value", copy.kpi_3_value),
    kpi_3_label: pick("kpi_3_label", copy.kpi_3_label),
    kpi_4_label: pick("kpi_4_label", copy.kpi_4_label),
    portfolio_eyebrow: pick("portfolio_eyebrow", copy.portfolio_eyebrow),
    portfolio_heading: pick("portfolio_heading", copy.portfolio_heading),
    lifestyle_heading: pick("lifestyle_heading", copy.lifestyle_heading),
    contact_title: pick("contact_title", copy.contact_title),
    contact_subtitle: pick("contact_subtitle", copy.contact_subtitle),
    office_title: pick("office_title", copy.office_title),
    office_address: pick("office_address", copy.office_address),
    footer_tagline: pick("footer_tagline", copy.footer_tagline),
  };
}

const ATOLL_PROJECT_I18N: Record<
  string,
  Record<
    "en" | "ru",
    {
      sub_region: string;
      region: string;
      completion_date: string;
      concept_tagline: string;
      facilities: string[];
      specs: string[];
    }
  >
> = {
  "ATL-01": {
    en: {
      region: "Kyrenia",
      sub_region: "Lapta Coastal Line",
      completion_date: "Q4 2026",
      concept_tagline:
        "Lapta's signature coastal residence featuring wide Mediterranean terraces, natural travertine facades, and resort swimming pools.",
      facilities: [
        "Lapta Coastal Walkway (350m)",
        "Private Partner Beach Access",
        "Resort Swimming Pool",
        "Fitness & Sauna Studio",
        "Olive Grove Landscaped Courtyard",
        "24/7 Security & Smart Gate",
      ],
      specs: [
        "Natural travertine stone facade & bronze thermal-insulated aluminum frames",
        "Expansive glass terraces with panoramic sea and Five Finger Mountain views",
      ],
    },
    ru: {
      region: "Кирения",
      sub_region: "Побережье Лапты",
      completion_date: "Q4 2026",
      concept_tagline:
        "Знаковый прибрежный комплекс в Лапте с просторными террасами к Средиземному морю, травертиновыми фасадами и курортными бассейнами.",
      facilities: [
        "Прогулочная набережная Лапты (350 м)",
        "Доступ на частный пляж",
        "Курортный бассейн",
        "Фитнес-клуб и сауна",
        "Ландшафтный оливковый двор",
        "Охрана 24/7 и умный въезд",
      ],
      specs: [
        "Фасад из натурального травертина и теплоизоляционные алюминиевые окна",
        "Панорамные стеклянные террасы с видом на море и Бешпармак",
      ],
    },
  },
  "ATL-02": {
    en: {
      region: "Kyrenia",
      sub_region: "Karaoglanoglu",
      completion_date: "Q2 2026",
      concept_tagline:
        "High-rental-yield residences set around lush botanical courtyards just minutes from Kyrenia center and international universities.",
      facilities: [
        "Courtyard Swimming Pool",
        "Sunbathing Decks",
        "Children's Play Area",
        "Dedicated Private Parking",
      ],
      specs: [
        "Walking distance to Girne American University & coastal boulevard",
        "High-demand 1+1 and 2+1 garden & roof terrace apartments",
      ],
    },
    ru: {
      region: "Кирения",
      sub_region: "Караогланоглу",
      completion_date: "Q2 2026",
      concept_tagline:
        "Высокодоходные резиденции вокруг зелёного внутреннего двора в нескольких минутах от центра Кирении и университетов.",
      facilities: [
        "Бассейн во внутреннем дворе",
        "Зоны отдыха у воды",
        "Детская площадка",
        "Выделенная парковка",
      ],
      specs: [
        "Пешая доступность до Американского университета и главной дороги",
        "Востребованные планировки 1+1 и 2+1 с садом или террасой на крыше",
      ],
    },
  },
  "ATL-03": {
    en: {
      region: "Kyrenia",
      sub_region: "Alsancak Hillside",
      completion_date: "Q3 2027",
      concept_tagline:
        "Contemporary mountain-side villas and lofts commanding unobstructed Mediterranean panoramas along the Besparmak foothills.",
      facilities: [
        "5 Min to Camelot & Escape Beaches",
        "Panoramic Viewing Terrace",
        "Private Pool Options",
      ],
      specs: [
        "Terraced hillside masterplan guaranteeing uninterrupted sea views from every home",
        "2+1 lofts and 3+1 detached villas with private infinity pool options",
      ],
    },
    ru: {
      region: "Кирения",
      sub_region: "Склоны Алсанджака",
      completion_date: "Q3 2027",
      concept_tagline:
        "Современные виллы и лофты у подножия гор с панорамным видом на Средиземное море, личными бассейнами и просторными садами.",
      facilities: [
        "5 минут до пляжей Camelot и Escape",
        "Панорамная смотровая терраса",
        "Опции личных бассейнов",
      ],
      specs: [
        "Каскадная застройка на склоне — беспрепятственный вид на море из каждого объекта",
        "Лофты 2+1 и отдельные виллы 3+1 с опцией инфинити-бассейна",
      ],
    },
  },
  "ATL-04": {
    en: {
      region: "Kyrenia",
      sub_region: "Lapta",
      completion_date: "Ready to Move",
      concept_tagline:
        "Low-rise boutique Mediterranean residences nestled among centenary olive trees—turnkey ready for immediate living or rental.",
      facilities: ["Residence Swimming Pool", "Mediterranean Sun Terrace"],
      specs: [
        "Key-ready turnkey apartments ready for immediate occupancy and rental income",
        "Low-rise two-block boutique community surrounded by olive groves",
      ],
    },
    ru: {
      region: "Кирения",
      sub_region: "Лапта",
      completion_date: "Готово к заселению",
      concept_tagline:
        "Малоэтажный бутик-комплекс под сенью вековых оливковых деревьев, полностью готовый к проживанию и сдаче в аренду.",
      facilities: ["Бассейн на территории", "Терраса для загара"],
      specs: [
        "Готовые ключи на руках — можно сразу заезжать или получать доход от аренды",
        "Уютная малоэтажная застройка из 2 блоков с зелёным ландшафтом",
      ],
    },
  },
  "ATL-05": {
    en: {
      region: "Kyrenia",
      sub_region: "Kyrenia West Axis",
      completion_date: "Q4 2027",
      concept_tagline:
        "Minimalist architecture, smart-home readiness, and high investment liquidity balancing city access with coastal calm.",
      facilities: ["Infinity Swimming Pool", "Cafe & Co-Working Lounge"],
      specs: [
        "Pre-launch pricing advantage delivering strong off-plan capital appreciation",
        "Smart lighting & climate control infrastructure, EV charging stations",
      ],
    },
    ru: {
      region: "Кирения",
      sub_region: "Западная ось Кирении",
      completion_date: "Q4 2027",
      concept_tagline:
        "Минималистичная архитектура, система «умный дом» и высокая инвестиционная ликвидность между центром города и морем.",
      facilities: ["Инфинити-бассейн", "Кафе и коворкинг-лаунж"],
      specs: [
        "Стартовые цены с высоким потенциалом роста капитала до сдачи объекта",
        "Подготовка под умный дом, закрытый фитнес и зарядные станции для электрокаров",
      ],
    },
  },
  "ATL-06": {
    en: {
      region: "Kyrenia",
      sub_region: "Lapta Olive Groves",
      completion_date: "Q1 2027",
      concept_tagline:
        "Year-round Mediterranean comfort featuring private garden duplexes and panoramic roof-terrace penthouses surrounded by nature.",
      facilities: ["Resort Pool", "Walking & Yoga Garden"],
      specs: [
        "2+1 duplexes with private gardens and panoramic rooftop penthouses",
        "Solar hot water support and sustainable thermal insulation",
      ],
    },
    ru: {
      region: "Кирения",
      sub_region: "Оливковая роща Лапты",
      completion_date: "Q1 2027",
      concept_tagline:
        "Двухуровневые апартаменты с собственными садами и пентхаусы с террасами на крыше в гармонии с природой.",
      facilities: ["Бассейн", "Сад для прогулок и йоги"],
      specs: [
        "Дуплексы 2+1 с частными садами и пентхаусы с панорамной крышей",
        "Солнечный подогрев воды и энергоэффективная теплоизоляция",
      ],
    },
  },
  "ATL-07": {
    en: {
      region: "Kyrenia",
      sub_region: "Alsancak",
      completion_date: "Q3 2026",
      concept_tagline:
        "An exclusive collection of private-plot 3+1 and 4+1 luxury villas with personal infinity pools and total privacy.",
      facilities: ["Private 4x8m Infinity Pool", "Landscaped Private Garden"],
      specs: [
        "Individual 4x8m private infinity pool and covered garage per villa",
        "Exchange title deed, 240 m² internal area + expansive roof terrace",
      ],
    },
    ru: {
      region: "Кирения",
      sub_region: "Алсанджак",
      completion_date: "Q3 2026",
      concept_tagline:
        "Эксклюзивная коллекция приватных вилл 3+1 и 4+1 на отдельных участках с личными бассейнами и итальянским дизайном.",
      facilities: ["Личный инфинити-бассейн 4x8м", "Частный ландшафтный сад"],
      specs: [
        "Собственный инфинити-бассейн 4x8 м и крытый гараж для каждой виллы",
        "Обменный титул (Eşdeğer), 240 м² закрытой площади + терраса на крыше",
      ],
    },
  },
  "ATL-08": {
    en: {
      region: "Kyrenia",
      sub_region: "Lapta Seafront",
      completion_date: "Q2 2028",
      concept_tagline:
        "Island-concept lagoon pools, contemporary loft residences, and full rental-pool holiday management in beachfront Lapta.",
      facilities: [
        "Private Beach Shuttle",
        "Island Lagoon Pool",
        "Spa, Hammam & Sauna",
        "Heated Indoor Pool",
        "Pool Bar & Mediterranean Bistro",
      ],
      specs: [
        "Studio, 1+1 Loft and 2+1 Garden Duplex residences",
        "Professional short-term rental pool management for effortless GBP returns",
      ],
    },
    ru: {
      region: "Кирения",
      sub_region: "Побережье Лапты",
      completion_date: "Q2 2028",
      concept_tagline:
        "Курортный комплекс-остров с центральными лагуна-бассейнами, современными лофтами и профессиональной программой аренды.",
      facilities: [
        "Трансфер на частный пляж",
        "Центральный лагуна-бассейн",
        "Спа, хаммам и сауна",
        "Крытый подогреваемый бассейн",
        "Бар у бассейна и бистро",
      ],
      specs: [
        "Студии, лофты 1+1 и садовые дуплексы 2+1",
        "Управляющая компания по краткосрочной аренде (доход в GBP)",
      ],
    },
  },
};

export function translateRegionLabel(raw?: string, webLang: WebLang = "tr"): string {
  const s = String(raw || "").trim();
  if (!s || webLang === "tr") return s;
  const map: Record<string, { en: string; ru: string }> = {
    "Girne": { en: "Kyrenia", ru: "Кирения" },
    "Lapta Kıyı Hattı": { en: "Lapta Coastal Line", ru: "Побережье Лапты" },
    "Karaoğlanoğlu": { en: "Karaoglanoglu", ru: "Караогланоглу" },
    "Alsancak Yamaç": { en: "Alsancak Hillside", ru: "Склоны Алсанджака" },
    "Lapta": { en: "Lapta", ru: "Лапта" },
    "Girne Batı Aksı": { en: "Kyrenia West Axis", ru: "Западная ось Кирении" },
    "Lapta Zeytinlik": { en: "Lapta Olive Groves", ru: "Оливковая роща Лапты" },
    "Alsancak": { en: "Alsancak", ru: "Алсанджак" },
    "Lapta Sahil": { en: "Lapta Seafront", ru: "Побережье Лапты" },
    "Esentepe": { en: "Esentepe", ru: "Эсентепе" },
    "Bahçeli": { en: "Bahceli", ru: "Бахчели" },
    "Edremit": { en: "Edremit", ru: "Эдремит" },
    "Çatalköy": { en: "Catalkoy", ru: "Чаталкёй" },
  };
  return map[s]?.[webLang] || s;
}

export function translateCompletionDate(raw?: string, webLang: WebLang = "tr"): string {
  const s = String(raw || "").trim();
  if (!s || webLang === "tr") return s;
  if (s.toLowerCase().includes("teslime hazır") || s.toLowerCase().includes("hazır")) {
    return webLang === "en" ? "Ready to Move" : "Готово к заселению";
  }
  return s;
}

export function translateProjectForDisplay(proj: any, webLang: WebLang) {
  if (!proj || webLang === "tr") return proj;
  const code = String(proj.project_code || "").toUpperCase();
  const pack = ATOLL_PROJECT_I18N[code]?.[webLang];
  if (pack) {
    return {
      ...proj,
      region: pack.region,
      sub_region: pack.sub_region,
      completion_date: pack.completion_date,
      concept_tagline: pack.concept_tagline,
      _localizedFacilitiesAndSpecs: [...pack.facilities, ...pack.specs],
    };
  }
  return {
    ...proj,
    region: translateRegionLabel(proj.region, webLang),
    sub_region: translateRegionLabel(proj.sub_region, webLang),
    completion_date: translateCompletionDate(proj.completion_date, webLang),
  };
}

export function isCommonAreaMatch(raw?: string): boolean {
  const lower = String(raw || "").trim().toLowerCase();
  return !lower || lower === "__common_area__" || lower === "common_areas" || lower === "all";
}

export function getCommonAreaLabel(webLang: WebLang = "tr"): string {
  if (webLang === "en") return "Common Areas";
  if (webLang === "ru") return "Общие зоны";
  return "Ortak Alanlar";
}

export function translateUnitType(raw?: string, webLang: WebLang = "tr"): string {
  const s = String(raw || "").trim();
  if (!s) return s;
  const lower = s.toLowerCase();
  if (lower === "__common_area__" || lower === "common_areas") {
    return getCommonAreaLabel(webLang);
  }
  if (webLang === "tr") return s;
  const exact: Record<string, { en: string; ru: string }> = {
    "1+1 Bahçe Katı": { en: "1+1 Garden Apartment", ru: "1+1 Садовые апартаменты" },
    "2+1 Deniz Manzaralı": { en: "2+1 Sea View Apartment", ru: "2+1 С видом на море" },
    "2+1 Penthouse + Çatı Terası": { en: "2+1 Penthouse + Roof Terrace", ru: "2+1 Пентхаус с террасой" },
    "2+1 Bahçe Dubleks": { en: "2+1 Garden Duplex", ru: "2+1 Садовый дуплекс" },
    "3+1 Köşe Rezidans": { en: "3+1 Corner Residence", ru: "3+1 Угловая резиденция" },
    "1+1 Loft Teraslı": { en: "1+1 Terrace Loft", ru: "1+1 Лофт с террасой" },
    "3+1 Müstakil Villa": { en: "3+1 Detached Villa", ru: "3+1 Отдельная вилла" },
    "4+1 Müstakil Villa": { en: "4+1 Detached Villa", ru: "4+1 Отдельная вилла" },
    "Stüdyo": { en: "Studio Apartment", ru: "Студия" },
  };
  if (exact[s]) return exact[s][webLang];
  let out = s;
  if (webLang === "en") {
    out = out
      .replace(/Bahçe Katı/gi, "Garden Floor")
      .replace(/Bahçe Dubleks/gi, "Garden Duplex")
      .replace(/Deniz Manzaralı/gi, "Sea View")
      .replace(/Çatı Terası/gi, "Roof Terrace")
      .replace(/Teraslı/gi, "Terrace")
      .replace(/Müstakil Villa/gi, "Detached Villa")
      .replace(/Köşe Rezidans/gi, "Corner Residence")
      .replace(/Daire/gi, "Apartment");
  } else {
    out = out
      .replace(/Bahçe Katı/gi, "с садом")
      .replace(/Bahçe Dubleks/gi, "Садовый дуплекс")
      .replace(/Deniz Manzaralı/gi, "с видом на море")
      .replace(/Çatı Terası/gi, "терраса на крыше")
      .replace(/Teraslı/gi, "с террасой")
      .replace(/Müstakil Villa/gi, "Отдельная вилла")
      .replace(/Köşe Rezidans/gi, "Угловая резиденция")
      .replace(/Daire/gi, "Апартаменты");
  }
  return out;
}

export function translateBlockName(raw?: string, webLang: WebLang = "tr"): string {
  const s = String(raw || "").trim();
  if (!s || webLang === "tr") return s;
  const m = s.match(/^([A-Z0-9]+)\s*Blok$/i);
  if (m) {
    return webLang === "en" ? `Block ${m[1]}` : `Блок ${m[1]}`;
  }
  return s.replace(/Blok/gi, webLang === "en" ? "Block" : "Блок");
}

export function translateFloorLevel(raw?: string, webLang: WebLang = "tr"): string {
  const s = String(raw || "").trim();
  if (!s || webLang === "tr") return s;
  const exact: Record<string, { en: string; ru: string }> = {
    "Zemin Kat": { en: "Ground Floor", ru: "Первый этаж" },
    "Bahçe Katı": { en: "Garden Level", ru: "Садовый этаж" },
    "1. Kat": { en: "1st Floor", ru: "1-й этаж" },
    "2. Kat": { en: "2nd Floor", ru: "2-й этаж" },
    "3. Kat": { en: "3rd Floor", ru: "3-й этаж" },
    "Penthouse": { en: "Penthouse Level", ru: "Пентхаус" },
  };
  if (exact[s]) return exact[s][webLang];
  const m = s.match(/^(\d+)\.\s*Kat$/i);
  if (m) {
    const n = Number(m[1]);
    if (webLang === "en") {
      const ord = n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th";
      return `${n}${ord} Floor`;
    }
    return `${n}-й этаж`;
  }
  return s;
}

export function translateViewDirection(raw?: string, webLang: WebLang = "tr"): string {
  const s = String(raw || "").trim();
  if (!s || webLang === "tr") return s;
  const exact: Record<string, { en: string; ru: string }> = {
    "Havuz & Peyzaj": { en: "Pool & Landscape", ru: "Бассейн и сад" },
    "Tam Akdeniz Manzarası": { en: "Full Mediterranean Sea View", ru: "Прямой вид на море" },
    "360° Deniz & Dağ": { en: "360° Sea & Mountain Panorama", ru: "Панорама 360° море и горы" },
    "Havuz & Deniz": { en: "Pool & Sea View", ru: "Бассейн и море" },
    "Panoramik Kıyı": { en: "Panoramic Coastline", ru: "Панорамное побережье" },
    "Gün Batımı & Deniz": { en: "Sunset & Sea View", ru: "Закат и море" },
  };
  return exact[s]?.[webLang] || s;
}

export function translateOfficeAddress(raw?: string, webLang: WebLang = "tr"): string {
  const s = String(raw || "").trim();
  if (!s || webLang === "tr") return s;
  if (
    s.includes("Karaoğlanoğlu Caddesi") &&
    (s.includes("Kuzey Kıbrıs") || s.includes("KKTC"))
  ) {
    return DEVELOPER_WEBSITE_COPY_I18N[webLang].defaults.office_address;
  }
  return s;
}

export function translateMediaLabel(raw?: string, webLang: WebLang = "tr"): string {
  const s = String(raw || "").trim();
  if (!s) return s;
  const lower = s.toLowerCase();
  if (lower === "__common_area__" || lower === "common_areas") {
    return getCommonAreaLabel(webLang);
  }
  const cleaned = s
    .replace(/__COMMON_AREA__/gi, getCommonAreaLabel(webLang))
    .replace(/\bcommon_areas\b/gi, getCommonAreaLabel(webLang));
  if (webLang === "tr") return cleaned;
  let out = cleaned;
  const knownUnitTypes = [
    "2+1 Penthouse + Çatı Terası",
    "1+1 Bahçe Katı",
    "2+1 Deniz Manzaralı",
    "2+1 Bahçe Dubleks",
    "3+1 Köşe Rezidans",
    "1+1 Loft Teraslı",
    "3+1 Müstakil Villa",
    "4+1 Müstakil Villa",
    "Stüdyo",
  ];
  knownUnitTypes.forEach((ut) => {
    if (out.includes(ut)) {
      out = out.split(ut).join(translateUnitType(ut, webLang));
    }
  });
  if (webLang === "en") {
    return out
      .replace("4K Görsel & Render Paketi", "4K Renders & Visual Pack")
      .replace("Teknik & Mimari Planlar", "Technical & Architectural Plans")
      .replace("Masterplan & Kat Planları", "Masterplan & Floor Plans")
      .replace("Kat Planları & Daire Föyleri", "Floor Plans & Unit Dossiers")
      .replace("Kat Planı & Teknik Föy", "Floor Plan & Technical Sheet")
      .replace("Genel Proje Fiyat Listesi (GBP) & Ödeme Planı.pdf", "Project Price List (GBP) & Payment Plan.pdf")
      .replace("Fiyat Listesi & Ödeme Planı", "Price List & Payment Plan")
      .replace("4K Dış Cephe & Masterplan.jpg", "4K Exterior & Masterplan.jpg")
      .replace("Mimari Konsept Eskiz Çizimi.jpg", "Architectural Concept Sketch.jpg")
      .replace("3B Ölçekli Kat Kesiti & Yerleşim.jpg", "3D Scaled Floorplan & Layout.jpg")
      .replace("İç Mekan & Panoramik Salon.jpg", "Interior & Panoramic Living.jpg")
      .replace("Güncel Canlı Fiyat & Ödeme Listesi (GBP).pdf", "Live Price List & Payment Plan (GBP).pdf")
      .replace("Ana Masterplan Görünümü", "Main Masterplan View")
      .replace("Proje Medyası", "Project Media")
      .replace("Mimari Doküman", "Architectural Document")
      .replace(" m² Brüt", " m² Gross");
  }
  return out
    .replace("4K Görsel & Render Paketi", "4K рендеры и визуализации")
    .replace("Teknik & Mimari Planlar", "Архитектурные и тех. планы")
    .replace("Masterplan & Kat Planları", "Генплан и планировки")
    .replace("Kat Planları & Daire Föyleri", "Планировки и тех. досье")
    .replace("Kat Planı & Teknik Föy", "Планировка и технический лист")
    .replace("Genel Proje Fiyat Listesi (GBP) & Ödeme Planı.pdf", "Общий прайс-лист (GBP) и рассрочка.pdf")
    .replace("Fiyat Listesi & Ödeme Planı", "Прайс-лист и рассрочка")
    .replace("4K Dış Cephe & Masterplan.jpg", "4K Экстерьер и генплан.jpg")
    .replace("Mimari Konsept Eskiz Çizimi.jpg", "Архитектурный эскиз.jpg")
    .replace("3B Ölçekli Kat Kesiti & Yerleşim.jpg", "3D планировка и разрез.jpg")
    .replace("İç Mekan & Panoramik Salon.jpg", "Интерьер и гостиная.jpg")
    .replace("Güncel Canlı Fiyat & Ödeme Listesi (GBP).pdf", "Актуальный прайс и план оплаты (GBP).pdf")
    .replace("Ana Masterplan Görünümü", "Главный вид мастер-плана")
    .replace("Proje Medyası", "Медиа проекта")
    .replace("Mimari Doküman", "Архитектурный документ")
    .replace(" m² Brüt", " м² Брутто");
}

export function translateLoraCard(
  vis: { id?: string; title: string; category?: string; loraUsed?: string; promptCommand?: string },
  webLang: WebLang
) {
  if (webLang === "tr") {
    return {
      title: vis.title,
      category: vis.category || vis.loraUsed || "Mimari Görsel",
      description: vis.promptCommand || "",
    };
  }
  const byId: Record<
    string,
    {
      en: { title: string; category: string; description: string };
      ru: { title: string; category: string; description: string };
    }
  > = {
    mediterranean_resort_exterior: {
      en: {
        title: "Mediterranean Infinity Villas — 4K Exterior",
        category: "Exterior Architecture & Lagoon Pool",
        description: "Limestone facades, natural travertine terraces, and unobstructed coastal sunset panoramas.",
      },
      ru: {
        title: "Средиземноморские виллы — 4K Экстерьер",
        category: "Архитектура и лагуна-бассейн",
        description: "Фасады из натурального известняка, травертиновые террасы и закаты над морем.",
      },
    },
    isometric_floorplan_3d: {
      en: {
        title: "2+1 Loft & Garden Duplex — 3D Floor Section",
        category: "3D Scaled Interior Layout",
        description: "Proportional room flow, panoramic terrace depth, and sun-lit cross-section geometry.",
      },
      ru: {
        title: "Лофт 2+1 и дуплекс — 3D Разрез этажа",
        category: "Масштабная 3D планировка",
        description: "Пропорциональная эргономика комнат, глубина террасы и солнечная ориентация.",
      },
    },
    penthouse_sea_staging: {
      en: {
        title: "Penthouse Panoramic Living — Interior Architecture",
        category: "Interior Design & Virtual Staging",
        description: "High-ceilinged marble lounge opening onto an endless Mediterranean horizon terrace.",
      },
      ru: {
        title: "Панорамная гостиная пентхауса — Интерьер",
        category: "Дизайн интерьера",
        description: "Высокие потолки, отделка натуральным мрамором и выход на панорамную террасу.",
      },
    },
  };
  const key = String(vis.id || "");
  if (byId[key]) {
    return byId[key][webLang];
  }
  return {
    title: vis.title,
    category: translateMediaLabel(vis.category || vis.loraUsed, webLang),
    description: vis.promptCommand || "",
  };
}
