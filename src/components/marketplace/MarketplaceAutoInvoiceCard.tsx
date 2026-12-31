import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  FileUp,
  Loader2,
  Save,
  Send,
  AlertTriangle,
  Clock,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/services/api";

interface MarketplaceAutoInvoiceCardProps {
  currentStoreId?: number;
  lang?: string;
}

type ChannelKey = "trendyol" | "hepsiburada" | "n11" | "pazarama" | "amazon";

interface AutoInvoiceSettingsState {
  auto_upload_on_gib_approval: boolean;
  channels: Record<ChannelKey, boolean>;
  trendyol_mode: "file" | "link";
  hepsiburada_content_type: "pdf" | "html";
  public_base_url: string;
}

const DEFAULT_STATE: AutoInvoiceSettingsState = {
  auto_upload_on_gib_approval: false,
  channels: {
    trendyol: true,
    hepsiburada: true,
    n11: true,
    pazarama: true,
    amazon: true,
  },
  trendyol_mode: "file",
  hepsiburada_content_type: "pdf",
  public_base_url: "",
};

const CHANNEL_OPTIONS: { key: ChannelKey; label: string; hint: string }[] = [
  { key: "trendyol", label: "Trendyol", hint: "Doğrudan PDF / İmzalı Link" },
  { key: "hepsiburada", label: "Hepsiburada", hint: "PDF / HTML Linki" },
  { key: "n11", label: "N11", hint: "HTTPS PDF Linki" },
  { key: "pazarama", label: "Pazarama", hint: "HTTPS PDF Linki" },
  { key: "amazon", label: "Amazon TR", hint: "SP-API VAT PDF Feed" },
];

export const MarketplaceAutoInvoiceCard: React.FC<MarketplaceAutoInvoiceCardProps> = ({
  currentStoreId,
  lang = "tr",
}) => {
  const isTr = lang === "tr";
  const [settings, setSettings] = useState<AutoInvoiceSettingsState>(DEFAULT_STATE);
  const [stats, setStats] = useState({ pendingCount: 0, sentCount: 0, failedCount: 0 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [batchSending, setBatchSending] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const res: any = await api.getMarketplaceInvoiceSettings(currentStoreId);
      if (res?.settings) {
        setSettings({
          auto_upload_on_gib_approval: Boolean(res.settings.auto_upload_on_gib_approval),
          channels: {
            trendyol: res.settings.channels?.trendyol ?? true,
            hepsiburada: res.settings.channels?.hepsiburada ?? true,
            n11: res.settings.channels?.n11 ?? true,
            pazarama: res.settings.channels?.pazarama ?? true,
            amazon: res.settings.channels?.amazon ?? true,
          },
          trendyol_mode: res.settings.trendyol_mode === "link" ? "link" : "file",
          hepsiburada_content_type: res.settings.hepsiburada_content_type === "html" ? "html" : "pdf",
          public_base_url: res.settings.public_base_url || "",
        });
      }
      if (res?.stats) {
        setStats({
          pendingCount: Number(res.stats.pendingCount || 0),
          sentCount: Number(res.stats.sentCount || 0),
          failedCount: Number(res.stats.failedCount || 0),
        });
      }
    } catch {
      // Non-blocking fallback to defaults
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, [currentStoreId]);

  const handleSave = async (overrideSettings?: AutoInvoiceSettingsState) => {
    const payload = overrideSettings || settings;
    try {
      setSaving(true);
      const res: any = await api.saveMarketplaceInvoiceSettings(payload, currentStoreId);
      if (res?.settings) {
        setSettings(res.settings);
      }
      toast.success(
        isTr
          ? "Otomatik pazaryeri fatura yükleme ayarları kaydedildi."
          : "Automatic marketplace invoice settings saved."
      );
    } catch (err: any) {
      toast.error(err?.response?.data?.error || err?.message || (isTr ? "Ayarlar kaydedilemedi." : "Save failed."));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleMaster = async () => {
    const next: AutoInvoiceSettingsState = {
      ...settings,
      auto_upload_on_gib_approval: !settings.auto_upload_on_gib_approval,
    };
    setSettings(next);
    await handleSave(next);
  };

  const handleToggleChannel = (key: ChannelKey) => {
    setSettings((prev) => ({
      ...prev,
      channels: {
        ...prev.channels,
        [key]: !prev.channels[key],
      },
    }));
  };

  const handleBatchSend = async () => {
    try {
      setBatchSending(true);
      const res: any = await api.dispatchMarketplaceInvoicesBatch({ limit: 25, storeId: currentStoreId });
      if (res?.processed === 0) {
        toast.info(isTr ? "Gönderim bekleyen GİB onaylı pazaryeri faturası bulunamadı." : "No pending approved marketplace invoices.");
      } else {
        toast.success(
          isTr
            ? `Toplu gönderim tamamlandı: ${res.sent || 0} iletildi, ${res.failed || 0} hatalı.`
            : `Batch completed: ${res.sent || 0} sent, ${res.failed || 0} failed.`
        );
      }
      await loadSettings();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || err?.message || (isTr ? "Toplu gönderim başarısız." : "Batch dispatch failed."));
    } finally {
      setBatchSending(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-2.5 min-w-0">
          <div className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800 shrink-0">
            <FileUp className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">
                {isTr ? "GİB Onayında Pazaryerine Otomatik Fatura Yükle" : "Auto-Upload Invoices to Marketplaces on GİB Approval"}
              </h3>
              <span
                className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                  settings.auto_upload_on_gib_approval
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800"
                    : "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
                }`}
              >
                {settings.auto_upload_on_gib_approval ? (isTr ? "Aktif" : "Active") : (isTr ? "Pasif" : "Paused")}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {isTr
                ? "E-Fatura / E-Arşiv GİB tarafından onaylandığında PDF/link otomatik olarak ilgili pazaryeri siparişine yüklenir."
                : "Automatically pushes approved GİB e-Invoice PDF/links back to originating marketplace orders."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {!loading && (
            <div className="flex items-center gap-1.5 text-[11px]">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800 font-medium">
                <CheckCircle2 className="w-3 h-3" />
                {stats.sentCount}
              </span>
              {stats.pendingCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800 font-medium">
                  <Clock className="w-3 h-3" />
                  {stats.pendingCount} {isTr ? "bekleyen" : "pending"}
                </span>
              )}
              {stats.failedCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800 font-medium">
                  <AlertTriangle className="w-3 h-3" />
                  {stats.failedCount} {isTr ? "hatalı" : "failed"}
                </span>
              )}
            </div>
          )}

          {/* Master Switch */}
          <button
            type="button"
            disabled={loading || saving}
            onClick={handleToggleMaster}
            role="switch"
            aria-checked={settings.auto_upload_on_gib_approval}
            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer disabled:opacity-60 ${
              settings.auto_upload_on_gib_approval ? "bg-emerald-600" : "bg-slate-300 dark:bg-slate-700"
            }`}
            title={isTr ? "Otomatik fatura yüklemeyi aç / kapat" : "Toggle auto-upload"}
          >
            <span
              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                settings.auto_upload_on_gib_approval ? "translate-x-4.5" : "translate-x-1"
              }`}
            />
          </button>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 cursor-pointer transition-colors"
          >
            <span>{isTr ? "Kanal Ayarları" : "Options"}</span>
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
          {/* Per-Channel Toggles */}
          <div>
            <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {isTr ? "Otomatik Gönderim Kanalları" : "Enabled Marketplace Channels"}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {CHANNEL_OPTIONS.map((ch) => {
                const enabled = settings.channels[ch.key];
                return (
                  <button
                    key={ch.key}
                    type="button"
                    onClick={() => handleToggleChannel(ch.key)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      enabled
                        ? "bg-slate-900 text-white border-slate-900 dark:bg-indigo-600 dark:border-indigo-500"
                        : "bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700"
                    }`}
                    title={ch.hint}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        enabled ? "bg-emerald-400" : "bg-slate-300 dark:bg-slate-600"
                      }`}
                    />
                    <span>{ch.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Channel Format & Domain Options (Compact Bounded-Width Controls) */}
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-48">
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                {isTr ? "Trendyol Yöntemi" : "Trendyol Mode"}
              </label>
              <select
                value={settings.trendyol_mode}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, trendyol_mode: e.target.value === "link" ? "link" : "file" }))
                }
                className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              >
                <option value="file">{isTr ? "Doğrudan PDF Dosyası (Önerilen)" : "Direct PDF File (Recommended)"}</option>
                <option value="link">{isTr ? "İmzalı PDF Linki" : "Signed PDF Link"}</option>
              </select>
            </div>

            <div className="w-44">
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                {isTr ? "Hepsiburada Formatı" : "Hepsiburada Format"}
              </label>
              <select
                value={settings.hepsiburada_content_type}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    hepsiburada_content_type: e.target.value === "html" ? "html" : "pdf",
                  }))
                }
                className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              >
                <option value="pdf">{isTr ? "PDF Linki (Önerilen)" : "PDF Link (Recommended)"}</option>
                <option value="html">{isTr ? "HTML Linki" : "HTML Link"}</option>
              </select>
            </div>

            <div className="flex-1 min-w-[200px] max-w-xs">
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                {isTr ? "Özel Fatura Alan Adı (Opsiyonel HTTPS)" : "Custom Public Domain (Optional HTTPS)"}
              </label>
              <input
                type="url"
                value={settings.public_base_url}
                onChange={(e) => setSettings((prev) => ({ ...prev, public_base_url: e.target.value }))}
                placeholder="https://magazaniz.com"
                autoComplete="off"
                className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>

            <div className="flex items-center gap-2 ml-auto">
              {(stats.pendingCount > 0 || stats.failedCount > 0) && (
                <button
                  type="button"
                  disabled={batchSending}
                  onClick={handleBatchSend}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800 cursor-pointer disabled:opacity-60 transition-colors"
                >
                  {batchSending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span>{isTr ? "Bekleyenleri Gönder" : "Send Pending"}</span>
                </button>
              )}

              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white dark:bg-indigo-600 dark:hover:bg-indigo-500 cursor-pointer disabled:opacity-60 transition-colors"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>{isTr ? "Kaydet" : "Save"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
