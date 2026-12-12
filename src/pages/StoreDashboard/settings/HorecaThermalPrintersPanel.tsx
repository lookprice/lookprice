import React, { useEffect, useState, useCallback } from "react";
import {
  Wifi,
  WifiOff,
  Download,
  RefreshCw,
  Save,
  Receipt,
  Monitor,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "../../../services/api";
import {
  DEFAULT_CONFIG,
  HorecaPrinterSystemConfig,
  HorecaStation,
  HorecaThermalPrintersPanelProps,
  StationKey,
  StationPrinterConfig,
} from "./horecaPrinters/types";
import { StationPrinterCard } from "./horecaPrinters/StationPrinterCard";
import { CategoryStationMatrix } from "./horecaPrinters/CategoryStationMatrix";
import { PrintQueueAndPreview } from "./horecaPrinters/PrintQueueAndPreview";
import { HorecaPrinterSetupGuide } from "./horecaPrinters/HorecaPrinterSetupGuide";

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
        {(["kitchen", "bar"] as StationKey[]).map((station) => (
          <StationPrinterCard
            key={station}
            station={station}
            stationConfig={config.printers[station]}
            localPrinters={localPrinters}
            testingStation={testingStation}
            onUpdateStation={updateStation}
            onTestPrint={handleTestPrint}
          />
        ))}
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
      <CategoryStationMatrix
        categories={categories}
        categoryStations={config.category_stations}
        suggestedCategories={suggestedCategories}
        defaultUnmappedStation={config.default_unmapped_station}
        onChangeDefaultUnmapped={(val) => applyUserConfigUpdate((prev) => ({ ...prev, default_unmapped_station: val }))}
        onAutoMapCategories={handleAutoMapCategories}
        onSelectCategoryStation={(cat, stationId) =>
          applyUserConfigUpdate((prev) => ({
            ...prev,
            category_stations: {
              ...prev.category_stations,
              [cat]: stationId,
            },
          }))
        }
      />

      {/* 5. LIVE PRINT QUEUE & QR APPROVAL LOG + PREVIEW MODAL */}
      <PrintQueueAndPreview
        queueJobs={queueJobs}
        queueCounts={queueCounts}
        previewJob={previewJob}
        setPreviewJob={setPreviewJob}
        onRetryOrApprove={handleRetryOrApprove}
        onDismissJob={handleDismissJob}
      />

      {/* 6. MANDATORY OPERATOR SETUP & CONNECTION GUIDE FOR NEW HORECALP STORES */}
      <HorecaPrinterSetupGuide
        showGuide={showGuide}
        setShowGuide={setShowGuide}
        guideTab={guideTab}
        setGuideTab={setGuideTab}
      />
    </div>
  );
};
