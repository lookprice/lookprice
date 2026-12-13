import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  X,
  TrendingDown,
  MessageCircle,
  CheckCircle2,
  Trash2,
  Phone,
  User,
  Search,
  RefreshCw,
  Clock,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "../../services/api";

export interface PortfolioAlertListingContext {
  id: string | number;
  title: string;
  referenceNo?: string;
  currentPrice?: number;
  currency?: string;
}

interface PortfolioPriceDropAlertsModalProps {
  isOpen: boolean;
  onClose: () => void;
  storeId?: number;
  listing?: PortfolioAlertListingContext | null;
  alerts: any[];
  onRefreshAlerts: () => void | Promise<void>;
  sector?: "real_estate" | "automotive";
}

const normalizeWhatsappDigits = (rawPhone?: string): string => {
  const digits = String(rawPhone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.startsWith("0") && digits.length === 11) return `90${digits.slice(1)}`;
  if (digits.length === 10 && digits.startsWith("5")) return `90${digits}`;
  return digits;
};

const formatCurrency = (val?: number, currency = "TRY") => {
  const num = Number(val || 0);
  const sym =
    currency === "GBP" ? "£" : currency === "USD" ? "$" : currency === "EUR" ? "€" : "₺";
  return `${sym}${num.toLocaleString("tr-TR", { maximumFractionDigits: 0 })}`;
};

export const PortfolioPriceDropAlertsModal: React.FC<PortfolioPriceDropAlertsModalProps> = ({
  isOpen,
  onClose,
  storeId,
  listing,
  alerts,
  onRefreshAlerts,
  sector = "real_estate",
}) => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"pending" | "notified" | "all">("pending");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const normalizedListingId = listing
    ? String(listing.id).replace(/^(re_|v_)/, "")
    : null;

  const scopedAlerts = useMemo(() => {
    return (Array.isArray(alerts) ? alerts : []).filter((a) => {
      if (normalizedListingId) {
        const alertCoreId = String(a.product_id || "").replace(/^(re_|v_)/, "");
        if (alertCoreId !== normalizedListingId) return false;
      }
      if (statusFilter === "pending" && (a.status === "notified" || a.status === "cancelled")) {
        return false;
      }
      if (statusFilter === "notified" && a.status !== "notified") {
        return false;
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${a.customer_name || ""} ${a.customer_phone || ""} ${a.product_name || ""} ${a.reference_no || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [alerts, normalizedListingId, statusFilter, search]);

  const pendingCountForScope = useMemo(() => {
    return (Array.isArray(alerts) ? alerts : []).filter((a) => {
      if (normalizedListingId) {
        const alertCoreId = String(a.product_id || "").replace(/^(re_|v_)/, "");
        if (alertCoreId !== normalizedListingId) return false;
      }
      return a.status !== "notified" && a.status !== "cancelled";
    }).length;
  }, [alerts, normalizedListingId]);

  if (!isOpen || typeof document === "undefined") return null;

  const handleMarkNotified = async (alertId: number) => {
    setBusyId(alertId);
    try {
      const res = await api.updateStoreProductAlert(alertId, "notified", storeId);
      if (res?.success || res?.alert) {
        toast.success("WhatsApp bilgilendirmesi tamamlandı olarak işaretlendi.");
        await onRefreshAlerts();
      }
    } catch {
      toast.error("Durum güncellenemedi.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (alertId: number) => {
    setBusyId(alertId);
    try {
      await api.deleteStoreProductAlert(alertId, storeId);
      toast.success("Talep kaydı silindi.");
      await onRefreshAlerts();
    } catch {
      toast.error("Kayıt silinemedi.");
    } finally {
      setBusyId(null);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefreshAlerts();
    } finally {
      setRefreshing(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[99999] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header — Dark Slate High Contrast (AGENTS.md §11) */}
        <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center shrink-0">
              <TrendingDown className="w-4 h-4 text-emerald-300" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-bold text-white truncate">
                  {listing
                    ? listing.title
                    : sector === "automotive"
                    ? "Tüm Araçlar — Fiyat Düşüşü Bekleyenler"
                    : "Tüm Portföy — Fiyat Düşüşü Bekleyenler"}
                </h3>
                <span className="px-2 py-0.5 rounded-md bg-emerald-500 text-slate-950 text-[10px] font-black tabular-nums">
                  {pendingCountForScope} Bekleyen
                </span>
              </div>
              <p className="text-[11px] text-slate-300 truncate">
                {listing
                  ? `${listing.referenceNo ? `Ref: ${listing.referenceNo} · ` : ""}${
                      listing.currentPrice
                        ? `Güncel Fiyat: ${formatCurrency(listing.currentPrice, listing.currency)}`
                        : "WhatsApp Fiyat İndirimi Takip Listesi"
                    }`
                  : "Web sitenizden üyelik gerekmeden Ad-Soyad & Telefon bırakan ziyaretçiler"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleRefresh}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              title="Listeyi Yenile"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              title="Kapat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setStatusFilter("pending")}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                statusFilter === "pending"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Bekleyen ({pendingCountForScope})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("notified")}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                statusFilter === "notified"
                  ? "bg-emerald-600 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Bildirilen
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                statusFilter === "all"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Tümü
            </button>
          </div>

          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Ad, telefon veya ilan ara..."
              className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Subscribers List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-slate-50/40">
          {scopedAlerts.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500 bg-white rounded-xl border border-dashed border-slate-300">
              <TrendingDown className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="font-semibold text-slate-700">
                Bu kriterde fiyat düşüş bildirimi bekleyen ziyaretçi yok.
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Web sitenizden &ldquo;Fiyatı Düşünce WhatsApp&apos;tan Haber Ver&rdquo; formunu dolduran kişiler burada otomatik listelenir.
              </p>
            </div>
          ) : (
            scopedAlerts.map((al) => {
              const waDigits = normalizeWhatsappDigits(al.customer_phone);
              const targetTitle = listing?.title || al.product_name || `#${al.product_id}`;
              const refStr = listing?.referenceNo || al.reference_no || "";
              const latestPrice = listing?.currentPrice ?? al.current_price;
              const latestCurrency = listing?.currency || al.currency || "TRY";
              const subscribedPrice = Number(al.current_price || 0);
              const currentNum = Number(latestPrice || 0);
              const priceDropped = subscribedPrice > 0 && currentNum > 0 && currentNum < subscribedPrice;

              const waMessage = `Merhaba ${al.customer_name || ""}, takip ettiğiniz "${targetTitle}"${
                refStr ? ` (Ref: ${refStr})` : ""
              } portföyümüzde fiyat güncellendi.${
                currentNum > 0 ? ` Güncel Fiyat: ${formatCurrency(currentNum, latestCurrency)}.` : ""
              } Detay ve randevu için dönüş yapabilirsiniz.`;
              const waHref = waDigits
                ? `https://wa.me/${waDigits}?text=${encodeURIComponent(waMessage)}`
                : "";

              return (
                <div
                  key={al.id}
                  className="bg-white rounded-xl border border-slate-200 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs"
                >
                  <div className="min-w-0 space-y-1">
                    {!listing && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {al.reference_no && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[10px] font-bold text-slate-700">
                            {al.reference_no}
                          </span>
                        )}
                        <span className="text-xs font-bold text-indigo-700 truncate">
                          {al.product_name || `#${al.product_id}`}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-3 flex-wrap text-xs">
                      <span className="inline-flex items-center gap-1 font-bold text-slate-900">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <span>{al.customer_name || "Misafir Ziyaretçi"}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                        <Phone className="w-3 h-3" />
                        <span>{al.customer_phone || "-"}</span>
                      </span>
                      {al.created_at && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                          <Clock className="w-3 h-3" />
                          <span>{new Date(al.created_at).toLocaleDateString("tr-TR")}</span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 flex-wrap text-[11px] text-slate-500">
                      {subscribedPrice > 0 && (
                        <span>
                          Kayıt Anındaki Fiyat:{" "}
                          <strong className="text-slate-800 font-mono">
                            {formatCurrency(subscribedPrice, al.currency || latestCurrency)}
                          </strong>
                        </span>
                      )}
                      {priceDropped && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                          Fiyat Düştü → {formatCurrency(currentNum, latestCurrency)}
                        </span>
                      )}
                      {al.status === "notified" && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold text-[10px]">
                          WhatsApp ile Bildirildi
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {waHref && (
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition-colors"
                        title="WhatsApp üzerinden indirim mesajı gönder"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WhatsApp Yaz</span>
                      </a>
                    )}

                    {al.status !== "notified" && (
                      <button
                        type="button"
                        disabled={busyId === al.id}
                        onClick={() => handleMarkNotified(al.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-[11px] font-bold cursor-pointer"
                        title="WhatsApp'tan bilgi verildi olarak işaretle"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Bildirildi</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busyId === al.id}
                      onClick={() => handleDelete(al.id)}
                      className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg border border-transparent hover:border-rose-200 cursor-pointer"
                      title="Kaydı Sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
