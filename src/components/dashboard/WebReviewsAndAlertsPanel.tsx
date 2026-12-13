import React, { useState, useEffect, useCallback } from "react";
import {
  MessageSquare,
  MessageCircle,
  Bell,
  Star,
  Trash2,
  CheckCircle2,
  Send,
  RefreshCw,
  TrendingDown,
} from "lucide-react";
import { api } from "../../services/api";

interface WebReviewsAndAlertsPanelProps {
  storeId?: number;
  lang: string;
  isPortfolio?: boolean;
}

const normalizeWaPhone = (raw?: string) => {
  const digits = String(raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.startsWith("0") && digits.length === 11) return `90${digits.slice(1)}`;
  if (digits.length === 10 && digits.startsWith("5")) return `90${digits}`;
  return digits;
};

export const WebReviewsAndAlertsPanel: React.FC<WebReviewsAndAlertsPanelProps> = ({
  storeId,
  lang,
  isPortfolio = false,
}) => {
  const isTr = lang === "tr";
  const [reviews, setReviews] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});
  const [savingReplyId, setSavingReplyId] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [revRes, alertRes] = await Promise.all([
        isPortfolio ? Promise.resolve({ reviews: [] }) : api.getStoreReviews(storeId),
        api.getStoreProductAlerts(storeId),
      ]);
      if (!isPortfolio && Array.isArray(revRes?.reviews)) {
        setReviews(revRes.reviews);
        const drafts: Record<number, string> = {};
        revRes.reviews.forEach((r: any) => {
          drafts[r.id] = r.operator_reply || "";
        });
        setReplyDrafts(drafts);
      } else {
        setReviews([]);
      }
      if (Array.isArray(alertRes?.alerts)) {
        setAlerts(alertRes.alerts);
      }
    } finally {
      setLoading(false);
    }
  }, [storeId, isPortfolio]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveReply = async (reviewId: number) => {
    setSavingReplyId(reviewId);
    try {
      const reply = replyDrafts[reviewId] || "";
      const res = await api.updateStoreReview(
        reviewId,
        { operator_reply: reply, is_approved: true },
        storeId
      );
      if (res?.review) {
        setReviews((prev) =>
          prev.map((r) => (r.id === reviewId ? res.review : r))
        );
      }
    } finally {
      setSavingReplyId(null);
    }
  };

  const handleToggleApproval = async (review: any) => {
    const res = await api.updateStoreReview(
      review.id,
      { is_approved: !review.is_approved },
      storeId
    );
    if (res?.review) {
      setReviews((prev) =>
        prev.map((r) => (r.id === review.id ? res.review : r))
      );
    }
  };

  const handleDeleteReview = async (reviewId: number) => {
    await api.deleteStoreReview(reviewId, storeId);
    setReviews((prev) => prev.filter((r) => r.id !== reviewId));
  };

  const handleMarkAlertNotified = async (alertId: number) => {
    const res = await api.updateStoreProductAlert(alertId, "notified", storeId);
    if (res?.alert) {
      setAlerts((prev) =>
        prev.map((a) => (a.id === alertId ? res.alert : a))
      );
    }
  };

  const handleDeleteAlert = async (alertId: number) => {
    await api.deleteStoreProductAlert(alertId, storeId);
    setAlerts((prev) => prev.filter((a) => a.id !== alertId));
  };

  return (
    <div className={isPortfolio ? "grid grid-cols-1 gap-4" : "grid grid-cols-1 lg:grid-cols-2 gap-4"}>
      {/* LEFT: Customer Product Reviews & Operator Replies (Strictly Retail / shopLP only) */}
      {!isPortfolio && (
      <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 text-amber-500" />
              <span>
                {isTr
                  ? "Vitrin Müşteri Yorumları & Yanıt Yönetimi"
                  : "Storefront Customer Reviews & Replies"}
              </span>
              <span className="px-2 py-0.5 text-[10px] rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 font-black">
                {reviews.length}
              </span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {isTr
                ? "Müşterilerin ürün/ilan detayından bıraktığı yorumları yanıtlayın veya yönetin."
                : "Reply to or moderate customer reviews submitted on your storefront."}
            </p>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-indigo-600 cursor-pointer"
            title={isTr ? "Yenile" : "Refresh"}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>

        {reviews.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400 font-medium">
            {isTr
              ? "Henüz vitrinden gönderilmiş bir müşteri değerlendirmesi bulunmuyor."
              : "No customer reviews submitted from the storefront yet."}
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <span>{rev.customer_name}</span>
                      <span className="flex items-center gap-0.5">
                        {Array.from({ length: Number(rev.rating) || 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className="w-3 h-3 fill-amber-400 text-amber-400"
                          />
                        ))}
                      </span>
                    </div>
                    <div className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                      {rev.product_name || `#${rev.product_id}`}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleToggleApproval(rev)}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                        rev.is_approved
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {rev.is_approved
                        ? isTr
                          ? "Yayında"
                          : "Published"
                        : isTr
                        ? "Gizli"
                        : "Hidden"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteReview(rev.id)}
                      className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                      title={isTr ? "Sil" : "Delete"}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p className="text-slate-700 dark:text-slate-200 text-[11px] leading-relaxed">
                  {rev.comment}
                </p>

                <div className="flex items-center gap-1.5 pt-1">
                  <input
                    type="text"
                    value={replyDrafts[rev.id] ?? ""}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({
                        ...prev,
                        [rev.id]: e.target.value,
                      }))
                    }
                    placeholder={
                      isTr
                        ? "Mağaza yanıtınızı yazın (vitrinde yorumun altında görünür)..."
                        : "Write your official store reply..."
                    }
                    className="flex-1 px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px] font-medium text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    disabled={savingReplyId === rev.id}
                    onClick={() => handleSaveReply(rev.id)}
                    className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Send className="w-3 h-3" />
                    <span>{isTr ? "Yanıtla" : "Reply"}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      )}

      {/* RIGHT: Back-in-Stock & Price Drop Customer Subscriptions */}
      <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <Bell className="w-4 h-4 text-rose-500" />
              <span>
                {isPortfolio
                  ? isTr
                    ? "Fiyat Düşüşü WhatsApp Bildirim Talepleri"
                    : "WhatsApp Price Drop Requests"
                  : isTr
                  ? '"Stok Gelince / Fiyat Düşünce Haber Ver" Talepleri'
                  : "Back-in-Stock & Price Drop Requests"}
              </span>
              <span className="px-2 py-0.5 text-[10px] rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-black tabular-nums">
                {alerts.length}
              </span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {isPortfolio
                ? isTr
                  ? "Portföy ilanlarında fiyat indirimi bekleyen ziyaretçilerin WhatsApp iletişim listesi."
                  : "Visitors waiting for price drops via WhatsApp."
                : isTr
                ? "Stokta biten ürünler veya fiyat indirimi bekleyen müşterilerin iletişim listesi."
                : "Customers waiting for restock or price drop notifications."}
            </p>
          </div>
          {isPortfolio && (
            <button
              type="button"
              onClick={loadData}
              className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-indigo-600 cursor-pointer"
              title={isTr ? "Yenile" : "Refresh"}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
          )}
        </div>

        {alerts.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400 font-medium">
            {isTr
              ? "Henüz stok veya fiyat düşüş bildirimi bekleyen müşteri kaydı yok."
              : "No active stock or price drop alert subscriptions yet."}
          </div>
        ) : (
          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
            {alerts.map((al) => {
              const waDigits = normalizeWaPhone(al.customer_phone);
              const waText = `Merhaba ${al.customer_name || ""}, takip ettiğiniz "${al.product_name || `#${al.product_id}`}"${al.reference_no ? ` (${al.reference_no})` : ""} için fiyat güncellemesi yapılmıştır.`;
              const waHref = waDigits
                ? `https://wa.me/${waDigits}?text=${encodeURIComponent(waText)}`
                : "";

              return (
              <div
                key={al.id}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                        al.alert_type === "price_drop"
                          ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                          : "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                      }`}
                    >
                      {al.alert_type === "price_drop" ? (
                        <span className="inline-flex items-center gap-0.5">
                          <TrendingDown className="w-2.5 h-2.5" />
                          {isTr ? "Fiyat Alarmı" : "Price Drop"}
                        </span>
                      ) : isTr ? (
                        "Stok Alarmı"
                      ) : (
                        "Back in Stock"
                      )}
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white truncate">
                      {al.product_name || `#${al.product_id}`}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-300 font-medium">
                    {[al.customer_name, al.customer_email, al.customer_phone]
                      .filter(Boolean)
                      .join(" • ")}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {waHref && (
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[10px] font-bold inline-flex items-center gap-1"
                      title={isTr ? "WhatsApp üzerinden bilgi ver" : "Notify on WhatsApp"}
                    >
                      <MessageCircle className="w-3 h-3" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                  {al.status !== "notified" ? (
                    <button
                      type="button"
                      onClick={() => handleMarkAlertNotified(al.id)}
                      className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{isTr ? "Bilgilendirildi" : "Mark Notified"}</span>
                    </button>
                  ) : (
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                      {isTr ? "Tamamlandı" : "Notified"}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteAlert(al.id)}
                    className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
