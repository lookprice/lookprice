import React, { useState } from "react";
import {
  ChevronDown,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
  Clock,
  Lock,
  X,
  Loader2,
  UploadCloud,
  Images,
  PowerOff,
  Store,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/services/api";
import {
  CoreMarketplaceKey,
  ProductMarketplaceChannelStatus,
} from "./marketplaceChannelStatus";

export interface UnifiedMarketplaceChannelListProps {
  isTr: boolean;
  product: any;
  storeId?: number;
  channels: ProductMarketplaceChannelStatus[];
  idInputs: Record<CoreMarketplaceKey, string>;
  onIdInputChange: (mpKey: CoreMarketplaceKey, val: string) => void;
  onActionSuccess: (mpKey: CoreMarketplaceKey, patch: Record<string, any>) => void;
  onOpenAttributePool: () => void;
}

export const UnifiedMarketplaceChannelList: React.FC<UnifiedMarketplaceChannelListProps> = ({
  isTr,
  product,
  storeId,
  channels,
  idInputs,
  onIdInputChange,
  onActionSuccess,
  onOpenAttributePool,
}) => {
  const [expandedKey, setExpandedKey] = useState<CoreMarketplaceKey | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const toggleRow = (key: CoreMarketplaceKey) => {
    setExpandedKey((prev) => (prev === key ? null : key));
  };

  const handlePublish = async (ch: ProductMarketplaceChannelStatus) => {
    if (!product?.id) {
      toast.error(
        isTr
          ? "Önce ürünü kaydedin, ardından pazaryerinde yayınlayın."
          : "Save the product first before publishing."
      );
      return;
    }
    const actionKey = `pub_${ch.key}`;
    setBusyAction(actionKey);
    try {
      let res: any;
      switch (ch.key) {
        case "hepsiburada":
          res = await api.publishHepsiburadaProduct(product.id, storeId);
          break;
        case "trendyol":
          res = await api.publishTrendyolProduct(product.id, storeId);
          break;
        case "n11":
          res = await api.publishN11Product(product.id, storeId);
          break;
        case "amazon":
          res = await api.publishAmazonProduct(product.id, storeId);
          break;
        case "pazarama":
          res = await api.publishPazaramaProduct(product.id, storeId);
          break;
      }
      const data = res?.data || res;
      if (data?.success) {
        toast.success(
          data.message ||
            (isTr
              ? `${ch.meta.name} aktarımı başlatıldı / güncellendi.`
              : `Published to ${ch.meta.name}.`)
        );
        const patch: Record<string, any> = {};
        if (data.marketplace_data) patch.marketplace_data = data.marketplace_data;
        if (ch.key === "hepsiburada") {
          patch.is_hepsiburada_active = data.isActive ?? (Boolean(data.hepsiburadaSku) || true);
          if (data.hepsiburadaSku) patch.hepsiburada_sku = data.hepsiburadaSku;
          patch.hepsiburada_last_error = null;
        } else if (ch.key === "trendyol") {
          if (data.isActive !== undefined) patch.is_trendyol_active = data.isActive;
          if (data.trendyolId) patch.trendyol_id = data.trendyolId;
          patch.trendyol_last_error = data.pendingMessage || null;
        } else if (ch.key === "n11") {
          if (data.isActive !== undefined) patch.is_n11_active = data.isActive;
          if (data.n11Id) patch.n11_id = data.n11Id;
          patch.n11_last_error = null;
        } else if (ch.key === "amazon") {
          if (data.isActive !== undefined) patch.is_amazon_active = data.isActive;
          if (data.asin) patch.amazon_asin = data.asin;
          patch.amazon_last_error = null;
        } else if (ch.key === "pazarama") {
          if (data.isActive !== undefined) patch.is_pazarama_active = data.isActive;
          if (data.pazaramaId) patch.pazarama_id = data.pazaramaId;
          patch.pazarama_last_error = null;
        }
        onActionSuccess(ch.key, patch);
      } else {
        const errMsg =
          data?.error || (isTr ? `${ch.meta.name} aktarımı başarısız.` : "Publish failed.");
        toast.error(errMsg);
        onActionSuccess(ch.key, { [`${ch.key}_last_error`]: errMsg });
      }
    } catch (err: any) {
      const errMsg =
        err?.response?.data?.error ||
        err?.message ||
        (isTr ? `${ch.meta.name} bağlantı hatası.` : "Connection error.");
      toast.error(errMsg);
      onActionSuccess(ch.key, { [`${ch.key}_last_error`]: errMsg });
    } finally {
      setBusyAction(null);
    }
  };

  const handleUnpublish = async (ch: ProductMarketplaceChannelStatus) => {
    if (!product?.id) return;
    const actionKey = `unpub_${ch.key}`;
    setBusyAction(actionKey);
    try {
      let res: any;
      switch (ch.key) {
        case "hepsiburada":
          res = await api.unpublishHepsiburadaProduct(product.id, storeId);
          break;
        case "trendyol":
          res = await api.unpublishTrendyolProduct(product.id, storeId);
          break;
        case "n11":
          res = await api.unpublishN11Product(product.id, storeId);
          break;
        case "amazon":
          res = await api.unpublishAmazonProduct(product.id, storeId);
          break;
        case "pazarama":
          res = await api.unpublishPazaramaProduct(product.id, storeId);
          break;
      }
      const data = res?.data || res;
      if (data?.success !== false) {
        toast.success(
          data?.message ||
            (isTr
              ? `${ch.meta.name} ilanı satıştan kaldırıldı.`
              : `Unpublished from ${ch.meta.name}.`)
        );
        onActionSuccess(ch.key, {
          [`is_${ch.key}_active`]: false,
          ...(data?.marketplace_data ? { marketplace_data: data.marketplace_data } : {}),
        });
      } else {
        toast.error(data?.error || (isTr ? "İşlem başarısız." : "Failed."));
      }
    } catch (err: any) {
      toast.error(
        err?.response?.data?.error ||
          err?.message ||
          (isTr ? "Satıştan kaldırma başarısız." : "Unpublish failed.")
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleReviseHbCatalog = async () => {
    if (!product?.id) return;
    setBusyAction("rev_hepsiburada");
    try {
      const res = await api.reviseHepsiburadaCatalog([product.id], storeId);
      const data = res?.data || res;
      if (data?.success) {
        toast.success(
          data.message ||
            (isTr
              ? "Hepsiburada görsel ve nitelik revizyon talebi iletildi."
              : "Hepsiburada catalog revision sent.")
        );
      } else {
        toast.error(data?.error || (isTr ? "Revizyon başarısız." : "Revision failed."));
      }
    } catch (err: any) {
      toast.error(
        err?.response?.data?.error ||
          err?.message ||
          (isTr ? "Revizyon talebi gönderilemedi." : "Failed to send revision.")
      );
    } finally {
      setBusyAction(null);
    }
  };

  const renderStatusBadge = (ch: ProductMarketplaceChannelStatus) => {
    switch (ch.status) {
      case "active":
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80 whitespace-nowrap">
            <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
            {ch.statusLabel}
          </span>
        );
      case "pending":
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800/80 whitespace-nowrap">
            <Clock className="w-2.5 h-2.5 shrink-0" />
            {ch.statusLabel}
          </span>
        );
      case "error":
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800/80 whitespace-nowrap">
            <AlertCircle className="w-2.5 h-2.5 shrink-0" />
            {ch.statusLabel}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700 whitespace-nowrap">
            {ch.statusLabel}
          </span>
        );
    }
  };

  if (channels.length === 0) return null;

  return (
    <div className="space-y-1.5">
      {channels.map((ch) => {
        const isOpen = expandedKey === ch.key;
        const missingCount = ch.missingRequiredAttrs.length;
        const currentInputVal = idInputs[ch.key] ?? "";
        const isBusyPub = busyAction === `pub_${ch.key}`;
        const isBusyUnpub = busyAction === `unpub_${ch.key}`;
        const isBusyRev = busyAction === "rev_hepsiburada";

        return (
          <div
            key={ch.key}
            className={`rounded-lg border transition-colors bg-white dark:bg-slate-900 overflow-hidden ${
              ch.status === "error"
                ? "border-rose-300 dark:border-rose-800/80"
                : isOpen
                ? "border-indigo-300 dark:border-indigo-700 shadow-2xs"
                : "border-slate-200 dark:border-slate-700/80"
            }`}
          >
            {/* COMPACT COLLAPSIBLE ROW HEADER */}
            <div className="flex items-center gap-1.5 px-2 py-1.5">
              <button
                type="button"
                onClick={() => toggleRow(ch.key)}
                className="flex-1 min-w-0 flex items-center gap-1.5 text-left cursor-pointer"
              >
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-bold tracking-wide shrink-0 ${ch.meta.badgeClass}`}
                >
                  {ch.meta.shortName}
                </span>
                <span className="text-[11px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {ch.meta.name}
                </span>
                {renderStatusBadge(ch)}
                {ch.externalId && (
                  <span className="hidden sm:inline-block text-[10px] font-mono text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded truncate max-w-[120px]">
                    {ch.externalId}
                  </span>
                )}
                {missingCount > 0 ? (
                  <span className="ml-auto inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-semibold bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-200 dark:border-amber-800 shrink-0">
                    {isTr ? `${missingCount} eksik` : `${missingCount} missing`}
                  </span>
                ) : ch.totalRequiredAttrs > 0 ? (
                  <span className="ml-auto hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60 shrink-0">
                    {isTr ? "Zorunlular tam" : "Ready"}
                  </span>
                ) : (
                  <span className="ml-auto" />
                )}
              </button>

              {ch.isDirectUrl && ch.listingUrl && (
                <a
                  href={ch.listingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="p-1 rounded-md text-slate-600 hover:text-indigo-700 hover:bg-indigo-50 dark:text-slate-300 dark:hover:text-indigo-300 dark:hover:bg-slate-800 shrink-0"
                  title={isTr ? `${ch.meta.name} İlanını Aç` : `Open ${ch.meta.name} Listing`}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}

              <button
                type="button"
                onClick={() => toggleRow(ch.key)}
                className="p-1 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer shrink-0"
                aria-label={ch.meta.name}
              >
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${isOpen ? "rotate-180" : ""}`}
                />
              </button>
            </div>

            {/* EXPANDED CHANNEL PANEL */}
            {isOpen && (
              <div className="px-2.5 pb-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-2">
                {/* Meta strip */}
                <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] text-slate-600 dark:text-slate-300">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {ch.mappedCategoryId ? (
                      <span className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-[10px] text-slate-700 dark:text-slate-200">
                        {isTr ? "Kat:" : "Cat:"} #{ch.mappedCategoryId}
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[10px] text-amber-800 dark:text-amber-300">
                        {isTr ? "Kategori eşleşmesi yok" : "No category mapped"}
                      </span>
                    )}
                    {ch.lastSyncFormatted && (
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        {isTr ? "Son:" : "Sync:"} {ch.lastSyncFormatted}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {ch.listingUrl && (
                      <a
                        href={ch.listingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-indigo-700 dark:text-indigo-300 hover:underline"
                      >
                        <span>{isTr ? "İlanı Aç" : "Open Listing"}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    <a
                      href={ch.merchantUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:underline"
                    >
                      <Store className="w-3 h-3" />
                      <span>{isTr ? "Panel" : "Portal"}</span>
                    </a>
                  </div>
                </div>

                {/* Error Alert */}
                {ch.lastError && (
                  <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/80 flex items-start gap-1.5 text-[11px] text-rose-900 dark:text-rose-200">
                    <AlertCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                    <p className="leading-snug break-words">{ch.lastError}</p>
                  </div>
                )}

                {/* Missing Required Attributes Shortcut */}
                {missingCount > 0 && (
                  <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                    <div className="text-[10px] text-amber-900 dark:text-amber-200 leading-snug">
                      <span className="font-semibold">
                        {isTr ? "Eksik zorunlu alanlar: " : "Missing required: "}
                      </span>
                      {ch.missingRequiredAttrs.map((a) => a.name).join(", ")}
                    </div>
                    <button
                      type="button"
                      onClick={onOpenAttributePool}
                      className="inline-flex items-center justify-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold bg-amber-600 hover:bg-amber-700 text-white cursor-pointer shrink-0"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>{isTr ? "Havuzdan Tamamla" : "Fix in Hub"}</span>
                    </button>
                  </div>
                )}

                {/* Manual ID / URL Lock Input */}
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                    <Lock className="w-2.5 h-2.5 text-slate-500" />
                    <span>{isTr ? ch.meta.idLabelTr : ch.meta.idLabelEn}</span>
                  </label>
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={currentInputVal}
                      onChange={(e) => onIdInputChange(ch.key, e.target.value)}
                      placeholder={isTr ? ch.meta.idPlaceholderTr : ch.meta.idPlaceholderEn}
                      className="flex-1 min-w-0 px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-[11px] font-mono text-slate-900 dark:text-slate-100 focus:border-indigo-500 outline-none"
                    />
                    {currentInputVal && (
                      <button
                        type="button"
                        onClick={() => onIdInputChange(ch.key, "")}
                        className="p-1 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-md cursor-pointer shrink-0"
                        title={isTr ? "Temizle" : "Clear"}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Per-Channel Actions */}
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <button
                    type="button"
                    disabled={!product?.id || isBusyPub || isBusyUnpub || isBusyRev}
                    onClick={() => handlePublish(ch)}
                    className="inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-semibold bg-slate-900 hover:bg-slate-800 text-white dark:bg-indigo-600 dark:hover:bg-indigo-500 disabled:opacity-50 cursor-pointer flex-1 sm:flex-none"
                  >
                    {isBusyPub ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <UploadCloud className="w-3 h-3" />
                    )}
                    <span>
                      {ch.status === "active"
                        ? isTr
                          ? "Güncelle / Yeniden Gönder"
                          : "Resync"
                        : isTr
                        ? "Satışa Aç / Gönder"
                        : "Publish"}
                    </span>
                  </button>

                  {ch.key === "hepsiburada" && product?.id && (ch.externalId || currentInputVal) && (
                    <button
                      type="button"
                      disabled={isBusyRev || isBusyPub || isBusyUnpub}
                      onClick={handleReviseHbCatalog}
                      className="inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-semibold bg-orange-50 hover:bg-orange-100 text-orange-800 dark:bg-orange-950/50 dark:text-orange-200 dark:hover:bg-orange-900/60 border border-orange-200 dark:border-orange-800 disabled:opacity-50 cursor-pointer"
                    >
                      {isBusyRev ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Images className="w-3 h-3" />
                      )}
                      <span>{isTr ? "Görselleri Revize Et" : "Revise Images"}</span>
                    </button>
                  )}

                  {product?.id && ch.status === "active" && (
                    <button
                      type="button"
                      disabled={isBusyUnpub || isBusyPub || isBusyRev}
                      onClick={() => handleUnpublish(ch)}
                      className="inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-900/60 border border-rose-200 dark:border-rose-800 disabled:opacity-50 cursor-pointer"
                    >
                      {isBusyUnpub ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <PowerOff className="w-3 h-3" />
                      )}
                      <span>{isTr ? "Satıştan Kaldır" : "Unpublish"}</span>
                    </button>
                  )}

                  {!product?.id && (
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                      {isTr
                        ? "Yayınlamak için önce ürünü kaydedin."
                        : "Save product first to publish."}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
