import React, { useEffect, useMemo, useState } from "react";
import {
  CreditCard,
  Building2,
  Cpu,
  Scan,
  Printer
} from "lucide-react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { HotelUpgradeModal } from "../../../components/modals/HotelUpgradeModal";
import { HorecaThermalPrintersPanel } from "./HorecaThermalPrintersPanel";
import { api } from "../../../services/api";
import {
  DEFAULT_FISCAL_DEPARTMENTS,
  getPosDeviceById,
  resolvePrinterPaperWidth,
  normalizeDepartments,
  auditProductVatMappings,
  FiscalDepartmentMapping
} from "../../../data/posDevices";
import { SettingsPosPaymentBankSection } from "./pos/SettingsPosPaymentBankSection";
import { SettingsPosPaymentCardSection } from "./pos/SettingsPosPaymentCardSection";
import { SettingsPosBridgeTelemetryAndCatalog } from "./pos/SettingsPosBridgeTelemetryAndCatalog";
import { SettingsPosBridgeConfigAndVat } from "./pos/SettingsPosBridgeConfigAndVat";
import {
  SettingsPosHotelSection,
  SettingsPosKioskSection
} from "./pos/SettingsPosExtraSubtabs";

interface SettingsPosTabProps {
  branding: any;
  onBrandingChange: (field: string, value: any) => void;
  lang: string;
  currentStoreId?: number;
  products?: any[];
}

export const SettingsPosTab = ({
  branding,
  onBrandingChange,
  lang,
  currentStoreId,
  products = []
}: SettingsPosTabProps) => {
  const [isHotelUpgradeModalOpen, setIsHotelUpgradeModalOpen] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<'payment' | 'hotel' | 'kitchen_printers' | 'bridge' | 'kiosk'>('payment');

  const [bridgeStatus, setBridgeStatus] = useState<any>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [runningCmd, setRunningCmd] = useState<string | null>(null);
  const [lastCmdResponse, setLastCmdResponse] = useState<any>(null);
  const [regeneratingToken, setRegeneratingToken] = useState(false);
  const [serverKdvAudit, setServerKdvAudit] = useState<any>(null);

  const resolvedStoreId = currentStoreId || branding?.id;

  const txt = (tr: string, en: string, el: string) => (lang === "tr" ? tr : lang === "el" ? el : en);
  const isCafeRestaurant =
    branding?.store_type === 'cafe_restaurant' ||
    branding?.store_type === 'horeca' ||
    branding?.store_type === 'horecalp' ||
    branding?.page_layout_settings?.sector === 'cafe_restaurant' ||
    branding?.page_layout_settings?.sector === 'horeca';
  const isPortfolio =
    branding?.store_type === 'portfolio' ||
    branding?.store_type === 'automotive' ||
    branding?.page_layout_settings?.sector === 'portfolio' ||
    branding?.page_layout_settings?.sector === 'automotive';

  const slug = branding.slug || "";
  const scanUrl = `${window.location.origin}/scan/${slug}`;

  const selectedDevice = useMemo(
    () => getPosDeviceById(branding?.fiscal_brand || 'hugin_t300_spectra'),
    [branding?.fiscal_brand]
  );

  const departments = useMemo(
    () => normalizeDepartments(branding?.fiscal_departments),
    [branding?.fiscal_departments]
  );

  const localVatAudit = useMemo(() => {
    const productRates = (Array.isArray(products) ? products : []).map((p: any) =>
      p?.tax_rate !== undefined && p?.tax_rate !== null ? p.tax_rate : (branding?.default_tax_rate ?? 20)
    );
    return auditProductVatMappings(productRates, departments);
  }, [products, departments, branding?.default_tax_rate]);

  const effectiveVatAudit = serverKdvAudit || localVatAudit;
  const bridgeSettings = branding?.pos_bridge_settings || {};
  const pairingToken = bridgeStatus?.pairingToken || branding?.pos_bridge_token || '';
  const resolvedPaperWidth = resolvePrinterPaperWidth(
    branding?.fiscal_brand,
    bridgeSettings,
    Boolean(branding?.fiscal_active)
  );
  const hasSeparateThermal = Boolean(bridgeSettings?.has_separate_thermal_printer);
  const paperWidthSetting = hasSeparateThermal
    ? String(bridgeSettings?.thermal_paper_width_mm || (bridgeSettings?.paper_width_mm && bridgeSettings.paper_width_mm !== 'auto' ? bridgeSettings.paper_width_mm : '80'))
    : (bridgeSettings?.paper_width_mm ? String(bridgeSettings.paper_width_mm) : 'auto');
  const horecaCloseMode: 'optional_ask' | 'always_okc' | 'thermal_only' =
    bridgeSettings?.horeca_close_fiscal_mode || 'optional_ask';

  const fetchBridgeStatus = async () => {
    if (!currentStoreId) return;
    try {
      setLoadingStatus(true);
      const data = await api.getPosBridgeStatus(currentStoreId);
      setBridgeStatus(data);
      if (data?.vatAudit) setServerKdvAudit(data.vatAudit);
    } catch (err) {
      console.error("Failed to fetch POS bridge status:", err);
    } finally {
      setLoadingStatus(false);
    }
  };

  useEffect(() => {
    if (activeSubTab === 'bridge' && currentStoreId) {
      fetchBridgeStatus();
    }
  }, [activeSubTab, currentStoreId]);

  const handleSelectDevice = (deviceId: string) => {
    const spec = getPosDeviceById(deviceId);
    onBrandingChange('fiscal_brand', spec.id);
    onBrandingChange('fiscal_port', spec.defaultPort);
    if (!branding?.fiscal_departments || branding.fiscal_departments.length === 0) {
      onBrandingChange('fiscal_departments', DEFAULT_FISCAL_DEPARTMENTS);
    }
  };

  const updateBridgeSetting = (key: string, val: any) => {
    const next = {
      ...(branding?.pos_bridge_settings || {}),
      [key]: val
    };
    onBrandingChange('pos_bridge_settings', next);
  };

  const updateBridgeSettingsBatch = (patch: Record<string, any>) => {
    const next = {
      ...(branding?.pos_bridge_settings || {}),
      ...patch
    };
    onBrandingChange('pos_bridge_settings', next);
  };

  const cardOkcMode: 'integrated_eft_pos' | 'fiscal_only_external_card' | 'no_fiscal_on_card' =
    bridgeSettings?.card_okc_mode ||
    (bridgeSettings?.fiscal_on_card === false ? 'no_fiscal_on_card' : 'integrated_eft_pos');

  const handleSelectCardOkcMode = (mode: 'integrated_eft_pos' | 'fiscal_only_external_card' | 'no_fiscal_on_card') => {
    const next = {
      ...(branding?.pos_bridge_settings || {}),
      card_okc_mode: mode,
      fiscal_on_card: mode !== 'no_fiscal_on_card'
    };
    onBrandingChange('pos_bridge_settings', next);
  };

  const handleDepartmentChange = (deptNum: number, field: 'label' | 'vatRate', value: string | number) => {
    const nextList: FiscalDepartmentMapping[] = departments.map((d) => {
      if (d.dept !== deptNum) return d;
      if (field === 'vatRate') {
        const parsed = parseInt(String(value), 10);
        return { ...d, vatRate: Number.isNaN(parsed) ? 0 : Math.min(99, Math.max(0, parsed)) };
      }
      return { ...d, label: String(value) };
    });
    onBrandingChange('fiscal_departments', nextList);
  };

  const handleRunKdvAudit = async () => {
    if (!currentStoreId) return;
    try {
      const res = await api.auditPosKdvDepartments(departments, currentStoreId);
      if (res?.audit) {
        setServerKdvAudit(res.audit);
        if (res.audit.isSynced) {
          toast.success(txt("Tüm ürün KDV oranları ÖKC departmanları ile %100 uyumlu!", "All store VAT rates match OKC departments!", "Όλοι οι συντελεστές ΦΠΑ ταιριάζουν!"));
        } else {
          toast.warning(txt(`Eşleşmeyen KDV oranları bulundu: %${res.audit.unmappedRates.join(', %')}`, `Unmapped VAT rates: ${res.audit.unmappedRates.join(', ')}`, "Μη αντιστοιχισμένοι συντελεστές ΦΠΑ."));
        }
      }
    } catch (err: any) {
      toast.error(err?.message || "KDV denetimi yapılamadı.");
    }
  };

  const handleRunBridgeCommand = async (
    command: 'PING_STATUS' | 'LAST_TX' | 'X_REPORT' | 'Z_REPORT',
    simulateScenario?: string
  ) => {
    if (!currentStoreId) return;
    try {
      setRunningCmd(command);
      const res = await api.sendPosBridgeCommand({
        command,
        deviceIp: branding?.fiscal_ip || '127.0.0.1',
        devicePort: Number(branding?.fiscal_port || selectedDevice.defaultPort || 4444),
        simulate: Boolean(bridgeSettings?.allow_simulation || simulateScenario),
        simulateScenario: simulateScenario || null,
        timeoutMs: 12000
      }, currentStoreId);
      setLastCmdResponse(res);
      toast.success(
        `${command} ${res?.simulated ? '(Simülasyon)' : ''} tamamlandı: ${res?.fiscal?.receiptNo || 'OK'}`
      );
      fetchBridgeStatus();
    } catch (err: any) {
      const errMsg = err?.message || "ÖKC komutu başarısız.";
      setLastCmdResponse({ success: false, command, message: errMsg });
      toast.error(errMsg);
    } finally {
      setRunningCmd(null);
    }
  };

  const handleRegenerateToken = async () => {
    if (!currentStoreId) return;
    try {
      setRegeneratingToken(true);
      const res = await api.regeneratePosBridgeToken(currentStoreId);
      if (res?.pairingToken) {
        onBrandingChange('pos_bridge_token', res.pairingToken);
        toast.success(txt("Yeni POS Bridge eşleşme anahtarı üretildi.", "New bridge pairing token generated.", "Δημιουργήθηκε νέο κλειδί σύζευξης."));
        fetchBridgeStatus();
      }
    } catch (err: any) {
      toast.error(err?.message || "Token yenilenemedi.");
    } finally {
      setRegeneratingToken(false);
    }
  };

  const handleDownloadAgentZip = () => {
    const url = api.getPosBridgeDownloadUrl(currentStoreId);
    const link = document.createElement('a');
    link.href = url;
    link.download = `LP-Hardware-Bridge-${slug || currentStoreId || 'store'}.zip`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    toast.info(txt("Mağazanıza özel LP-Hardware-Bridge paketi indiriliyor...", "Downloading pre-configured LP-Hardware-Bridge package...", "Λήψη πακέτου LP-Hardware-Bridge..."));
  };

  const subNavItems = [
    { id: 'payment', label: txt('Ödeme', 'Payment', 'Πληρωμές'), icon: CreditCard, show: true },
    { id: 'kitchen_printers', label: txt('Mutfak & Bar Yazıcıları', 'Kitchen & Bar Printers', 'Εκτυπωτές Κουζίνας & Μπαρ'), icon: Printer, show: isCafeRestaurant },
    { id: 'hotel', label: txt('Otel/Oda', 'Hotel/Room', 'Ξενοδοχείο'), icon: Building2, show: isCafeRestaurant },
    { id: 'bridge', label: txt('Yazarkasa ÖKC & Köprü', 'Fiscal OKC & Bridge', 'Ταμειακή & Γέφυρα POS'), icon: Cpu, show: !isPortfolio },
    { id: 'kiosk', label: txt('Fiyat Gör', 'Price Check', 'Έλεγχος Τιμών'), icon: Scan, show: !isPortfolio && !isCafeRestaurant },
  ].filter(i => i.show);

  const agentOnline = Boolean(bridgeStatus?.agent?.online);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-6xl mx-auto space-y-5"
    >
      {/* Top Header & Micro Navigation Bar */}
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-5 rounded-2xl border border-indigo-900/60 shadow-xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-indigo-500/15 rounded-xl text-indigo-300 border border-indigo-500/30">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-indigo-500/20 text-indigo-200 border border-indigo-400/30">
                  {isCafeRestaurant ? 'HorecaLP POS' : 'ShopLP POS & Tahsilat'}
                </span>
                {branding?.fiscal_active && (
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                    {selectedDevice.brand} {selectedDevice.protocol}
                  </span>
                )}
              </div>
              <h2 className="text-lg font-black text-white leading-tight tracking-tight mt-0.5">
                {isCafeRestaurant
                  ? txt('Adisyon, Tahsilat & Üniversal ÖKC Yapılandırması', 'POS, Payment & Universal Fiscal OKC Configuration', 'Ρυθμίσεις POS & Ταμειακής')
                  : txt('POS, Tahsilat & Üniversal ÖKC Yapılandırması', 'POS, Payment & Universal Fiscal OKC Configuration', 'Ρυθμίσεις POS & Ταμειακής')}
              </h2>
            </div>
          </div>
        </div>

        {/* Micro Sub Navigation */}
        <div className="flex flex-wrap gap-2 mt-4 pt-3.5 border-t border-white/10">
          {subNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSubTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSubTab(item.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer ${
                  isActive
                    ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/25'
                    : 'bg-white/10 text-slate-200 hover:bg-white/15'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <HotelUpgradeModal
        isOpen={isHotelUpgradeModalOpen}
        onClose={() => setIsHotelUpgradeModalOpen(false)}
        lang={lang}
        storeName={branding.store_name || branding.name}
      />

      {/* SUBTAB 1: PAYMENT GATEWAYS */}
      {activeSubTab === 'payment' && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4 text-slate-900">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">
              {txt('Ödeme Yöntemleri ve Sanal POS Entegrasyonları', 'Payment Gateways & Options', 'Τρόποι Πληρωμής')}
            </h3>

            <SettingsPosPaymentBankSection
              branding={branding}
              onBrandingChange={onBrandingChange}
              lang={lang}
              resolvedStoreId={resolvedStoreId}
              isCafeRestaurant={isCafeRestaurant}
              txt={txt}
            />

            <SettingsPosPaymentCardSection
              branding={branding}
              onBrandingChange={onBrandingChange}
              isCafeRestaurant={isCafeRestaurant}
              isPortfolio={isPortfolio}
              txt={txt}
            />
          </div>
        </motion.div>
      )}

      {/* SUBTAB 2: HOTEL & ROOM (HORECA) */}
      {activeSubTab === 'hotel' && isCafeRestaurant && (
        <SettingsPosHotelSection
          branding={branding}
          onBrandingChange={onBrandingChange}
          onOpenUpgradeModal={() => setIsHotelUpgradeModalOpen(true)}
          txt={txt}
        />
      )}

      {/* SUBTAB 3: UNIVERSAL ÖKC & LP-HARDWARE-BRIDGE STUDIO */}
      {activeSubTab === 'bridge' && !isPortfolio && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          <SettingsPosBridgeTelemetryAndCatalog
            branding={branding}
            onBrandingChange={onBrandingChange}
            txt={txt}
            agentOnline={agentOnline}
            bridgeStatus={bridgeStatus}
            bridgeSettings={bridgeSettings}
            cardOkcMode={cardOkcMode}
            selectedDevice={selectedDevice}
            resolvedPaperWidth={resolvedPaperWidth}
            effectiveVatAudit={effectiveVatAudit}
            runningCmd={runningCmd}
            loadingStatus={loadingStatus}
            lastCmdResponse={lastCmdResponse}
            onRunBridgeCommand={handleRunBridgeCommand}
            onFetchBridgeStatus={fetchBridgeStatus}
            onSelectDevice={handleSelectDevice}
          />

          <SettingsPosBridgeConfigAndVat
            branding={branding}
            onBrandingChange={onBrandingChange}
            isCafeRestaurant={isCafeRestaurant}
            selectedDevice={selectedDevice}
            bridgeSettings={bridgeSettings}
            bridgeStatus={bridgeStatus}
            resolvedPaperWidth={resolvedPaperWidth}
            hasSeparateThermal={hasSeparateThermal}
            paperWidthSetting={paperWidthSetting}
            horecaCloseMode={horecaCloseMode}
            pairingToken={pairingToken}
            regeneratingToken={regeneratingToken}
            cardOkcMode={cardOkcMode}
            departments={departments}
            effectiveVatAudit={effectiveVatAudit}
            onDownloadAgentZip={handleDownloadAgentZip}
            onUpdateBridgeSetting={updateBridgeSetting}
            onUpdateBridgeSettingsBatch={updateBridgeSettingsBatch}
            onRegenerateToken={handleRegenerateToken}
            onSelectCardOkcMode={handleSelectCardOkcMode}
            onDepartmentChange={handleDepartmentChange}
            onRunKdvAudit={handleRunKdvAudit}
          />
        </motion.div>
      )}

      {/* SUBTAB: HORECALP KITCHEN & BAR MULTI-PRINTER ROUTING (Strictly horecaLP only) */}
      {activeSubTab === 'kitchen_printers' && isCafeRestaurant && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <HorecaThermalPrintersPanel
            currentStoreId={currentStoreId}
            branding={branding}
            onBrandingChange={onBrandingChange}
            onDownloadBridge={handleDownloadAgentZip}
            lang={lang}
          />
        </motion.div>
      )}

      {/* SUBTAB 4: KIOSK & PRICE CHECK */}
      {activeSubTab === 'kiosk' && !isPortfolio && !isCafeRestaurant && (
        <SettingsPosKioskSection scanUrl={scanUrl} txt={txt} />
      )}
    </motion.div>
  );
};
