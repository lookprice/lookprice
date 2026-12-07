import React, { useEffect, useState, useCallback } from "react";
import {
  Printer,
  ChefHat,
  Wine,
  Wifi,
  WifiOff,
  Download,
  RefreshCw,
  Save,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Usb,
  Network,
  Receipt,
  BookOpen,
  Play,
  RotateCcw,
  Eye,
  X,
  HelpCircle,
  Monitor,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "../../../services/api";

type HorecaStation = "kitchen" | "bar" | "both" | "none";
type StationKey = "kitchen" | "bar";

interface StationPrinterConfig {
  enabled: boolean;
  label: string;
  connectionType: "usb" | "lan";
  usbPrinterName: string;
  ip: string;
  port: number;
  paperWidthMm: 80 | 58;
  copies: 1 | 2;
  cutPaper: boolean;
  buzzer: boolean;
}

interface HorecaPrinterSystemConfig {
  enabled: boolean;
  user_configured?: boolean;
  updated_at?: string;
  auto_print_qr_orders: boolean;
  print_delta_only: boolean;
  print_cancel_slips: boolean;
  bill_printer_station: "bar" | "kitchen" | "browser";
  default_unmapped_station: "auto" | "kitchen" | "bar";
  printers: {
    kitchen: StationPrinterConfig;
    bar: StationPrinterConfig;
  };
  category_stations: Record<string, HorecaStation>;
  product_stations: Record<string, HorecaStation>;
}

interface HorecaThermalPrintersPanelProps {
  currentStoreId?: number;
  branding: any;
  onBrandingChange: (field: string, value: any) => void;
  onDownloadBridge: () => void;
  lang: string;
}

const DEFAULT_CONFIG: HorecaPrinterSystemConfig = {
  enabled: true,
  auto_print_qr_orders: true,
  print_delta_only: true,
  print_cancel_slips: true,
  bill_printer_station: "bar",
  default_unmapped_station: "auto",
  printers: {
    kitchen: {
      enabled: true,
      label: "MUTFAK",
      connectionType: "usb",
      usbPrinterName: "MUTFAK",
      ip: "192.168.1.201",
      port: 9100,
      paperWidthMm: 80,
      copies: 1,
      cutPaper: true,
      buzzer: true,
    },
    bar: {
      enabled: true,
      label: "BAR",
      connectionType: "usb",
      usbPrinterName: "BAR",
      ip: "192.168.1.202",
      port: 9100,
      paperWidthMm: 80,
      copies: 1,
      cutPaper: true,
      buzzer: false,
    },
  },
  category_stations: {},
  product_stations: {},
};

export const HorecaThermalPrintersPanel: React.FC<HorecaThermalPrintersPanelProps> = ({
  currentStoreId,
  branding,
  onBrandingChange,
  onDownloadBridge,
}) => {
  const [config, setConfig] = useState<HorecaPrinterSystemConfig>(() => {
    const saved = branding?.pos_bridge_settings?.horeca_printers;
    return saved && typeof saved === "object"
      ? {
          ...DEFAULT_CONFIG,
          ...saved,
          printers: {
            kitchen: { ...DEFAULT_CONFIG.printers.kitchen, ...(saved.printers?.kitchen || {}) },
            bar: { ...DEFAULT_CONFIG.printers.bar, ...(saved.printers?.bar || {}) },
          },
        }
      : DEFAULT_CONFIG;
  });
  const [agent, setAgent] = useState<any>(null);
  const [localPrinters, setLocalPrinters] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>(() => {
    const rawCats = Array.isArray(branding?.operator_categories) ? branding.operator_categories : [];
    const list: string[] = [];
    for (const c of rawCats) {
      const name = typeof c === "string" ? c.trim() : String(c?.name || c?.category || "").trim();
      if (name && !list.includes(name)) list.push(name);
    }
    return list;
  });
  const [suggestedCategories, setSuggestedCategories] = useState<Record<string, StationKey>>({});
  const [queueJobs, setQueueJobs] = useState<any[]>([]);
  const [queueCounts, setQueueCounts] = useState({ awaitingApproval: 0, failed: 0, pending: 0, completedToday: 0 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingStation, setTestingStation] = useState<StationKey | null>(null);
  const [previewJob, setPreviewJob] = useState<any | null>(null);
  const [guideTab, setGuideTab] = useState<"usb" | "lan" | "bridge" | "faq">("usb");
  const [showGuide, setShowGuide] = useState(true);

  const brandingRef = React.useRef(branding);
  brandingRef.current = branding;
  const onBrandingChangeRef = React.useRef(onBrandingChange);
  onBrandingChangeRef.current = onBrandingChange;
  const hasLoadedOnceRef = React.useRef(false);
  const autoSaveTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const applyUserConfigUpdate = useCallback(
    (updater: (prev: HorecaPrinterSystemConfig) => HorecaPrinterSystemConfig) => {
      setConfig((prev) => {
        const next = {
          ...updater(prev),
          user_configured: true,
          updated_at: new Date().toISOString(),
        };
        const latestBr = brandingRef.current || {};
        onBrandingChangeRef.current("pos_bridge_settings", {
          ...(latestBr.pos_bridge_settings || {}),
          horeca_printers: next,
        });
        if (currentStoreId) {
          if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
          autoSaveTimerRef.current = setTimeout(() => {
            api.saveHorecaPrintersConfig(next, currentStoreId).catch(() => {});
          }, 450);
        }
        return next;
      });
    },
    [currentStoreId]
  );

  const loadData = useCallback(async (silent = false) => {
    if (!currentStoreId) return;
    try {
      if (!silent && !hasLoadedOnceRef.current) setLoading(true);

      const [cfgSettled, queueSettled] = await Promise.all([
        api.getHorecaPrintersConfig(currentStoreId).catch((e) => ({ __err: e })),
        api.getHorecaPrintQueue(currentStoreId).catch((e) => ({ __err: e })),
      ]);

      const cfgRes = cfgSettled && !cfgSettled.__err ? cfgSettled : null;
      const queueRes = queueSettled && !queueSettled.__err ? queueSettled : null;

      // Only probe localhost 127.0.0.1 bridge if cloud heartbeat is not already online
      let localHealth: any = null;
      if (!cfgRes?.agent?.online) {
        const localBridgePort = Number(brandingRef.current?.pos_bridge_settings?.bridge_port || 1616);
        localHealth = await fetch(`http://127.0.0.1:${localBridgePort}/health`, {
          signal: AbortSignal.timeout ? AbortSignal.timeout(1200) : undefined,
        })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null);
      }

      // Never overwrite operator's in-progress form state during 12s silent background polling
      if (!silent && cfgRes?.config) {
        setConfig(cfgRes.config);
        const latestBr = brandingRef.current || {};
        onBrandingChangeRef.current("pos_bridge_settings", {
          ...(latestBr.pos_bridge_settings || {}),
          horeca_printers: cfgRes.config,
        });
      }
      if (cfgRes?.agent || localHealth?.ok) {
        const mergedAgent = {
          ...(cfgRes?.agent || {}),
          online: Boolean(cfgRes?.agent?.online || localHealth?.ok),
          agentVersion: cfgRes?.agent?.agentVersion || localHealth?.version || "2.0.0",
          hostname: cfgRes?.agent?.hostname || (localHealth?.ok ? "Yerel Kasa PC" : null),
        };
        setAgent(mergedAgent);
      }
      const mergedPrinters = new Set<string>();
      if (Array.isArray(cfgRes?.localPrinters)) {
        cfgRes.localPrinters.forEach((p: string) => p && mergedPrinters.add(p));
      }
      if (Array.isArray(localHealth?.localPrinters)) {
        localHealth.localPrinters.forEach((p: string) => p && mergedPrinters.add(p));
      }
      if (mergedPrinters.size > 0 || Array.isArray(cfgRes?.localPrinters)) {
        setLocalPrinters(Array.from(mergedPrinters));
      }
      if (Array.isArray(cfgRes?.categories) && cfgRes.categories.length > 0) {
        setCategories(cfgRes.categories);
      }
      if (cfgRes?.suggestedCategories) setSuggestedCategories(cfgRes.suggestedCategories);
      if (Array.isArray(queueRes?.jobs)) setQueueJobs(queueRes.jobs);
      if (queueRes?.counts) setQueueCounts(queueRes.counts);

      if (cfgSettled?.__err && !silent) {
        toast.error(cfgSettled.__err?.message || "Yazıcı ayarları yüklenemedi.");
      }
    } catch (err: any) {
      if (!silent) toast.error(err?.message || "Yazıcı ayarları yüklenemedi.");
    } finally {
      hasLoadedOnceRef.current = true;
      setLoading(false);
    }
  }, [currentStoreId]);

  useEffect(() => {
    loadData();
    const timer = setInterval(() => loadData(true), 12000);
    return () => clearInterval(timer);
  }, [loadData]);

  const updateStation = (station: StationKey, patch: Partial<StationPrinterConfig>) => {
    applyUserConfigUpdate((prev) => ({
      ...prev,
      printers: {
        ...prev.printers,
        [station]: {
          ...prev.printers[station],
          ...patch,
        },
      },
    }));
  };

  const handleAutoMapCategories = () => {
    const nextMap: Record<string, HorecaStation> = { ...config.category_stations };
    let mappedCount = 0;
    for (const cat of categories) {
      nextMap[cat] = suggestedCategories[cat] || "kitchen";
      mappedCount++;
    }
    applyUserConfigUpdate((prev) => ({ ...prev, category_stations: nextMap }));
    toast.success(`${mappedCount} kategori akıllı olarak Mutfak/Bar istasyonlarına eşleştirildi. Kaydetmeyi unutmayın.`);
  };

  const handleSave = async () => {
    if (!currentStoreId) return;
    try {
      setSaving(true);
      const payload = {
        ...config,
        user_configured: true,
        updated_at: new Date().toISOString(),
      };
      const res = await api.saveHorecaPrintersConfig(payload, currentStoreId);
      if (res?.config) {
        setConfig(res.config);
        const latestBr = brandingRef.current || {};
        onBrandingChange("pos_bridge_settings", {
          ...(latestBr.pos_bridge_settings || {}),
          horeca_printers: res.config,
        });
      }
      toast.success("Mutfak & Bar termal yazıcı ayarları kaydedildi.");
    } catch (err: any) {
      toast.error(err?.message || "Ayarlar kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  };

  const handleTestPrint = async (station: StationKey) => {
    if (!currentStoreId) return;
    try {
      setTestingStation(station);
      const res = await api.testHorecaPrinter(station, config.printers[station], currentStoreId);
      if (res?.delivered) {
        toast.success(`${station === "kitchen" ? "Mutfak" : "Bar"} yazıcısına test fişi anında iletildi!`);
      } else {
        toast.warning("Test fişi kuyruğa alındı. Kasa bilgisayarındaki LP-Hardware-Bridge uygulamasının açık olduğundan emin olun.");
      }
      setTimeout(() => loadData(true), 1200);
    } catch (err: any) {
      toast.error(err?.message || "Test fişi gönderilemedi.");
    } finally {
      setTestingStation(null);
    }
  };

  const handleRetryOrApprove = async (jobId: number, isApproval: boolean) => {
    if (!currentStoreId) return;
    try {
      const res = await api.retryHorecaPrintJob(jobId, currentStoreId);
      if (res?.success) {
        toast.success(isApproval ? "QR sipariş onaylandı ve yazıcıya gönderildi!" : "Fiş tekrar yazıcıya gönderildi.");
        loadData(true);
      } else {
        toast.error(res?.error || "Yazdırma başlatılamadı.");
      }
    } catch (err: any) {
      toast.error(err?.message || "İşlem başarısız.");
    }
  };

  const handleDismissJob = async (jobId: number) => {
    if (!currentStoreId) return;
    try {
      await api.dismissHorecaPrintJob(jobId, currentStoreId);
      loadData(true);
    } catch {
      toast.error("Kayıt gizlenemedi.");
    }
  };

  const agentOnline = Boolean(agent?.online);

  if (loading) {
    return (
      <div className="p-8 bg-white rounded-2xl border border-slate-200 flex items-center justify-center gap-2 text-slate-500 text-xs font-bold">
        <RefreshCw className="w-4 h-4 animate-spin text-indigo-600" />
        <span>Mutfak & Bar yazıcı yapılandırması yükleniyor...</span>
      </div>
    );
  }

  return (
    <div className="space-y-4 text-slate-900">
      {/* 1. LIVE PC BRIDGE STATUS & MASTER SWITCH BAR */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl border ${agentOnline ? "bg-emerald-50 border-emerald-200 text-emerald-700" : "bg-amber-50 border-amber-200 text-amber-700"}`}>
              {agentOnline ? <Wifi className="w-5 h-5" /> : <WifiOff className="w-5 h-5" />}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-black text-slate-900">
                  Mutfak & Bar Çoklu Termal Yazıcı Yönlendirme (USB & LAN)
                </h3>
                <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${agentOnline ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"}`}>
                  {agentOnline
                    ? `Kasa Köprüsü Çevrimiçi (${agent?.hostname || "PC"} · v${agent?.agentVersion || "2.0"})`
                    : "Kasa Köprüsü Çevrimdışı"}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Kasa PC, Garson Terminali ve Müşteri QR Dijital Menü siparişlerindeki yiyecekleri Mutfak yazıcısına, içecekleri Bar yazıcısına otomatik böler.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => loadData()}
              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Yenile</span>
            </button>
            <button
              type="button"
              onClick={onDownloadBridge}
              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>LP-Hardware-Bridge v2.0 İndir (.ZIP)</span>
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? "Kaydediliyor..." : "Ayarları Kaydet"}</span>
            </button>
          </div>
        </div>

        {/* Master Toggle + Detected Local Printers Banner */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
          <label className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${config.enabled ? "bg-emerald-50/70 border-emerald-300" : "bg-slate-50 border-slate-200"}`}>
            <div className="pr-3">
              <span className="text-xs font-black text-slate-900 block">
                Otomatik Mutfak & Bar Fiş Yazdırmayı Etkinleştir
              </span>
              <span className="text-[11px] text-slate-600">
                Aktif edildiğinde her yeni sipariş, ilave ürün ve iptal işlemi ilgili bölümün termal yazıcısından otomatik çıkar.
              </span>
            </div>
            <input
              type="checkbox"
              checked={config.enabled}
              onChange={(e) => applyUserConfigUpdate((prev) => ({ ...prev, enabled: e.target.checked }))}
              className="w-5 h-5 accent-emerald-600 cursor-pointer shrink-0"
            />
          </label>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[11px] font-black text-slate-800 flex items-center gap-1.5">
                <Monitor className="w-3.5 h-3.5 text-indigo-600" />
                <span>Kasa PC&apos;de Algılanan USB/Sistem Yazıcıları ({localPrinters.length})</span>
              </span>
              {localPrinters.length > 0 ? (
                <div className="flex flex-wrap gap-1 mt-1">
                  {localPrinters.map((pName) => (
                    <span key={pName} className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-bold text-slate-800">
                      {pName}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-[10px] text-slate-500 mt-0.5">
                  {agentOnline
                    ? "PC üzerinde kurulu yazıcı bulunamadı; Windows sürücüsünü kurup 1 dk bekleyin veya elle yazıcı adını girin."
                    : "Kasa PC'de LP-Hardware-Bridge başlatıldığında bağlı USB yazıcılar burada otomatik listelenir."}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 2. TWO STATION CARDS: MUTFAK & BAR */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {(["kitchen", "bar"] as StationKey[]).map((station) => {
          const st = config.printers[station];
          const isKitchen = station === "kitchen";
          const Icon = isKitchen ? ChefHat : Wine;
          const accentBg = isKitchen ? "bg-orange-50 border-orange-200 text-orange-700" : "bg-sky-50 border-sky-200 text-sky-700";

          return (
            <div key={station} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className={`p-2 rounded-xl border ${accentBg}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-wide">
                      {isKitchen ? "1. Mutfak Yazıcısı (Yiyecekler)" : "2. Bar Yazıcısı (İçecekler)"}
                    </h4>
                    <p className="text-[10px] text-slate-500">
                      {isKitchen ? "Sıcak/soğuk yemek, tatlı ve mutfak ürünleri" : "Kahve, çay, kokteyl, meşrubat ve bar ürünleri"}
                    </p>
                  </div>
                </div>
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={st.enabled}
                    onChange={(e) => updateStation(station, { enabled: e.target.checked })}
                    className="w-4 h-4 accent-indigo-600 cursor-pointer"
                  />
                  <span>Aktif</span>
                </label>
              </div>

              {/* Connection Type Toggle: USB vs Ethernet LAN */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => updateStation(station, { connectionType: "usb" })}
                  className={`p-2 rounded-xl border text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                    st.connectionType === "usb"
                      ? "bg-indigo-50 border-indigo-500 text-indigo-900 ring-1 ring-indigo-500/20"
                      : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <Usb className="w-3.5 h-3.5" />
                  <span>USB (PC&apos;ye Bağlı)</span>
                </button>
                <button
                  type="button"
                  onClick={() => updateStation(station, { connectionType: "lan" })}
                  className={`p-2 rounded-xl border text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                    st.connectionType === "lan"
                      ? "bg-indigo-50 border-indigo-500 text-indigo-900 ring-1 ring-indigo-500/20"
                      : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <Network className="w-3.5 h-3.5" />
                  <span>Ethernet / LAN (IP)</span>
                </button>
              </div>

              {/* Target Printer Input (USB Name or LAN IP + Port) */}
              {st.connectionType === "usb" ? (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-end gap-2">
                    <div className="flex-1 min-w-[180px]">
                      <label className="text-[10px] font-black text-slate-600 uppercase block mb-1">
                        Windows / Sistem Yazıcı Adı
                      </label>
                      <input
                        type="text"
                        value={st.usbPrinterName}
                        onChange={(e) => updateStation(station, { usbPrinterName: e.target.value })}
                        placeholder={isKitchen ? "Örn: MUTFAK veya POS-80C" : "Örn: BAR veya XP-80"}
                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    {localPrinters.length > 0 && (
                      <div className="w-44">
                        <label className="text-[10px] font-black text-emerald-700 uppercase block mb-1">
                          Algılananlardan Seç
                        </label>
                        <select
                          value={localPrinters.includes(st.usbPrinterName) ? st.usbPrinterName : ""}
                          onChange={(e) => {
                            if (e.target.value) updateStation(station, { usbPrinterName: e.target.value });
                          }}
                          className="w-full px-2 py-1.5 bg-emerald-50 border border-emerald-300 rounded-lg text-xs font-bold text-emerald-950"
                        >
                          <option value="">-- PC&apos;den Seç --</option>
                          {localPrinters.map((p) => (
                            <option key={p} value={p}>{p}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-end gap-2">
                  <div className="flex-1 min-w-[160px]">
                    <label className="text-[10px] font-black text-slate-600 uppercase block mb-1">
                      Yazıcı Sabit IP Adresi
                    </label>
                    <input
                      type="text"
                      value={st.ip}
                      onChange={(e) => updateStation(station, { ip: e.target.value })}
                      placeholder={isKitchen ? "192.168.1.201" : "192.168.1.202"}
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-900"
                    />
                  </div>
                  <div className="w-24">
                    <label className="text-[10px] font-black text-slate-600 uppercase block mb-1">
                      TCP Port
                    </label>
                    <input
                      type="number"
                      value={st.port}
                      onChange={(e) => updateStation(station, { port: Number(e.target.value) || 9100 })}
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-900"
                    />
                  </div>
                </div>
              )}

              {/* Compact Bounded Row: Label, Paper Width, Copies, Cut, Beep */}
              <div className="flex flex-wrap items-end gap-2 pt-1">
                <div className="w-32">
                  <label className="text-[10px] font-black text-slate-600 uppercase block mb-1">Fiş Başlığı</label>
                  <input
                    type="text"
                    value={st.label}
                    onChange={(e) => updateStation(station, { label: e.target.value })}
                    maxLength={24}
                    className="w-full px-2 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-900"
                  />
                </div>
                <div className="w-24">
                  <label className="text-[10px] font-black text-slate-600 uppercase block mb-1">Kağıt</label>
                  <select
                    value={st.paperWidthMm}
                    onChange={(e) => updateStation(station, { paperWidthMm: Number(e.target.value) === 58 ? 58 : 80 })}
                    className="w-full px-2 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-900"
                  >
                    <option value={80}>80 mm</option>
                    <option value={58}>58 mm</option>
                  </select>
                </div>
                <div className="w-24">
                  <label className="text-[10px] font-black text-slate-600 uppercase block mb-1">Kopya</label>
                  <select
                    value={st.copies}
                    onChange={(e) => updateStation(station, { copies: Number(e.target.value) === 2 ? 2 : 1 })}
                    className="w-full px-2 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-900"
                  >
                    <option value={1}>1 Kopya</option>
                    <option value={2}>2 Kopya</option>
                  </select>
                </div>
                <label className="flex items-center gap-1.5 px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={st.cutPaper}
                    onChange={(e) => updateStation(station, { cutPaper: e.target.checked })}
                    className="w-3.5 h-3.5 accent-indigo-600"
                  />
                  <span>Oto-Kes</span>
                </label>
                <label className="flex items-center gap-1.5 px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={st.buzzer}
                    onChange={(e) => updateStation(station, { buzzer: e.target.checked })}
                    className="w-3.5 h-3.5 accent-indigo-600"
                  />
                  <span>Sesli Uyarı</span>
                </label>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[10px] text-slate-500 font-medium">
                  Hedef: <strong className="text-slate-800">{st.connectionType === "lan" ? `${st.ip}:${st.port}` : (st.usbPrinterName || "Belirtilmedi")}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => handleTestPrint(station)}
                  disabled={testingStation !== null}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-lg text-xs font-black flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-amber-400" />
                  <span>{testingStation === station ? "Gönderiliyor..." : "Test Fişi Yazdır"}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. AUTOMATION RULES & CUSTOMER BILL PRINTER ROUTING */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
          <Receipt className="w-4 h-4 text-indigo-600" />
          <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
            Sipariş Otomasyonu, QR Menü Tercihi & Müşteri Adisyon Yazıcısı
          </h4>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {/* QR Orders Auto Print Toggle (Default ON) */}
          <label className={`flex items-start justify-between gap-2 p-3 rounded-xl border cursor-pointer ${config.auto_print_qr_orders ? "bg-emerald-50/60 border-emerald-200" : "bg-amber-50/70 border-amber-200"}`}>
            <div>
              <span className="text-xs font-black text-slate-900 block">
                QR Dijital Menü Siparişlerini Direkt Yazdır
              </span>
              <span className="text-[10px] text-slate-600 leading-snug block mt-0.5">
                {config.auto_print_qr_orders
                  ? "AÇIK (Varsayılan): Müşteri QR menüden sipariş verince fiş anında Mutfak/Bar yazıcısından çıkar."
                  : "KAPALI (Onay Modu): QR siparişler önce kasa ekranında 'Onay Bekleyen' kuyruğuna düşer; kasa onaylayınca basılır."}
              </span>
            </div>
            <input
              type="checkbox"
              checked={config.auto_print_qr_orders}
              onChange={(e) => applyUserConfigUpdate((prev) => ({ ...prev, auto_print_qr_orders: e.target.checked }))}
              className="w-4 h-4 mt-0.5 accent-emerald-600 cursor-pointer shrink-0"
            />
          </label>

          {/* Delta / Incremental Only Toggle */}
          <label className="flex items-start justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
            <div>
              <span className="text-xs font-black text-slate-900 block">
                İlave Siparişlerde Sadece Yeni Ürünleri Bas
              </span>
              <span className="text-[10px] text-slate-600 leading-snug block mt-0.5">
                Açık masaya ek ürün eklendiğinde eski ürünleri tekrar basmaz; yalnızca yeni eklenenleri &quot;İLAVE SİPARİŞ&quot; başlığıyla basar.
              </span>
            </div>
            <input
              type="checkbox"
              checked={config.print_delta_only}
              onChange={(e) => applyUserConfigUpdate((prev) => ({ ...prev, print_delta_only: e.target.checked }))}
              className="w-4 h-4 mt-0.5 accent-indigo-600 cursor-pointer shrink-0"
            />
          </label>

          {/* Cancellation Slip Toggle */}
          <label className="flex items-start justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
            <div>
              <span className="text-xs font-black text-slate-900 block">
                İptal / Ürün Çıkarmada İPTAL FİŞİ Bas
              </span>
              <span className="text-[10px] text-slate-600 leading-snug block mt-0.5">
                Açık masadan ürün eksiltildiğinde veya sipariş iptal edildiğinde ilgili Mutfak/Bar yazıcısından büyük punto &quot;İPTAL FİŞİ&quot; çıkarır.
              </span>
            </div>
            <input
              type="checkbox"
              checked={config.print_cancel_slips}
              onChange={(e) => applyUserConfigUpdate((prev) => ({ ...prev, print_cancel_slips: e.target.checked }))}
              className="w-4 h-4 mt-0.5 accent-rose-600 cursor-pointer shrink-0"
            />
          </label>
        </div>

        {/* Customer Bill / Adisyon Printer Selector (Reuse existing printer) */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-black text-slate-900 block">
              Müşteri Hesap / Adisyon Fişi Hangi Yazıcıdan Çıksın?
            </span>
            <span className="text-[10px] text-slate-500">
              Ekstra 3. yazıcı gerekmeden mevcut Bar veya Mutfak yazıcınızdan tek tıkla müşteri hesap fişi alabilirsiniz.
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {([
              { id: "bar", label: "Bar Yazıcısı (Önerilen)" },
              { id: "kitchen", label: "Mutfak Yazıcısı" },
              { id: "browser", label: "Tarayıcı Yazdır (Standart)" },
            ] as const).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => applyUserConfigUpdate((prev) => ({ ...prev, bill_printer_station: opt.id }))}
                className={`px-3 py-1.5 rounded-lg border text-xs font-black cursor-pointer transition-all ${
                  config.bill_printer_station === opt.id
                    ? "bg-indigo-600 border-indigo-600 text-white shadow-xs"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 4. CATEGORY -> STATION ROUTING MATRIX */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div>
            <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
              Kategori → Mutfak / Bar Yazıcı Eşleştirme Matrisi ({categories.length} Kategori)
            </h4>
            <p className="text-[10px] text-slate-500">
              Hangi kategorideki ürünlerin hangi yazıcıdan çıkacağını belirleyin. Eşleştirilmeyen kategoriler akıllı sınıflandırıcı ile otomatik yönlendirilir.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={config.default_unmapped_station}
              onChange={(e) => applyUserConfigUpdate((prev) => ({ ...prev, default_unmapped_station: e.target.value as any }))}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-[11px] font-bold text-slate-800"
              title="Eşleştirilmemiş kategoriler için varsayılan kural"
            >
              <option value="auto">Eşleşmemiş: Akıllı Otomatik (Yiyecek→Mutfak, İçecek→Bar)</option>
              <option value="kitchen">Eşleşmemiş: Hepsi Mutfak</option>
              <option value="bar">Eşleşmemiş: Hepsi Bar</option>
            </select>
            <button
              type="button"
              onClick={handleAutoMapCategories}
              disabled={categories.length === 0}
              className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 rounded-lg text-xs font-black flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span>Akıllı Otomatik Eşleştir</span>
            </button>
          </div>
        </div>

        {categories.length === 0 ? (
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500 text-center">
            Henüz mağazanızda kategori tanımlı ürün bulunamadı. Ürün ekledikçe kategoriler burada otomatik listelenir.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2 max-h-72 overflow-y-auto pr-1">
            {categories.map((cat) => {
              const normCat = cat.trim().toLocaleLowerCase("tr-TR").replace(/\u0307/g, "");
              const matchedStationEntry =
                config.category_stations[cat] ||
                Object.entries(config.category_stations || {}).find(
                  ([k]) => k.trim().toLocaleLowerCase("tr-TR").replace(/\u0307/g, "") === normCat
                )?.[1];
              const current: HorecaStation = matchedStationEntry || suggestedCategories[cat] || "kitchen";
              const isExplicit = Boolean(matchedStationEntry);
              return (
                <div key={cat} className="flex items-center justify-between gap-2 p-2 bg-slate-50 border border-slate-200 rounded-xl">
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-slate-900 truncate block" title={cat}>
                      {cat}
                    </span>
                    {!isExplicit && (
                      <span className="text-[9px] font-semibold text-slate-400">
                        Otomatik öneri
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {([
                      { id: "kitchen", label: "Mutfak", activeCls: "bg-orange-600 text-white border-orange-600" },
                      { id: "bar", label: "Bar", activeCls: "bg-sky-600 text-white border-sky-600" },
                      { id: "both", label: "İkisi", activeCls: "bg-purple-600 text-white border-purple-600" },
                      { id: "none", label: "Yok", activeCls: "bg-slate-700 text-white border-slate-700" },
                    ] as const).map((btn) => (
                      <button
                        key={btn.id}
                        type="button"
                        onClick={() =>
                          applyUserConfigUpdate((prev) => ({
                            ...prev,
                            category_stations: {
                              ...prev.category_stations,
                              [cat]: btn.id,
                            },
                          }))
                        }
                        className={`px-2 py-1 rounded-md border text-[10px] font-black cursor-pointer transition-all ${
                          current === btn.id
                            ? btn.activeCls
                            : "bg-white border-slate-200 text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 5. LIVE PRINT QUEUE & QR APPROVAL LOG */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-indigo-600" />
            <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
              Canlı Yazdırma Kuyruğu & Son Fiş Hareketleri
            </h4>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-black">
            {queueCounts.awaitingApproval > 0 && (
              <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300">
                {queueCounts.awaitingApproval} Onay Bekliyor
              </span>
            )}
            {queueCounts.failed > 0 && (
              <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-900 border border-rose-300">
                {queueCounts.failed} Hatalı
              </span>
            )}
            <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
              Son 24s: {queueCounts.completedToday} Basıldı
            </span>
          </div>
        </div>

        {queueJobs.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-4">
            Henüz termal yazdırma kaydı yok. Yukarıdan &quot;Test Fişi Yazdır&quot; butonuna basarak bağlantıyı doğrulayabilirsiniz.
          </p>
        ) : (
          <div className="overflow-x-auto max-h-64 overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[10px] font-black uppercase text-slate-500 border-b border-slate-200 sticky top-0 bg-white">
                <tr>
                  <th className="py-1.5 pr-2">Saat</th>
                  <th className="py-1.5 pr-2">Masa / Tip</th>
                  <th className="py-1.5 pr-2">İstasyon</th>
                  <th className="py-1.5 pr-2">Kaynak</th>
                  <th className="py-1.5 pr-2">Durum</th>
                  <th className="py-1.5 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {queueJobs.map((job) => {
                  const isApproval = job.status === "awaiting_approval";
                  const isFailed = job.status === "failed";
                  const isDone = job.status === "completed";
                  return (
                    <tr key={job.id} className="hover:bg-slate-50">
                      <td className="py-1.5 pr-2 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                        {new Date(job.created_at).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                      </td>
                      <td className="py-1.5 pr-2">
                        <span className="font-bold text-slate-900">{job.table_label || "-"}</span>
                        <span className={`ml-1.5 px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                          job.ticket_type === "CANCELLATION"
                            ? "bg-rose-100 text-rose-800"
                            : job.ticket_type === "ADDITION"
                            ? "bg-amber-100 text-amber-900"
                            : job.ticket_type === "BILL"
                            ? "bg-indigo-100 text-indigo-800"
                            : "bg-slate-100 text-slate-700"
                        }`}>
                          {job.ticket_type === "CANCELLATION"
                            ? "İPTAL"
                            : job.ticket_type === "ADDITION"
                            ? "İLAVE"
                            : job.ticket_type === "BILL"
                            ? "ADİSYON"
                            : job.ticket_type === "TEST"
                            ? "TEST"
                            : "YENİ"}
                        </span>
                      </td>
                      <td className="py-1.5 pr-2">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-black ${job.station === "kitchen" ? "bg-orange-100 text-orange-800" : "bg-sky-100 text-sky-800"}`}>
                          {job.printer_label || (job.station === "kitchen" ? "MUTFAK" : "BAR")}
                        </span>
                        <span className="ml-1 text-[10px] text-slate-400 font-mono">
                          ({job.target_printer})
                        </span>
                      </td>
                      <td className="py-1.5 pr-2 text-[11px] text-slate-600">
                        {job.source === "qr_menu" ? "QR Menü" : job.source === "waiter" ? "Garson" : job.source === "test" ? "Test" : "Kasa POS"}
                      </td>
                      <td className="py-1.5 pr-2">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black ${
                          isDone
                            ? "bg-emerald-100 text-emerald-800"
                            : isApproval
                            ? "bg-amber-100 text-amber-900"
                            : isFailed
                            ? "bg-rose-100 text-rose-800"
                            : "bg-sky-100 text-sky-800"
                        }`}>
                          {isDone ? <CheckCircle2 className="w-3 h-3" /> : isFailed ? <AlertTriangle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                          <span>
                            {isDone ? "Basıldı" : isApproval ? "Onay Bekliyor" : isFailed ? "Hata" : job.status === "sent" ? "Gönderildi" : "Kuyrukta"}
                          </span>
                        </span>
                        {job.error_message && (
                          <div className="text-[10px] text-rose-700 font-semibold mt-0.5 max-w-[240px] truncate" title={job.error_message}>
                            {job.error_message}
                          </div>
                        )}
                      </td>
                      <td className="py-1.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setPreviewJob(job)}
                            className="p-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
                            title="Fiş Önizle"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRetryOrApprove(job.id, isApproval)}
                            className={`px-2 py-1 rounded text-[10px] font-black flex items-center gap-1 cursor-pointer ${
                              isApproval
                                ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                                : "bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200"
                            }`}
                          >
                            {isApproval ? <Play className="w-3 h-3" /> : <RotateCcw className="w-3 h-3" />}
                            <span>{isApproval ? "Onayla & Yazdır" : "Tekrar Bas"}</span>
                          </button>
                          {(isApproval || isFailed) && (
                            <button
                              type="button"
                              onClick={() => handleDismissJob(job.id)}
                              className="p-1 bg-slate-100 hover:bg-rose-100 text-slate-500 hover:text-rose-700 rounded cursor-pointer"
                              title="Gizle"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 6. MANDATORY OPERATOR SETUP & CONNECTION GUIDE FOR NEW HORECALP STORES */}
      <div className="bg-slate-900 text-slate-100 rounded-2xl border border-slate-700 shadow-lg overflow-hidden">
        <div className="px-4 py-3 bg-slate-950/70 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-300">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-black text-white uppercase tracking-wider">
                HorecaLP Yazıcı Bağlantı & Kurulum Yönergesi (Yeni Mağazalar İçin Adım Adım Rehber)
              </h4>
              <p className="text-[11px] text-slate-300">
                1 PC + 2 USB Termal Yazıcı veya Ethernet/LAN ağ yazıcılarının 5 dakikada sorunsuz kurulumu
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            className="px-2.5 py-1 bg-white/10 hover:bg-white/15 text-slate-100 rounded-lg text-[11px] font-bold cursor-pointer"
          >
            {showGuide ? "Rehberi Gizle" : "Rehberi Aç"}
          </button>
        </div>

        {showGuide && (
          <div className="p-4 space-y-3">
            {/* Guide Step Tabs */}
            <div className="flex flex-wrap gap-1.5">
              {([
                { id: "usb", label: "1. USB ile 2 Yazıcı (1 PC)", icon: Usb },
                { id: "lan", label: "2. Ethernet / LAN (IP:9100)", icon: Network },
                { id: "bridge", label: "3. Köprü Kurulumu & Oto-Başlatma", icon: Download },
                { id: "faq", label: "4. Sorun Giderme & İpuçları", icon: HelpCircle },
              ] as const).map((t) => {
                const TabIcon = t.icon;
                const active = guideTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setGuideTab(t.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 cursor-pointer transition-all ${
                      active
                        ? "bg-indigo-500 text-white shadow-sm"
                        : "bg-slate-800 text-slate-200 hover:bg-slate-700"
                    }`}
                  >
                    <TabIcon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {guideTab === "usb" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-200">
                <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 space-y-2">
                  <div className="font-black text-emerald-300 flex items-center gap-1.5">
                    <Check className="w-4 h-4" />
                    <span>Adım 1–2: USB Bağlantı & Windows Yazıcı İsimlendirme</span>
                  </div>
                  <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-slate-200 leading-relaxed">
                    <li>Her iki termal yazıcıyı da kasa bilgisayarına USB kablo ile bağlayın ve üretici (Xprinter, Rongta, Posclass, Epson, Bixolon vb.) Windows sürücülerini kurun.</li>
                    <li>Windows <strong>Ayarlar → Bluetooth ve Cihazlar → Yazıcılar ve Tarayıcılar</strong> bölümünü açın.</li>
                    <li>Mutfak yazıcısının özelliklerine girip adını <code className="px-1.5 py-0.5 rounded bg-slate-950 text-amber-300 font-mono">MUTFAK</code>, Bar yazıcısının adını <code className="px-1.5 py-0.5 rounded bg-slate-950 text-sky-300 font-mono">BAR</code> yapın (veya mevcut adlarını not alın).</li>
                    <li>Windows test sayfası basarak iki yazıcının da doğru fiziksel cihaza gittiğinden emin olun.</li>
                  </ol>
                </div>

                <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 space-y-2">
                  <div className="font-black text-indigo-300 flex items-center gap-1.5">
                    <Check className="w-4 h-4" />
                    <span>Adım 3–4: Panelde Seçim & Test Fişi</span>
                  </div>
                  <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-slate-200 leading-relaxed">
                    <li>Kasa PC&apos;de <strong>LP-Hardware-Bridge v2.0</strong> çalıştığında, Windows&apos;taki tüm yazıcılar yukarıdaki <strong>&quot;Algılananlardan Seç&quot;</strong> kutusunda otomatik görünür.</li>
                    <li>Mutfak kartında <strong>USB</strong> seçip mutfak yazıcınızı, Bar kartında <strong>USB</strong> seçip bar yazıcınızı seçin.</li>
                    <li><strong>Ayarları Kaydet</strong> butonuna basın ve her iki kartta <strong>&quot;Test Fişi Yazdır&quot;</strong> ile Türkçe karakter (ÇĞİÖŞÜ) ve otomatik kağıt kesimi doğrulayın.</li>
                    <li>Artık Kasa PC, Garson mobil cihazları ve Müşteri QR menüsünden gelen tüm siparişler saniyeler içinde doğru yazıcıdan çıkar!</li>
                  </ol>
                </div>
              </div>
            )}

            {guideTab === "lan" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-200">
                <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 space-y-2">
                  <div className="font-black text-sky-300">Adım 1–2: Yazıcılara Sabit (Statik) IP Atama</div>
                  <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-slate-200 leading-relaxed">
                    <li>Termal yazıcıları Ethernet (RJ45) kablo ile mağaza modemine/switch&apos;ine bağlayın.</li>
                    <li>Yazıcı kapalıyken <strong>FEED</strong> tuşuna basılı tutup güç düğmesini açın; çıkan <em>Self-Test</em> kağıdında yazıcının mevcut IP adresini görün.</li>
                    <li>Modem DHCP sabitleme veya yazıcının IP ayar aracı ile Mutfak için örn. <code className="px-1 bg-slate-950 text-amber-300">192.168.1.201</code>, Bar için <code className="px-1 bg-slate-950 text-sky-300">192.168.1.202</code> sabit IP tanımlayın.</li>
                  </ol>
                </div>
                <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 space-y-2">
                  <div className="font-black text-emerald-300">Adım 3–4: TCP Port 9100 & Hibrit Kullanım</div>
                  <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-slate-200 leading-relaxed">
                    <li>Yukarıdaki kartlarda bağlantı tipini <strong>Ethernet / LAN (IP)</strong> seçin, IP adresini ve standart ESC/POS portu olan <strong>9100</strong> değerini girin.</li>
                    <li>Hibrit kurulum da desteklenir: Örneğin Bar yazıcısı kasa yanında <strong>USB</strong>, Mutfak yazıcısı uzak noktada <strong>Ethernet LAN</strong> olabilir.</li>
                    <li>Kasa PC (LP-Hardware-Bridge çalışan bilgisayar) ile yazıcıların aynı yerel ağda (örn. 192.168.1.x) olması yeterlidir; ekstra Windows yazıcı sürücüsü gerekmez!</li>
                  </ol>
                </div>
              </div>
            )}

            {guideTab === "bridge" && (
              <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 space-y-2 text-[11px] text-slate-200 leading-relaxed">
                <div className="font-black text-amber-300 text-xs">Kasa Bilgisayarında 1 Kerelik LP-Hardware-Bridge v2.0 Kurulumu</div>
                <ol className="list-decimal list-inside space-y-1.5">
                  <li>Kasa bilgisayarında <strong>Node.js LTS (v18 veya üzeri)</strong> kurulu değilse <span className="underline text-sky-300">nodejs.org</span> adresinden indirip &quot;İleri → İleri&quot; diyerek kurun.</li>
                  <li>Yukarıdaki <strong>&quot;LP-Hardware-Bridge v2.0 İndir (.ZIP)&quot;</strong> butonuna tıklayın (ZIP dosyasının içinde mağazanızın güvenlik token&apos;ı hazır gömülü gelir).</li>
                  <li>İndirilen ZIP dosyasını <code className="px-1.5 py-0.5 rounded bg-slate-950 text-emerald-300">C:\LP-Hardware-Bridge</code> gibi sabit bir klasöre çıkartın.</li>
                  <li>İlk doğrulama için <strong>start-bridge.bat</strong> dosyasına çift tıklayın. Siyah pencerede <code className="text-emerald-300">WebSocket connected</code> ve <code className="text-sky-300">Detected local printers</code> satırlarını gördüğünüzde kurulum tamamdır.</li>
                  <li>Bilgisayar her sabah açıldığında arka planda otomatik ve sessiz çalışması için klasördeki <strong>install-autostart-windows.bat</strong> dosyasına <strong>bir kez çift tıklayın</strong>.</li>
                </ol>
              </div>
            )}

            {guideTab === "faq" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px] text-slate-200">
                <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 space-y-1.5">
                  <div className="font-black text-white">Garson veya Müşteri QR Siparişi Nasıl Yazdırılıyor?</div>
                  <p className="text-slate-300 leading-relaxed">
                    Garson telefonundan veya müşteri masadaki QR koddan sipariş verdiğinde sunucu ürünleri kategorisine göre Mutfak ve Bar olarak ayırır ve internet üzerinden kasa bilgisayarındaki <strong>LP-Hardware-Bridge</strong> servisine anında iletir. Kasa PC kendi USB/LAN yazıcılarından fişi 1 saniye içinde basar.
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 space-y-1.5">
                  <div className="font-black text-white">Kağıt Biterse veya Bağlantı Koparsa Sipariş Kaybolur mu?</div>
                  <p className="text-slate-300 leading-relaxed">
                    Hayır! Her fiş <strong>Canlı Yazdırma Kuyruğu</strong>na kaydedilir. Hata oluşan fişler Hızlı POS ekranında kırmızı uyarı rozeti ile görünür; kağıdı taktıktan sonra tek tıkla <strong>&quot;Tekrar Bas&quot;</strong> yapabilirsiniz.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* TICKET PREVIEW MODAL */}
      {previewJob && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden">
            <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h5 className="text-xs font-black uppercase">
                  Termal Fiş Önizlemesi (#{previewJob.id})
                </h5>
                <p className="text-[10px] text-slate-300">
                  {previewJob.printer_label} · {previewJob.target_printer}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewJob(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-slate-100 max-h-[70vh] overflow-y-auto">
              <pre className="bg-white p-4 rounded-xl border border-slate-300 font-mono text-[11px] leading-snug text-slate-900 whitespace-pre-wrap shadow-inner">
                {previewJob.preview_text || "Önizleme verisi yok."}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
