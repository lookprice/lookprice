import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Image as ImageIcon,
  Layers,
  Loader2,
  MapPin,
  MessageCircle,
  PhoneCall,
  Ruler,
  Send,
  ShieldCheck,
  Sparkles,
  Waves,
  X
} from "lucide-react";
import { toast } from "sonner";
import {
  DeveloperCustomColors,
  DeveloperThemeMeta,
  DisplayCurrency,
  formatGbp,
  formatInSelectedCurrency,
  getFallbackVisualForProject,
  getMasterplanGalleryForProject,
  resolveSelectedUnitVisuals
} from "./developerThemesAndHelpers";
import { isRenderableImageUrl, isYouTubeUrl } from "../developerProjectUtils";
import {
  translateBlockName,
  translateFloorLevel,
  translateMediaLabel,
  translateUnitType,
  translateViewDirection,
  WebLang
} from "./developerWebsiteI18n";

interface DeveloperUnitDetailModalProps {
  project: any | null;
  unit: any | null;
  projectIndex?: number;
  storeId?: number | string;
  storeSlug?: string;
  companyName: string;
  theme: DeveloperThemeMeta;
  customColors?: DeveloperCustomColors;
  webLang: WebLang;
  displayCurrency: DisplayCurrency;
  onChangeDisplayCurrency: (val: DisplayCurrency) => void;
  onClose: () => void;
  onWhatsAppDirect: (customText?: string) => void;
  onRequestOfferForm?: (proj: any, unit: any) => void;
}

type GalleryCategory = "all" | "unit" | "floorplan" | "site";

interface UnifiedGalleryItem {
  url: string;
  title: string;
  category: Exclude<GalleryCategory, "all">;
  badge: string;
}

export const DeveloperUnitDetailModal: React.FC<DeveloperUnitDetailModalProps> = ({
  project,
  unit,
  projectIndex = 0,
  storeId,
  storeSlug,
  companyName,
  theme,
  customColors,
  webLang,
  displayCurrency,
  onChangeDisplayCurrency,
  onClose,
  onWhatsAppDirect
}) => {
  const [activeCategory, setActiveCategory] = useState<GalleryCategory>("all");
  const [slideIdx, setSlideIdx] = useState<number>(0);
  const [showOfferForm, setShowOfferForm] = useState<boolean>(false);
  const [offerSubmitting, setOfferSubmitting] = useState<boolean>(false);
  const [offerSubmitted, setOfferSubmitted] = useState<boolean>(false);
  const [offerError, setOfferError] = useState<string>("");
  const bodyScrollRef = useRef<HTMLDivElement | null>(null);

  const labels = useMemo(() => {
    if (webLang === "en") {
      return {
        available: "AVAILABLE",
        allPhotos: "All",
        unitPhotos: "Unit Interior & View",
        floorPlan: "Floor Plan",
        sitePhotos: "Site & Amenities",
        specsTitle: "Property Specifications",
        doorNo: "Unit / Door No",
        blockFloor: "Block & Floor",
        grossNet: "Gross / Net Area",
        terrace: "Terrace / Balcony",
        viewDir: "View & Orientation",
        poolAccess: "Pool & Water Access",
        delivery: "Delivery & Progress",
        paymentPlan: "Payment Plan",
        downPayment: "Down Payment",
        installment: "0% Installment Plan",
        estMonthly: "Est. Monthly",
        overviewTitle: "Property & Site Highlights",
        facilitiesTitle: "Site Lifestyle & Amenities",
        waBtn: "WhatsApp",
        offerBtn: "Request Offer",
        backToUnitBtn: "Back to Details",
        closeBtn: "Close",
        months: "months",
        noTerrace: "Included",
        inlineOfferEyebrow: "Direct Portfolio Registration",
        inlineOfferTitle: "Offer & Viewing Appointment for This Unit",
        inlineOfferSubtitle:
          "Your request is tagged directly to this unit and routed immediately to our sales team — no need to leave this listing.",
        selectedPortfolioLabel: "Selected Property",
        fullNameLabel: "Full Name *",
        fullNamePh: "Your full name",
        phoneLabel: "Phone / WhatsApp *",
        phonePh: "+90 5XX XXX XX XX",
        emailLabel: "Email (Optional)",
        emailPh: "name@example.com",
        requestTypeLabel: "Appointment / Request Preference",
        prefOnline: "Live 3D Presentation & Official Offer",
        prefSite: "On-Site Property Viewing Appointment",
        prefPayment: "Official Price List & Custom Payment Plan",
        prefOption: "72-Hour Unit Option / Reservation Request",
        noteLabel: "Preferred Date / Time or Note (Optional)",
        notePh: "E.g. Tomorrow at 14:00 viewing or installment plan details...",
        submitOfferBtn: "Submit Offer & Appointment Request",
        submittingBtn: "Sending...",
        requiredError: "Please enter your full name and phone number.",
        submitFailError: "Could not submit your request. Please try again or reach us via WhatsApp.",
        submitToastOk: "Your offer & appointment request for this unit has been recorded!",
        successTitle: "Request Recorded for This Property",
        successBody: (name: string, unitNo: string, projName: string, pref: string) =>
          `Thank you, ${name}. Your "${pref}" request for unit ${unitNo} in ${projName} has been sent directly to the ${companyName} team.`,
        waFollowUpBtn: "Speed Up on WhatsApp"
      };
    }
    if (webLang === "ru") {
      return {
        available: "ДОСТУПНО",
        allPhotos: "Все фото",
        unitPhotos: "Объект и вид",
        floorPlan: "Планировка",
        sitePhotos: "Комплекс и инфраструктура",
        specsTitle: "Характеристики объекта",
        doorNo: "Номер объекта",
        blockFloor: "Блок и этаж",
        grossNet: "Брутто / Нетто",
        terrace: "Терраса / Балкон",
        viewDir: "Вид и ориентация",
        poolAccess: "Бассейн и пляж",
        delivery: "Сдача и готовность",
        paymentPlan: "План оплаты",
        downPayment: "Первый взнос",
        installment: "Рассрочка 0%",
        estMonthly: "В месяц",
        overviewTitle: "Описание объекта и комплекса",
        facilitiesTitle: "Инфраструктура комплекса",
        waBtn: "WhatsApp",
        offerBtn: "Получить расчёт",
        backToUnitBtn: "Назад к объекту",
        closeBtn: "Закрыть",
        months: "мес.",
        noTerrace: "По проекту",
        inlineOfferEyebrow: "Прямая заявка по объекту",
        inlineOfferTitle: "Расчёт и запись на просмотр этого объекта",
        inlineOfferSubtitle:
          "Заявка автоматически привязывается к выбранному лоту и передаётся напрямую отделу продаж — без перехода в подвал сайта.",
        selectedPortfolioLabel: "Выбранный объект",
        fullNameLabel: "Имя и фамилия *",
        fullNamePh: "Ваше имя",
        phoneLabel: "Телефон / WhatsApp *",
        phonePh: "+90 5XX XXX XX XX",
        emailLabel: "E-mail (необязательно)",
        emailPh: "name@example.com",
        requestTypeLabel: "Формат консультации / заявки",
        prefOnline: "Онлайн 3D-презентация и расчёт",
        prefSite: "Запись на просмотр на объекте",
        prefPayment: "Прайс-лист и индивидуальная рассрочка",
        prefOption: "Запрос на бронь / опцион на 72 часа",
        noteLabel: "Удобное время или комментарий (необязательно)",
        notePh: "Например: просмотр завтра в 14:00 или расчёт взносов...",
        submitOfferBtn: "Отправить заявку по этому объекту",
        submittingBtn: "Отправка...",
        requiredError: "Пожалуйста, укажите имя и номер телефона.",
        submitFailError: "Не удалось отправить заявку. Попробуйте ещё раз или напишите в WhatsApp.",
        submitToastOk: "Ваша заявка по данному объекту успешно зарегистрирована!",
        successTitle: "Заявка по объекту зарегистрирована",
        successBody: (name: string, unitNo: string, projName: string, pref: string) =>
          `Спасибо, ${name}. Заявка (${pref}) по объекту ${unitNo} в проекте ${projName} передана команде ${companyName}.`,
        waFollowUpBtn: "Ускорить в WhatsApp"
      };
    }
    return {
      available: "MÜSAİT",
      allPhotos: "Tümü",
      unitPhotos: "Ünite & Manzara",
      floorPlan: "Kat Planı",
      sitePhotos: "Site & Ortak Alanlar",
      specsTitle: "Bağımsız Bölüm Özellikleri",
      doorNo: "Kapı / Ünite No",
      blockFloor: "Blok & Kat",
      grossNet: "Brüt / Net Alan",
      terrace: "Teras / Balkon",
      viewDir: "Manzara & Cephe",
      poolAccess: "Havuz & Sosyal Erişim",
      delivery: "Teslimat & İlerleme",
      paymentPlan: "Ödeme Planı",
      downPayment: "Peşinat",
      installment: "%0 Faizli Taksit",
      estMonthly: "Aylık Taksit (Tahm.)",
      overviewTitle: "Mülk & Site Açıklaması",
      facilitiesTitle: "Site İçi Sosyal Olanaklar",
      waBtn: "WhatsApp",
      offerBtn: "Teklif & Randevu",
      backToUnitBtn: "Mülk Detayına Dön",
      closeBtn: "Kapat",
      months: "Ay",
      noTerrace: "Projeye Dahil",
      inlineOfferEyebrow: "Mülk İçi Doğrudan Talep",
      inlineOfferTitle: "Bu Mülk İçin Teklif & Randevu Oluştur",
      inlineOfferSubtitle:
        "Talebiniz incelediğiniz portföy bilgileriyle eşleştirilerek doğrudan satış ekibimize iletilir.",
      selectedPortfolioLabel: "Seçili Portföy",
      fullNameLabel: "Ad Soyad *",
      fullNamePh: "Adınız ve soyadınız",
      phoneLabel: "Telefon / WhatsApp *",
      phonePh: "+90 5XX XXX XX XX",
      emailLabel: "E-Posta (Opsiyonel)",
      emailPh: "adiniz@ornek.com",
      requestTypeLabel: "Görüşme & Talep Tercihi",
      prefOnline: "Canlı 3D Mimari Sunum & Resmi Teklif",
      prefSite: "Yerinde Mülk Ziyareti & Gösterim Randevusu",
      prefPayment: "Ödeme Planı & Resmi Fiyat Teklifi",
      prefOption: "72 Saatlik Opsiyon / Rezervasyon Talebi",
      noteLabel: "Tercih Edilen Tarih / Saat veya Notunuz (Opsiyonel)",
      notePh: "Örn: Yarın 14:00 yerinde gösterim veya özel taksit planı talebi...",
      submitOfferBtn: "Bu Mülk İçin Kayıt Oluştur",
      submittingBtn: "Gönderiliyor...",
      requiredError: "Lütfen ad soyad ve telefon numaranızı girin.",
      submitFailError: "Talebiniz gönderilemedi. Lütfen tekrar deneyin veya WhatsApp üzerinden ulaşın.",
      submitToastOk: "Bu mülk için teklif ve randevu kaydınız oluşturuldu!",
      successTitle: "Mülk İçin Kaydınız Oluşturuldu",
      successBody: (name: string, unitNo: string, projName: string, pref: string) =>
        `Teşekkürler ${name}. ${projName} · ${unitNo} portföyü için "${pref}" talebiniz doğrudan ${companyName} ekibine iletildi.`,
      waFollowUpBtn: "WhatsApp ile Hızlandır"
    };
  }, [webLang, companyName]);

  const [offerForm, setOfferForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    presentationType: labels.prefOnline,
    preferredDateOrNote: ""
  });

  // Build unified listing gallery combining unit-own visuals + floorplans + site/general visuals
  const allGalleryItems = useMemo<UnifiedGalleryItem[]>(() => {
    if (!project || !unit) return [];
    const seen = new Set<string>();
    const items: UnifiedGalleryItem[] = [];

    const addUnique = (
      url: string | undefined,
      title: string,
      category: Exclude<GalleryCategory, "all">,
      badge: string
    ) => {
      if (!url || typeof url !== "string") return;
      const trimmed = url.trim();
      if (!trimmed || seen.has(trimmed)) return;
      if (isYouTubeUrl(trimmed) || /\.pdf($|\?)|\.mp4($|\?)|\.mov($|\?)/i.test(trimmed)) return;
      if (!isRenderableImageUrl(trimmed) && !trimmed.startsWith("/")) return;
      seen.add(trimmed);
      items.push({ url: trimmed, title, category, badge });
    };

    const mpGallery = getMasterplanGalleryForProject(project, projectIndex);
    const visuals = resolveSelectedUnitVisuals(project, mpGallery, unit, webLang);

    // 1. Unit's own interior / window view photos
    (visuals.interior?.items || []).forEach((it) => {
      if (it.isSynced) {
        addUnique(it.url, translateMediaLabel(it.title, webLang), "unit", labels.unitPhotos);
      }
    });

    // 2. Unit's own exterior / location photos
    (visuals.exterior?.items || []).forEach((it) => {
      if (it.isSynced) {
        addUnique(it.url, translateMediaLabel(it.title, webLang), "unit", labels.unitPhotos);
      }
    });

    // 3. Unit's floorplan (from unit.floor_plan_url + visuals.floorplan)
    if (unit.floor_plan_url) {
      addUnique(unit.floor_plan_url, `${translateUnitType(unit.unit_type, webLang)} · ${labels.floorPlan}`, "floorplan", labels.floorPlan);
    }
    (visuals.floorplan?.items || []).forEach((it) => {
      if (it.isSynced) {
        addUnique(it.url, translateMediaLabel(it.title, webLang), "floorplan", labels.floorPlan);
      }
    });

    // 4. Site & common area photos (pool, beach, masterplan, social amenities)
    (visuals.lifestyle?.items || []).forEach((it) => {
      if (it.isSynced) {
        addUnique(it.url, translateMediaLabel(it.title, webLang), "site", labels.sitePhotos);
      }
    });

    const vault: any[] = Array.isArray(project.media_vault) ? project.media_vault : [];
    const normUnitNo = String(unit.unit_number || "").trim().toLowerCase();
    const normUnitType = String(unit.unit_type || "").trim().toLowerCase();

    vault.forEach((m) => {
      if (!m?.url) return;
      const role = String(m.media_role || m.category || m.type || "").toLowerCase();
      if (role.includes("video") || role.includes("pdf") || role.includes("brochure") || role.includes("sketch")) return;

      const mUnitNo = String(m.unit_number_match || "").trim().toLowerCase();
      const mUnitType = String(m.unit_type_match || "").trim().toLowerCase();
      const label = translateMediaLabel(m.name || m.title, webLang) || project.name;

      if (role.includes("floor") || role.includes("plan")) {
        if (!mUnitType || mUnitType === normUnitType || mUnitNo === normUnitNo) {
          addUnique(m.url, label, "floorplan", labels.floorPlan);
        }
        return;
      }

      if (mUnitNo && mUnitNo === normUnitNo) {
        addUnique(m.url, label, "unit", labels.unitPhotos);
        return;
      }

      if (mUnitType && mUnitType !== "__common_area__" && mUnitType === normUnitType) {
        addUnique(m.url, label, "unit", labels.unitPhotos);
        return;
      }

      if (!mUnitNo && (!mUnitType || mUnitType === "__common_area__" || mUnitType === "all")) {
        addUnique(m.url, label, "site", labels.sitePhotos);
      }
    });

    mpGallery.forEach((mp) => {
      addUnique(mp.url, translateMediaLabel(mp.title, webLang), "site", labels.sitePhotos);
    });

    if (items.length === 0) {
      const fb = getFallbackVisualForProject(projectIndex);
      if (fb) addUnique(fb, project.name, "site", labels.sitePhotos);
    }

    return items;
  }, [project, unit, projectIndex, webLang, labels]);

  const filteredGallery = useMemo(() => {
    if (activeCategory === "all") return allGalleryItems;
    const sub = allGalleryItems.filter((i) => i.category === activeCategory);
    return sub.length > 0 ? sub : allGalleryItems;
  }, [allGalleryItems, activeCategory]);

  // Reset gallery & inline offer state whenever opened unit changes
  useEffect(() => {
    setActiveCategory("all");
    setSlideIdx(0);
    setShowOfferForm(false);
    setOfferSubmitted(false);
    setOfferSubmitting(false);
    setOfferError("");
    setOfferForm((prev) => ({
      ...prev,
      presentationType: labels.prefOnline,
      preferredDateOrNote: ""
    }));
  }, [unit?.id, project?.id, labels.prefOnline]);

  // Clamp slide index on category switch
  useEffect(() => {
    setSlideIdx(0);
  }, [activeCategory]);

  // Keyboard navigation + body scroll lock while modal is open
  useEffect(() => {
    if (!project || !unit) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft" && filteredGallery.length > 1) {
        setSlideIdx((prev) => (prev - 1 + filteredGallery.length) % filteredGallery.length);
      } else if (e.key === "ArrowRight" && filteredGallery.length > 1) {
        setSlideIdx((prev) => (prev + 1) % filteredGallery.length);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [project, unit, filteredGallery.length, onClose]);

  // Gather site lifestyle amenities cleanly (declared unconditionally before early return)
  const siteAmenities = useMemo(() => {
    if (!project) return [];
    const raw = project.lifestyle_facilities || {};
    const list: string[] = [];
    if (Array.isArray(raw.amenities)) {
      raw.amenities.forEach((x: any) => typeof x === "string" && list.push(x));
    } else if (typeof raw === "object") {
      Object.values(raw).forEach((val: any) => {
        if (Array.isArray(val)) {
          val.forEach((v) => typeof v === "string" && list.push(v));
        } else if (typeof val === "string" && val.trim().length > 2) {
          list.push(val.trim());
        }
      });
    }
    return Array.from(new Set(list)).slice(0, 10);
  }, [project]);

  if (!project || !unit) return null;

  const safeIdx = filteredGallery.length > 0 ? slideIdx % filteredGallery.length : 0;
  const currentImg = filteredGallery[safeIdx] || null;
  const fallbackUrl = getFallbackVisualForProject(projectIndex);

  const locType = translateUnitType(unit.unit_type, webLang);
  const locBlock = translateBlockName(unit.block_name, webLang);
  const locFloor = translateFloorLevel(unit.floor_level, webLang);
  const locView = translateViewDirection(unit.view_direction, webLang);

  const unitPriceGbp = Number(unit.price) || Number(project.starting_price) || 0;
  const downPct = Number(project.payment_plan?.down_payment_percent) || 35;
  const installmentMonths = Number(project.payment_plan?.installment_months) || 36;
  const downPaymentGbp = Math.round((unitPriceGbp * downPct) / 100);
  const monthlyGbp = installmentMonths > 0 ? Math.round((unitPriceGbp - downPaymentGbp) / installmentMonths) : 0;

  const countByCat = {
    unit: allGalleryItems.filter((i) => i.category === "unit").length,
    floorplan: allGalleryItems.filter((i) => i.category === "floorplan").length,
    site: allGalleryItems.filter((i) => i.category === "site").length
  };

  const handleWaClick = () => {
    const msg =
      webLang === "en"
        ? `Hello ${companyName}, I would like full details, floorplan, and official offer for ${project.name} unit ${unit.unit_number} (${locType}, ${unit.gross_sqm} m², ${formatGbp(unitPriceGbp)}).`
        : webLang === "ru"
        ? `Здравствуйте, ${companyName}! Прошу прислать детали, планировку и расчёт по объекту ${project.name} — ${unit.unit_number} (${locType}, ${unit.gross_sqm} м², ${formatGbp(unitPriceGbp)}).`
        : `Merhaba ${companyName}, ${project.name} projesindeki ${unit.unit_number} (${unit.unit_type}, ${unit.gross_sqm} m², ${formatGbp(unitPriceGbp)}) bağımsız bölümü için detaylı bilgi ve resmi teklif talep ediyorum.`;
    onWhatsAppDirect(msg);
  };

  const handleOpenInlineOffer = () => {
    setOfferError("");
    setShowOfferForm(true);
    setTimeout(() => {
      bodyScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    }, 30);
  };

  const handleSubmitInlineOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerForm.fullName.trim() || !offerForm.phone.trim()) {
      setOfferError(labels.requiredError);
      return;
    }
    setOfferError("");
    setOfferSubmitting(true);
    try {
      const unitSummary = `${unit.unit_number} · ${locType} (${unit.gross_sqm || "-"} m² · ${formatGbp(unitPriceGbp)})`;
      const formattedNote = offerForm.preferredDateOrNote.trim()
        ? `${offerForm.preferredDateOrNote.trim()} | Portföy: ${project.name} — ${unitSummary}`
        : `Mülk İçi Doğrudan Talep: ${project.name} — ${unitSummary}`;

      const res = await fetch("/api/developer-projects/public-lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          store_id: storeId,
          store_slug: storeSlug,
          full_name: offerForm.fullName.trim(),
          phone: offerForm.phone.trim(),
          email: offerForm.email.trim(),
          preferred_project: project.name || companyName,
          preferred_unit: unitSummary,
          presentation_type: offerForm.presentationType || labels.prefOnline,
          budget_gbp: unitPriceGbp,
          lead_source: "unit_detail_modal",
          notes: formattedNote
        })
      });
      if (!res.ok) throw new Error("Inline offer submit failed");
      setOfferSubmitted(true);
      toast.success(labels.submitToastOk);
    } catch {
      setOfferError(labels.submitFailError);
      toast.error(labels.submitFailError);
    } finally {
      setOfferSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[110] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${project.name} ${unit.unit_number}`}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Top Header — High Contrast Dark Slate */}
        <div className="px-4 py-3 bg-[#101926] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 rounded bg-emerald-500 text-slate-950 text-[10px] font-black tracking-wider uppercase">
                {labels.available}
              </span>
              <span className="px-2 py-0.5 rounded bg-white/10 text-amber-200 font-mono text-[11px] font-bold">
                {unit.unit_number}
              </span>
              <span className="text-[11px] text-slate-300 truncate flex items-center gap-1">
                <Building2 className="w-3 h-3 text-amber-300 shrink-0" />
                <span className="truncate">{project.name}</span>
              </span>
            </div>
            <h3 className={`text-sm sm:text-base font-semibold text-white mt-0.5 truncate ${theme.headingFontClass}`}>
              {locType} · {project.sub_region || project.region}
            </h3>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              value={displayCurrency}
              onChange={(e) => onChangeDisplayCurrency(e.target.value as DisplayCurrency)}
              aria-label="Currency"
              className="px-2 py-1 rounded-lg bg-white/10 border border-white/20 text-white text-[11px] font-bold outline-none cursor-pointer"
            >
              <option value="GBP" className="text-slate-900 bg-white">GBP £</option>
              <option value="EUR" className="text-slate-900 bg-white">EUR €</option>
              <option value="USD" className="text-slate-900 bg-white">USD $</option>
              <option value="TRY" className="text-slate-900 bg-white">TRY ₺</option>
            </select>

            <button
              type="button"
              onClick={onClose}
              title={labels.closeBtn}
              aria-label={labels.closeBtn}
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Listing Body */}
        <div
          ref={bodyScrollRef}
          className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-4 sm:space-y-5"
        >
          {showOfferForm ? (
            <div className="space-y-4">
              {/* Top inline return strip + headline */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                <div className="min-w-0">
                  <div className="text-[11px] font-black uppercase tracking-wider text-[#B8924A]">
                    {labels.inlineOfferEyebrow}
                  </div>
                  <h4 className={`text-base sm:text-lg font-bold text-slate-950 ${theme.headingFontClass}`}>
                    {labels.inlineOfferTitle}
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {labels.inlineOfferSubtitle}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowOfferForm(false)}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{labels.backToUnitBtn}</span>
                </button>
              </div>

              {/* Locked Portfolio Summary Card — Shows Exact Unit Being Registered */}
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-16 h-12 rounded-lg overflow-hidden bg-slate-200 border border-slate-300 shrink-0">
                    <img
                      src={allGalleryItems[0]?.url || fallbackUrl}
                      alt={`${project.name} ${unit.unit_number}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      {labels.selectedPortfolioLabel}
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-slate-950 truncate">
                      {project.name} · {unit.unit_number} ({locType})
                    </div>
                    <div className="text-[11px] text-slate-600 truncate">
                      {locBlock} · {locFloor} · {unit.gross_sqm || "-"} m²
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono text-sm sm:text-base font-black text-slate-950 tabular-nums">
                    {displayCurrency === "GBP"
                      ? formatGbp(unitPriceGbp)
                      : formatInSelectedCurrency(unitPriceGbp, displayCurrency)}
                  </div>
                  <div className="text-[10px] font-mono font-semibold text-emerald-700">
                    %{downPct} / %0 · {installmentMonths} {labels.months}
                  </div>
                </div>
              </div>

              {offerSubmitted ? (
                <div className="p-6 sm:p-8 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
                  <CheckCircle2 className="w-11 h-11 text-emerald-600 mx-auto" />
                  <h5 className="text-lg font-bold text-slate-950">
                    {labels.successTitle}
                  </h5>
                  <p className="text-xs sm:text-sm text-slate-700 max-w-lg mx-auto leading-relaxed">
                    {labels.successBody(
                      offerForm.fullName,
                      unit.unit_number,
                      project.name,
                      offerForm.presentationType
                    )}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowOfferForm(false)}
                      className="px-4 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>{labels.backToUnitBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleWaClick}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>{labels.waFollowUpBtn}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmitInlineOffer} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {labels.fullNameLabel}
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={offerForm.fullName}
                      onChange={(e) => setOfferForm((prev) => ({ ...prev, fullName: e.target.value }))}
                      placeholder={labels.fullNamePh}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 focus:border-[#C5A059] text-sm text-slate-900 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {labels.phoneLabel}
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={50}
                      value={offerForm.phone}
                      onChange={(e) => setOfferForm((prev) => ({ ...prev, phone: e.target.value }))}
                      placeholder={labels.phonePh}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 focus:border-[#C5A059] text-sm text-slate-900 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {labels.emailLabel}
                    </label>
                    <input
                      type="email"
                      maxLength={120}
                      value={offerForm.email}
                      onChange={(e) => setOfferForm((prev) => ({ ...prev, email: e.target.value }))}
                      placeholder={labels.emailPh}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 focus:border-[#C5A059] text-sm text-slate-900 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {labels.requestTypeLabel}
                    </label>
                    <select
                      value={offerForm.presentationType}
                      onChange={(e) => setOfferForm((prev) => ({ ...prev, presentationType: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 focus:border-[#C5A059] text-sm font-medium text-slate-900 outline-none cursor-pointer"
                    >
                      <option value={labels.prefOnline}>{labels.prefOnline}</option>
                      <option value={labels.prefSite}>{labels.prefSite}</option>
                      <option value={labels.prefPayment}>{labels.prefPayment}</option>
                      <option value={labels.prefOption}>{labels.prefOption}</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {labels.noteLabel}
                    </label>
                    <input
                      type="text"
                      maxLength={400}
                      value={offerForm.preferredDateOrNote}
                      onChange={(e) =>
                        setOfferForm((prev) => ({ ...prev, preferredDateOrNote: e.target.value }))
                      }
                      placeholder={labels.notePh}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 focus:border-[#C5A059] text-sm text-slate-900 outline-none"
                    />
                  </div>

                  {offerError && (
                    <div className="sm:col-span-2 px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                      {offerError}
                    </div>
                  )}

                  <div className="sm:col-span-2 flex items-center justify-end gap-2 pt-1">
                    <button
                      type="submit"
                      disabled={offerSubmitting}
                      className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-60"
                      style={{
                        backgroundColor: customColors?.button_bg || "#101926",
                        color: customColors?.button_text || "#FFFFFF"
                      }}
                    >
                      {offerSubmitting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      <span>{offerSubmitting ? labels.submittingBtn : labels.submitOfferBtn}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : (
            <>
          {/* 1. UNIFIED FULL PHOTO GALLERY (Unit's Own Photos + Floorplan + Site Common Area Photos) */}
          <div className="space-y-2.5">
            {/* Gallery Category Filter Bar (Collapsible select on xs, compact pills on sm+) */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 flex-wrap">
                {(
                  [
                    { id: "all", label: `${labels.allPhotos} (${allGalleryItems.length})`, count: allGalleryItems.length },
                    { id: "unit", label: `${labels.unitPhotos} (${countByCat.unit})`, count: countByCat.unit },
                    { id: "floorplan", label: `${labels.floorPlan} (${countByCat.floorplan})`, count: countByCat.floorplan },
                    { id: "site", label: `${labels.sitePhotos} (${countByCat.site})`, count: countByCat.site }
                  ] as const
                )
                  .filter((tab) => tab.id === "all" || tab.count > 0)
                  .map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveCategory(tab.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer border ${
                        activeCategory === tab.id
                          ? "bg-[#101926] text-white border-[#101926]"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
              </div>
              <span className="text-[11px] font-mono text-slate-500">
                {filteredGallery.length > 0 ? `${safeIdx + 1} / ${filteredGallery.length}` : "0 / 0"}
              </span>
            </div>

            {/* Main Photo Stage */}
            <div className="relative aspect-[16/10] sm:aspect-[16/9] max-h-[38vh] sm:max-h-[44vh] w-full rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
              {currentImg ? (
                <img
                  src={currentImg.url}
                  alt={currentImg.title}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    const target = e.currentTarget as HTMLImageElement;
                    if (fallbackUrl && target.src !== fallbackUrl) target.src = fallbackUrl;
                  }}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-300">
                  <ImageIcon className="w-10 h-10" />
                </div>
              )}

              {currentImg && (
                <div className="pointer-events-none absolute bottom-2.5 left-2.5 right-2.5 flex items-end justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-950/75 backdrop-blur-xs text-white text-[11px] font-medium truncate max-w-[78%]">
                    {currentImg.title}
                  </span>
                  <span className="px-2 py-1 rounded-lg bg-amber-400 text-slate-950 text-[10px] font-black shrink-0">
                    {currentImg.badge}
                  </span>
                </div>
              )}

              {filteredGallery.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setSlideIdx((prev) => (prev - 1 + filteredGallery.length) % filteredGallery.length)}
                    aria-label="Previous photo"
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-950/70 hover:bg-slate-950 text-white flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSlideIdx((prev) => (prev + 1) % filteredGallery.length)}
                    aria-label="Next photo"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-950/70 hover:bg-slate-950 text-white flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnail Strip */}
            {filteredGallery.length > 1 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {filteredGallery.map((img, idx) => (
                  <button
                    key={`${img.url}_${idx}`}
                    type="button"
                    onClick={() => setSlideIdx(idx)}
                    className={`relative w-16 h-11 sm:w-20 sm:h-13 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer transition-all ${
                      idx === safeIdx
                        ? "border-[#C5A059] ring-2 ring-[#C5A059]/30"
                        : "border-slate-200 opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={img.url}
                      alt={img.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 2. PRICE & KEY PAYMENT BAR */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#B8924A]" />
                <span>{project.region} · {project.sub_region}</span>
              </div>
              <div className="text-xl sm:text-2xl font-black font-mono text-slate-950 tabular-nums mt-0.5">
                {displayCurrency === "GBP"
                  ? formatGbp(unitPriceGbp)
                  : formatInSelectedCurrency(unitPriceGbp, displayCurrency)}
                {displayCurrency !== "GBP" && (
                  <span className="ml-2 text-xs font-semibold text-slate-500">({formatGbp(unitPriceGbp)})</span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-3 text-left sm:text-right">
              <div className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200">
                <div className="text-[10px] text-slate-500">{labels.downPayment} (%{downPct})</div>
                <div className="text-xs font-mono font-bold text-slate-900">
                  {displayCurrency === "GBP"
                    ? formatGbp(downPaymentGbp)
                    : formatInSelectedCurrency(downPaymentGbp, displayCurrency)}
                </div>
              </div>
              <div className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200">
                <div className="text-[10px] text-slate-500">{labels.installment}</div>
                <div className="text-xs font-mono font-bold text-emerald-700">
                  {installmentMonths} {labels.months}
                </div>
              </div>
              <div className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200">
                <div className="text-[10px] text-slate-500">{labels.estMonthly}</div>
                <div className="text-xs font-mono font-bold text-slate-900">
                  {displayCurrency === "GBP"
                    ? formatGbp(monthlyGbp)
                    : formatInSelectedCurrency(monthlyGbp, displayCurrency)}
                </div>
              </div>
            </div>
          </div>

          {/* 3. UNIT SPECIFICATIONS GRID (Real-Estate Listing Style) */}
          <div className="space-y-2">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-500">
              {labels.specsTitle}
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { icon: Layers, label: labels.doorNo, val: `${unit.unit_number} · ${locType}` },
                { icon: Building2, label: labels.blockFloor, val: `${locBlock} · ${locFloor}` },
                {
                  icon: Ruler,
                  label: labels.grossNet,
                  val: `${unit.gross_sqm || "-"} m² / ${unit.net_sqm || unit.gross_sqm || "-"} m²`
                },
                {
                  icon: Sparkles,
                  label: labels.terrace,
                  val: unit.terrace_sqm ? `+${unit.terrace_sqm} m²` : labels.noTerrace
                },
                {
                  icon: Compass,
                  label: labels.viewDir,
                  val: locView || unit.facade_orientation || "-"
                },
                {
                  icon: Waves,
                  label: labels.poolAccess,
                  val: unit.pool_access || "-"
                },
                {
                  icon: Calendar,
                  label: labels.delivery,
                  val: `${project.completion_date || "-"} (%${project.construction_progress ?? 50})`
                },
                {
                  icon: ShieldCheck,
                  label: labels.paymentPlan,
                  val: `%${downPct} / %0 · ${installmentMonths} ${labels.months}`
                }
              ].map((spec, sIdx) => {
                const IconComp = spec.icon;
                return (
                  <div
                    key={sIdx}
                    className="p-2.5 rounded-xl bg-white border border-slate-200 space-y-1"
                  >
                    <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-500">
                      <IconComp className="w-3 h-3 text-[#B8924A] shrink-0" />
                      <span className="truncate">{spec.label}</span>
                    </div>
                    <div className="text-xs font-bold text-slate-900 leading-snug break-words">
                      {spec.val}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4. DESCRIPTION & SITE FACILITIES */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
            <div className="md:col-span-7 p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-600">
                {labels.overviewTitle}
              </h4>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {project.concept_tagline || project.description || `${project.name} — ${project.sub_region}`}
              </p>
              {unit.position_tag && (
                <p className="text-xs text-slate-600 pt-1">
                  <strong>{locBlock} · {locFloor}:</strong> {unit.position_tag} · {locView}
                </p>
              )}
            </div>

            {siteAmenities.length > 0 && (
              <div className="md:col-span-5 p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-600">
                  {labels.facilitiesTitle}
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {siteAmenities.map((item, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-1 rounded-md bg-white border border-slate-200 text-[11px] font-medium text-slate-700"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
            </>
          )}
        </div>

        {/* Sticky Modal Footer — Always Reachable on Mobile & Desktop */}
        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
          <div className="hidden sm:block text-xs text-slate-600 truncate">
            <span className="font-bold text-slate-900">{companyName}</span> · {project.name} ({unit.unit_number})
          </div>

          <div className="flex items-center justify-end gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleWaClick}
              title={labels.waBtn}
              aria-label={labels.waBtn}
              className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{labels.waBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (showOfferForm) {
                  setShowOfferForm(false);
                } else {
                  handleOpenInlineOffer();
                }
              }}
              title={showOfferForm ? labels.backToUnitBtn : labels.offerBtn}
              aria-label={showOfferForm ? labels.backToUnitBtn : labels.offerBtn}
              className="flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-opacity hover:opacity-90"
              style={{
                backgroundColor: showOfferForm ? "#E2E8F0" : customColors?.button_bg || "#101926",
                color: showOfferForm ? "#0F172A" : customColors?.button_text || "#FFFFFF"
              }}
            >
              {showOfferForm ? (
                <>
                  <ArrowLeft className="w-4 h-4" />
                  <span>{labels.backToUnitBtn}</span>
                </>
              ) : (
                <>
                  <PhoneCall className="w-4 h-4" />
                  <span>{labels.offerBtn}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              title={labels.closeBtn}
              aria-label={labels.closeBtn}
              className="w-9 h-9 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DeveloperUnitDetailModal;
