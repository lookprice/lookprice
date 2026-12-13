import React, { useState, useEffect } from "react";
import {
  Bell,
  Star,
  CreditCard,
  History,
  Send,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Store,
  TrendingDown,
} from "lucide-react";
import { api } from "../../services/api";
import {
  useVisitorCurrency,
  recordRecentlyViewedProduct,
  getRecentlyViewedProducts,
} from "../../services/currencyService";
import { Product } from "../../types";
import { getLocalizedProductName, isStoreCurrencyConverterEnabled } from "../../utils/storefrontTranslation";

interface ProductConversionExtrasProps {
  product: Product;
  store: any;
  lang: string;
  isOutOfStock?: boolean;
  isPortfolio?: boolean;
  isHoreca?: boolean;
  effectivePrice: number;
  sourceCurrency: string;
  allProducts?: Product[];
  onNavigateProduct?: (p: Product) => void;
}

export const ProductConversionExtras: React.FC<ProductConversionExtrasProps> = ({
  product,
  store,
  lang,
  isOutOfStock = false,
  isPortfolio = false,
  isHoreca = false,
  effectivePrice,
  sourceCurrency,
  allProducts = [],
  onNavigateProduct,
}) => {
  const isTr = lang === "tr";
  const storeId = store?.id;

  const { formatConvertedPrice } = useVisitorCurrency(
    store?.default_currency || store?.currency || "TRY",
    store?.currency_rates || store?.branding?.currency_rates
  );

  // 1. Recently Viewed Tracking
  const [recentlyViewed, setRecentlyViewed] = useState<any[]>([]);
  useEffect(() => {
    if (!storeId || !product?.id) return;
    recordRecentlyViewedProduct(storeId, product);
    setRecentlyViewed(getRecentlyViewedProducts(storeId, product.id));
  }, [storeId, product?.id]);

  const isPortfolioListing = Boolean(
    isPortfolio ||
    product?.type === "real_estate" ||
    product?.type === "vehicle" ||
    String(product?.id || "").startsWith("re_") ||
    String(product?.id || "").startsWith("v_")
  );
  const effectiveOutOfStock = isPortfolioListing ? false : isOutOfStock;

  // 2. Stock & Price Drop Alert State
  const [showAlertForm, setShowAlertForm] = useState(false);
  const [alertType, setAlertType] = useState<"back_in_stock" | "price_drop">(
    effectiveOutOfStock ? "back_in_stock" : "price_drop"
  );
  const [alertName, setAlertName] = useState("");
  const [alertEmail, setAlertEmail] = useState("");
  const [alertPhone, setAlertPhone] = useState("");
  const [alertSubmitting, setAlertSubmitting] = useState(false);
  const [alertSuccessMsg, setAlertSuccessMsg] = useState<string | null>(null);
  const [alertErrorMsg, setAlertErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setAlertType(effectiveOutOfStock ? "back_in_stock" : "price_drop");
    setShowAlertForm(effectiveOutOfStock);
    setAlertSuccessMsg(null);
    setAlertErrorMsg(null);
    if (!isPortfolioListing) {
      try {
        const savedCust = localStorage.getItem("customer");
        if (savedCust) {
          const parsed = JSON.parse(savedCust);
          setAlertName(parsed.name || parsed.full_name || "");
          setAlertEmail(parsed.email || "");
          setAlertPhone(parsed.phone || "");
        }
      } catch {}
    } else {
      // For real estate & automotive, never depend on customer login/registration; prefill only if guest previously entered WA details
      try {
        const savedGuestWa = localStorage.getItem("lp_guest_wa_alert");
        if (savedGuestWa) {
          const parsed = JSON.parse(savedGuestWa);
          setAlertName(parsed.name || "");
          setAlertPhone(parsed.phone || "");
        }
      } catch {}
    }
  }, [product?.id, effectiveOutOfStock, isPortfolioListing]);

  const handleAlertSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlertErrorMsg(null);
    if (!storeId || !product?.id) return;

    const cleanName = alertName.trim();
    const cleanPhone = alertPhone.trim();
    const cleanEmail = alertEmail.trim();
    const phoneDigits = cleanPhone.replace(/\D/g, "");

    if (isPortfolioListing) {
      if (cleanName.length < 2) {
        setAlertErrorMsg(isTr ? "Lütfen adınızı ve soyadınızı giriniz." : "Please enter your full name.");
        return;
      }
      if (phoneDigits.length < 7) {
        setAlertErrorMsg(isTr ? "Lütfen geçerli bir WhatsApp / telefon numarası giriniz." : "Please enter a valid WhatsApp / phone number.");
        return;
      }
    } else if (!cleanEmail && phoneDigits.length < 7) {
      setAlertErrorMsg(isTr ? "Lütfen e-posta veya telefon numaranızı giriniz." : "Please enter email or phone number.");
      return;
    }

    setAlertSubmitting(true);
    try {
      const res = await api.createPublicStockAlert({
        storeId: Number(storeId),
        productId: product.id,
        productName: product.name,
        referenceNo: (product as any).reference_no || (product.sector_data as any)?.reference_no || "",
        alertType: isPortfolioListing ? "price_drop" : alertType,
        channel: isPortfolioListing ? "whatsapp" : undefined,
        customerName: cleanName,
        customerEmail: isPortfolioListing ? undefined : cleanEmail,
        customerPhone: cleanPhone,
        currentPrice: Number(effectivePrice) || 0,
        currency: sourceCurrency || "TRY",
      });
      if (!res?.error) {
        if (isPortfolioListing) {
          try {
            localStorage.setItem("lp_guest_wa_alert", JSON.stringify({ name: cleanName, phone: cleanPhone }));
          } catch {}
        }
        setAlertSuccessMsg(
          res.message ||
            (isPortfolioListing
              ? isTr
                ? "WhatsApp fiyat düşüş alarmınız kaydedildi! Bu portföyün fiyatı düştüğünde WhatsApp üzerinden bilgi verilecektir."
                : "WhatsApp price drop alert saved! We will notify you on WhatsApp if the price drops."
              : isTr
              ? "Bildirim talebiniz başarıyla kaydedildi!"
              : "Your alert request has been saved!")
        );
      } else {
        setAlertErrorMsg(res.error);
      }
    } catch (err: any) {
      setAlertErrorMsg(err?.message || (isTr ? "Kayıt sırasında hata oluştu." : "Failed to save alert."));
    } finally {
      setAlertSubmitting(false);
    }
  };

  // 3. Installments Accordion State (Strictly Controlled by Store Payment & Installment Settings)
  const [showInstallments, setShowInstallments] = useState(false);
  const paymentSettings = store?.branding?.payment_settings || store?.payment_settings || {};
  const isCardOrVirtualPosActive =
    paymentSettings?.credit_card_enabled === true ||
    paymentSettings?.iyzico_enabled === true;
  const isInstallmentsEnabled =
    isCardOrVirtualPosActive && paymentSettings?.installments_enabled === true;

  const defaultInstallmentPlans = [
    { count: 1, ratePercent: 0, enabled: true },
    { count: 2, ratePercent: 0, enabled: true },
    { count: 3, ratePercent: 0, enabled: true },
    { count: 6, ratePercent: 4.5, enabled: true },
    { count: 9, ratePercent: 8.5, enabled: true },
    { count: 12, ratePercent: 12.5, enabled: true },
  ];

  const rawPlans =
    Array.isArray(paymentSettings?.installment_plans) &&
    paymentSettings.installment_plans.length > 0
      ? paymentSettings.installment_plans
      : defaultInstallmentPlans;

  const installmentOptions = rawPlans
    .filter((plan: any) => plan && plan.enabled !== false && Number(plan.count) >= 1)
    .map((plan: any) => {
      const count = Number(plan.count);
      const ratePercent = Number(plan.ratePercent ?? plan.rate_percent ?? 0) || 0;
      const rate = ratePercent / 100;
      let label = "";
      if (count === 1) {
        label = isTr ? "Tek Çekim" : "Single Payment";
      } else if (ratePercent === 0) {
        label = isTr
          ? `${count} Taksit (Peşin Fiyatına)`
          : `${count} Installments (0%)`;
      } else {
        label = isTr
          ? `${count} Taksit (%${ratePercent})`
          : `${count} Installments (+${ratePercent}%)`;
      }
      return { count, rate, ratePercent, label };
    })
    .sort((a: any, b: any) => a.count - b.count);

  const maxInstallmentCount =
    installmentOptions.length > 0
      ? Math.max(...installmentOptions.map((o: any) => o.count))
      : 0;

  // 4. Persistent Product Reviews State (Strictly Retail / shopLP only — NEVER RestateLP / AutoLP / Horeca)
  const [reviews, setReviews] = useState<any[]>([]);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewName, setReviewName] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  useEffect(() => {
    if (isPortfolioListing || isHoreca) return;
    try {
      const savedCust = localStorage.getItem("customer");
      if (savedCust) {
        const parsed = JSON.parse(savedCust);
        setReviewName(parsed.name || parsed.full_name || "");
      }
    } catch {}
  }, [isPortfolioListing, isHoreca]);

  useEffect(() => {
    if (!storeId || !product?.id || isPortfolioListing || isHoreca) {
      setReviews([]);
      return;
    }
    let active = true;
    api
      .getPublicProductReviews(Number(storeId), product.id)
      .then((res) => {
        if (!active) return;
        if (Array.isArray(res?.reviews)) {
          setReviews(res.reviews);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [storeId, product?.id, isPortfolioListing, isHoreca]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPortfolioListing || isHoreca) return;
    if (!storeId || !product?.id || !reviewName.trim() || !reviewComment.trim()) return;
    setReviewSubmitting(true);
    try {
      const res = await api.createPublicProductReview(Number(storeId), {
        productId: product.id,
        productName: product.name,
        customerName: reviewName.trim(),
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      if (res?.review) {
        setReviews((prev) => [res.review, ...prev]);
        setReviewComment("");
        setShowReviewForm(false);
      }
    } finally {
      setReviewSubmitting(false);
    }
  };

  const avgRating =
    reviews.length > 0
      ? (
          reviews.reduce((acc, r) => acc + (Number(r.rating) || 5), 0) /
          reviews.length
        ).toFixed(1)
      : null;

  return (
    <div className="space-y-3 pt-2 border-t border-slate-100">
      {/* A. Back-in-Stock & Price Drop Alert Section */}
      <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className={`p-1.5 rounded-lg shrink-0 ${
                effectiveOutOfStock
                  ? "bg-rose-100 text-rose-600"
                  : isPortfolioListing
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-amber-100 text-amber-700"
              }`}
            >
              {effectiveOutOfStock ? (
                <Bell className="w-3.5 h-3.5" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5" />
              )}
            </div>
            <div className="min-w-0">
              <h4 className="text-xs font-extrabold text-slate-900 truncate">
                {effectiveOutOfStock
                  ? isTr
                    ? "Stok Gelince Haber Ver"
                    : "Notify When Back in Stock"
                  : isPortfolioListing
                  ? isTr
                    ? "Fiyatı Düşünce WhatsApp'tan Haber Ver"
                    : "WhatsApp Price Drop Alert"
                  : isTr
                  ? "Fiyat Düşünce Haber Ver"
                  : "Price Drop Alert"}
              </h4>
              <p className="text-[10px] text-slate-500 truncate">
                {effectiveOutOfStock
                  ? isTr
                    ? "Ürün stoğa girdiğinde ilk size bildirelim"
                    : "Get notified as soon as this item is back"
                  : isPortfolioListing
                  ? isTr
                    ? "Üyelik gerekmez — indirimde WhatsApp'tan anında bildirilir"
                    : "No signup needed — instant WhatsApp notification on price drop"
                  : isTr
                  ? "Bu üründe indirim olduğunda bildirim alın"
                  : "Receive an alert when the price drops"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowAlertForm((prev) => !prev)}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider shrink-0 transition-colors cursor-pointer ${
              effectiveOutOfStock
                ? "bg-rose-600 hover:bg-rose-700 text-white"
                : isPortfolioListing
                ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                : "bg-white hover:bg-slate-100 text-slate-800 border border-slate-200"
            }`}
          >
            {showAlertForm
              ? isTr
                ? "Kapat"
                : "Close"
              : effectiveOutOfStock
              ? isTr
                ? "Bana Haber Ver"
                : "Notify Me"
              : isTr
              ? "Alarm Kur"
              : "Set Alert"}
          </button>
        </div>

        {showAlertForm && (
          <div className="mt-2.5 pt-2.5 border-t border-slate-200/70">
            {alertSuccessMsg ? (
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 bg-emerald-50 p-2.5 rounded-lg border border-emerald-200">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{alertSuccessMsg}</span>
              </div>
            ) : (
              <form onSubmit={handleAlertSubmit} className="space-y-2">
                {alertErrorMsg && (
                  <p className="text-[11px] font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">
                    {alertErrorMsg}
                  </p>
                )}
                {isPortfolioListing ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={alertName}
                      onChange={(e) => setAlertName(e.target.value)}
                      placeholder={isTr ? "Adınız Soyadınız *" : "Full Name *"}
                      className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-900 outline-none focus:border-emerald-600"
                    />
                    <input
                      type="tel"
                      required
                      value={alertPhone}
                      onChange={(e) => setAlertPhone(e.target.value)}
                      placeholder={isTr ? "WhatsApp / Telefon No *" : "WhatsApp / Phone Number *"}
                      className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-900 outline-none focus:border-emerald-600"
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={alertName}
                      onChange={(e) => setAlertName(e.target.value)}
                      placeholder={isTr ? "Adınız Soyadınız" : "Your Name"}
                      className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-900 outline-none focus:border-indigo-500"
                    />
                    <input
                      type="email"
                      value={alertEmail}
                      onChange={(e) => setAlertEmail(e.target.value)}
                      placeholder={isTr ? "E-Posta Adresiniz" : "Email Address"}
                      className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-900 outline-none focus:border-indigo-500"
                    />
                    <input
                      type="tel"
                      value={alertPhone}
                      onChange={(e) => setAlertPhone(e.target.value)}
                      placeholder={isTr ? "WhatsApp / Telefon" : "Phone / WhatsApp"}
                      className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-900 outline-none focus:border-indigo-500"
                    />
                  </div>
                )}
                <button
                  type="submit"
                  disabled={
                    alertSubmitting ||
                    (isPortfolioListing
                      ? alertName.trim().length < 2 || alertPhone.replace(/\D/g, "").length < 7
                      : !alertEmail.trim() && !alertPhone.trim())
                  }
                  className={`w-full py-1.5 disabled:opacity-50 text-white rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    isPortfolioListing
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-slate-900 hover:bg-slate-800"
                  }`}
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>
                    {alertSubmitting
                      ? isTr
                        ? "Kaydediliyor..."
                        : "Saving..."
                      : effectiveOutOfStock
                      ? isTr
                        ? "Stok Bildirimi Oluştur"
                        : "Subscribe to Stock Alert"
                      : isPortfolioListing
                      ? isTr
                        ? "WhatsApp ile Fiyat Düşünce Haber Ver"
                        : "Notify Me on WhatsApp"
                      : isTr
                      ? "Fiyat Düşüş Alarmını Başlat"
                      : "Activate Price Drop Alert"}
                  </span>
                </button>
              </form>
            )}
          </div>
        )}
      </div>

      {/* B. Installment Options Table (Strictly shown only when Card/Virtual POS + Installments are active for Retail) */}
      {!isPortfolioListing &&
        !isHoreca &&
        isInstallmentsEnabled &&
        installmentOptions.length > 0 &&
        Number(effectivePrice) > 0 && (
        <div className="rounded-xl border border-slate-200/80 bg-white overflow-hidden">
          <button
            type="button"
            onClick={() => setShowInstallments((prev) => !prev)}
            className="w-full px-3 py-2.5 flex items-center justify-between text-left hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-indigo-600 shrink-0" />
              <div>
                <span className="text-xs font-extrabold text-slate-900">
                  {isTr ? "Taksit & Ödeme Seçenekleri" : "Installment & Payment Options"}
                </span>
                {maxInstallmentCount > 1 && (
                  <span className="ml-2 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                    {isTr ? `${maxInstallmentCount} Taksite Varan` : `Up to ${maxInstallmentCount}x`}
                  </span>
                )}
              </div>
            </div>
            {showInstallments ? (
              <ChevronUp className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {showInstallments && (
            <div className="px-3 pb-3 pt-1 border-t border-slate-100">
              <table className="w-full text-[11px]">
                <thead>
                  <tr className="text-slate-400 font-bold uppercase border-b border-slate-100">
                    <th className="py-1.5 text-left">{isTr ? "Taksit" : "Plan"}</th>
                    <th className="py-1.5 text-right">{isTr ? "Aylık Tutar" : "Monthly"}</th>
                    <th className="py-1.5 text-right">{isTr ? "Toplam" : "Total"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {installmentOptions.map((opt) => {
                    const totalWithRate = Number(effectivePrice) * (1 + opt.rate);
                    const monthly = totalWithRate / opt.count;
                    return (
                      <tr key={opt.count} className="text-slate-700">
                        <td className="py-1.5 font-semibold">{opt.label}</td>
                        <td className="py-1.5 text-right font-bold text-slate-900">
                          {opt.count} x {formatConvertedPrice(monthly, sourceCurrency)}
                        </td>
                        <td className="py-1.5 text-right font-extrabold text-indigo-700">
                          {formatConvertedPrice(totalWithRate, sourceCurrency)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* C. Persistent Product Reviews & Q/A Section (Strictly Retail / shopLP ONLY) */}
      {!isPortfolioListing && !isHoreca && (
      <div className="rounded-xl border border-slate-200/80 bg-white p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-amber-500 shrink-0" />
            <h4 className="text-xs font-extrabold text-slate-900">
              {isTr ? "Müşteri Değerlendirmeleri" : "Customer Reviews"}
            </h4>
            {avgRating && (
              <span className="flex items-center gap-1 text-[11px] font-black text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                {avgRating} ({reviews.length})
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowReviewForm((prev) => !prev)}
            className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
          >
            {showReviewForm
              ? isTr
                ? "Vazgeç"
                : "Cancel"
              : isTr
              ? "+ Değerlendirme Yaz"
              : "+ Write a Review"}
          </button>
        </div>

        {showReviewForm && (
          <form
            onSubmit={handleReviewSubmit}
            className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-500 uppercase">
                {isTr ? "Puanınız:" : "Your Rating:"}
              </span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className="p-0.5 cursor-pointer"
                  >
                    <Star
                      className={`w-4 h-4 ${
                        star <= reviewRating
                          ? "fill-amber-400 text-amber-400"
                          : "text-slate-300"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <input
              type="text"
              required
              value={reviewName}
              onChange={(e) => setReviewName(e.target.value)}
              placeholder={isTr ? "Adınız Soyadınız" : "Your Name"}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-900 outline-none focus:border-indigo-500"
            />

            <textarea
              required
              rows={2}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder={
                isTr
                  ? "Ürün veya hizmet hakkındaki deneyiminizi paylaşın..."
                  : "Share your experience with this item..."
              }
              className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-900 outline-none focus:border-indigo-500 resize-none"
            />

            <button
              type="submit"
              disabled={reviewSubmitting}
              className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {reviewSubmitting
                  ? isTr
                    ? "Gönderiliyor..."
                    : "Submitting..."
                  : isTr
                  ? "Yorumu Yayınla"
                  : "Post Review"}
              </span>
            </button>
          </form>
        )}

        {reviews.length === 0 ? (
          <p className="text-[11px] text-slate-400 italic">
            {isTr
              ? "Henüz yorum yapılmamış. İlk değerlendirmeyi siz yapın!"
              : "No reviews yet. Be the first to review!"}
          </p>
        ) : (
          <div className="max-h-44 overflow-y-auto space-y-2 pr-1">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/60 space-y-1.5 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">{rev.customer_name}</span>
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: Number(rev.rating) || 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className="w-3 h-3 fill-amber-400 text-amber-400"
                      />
                    ))}
                  </div>
                </div>
                <p className="text-slate-700 text-[11px] leading-relaxed">
                  {rev.comment}
                </p>
                {rev.operator_reply && (
                  <div className="mt-1.5 pl-2.5 py-1.5 border-l-2 border-indigo-500 bg-indigo-50/60 rounded-r-lg text-[11px] text-slate-800">
                    <div className="flex items-center gap-1 font-bold text-indigo-700 text-[10px] uppercase">
                      <Store className="w-3 h-3" />
                      <span>{isTr ? "Mağaza Yanıtı" : "Store Reply"}</span>
                    </div>
                    <p className="mt-0.5">{rev.operator_reply}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      )}

      {/* D. Recently Viewed Products Strip (Item 7) */}
      {recentlyViewed.length > 0 && (
        <div className="pt-1 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[10px] font-black text-slate-400 uppercase tracking-wider">
            <History className="w-3.5 h-3.5 text-indigo-500" />
            <span>
              {isTr ? "Son İnceledikleriniz" : "Recently Viewed"}
            </span>
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {recentlyViewed.slice(0, 6).map((item) => {
              const matchedFull = allProducts.find(
                (p) => String(p.id) === String(item.id)
              );
              const displayName = getLocalizedProductName(matchedFull || item, lang);
              const converterEnabled = isStoreCurrencyConverterEnabled(store);
              const itemCurr = item.currency || store?.default_currency || store?.currency || "TRY";
              const itemSym = itemCurr === "USD" ? "$" : itemCurr === "EUR" ? "€" : itemCurr === "GBP" ? "£" : "₺";
              const displayPrice = converterEnabled
                ? formatConvertedPrice(item.price, itemCurr, isPortfolio)
                : `${itemSym}${Number(item.price || 0).toLocaleString(isTr ? "tr-TR" : "en-US", { minimumFractionDigits: isPortfolio ? 0 : 2, maximumFractionDigits: isPortfolio ? 0 : 2 })}`;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (onNavigateProduct && matchedFull) {
                      onNavigateProduct(matchedFull);
                    }
                  }}
                  className="flex items-center gap-2 p-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 shrink-0 max-w-[190px] text-left transition-colors cursor-pointer"
                >
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt={displayName}
                      className="w-9 h-9 rounded-lg object-cover shrink-0 bg-white border border-slate-200"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-lg bg-slate-200 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-slate-800 truncate">
                      {displayName}
                    </div>
                    <div className="text-[10px] font-extrabold text-indigo-600">
                      {displayPrice}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
