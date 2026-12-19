import React, { useState, useEffect, Suspense } from "react";
import { 
  Save, 
  Upload, 
  Globe, 
  Palette, 
  Settings, 
  User, 
  Lock,
  Mail,
  Smartphone,
  MapPin,
  CreditCard,
  Languages,
  Instagram,
  Facebook,
  Twitter,
  MessageCircle,
  Image as ImageIcon,
  Info,
  ArrowRight,
  Building2,
  ShoppingBag,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Download,
  AlertTriangle,
  Truck,
  Plus,
  Trash2,
  Wrench,
  Tag,
  Star,
  X,
  Cpu,
  Cpu as CpuIcon,
  ShieldCheck,
  History,
  Terminal,
  Activity,
  Sparkles,
  HelpCircle,
  Database
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { translations } from "@/translations";
import { useLanguage } from "../../contexts/LanguageContext";
import { useIntegrationSync } from "../../hooks/useIntegrationSync";
import { DEVELOPED_COUNTRIES } from "../../constants";
import { api } from "../../services/api";
import { PageBuilder } from "../../components/PageBuilder";
import { toast } from "sonner";
import CockpitTab from "./CockpitTab";
import { SettingsLogsTab } from "./settings/SettingsLogsTab";
import { SettingsIntegrationsTab } from "./settings/SettingsIntegrationsTab";
import { SettingsFinancingTab } from "./settings/SettingsFinancingTab";
import { SettingsStoreOpsTab } from "./settings/SettingsStoreOpsTab";
import { SettingsEInvoiceTab } from "./settings/SettingsEInvoiceTab";
import { SettingsPosTab } from "./settings/SettingsPosTab";
import { SettingsEStoresTab } from "./settings/SettingsEStoresTab";
import { SettingsMenuTab } from "./settings/SettingsMenuTab";
import { SettingsDomainTab } from "./settings/SettingsDomainTab";
import { SettingsWebTab } from "./settings/SettingsWebTab";
import { SettingsDeveloperWebTab } from "./settings/SettingsDeveloperWebTab";
import TeamAccessManagement from "../../components/TeamAccessManagement";
import { RealEstateWebsiteGenerator } from "./RealEstateWebsiteGenerator";
import { AutomotiveWebsiteGenerator } from "./AutomotiveWebsiteGenerator";
import { resolveDomainId } from "../../utils/sectorCapability";
import { canManageTeamUsers } from "../../utils/modulePermissions";
import type { SectorNavCatalogCategory } from "./dashboard/buildDashboardNav";

interface SettingsTabProps {
  branding: any;
  setBranding?: React.Dispatch<React.SetStateAction<any>>;
  onBrandingChange: (field: string, value: any) => void;
  onSaveBranding: (e?: any, overrideBranding?: any) => void;
  onLogoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onFaviconUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBannerUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onAddUser: () => void;
  onDeleteUser: (id: number) => void;
  users: any[];
  currentUser: any;
  currentStoreId?: number;
  products?: any[];
  onRefresh?: () => void;
  bulkPriceForm: any;
  setBulkPriceForm: (form: any) => void;
  handleBulkPriceSubmit: (e: React.FormEvent) => Promise<void>;
  initialSubTab?: string;
  savingBranding?: boolean;
  sectorCatalog?: SectorNavCatalogCategory[];
  isViewer?: boolean;
}

const SettingsTab = ({ 
  branding, 
  setBranding,
  onBrandingChange, 
  onSaveBranding, 
  onLogoUpload, 
  onFaviconUpload,
  onBannerUpload,
  onAddUser,
  onDeleteUser,
  users,
  currentUser,
  currentStoreId,
  products = [],
  onRefresh,
  bulkPriceForm,
  setBulkPriceForm,
  handleBulkPriceSubmit,
  initialSubTab,
  savingBranding,
  sectorCatalog,
  isViewer = false,
}: SettingsTabProps) => {
  const canManageTeam = !isViewer && canManageTeamUsers(currentUser);
  const { lang } = useLanguage();
  const t = translations[lang]?.dashboard || {};

  const [isGoogleDriveConnected, setIsGoogleDriveConnected] = React.useState(false);
  const [isGoogleDriveExporting, setIsGoogleDriveExporting] = React.useState(false);

  React.useEffect(() => {
    api.getGoogleDriveSettings().then(res => {
      if (res) {
        setIsGoogleDriveConnected(res.connected);
      }
    }).catch(console.error);
  }, []);

  const handleConnectGoogleDrive = async () => {
    try {
      const res = await api.getGoogleDriveAuthUrl();
      const width = 600;
      const height = 700;
      const left = window.screen.width / 2 - width / 2;
      const top = window.screen.height / 2 - height / 2;
      
      const popup = window.open(
        res.url,
        "Google Drive Bağlantısı",
        `width=${width},height=${height},left=${left},top=${top}`
      );
      
      const checkPopup = setInterval(async () => {
        if (!popup || popup.closed) {
          clearInterval(checkPopup);
          const verifyRes = await api.getGoogleDriveSettings();
          setIsGoogleDriveConnected(verifyRes.connected);
        }
      }, 1000);
    } catch (error) {
      toast.error("Bağlantı URL'i alınamadı");
    }
  };

  const handleDisconnectGoogleDrive = async () => {
    if (!window.confirm("Google Drive bağlantısını kesmek istediğinize emin misiniz?")) return;
    try {
      await api.disconnectGoogleDrive();
      setIsGoogleDriveConnected(false);
      toast.success("Google Drive bağlantısı kesildi.");
    } catch (error) {
      toast.error("Çıkış başarısız oldu.");
    }
  };

  const handleExportGoogleDrive = async (targetType: string, format: string) => {
    setIsGoogleDriveExporting(true);
    try {
      const res = await api.exportToGoogleDrive({ targetType, format });
      if (res && (res.success || res.message)) {
        toast.success(res.message || 'Yedekleme başarıyla tamamlandı!');
      } else if (res && res.error) {
        toast.error(res.error || 'Yedekleme sırasında hata oluştu.');
      } else {
        toast.error('Yedekleme sırasında hata oluştu.');
      }
    } catch (err: any) {
      toast.error(err.message || 'Yedekleme sırasında hata oluştu.');
    } finally {
      setIsGoogleDriveExporting(false);
    }
  };

  const [verifyingDomain, setVerifyingDomain] = React.useState(false);
  const [verificationResult, setVerificationResult] = React.useState<{ a: boolean, cname: boolean, ip: string | null, target: string | null } | null>(null);
  const [cfStatus, setCfStatus] = React.useState<any>(null);
  const [cfNameServers, setCfNameServers] = React.useState<string[]>([]);
  const [cfConfigured, setCfConfigured] = React.useState(false);
  const [showManualCf, setShowManualCf] = React.useState(false);
  const [manualCfToken, setManualCfToken] = React.useState("");
  const [manualCfAccount, setManualCfAccount] = React.useState("");
  const [manualCfEmail, setManualCfEmail] = React.useState("");
  const [loadingCf, setLoadingCf] = React.useState(false);
  const [testingEInvoice, setTestingEInvoice] = React.useState(false);

  const handleTestEInvoice = async () => {
    setTestingEInvoice(true);
    try {
      const res = await api.testEInvoiceConnection();
      if (res.error) throw new Error(res.error);
      alert(res.message || (lang === 'tr' ? "Bağlantı başarılı!" : "Connection successful!"));
    } catch (error: any) {
      alert(error.message || (lang === 'tr' ? "Bağlantı hatası!" : "Connection error!"));
    } finally {
      setTestingEInvoice(false);
    }
  };

  const [isFinSyncing, setIsFinSyncing] = React.useState(false);
  const [finSyncLogs, setFinSyncLogs] = React.useState<string[]>([]);
  const [activeFinCurrency, setActiveFinCurrency] = React.useState<string>("TRY");

  const [emails, setEmails] = React.useState<string[]>((branding.emails && branding.emails.length > 0) ? branding.emails : ['']);
  const [phones, setPhones] = React.useState<string[]>((branding.phones && branding.phones.length > 0) ? branding.phones : ['']);
  const [activeSubTab, setActiveSubTab] = React.useState<string>(() => {
    return initialSubTab || localStorage.getItem(`settingsSubTab_${currentStoreId || 'admin'}`) || 'web';
  });

  React.useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  React.useEffect(() => {
    localStorage.setItem(`settingsSubTab_${currentStoreId || 'admin'}`, activeSubTab);
  }, [activeSubTab, currentStoreId]);

  const [logs, setLogs] = React.useState<any[]>([]);
  const [loadingLogs, setLoadingLogs] = React.useState(false);

  const isGapStore = 
    branding?.slug?.toLowerCase() === 'gap' || 
    branding?.store_name?.toUpperCase().includes('GAP') ||
    currentUser?.store_slug?.toLowerCase() === 'gap';

  const isCorporateWebsite = 
    branding?.store_type === 'corporate_website' || 
    branding?.store_type === 'corporate' || 
    branding?.store_type === 'website' || 
    branding?.store_type === 'weblp' || 
    branding?.page_layout_settings?.sector === 'corporate_website' || 
    branding?.page_layout_settings?.sector === 'corporate' || 
    branding?.page_layout_settings?.sector === 'weblp' || 
    branding?.sector === 'corporate_website';

  const isDeveloperProject =
    resolveDomainId(branding) === 'DEVELOPER_PROJECT' ||
    branding?.store_type === 'developer_project' ||
    branding?.page_layout_settings?.sector === 'developer_project' ||
    branding?.sector === 'developer_project' ||
    String(branding?.slug || currentUser?.store_slug || '').toLowerCase().includes('cyprus-constructions');

  const isPortfolio = !isGapStore && !isCorporateWebsite && !isDeveloperProject && (branding?.store_type === 'real_estate' || branding?.store_type === 'motor_vehicle' || branding?.store_type === 'portfolio' || branding?.page_layout_settings?.sector === 'real_estate' || branding?.page_layout_settings?.sector === 'automotive');
  const isAutomotive = !isCorporateWebsite && !isDeveloperProject && (branding?.store_type === 'motor_vehicle' || branding?.page_layout_settings?.sector === 'automotive');
  const isCafeRestaurant = !isCorporateWebsite && !isDeveloperProject && (
    resolveDomainId(branding) === 'HORECA' ||
    resolveDomainId(branding) === 'HOTEL' ||
    branding?.store_type === 'cafe_restaurant' ||
    branding?.page_layout_settings?.sector === 'cafe_restaurant' ||
    Boolean(branding?.hotel_module_enabled)
  );
  const isBranchStore = Boolean(branding?.parent_id);

  React.useEffect(() => {
    if (isBranchStore && (activeSubTab === 'web' || activeSubTab === 'domain' || activeSubTab === 'e-stores' || activeSubTab === 'layout' || activeSubTab === 'menu')) {
      setActiveSubTab('store-ops');
    } else if (isDeveloperProject && (activeSubTab === 'pos' || activeSubTab === 'e-stores' || activeSubTab === 'e-invoice' || activeSubTab === 'financing' || activeSubTab === 'layout' || activeSubTab === 'menu')) {
      setActiveSubTab('web');
    } else if (isCorporateWebsite && (activeSubTab === 'pos' || activeSubTab === 'e-stores' || activeSubTab === 'e-invoice' || activeSubTab === 'financing' || activeSubTab === 'layout' || activeSubTab === 'menu')) {
      setActiveSubTab('web');
    } else if (isPortfolio && (activeSubTab === 'pos' || activeSubTab === 'e-stores' || activeSubTab === 'e-invoice')) {
      setActiveSubTab('financing');
    } else if (isPortfolio && activeSubTab === 'web') {
      setActiveSubTab('store-ops');
    } else if (isCafeRestaurant && activeSubTab === 'e-stores') {
      setActiveSubTab('store-ops');
    } else if (!canManageTeam && activeSubTab === 'team') {
      setActiveSubTab('store-ops');
    }
  }, [isBranchStore, isPortfolio, isCafeRestaurant, isCorporateWebsite, isDeveloperProject, canManageTeam, activeSubTab]);

  const fetchLogs = async () => {
    setLoadingLogs(true);
    try {
      const res = await api.getAuditLogs(currentStoreId);
      // Filter for integration logs if possible, or just show all
      setLogs(res || []);
    } catch (error) {
      console.error("Logs fetch error:", error);
    } finally {
      setLoadingLogs(false);
    }
  };

  React.useEffect(() => {
    if (activeSubTab === 'logs') {
      fetchLogs();
    }
  }, [activeSubTab]);
  
  const addEmail = () => setEmails([...emails, '']);
  const removeEmail = (index: number) => setEmails(emails.filter((_, i) => i !== index));
  const updateEmail = (index: number, value: string) => {
    const newEmails = [...emails];
    newEmails[index] = value;
    setEmails(newEmails);
  };

  const addPhone = () => setPhones([...phones, '']);
  const removePhone = (index: number) => setPhones(phones.filter((_, i) => i !== index));
  const updatePhone = (index: number, value: string) => {
    const newPhones = [...phones];
    newPhones[index] = value;
    setPhones(newPhones);
  };

  React.useEffect(() => {
    onBrandingChange('emails', emails);
    onBrandingChange('phones', phones);
    // Sync singular fields for compatibility with Showcase footer
    if (emails.length > 0 && emails[0]) {
      onBrandingChange('email', emails[0]);
    }
    if (phones.length > 0 && phones[0]) {
      onBrandingChange('phone', phones[0]);
    }
  }, [emails, phones]);

  React.useEffect(() => {
    localStorage.setItem(`settingsSubTab_${currentStoreId || 'admin'}`, activeSubTab);
  }, [activeSubTab, currentStoreId]);

  React.useEffect(() => {
    if (branding.custom_domain) {
      fetchCfStatus();
    }
  }, [branding.custom_domain]);

  if (!branding) return null;

  const handleVerifyDomain = async () => {
    if (!branding.custom_domain) {
      alert(lang === 'tr' ? 'Lütfen bir domain girin' : 'Please enter a domain');
      return;
    }
    setVerifyingDomain(true);
    setVerificationResult(null);
    try {
      const res = await api.verifyDomain(branding.custom_domain);
      if (res.error) {
        throw new Error(res.error);
      }
      setVerificationResult(res);
      if (res.a && res.cname) {
        // Automatically save if verified
        onSaveBranding();
      }
    } catch (error: any) {
      alert(error.message || (lang === 'tr' ? 'Doğrulama sırasında bir hata oluştu' : 'An error occurred during verification'));
    } finally {
      setVerifyingDomain(false);
    }
  };

  const handleConnectCloudflare = async () => {
    if (!branding.custom_domain) {
      alert(lang === 'tr' ? 'Lütfen bir domain girin' : 'Please enter a domain');
      return;
    }
    setLoadingCf(true);
    try {
      const res = await api.addCustomDomain(branding.custom_domain, currentStoreId, {
        manualToken: manualCfToken || undefined,
        manualAccount: manualCfAccount || undefined,
        manualEmail: manualCfEmail || undefined
      });
      if (res.error) {
        if (res.error.toLowerCase().includes("configuration missing")) {
          if (currentUser?.role === "superadmin") {
            setShowManualCf(true);
            throw new Error(lang === 'tr' ? 'Cloudflare sistem anahtarları eksik. Lütfen aşağıdaki Süper Admin formundan API Token ve Account ID giriniz.' : 'Cloudflare system keys missing. Please enter API Token and Account ID below.');
          } else {
            throw new Error(lang === 'tr' ? 'Otomatik Cloudflare NS altyapısı sistem yöneticisi tarafından yapılandırılıyor. Lütfen aşağıdaki Hızlı DNS (A Kaydı) yöntemini kullanarak alan adınızı hemen bağlayın.' : 'Automated Cloudflare setup is being initialized by admin. Please use the Fast DNS (A-Record) method below.');
          }
        }
        throw new Error(res.error);
      }
      alert(lang === 'tr' ? 'Domain Cloudflare sistemine eklendi. Lütfen doğrulama kayıtlarını bekleyin.' : 'Domain added to Cloudflare. Please wait for verification records.');
      if (manualCfToken && manualCfAccount) {
        setCfConfigured(true);
      }
      setManualCfToken("");
      setManualCfAccount("");
      setManualCfEmail("");
      fetchCfStatus();
    } catch (error: any) {
      alert(error.message || (lang === 'tr' ? 'Hata oluştu' : 'Error occurred'));
    } finally {
      setLoadingCf(false);
    }
  };

  const handleManualSave = async () => {
    if (!branding.custom_domain) {
      alert(lang === 'tr' ? 'Lütfen bir domain girin' : 'Please enter a domain');
      return;
    }
    setLoadingCf(true);
    try {
      const res = await api.saveCustomDomainManual(branding.custom_domain, currentStoreId);
      if (res.error) throw new Error(res.error);
      alert(lang === 'tr' ? 'Domain başarıyla kaydedildi. Şimdi DNS kayıtlarınızı (A Kaydı) yönlendirebilirsiniz.' : 'Domain saved successfully. You can now point your DNS records (A Record).');
      fetchCfStatus();
    } catch (error: any) {
      alert(error.message || (lang === 'tr' ? 'Hata oluştu' : 'Error occurred'));
    } finally {
      setLoadingCf(false);
    }
  };

  const fetchCfStatus = async () => {
    try {
      const res = await api.getCustomDomainStatus(currentStoreId);
      if (res.domain) {
        setCfStatus({ status: res.status, domain: res.domain });
        if (res.status === 'manual') {
          setCfNameServers([]);
        } else {
          setCfNameServers(res.name_servers || []);
        }
      } else {
        setCfStatus(null);
        setCfNameServers([]);
      }
      // Set configured state from backend flag
      setCfConfigured(!!res.isConfigured);
    } catch (error) {
      console.error("CF Status fetch error:", error);
    }
  };

  React.useEffect(() => {
    const checkConfig = async () => {
      try {
        const res = await api.getCustomDomainStatus(currentStoreId);
        setCfConfigured(!!res.isConfigured);
      } catch (e) {
        console.error("Config check error:", e);
      }
    };
    checkConfig();
  }, [currentStoreId]);

  React.useEffect(() => {
    if (activeSubTab === 'web' && branding.custom_domain) {
      fetchCfStatus();
      const interval = setInterval(fetchCfStatus, 60000); // Poll every 60s
      return () => clearInterval(interval);
    }
  }, [activeSubTab, branding.custom_domain]);

  return (
    <div className="space-y-4 max-w-6xl mx-auto pb-16">
        {isBranchStore && (
          <div className="bg-indigo-50/90 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/70 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Building2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <p className="text-xs font-semibold text-indigo-950 dark:text-indigo-200">
                {lang === 'tr'
                  ? `Bu mağaza "${branding?.parent_store_name || 'Merkez Mağaza'}" bünyesinde bir şubedir. Kurumsal web sitesi teması, domain, vergi/ticari kimlik ve e-pazaryeri ayarları Merkez Şube üzerinden yönetilir.`
                  : `This store is a branch under "${branding?.parent_store_name || 'HQ Store'}". Website theme, domain, legal identity, and marketplace integrations are centrally managed by HQ.`}
              </p>
            </div>
            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-indigo-600 text-white shrink-0">
              {lang === 'tr' ? 'Şube Paneli' : 'Branch Panel'}
            </span>
          </div>
        )}
        {/* Minimalist Compact Sub-tab Navigation (Single-Line Bar) */}
        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-1 rounded-xl border border-slate-200/80 dark:border-slate-800/80 shadow-2xs flex flex-nowrap items-center overflow-x-auto whitespace-nowrap no-scrollbar gap-1 transition-all">
          <button 
            onClick={() => setActiveSubTab('integrations')}
            className={`flex-shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-bold tracking-tight transition-all flex items-center justify-center gap-1.5 cursor-pointer ${activeSubTab === 'integrations' ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'}`}
          >
            <Database className="h-3.5 w-3.5" />
            <span>Yedek</span>
          </button>
          {!isPortfolio && !isBranchStore && (
            <button 
              onClick={() => setActiveSubTab('web')}
              className={`flex-shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-bold tracking-tight transition-all flex items-center justify-center gap-1.5 cursor-pointer ${activeSubTab === 'web' ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'}`}
            >
              <Palette className="h-3.5 w-3.5" />
              <span>{isDeveloperProject ? 'Web Mimari Stüdyo' : 'Web'}</span>
            </button>
          )}
          <button 
            onClick={() => setActiveSubTab('store-ops')}
            className={`flex-shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-bold tracking-tight transition-all flex items-center justify-center gap-1.5 cursor-pointer ${activeSubTab === 'store-ops' ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'}`}
          >
            <Wrench className="h-3.5 w-3.5" />
            <span>{isBranchStore ? 'Şube' : isDeveloperProject ? 'Firma & İletişim' : 'Mağaza'}</span>
          </button>
          {!isPortfolio && !isCorporateWebsite && !isDeveloperProject && (
            <button 
              onClick={() => setActiveSubTab('pos')}
              className={`flex-shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-bold tracking-tight transition-all flex items-center justify-center gap-1.5 cursor-pointer ${activeSubTab === 'pos' ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'}`}
            >
              <CreditCard className="h-3.5 w-3.5" />
              <span>POS</span>
            </button>
          )}
          {!isPortfolio && !isCafeRestaurant && !isCorporateWebsite && !isDeveloperProject && !isBranchStore && (
            <button 
              onClick={() => setActiveSubTab('e-stores')}
              className={`flex-shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-bold tracking-tight transition-all flex items-center justify-center gap-1.5 cursor-pointer ${activeSubTab === 'e-stores' ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'}`}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>e-Mağaza</span>
            </button>
          )}
          {isPortfolio && !isBranchStore && (
            <button 
              onClick={() => setActiveSubTab('financing')}
              className={`flex-shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-bold tracking-tight transition-all flex items-center justify-center gap-1.5 cursor-pointer ${activeSubTab === 'financing' ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'}`}
            >
              <CreditCard className="h-3.5 w-3.5" />
              <span>Finans</span>
            </button>
          )}
          {!isBranchStore && (
            <button 
              onClick={() => setActiveSubTab('domain')}
              className={`flex-shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-bold tracking-tight transition-all flex items-center justify-center gap-1.5 cursor-pointer ${activeSubTab === 'domain' ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'}`}
            >
              <Globe className="h-3.5 w-3.5" />
              <span>Domain</span>
            </button>
          )}
          {!isPortfolio && !isCorporateWebsite && !isDeveloperProject && (
            <button 
              onClick={() => setActiveSubTab('e-invoice')}
              className={`flex-shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-bold tracking-tight transition-all flex items-center justify-center gap-1.5 cursor-pointer ${activeSubTab === 'e-invoice' ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'}`}
            >
              <Building2 className="h-3.5 w-3.5" />
              <span>E-Fatura</span>
            </button>
          )}
          {canManageTeam && (
            <button 
              onClick={() => setActiveSubTab('team')}
              className={`flex-shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-bold tracking-tight transition-all flex items-center justify-center gap-1.5 cursor-pointer ${activeSubTab === 'team' ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'}`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Ekip</span>
            </button>
          )}
          <button 
            onClick={() => setActiveSubTab('logs')}
            className={`flex-shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-bold tracking-tight transition-all flex items-center justify-center gap-1.5 cursor-pointer ${activeSubTab === 'logs' ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'}`}
          >
            <History className="h-3.5 w-3.5" />
            <span>Loglar</span>
          </button>
        </div>

      {activeSubTab === 'team' && canManageTeam && (
        <TeamAccessManagement 
          users={users} 
          currentUser={currentUser} 
          storeId={currentStoreId} 
          branding={branding}
          sectorCatalog={sectorCatalog}
          lang={lang} 
          onRefreshUsers={onRefresh} 
        />
      )}

      {activeSubTab === 'integrations' && (
        <SettingsIntegrationsTab lang={lang} />
      )}

      {activeSubTab === 'logs' && (
        <SettingsLogsTab currentStoreId={String(currentStoreId || '')} lang={lang} />
      )}

      {activeSubTab === 'financing' && (
        <SettingsFinancingTab 
          branding={branding} 
          onBrandingChange={onBrandingChange} 
          onSaveBranding={onSaveBranding} 
        />
      )}

      {activeSubTab === 'store-ops' && (
        <SettingsStoreOpsTab 
          branding={branding} 
          onBrandingChange={onBrandingChange} 
          onSaveBranding={onSaveBranding} 
          isPortfolio={isPortfolio} 
          isDeveloperProject={isDeveloperProject}
          lang={lang} 
          translations={t} 
          bulkPriceForm={bulkPriceForm} 
          setBulkPriceForm={setBulkPriceForm} 
          handleBulkPriceSubmit={handleBulkPriceSubmit} 
          products={products}
          savingBranding={savingBranding}
          currentStoreId={currentStoreId}
          storeCode={branding?.store_code}
        />
      )}

      {activeSubTab === 'e-invoice' && !isPortfolio && !isCorporateWebsite && !isDeveloperProject && (
        <SettingsEInvoiceTab 
          branding={branding} 
          onBrandingChange={onBrandingChange} 
          lang={lang} 
          onSaveBranding={onSaveBranding}
          savingBranding={savingBranding}
        />
      )}

      {activeSubTab === 'pos' && !isCorporateWebsite && !isDeveloperProject && (
        <SettingsPosTab 
          branding={branding} 
          onBrandingChange={onBrandingChange} 
          lang={lang}
          currentStoreId={currentStoreId}
          products={products}
        />
      )}

      {activeSubTab === 'menu' && !isCorporateWebsite && !isDeveloperProject && (
        <SettingsMenuTab 
          branding={branding} 
          onBrandingChange={onBrandingChange} 
          lang={lang} 
        />
      )}

      {activeSubTab === 'e-stores' && !isPortfolio && !isCafeRestaurant && !isCorporateWebsite && !isDeveloperProject && (
        <SettingsEStoresTab
          branding={branding}
          onBrandingChange={onBrandingChange}
          lang={lang}
          currentStoreId={currentStoreId}
          products={products}
          onRefresh={onRefresh}
          currentUser={currentUser}
        />
      )}

      {activeSubTab === 'domain' && (
        <SettingsDomainTab
          branding={branding}
          onBrandingChange={onBrandingChange}
          lang={lang}
          currentUser={currentUser}
          currentStoreId={currentStoreId}
          onSaveBranding={onSaveBranding}
          cfStatus={cfStatus}
          setCfStatus={setCfStatus}
          cfNameServers={cfNameServers}
          setCfNameServers={setCfNameServers}
          cfConfigured={cfConfigured}
          setCfConfigured={setCfConfigured}
          showManualCf={showManualCf}
          setShowManualCf={setShowManualCf}
          manualCfToken={manualCfToken}
          setManualCfToken={setManualCfToken}
          manualCfAccount={manualCfAccount}
          setManualCfAccount={setManualCfAccount}
          manualCfEmail={manualCfEmail}
          setManualCfEmail={setManualCfEmail}
          loadingCf={loadingCf}
          setLoadingCf={setLoadingCf}
          handleConnectCloudflare={handleConnectCloudflare}
          handleManualSave={handleManualSave}
          fetchCfStatus={fetchCfStatus}
        />
      )}

      {activeSubTab === 'web' && isDeveloperProject && (
        <SettingsDeveloperWebTab
          branding={branding}
          setBranding={
            setBranding ||
            ((updater: any) => {
              const next = typeof updater === 'function' ? updater(branding) : updater;
              if (next && typeof next === 'object') {
                Object.keys(next).forEach((k) => {
                  if (next[k] !== branding?.[k]) {
                    onBrandingChange(k, next[k]);
                  }
                });
              }
            })
          }
          currentStoreId={currentStoreId ?? null}
          onSaveBranding={onSaveBranding}
          savingBranding={savingBranding}
          onLogoUpload={onLogoUpload}
          onFaviconUpload={onFaviconUpload}
        />
      )}

      {activeSubTab === 'web' && !isPortfolio && !isDeveloperProject && (
        <SettingsWebTab
          branding={branding}
          onBrandingChange={onBrandingChange}
          lang={lang}
          isPortfolio={isPortfolio}
          currentUser={currentUser}
          emails={emails}
          phones={phones}
          updateEmail={updateEmail}
          removeEmail={removeEmail}
          addEmail={addEmail}
          updatePhone={updatePhone}
          removePhone={removePhone}
          addPhone={addPhone}
          onLogoUpload={onLogoUpload}
          onFaviconUpload={onFaviconUpload}
          onBannerUpload={onBannerUpload}
          users={users}
          onAddUser={onAddUser}
          onDeleteUser={onDeleteUser}
          onSaveBranding={onSaveBranding}
          savingBranding={savingBranding}
        />
      )}


      {/* Unified Apple/Mercedes Minimalist Floating Sticky Save Bar */}
      {!isViewer && (
        <div className="fixed bottom-4 right-4 md:bottom-6 md:right-8 z-40 pointer-events-none">
          <div className="pointer-events-auto">
            <button 
              onClick={onSaveBranding}
              disabled={savingBranding}
              className={`flex items-center gap-3 px-5 py-3 text-white dark:text-slate-900 rounded-2xl md:rounded-full font-bold text-xs tracking-wider transition-all duration-300 shadow-2xl hover:scale-105 active:scale-95 border border-white/20 dark:border-slate-800/20 backdrop-blur-2xl ${savingBranding ? 'bg-slate-500/90 cursor-not-allowed' : 'bg-slate-900/95 dark:bg-white/95 hover:bg-slate-800 dark:hover:bg-slate-100 shadow-slate-900/25'}`}
            >
              <div className="p-1.5 bg-white/10 dark:bg-slate-900/10 rounded-full">
                {savingBranding ? (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
              </div>
              <span className="uppercase">
                {savingBranding 
                  ? (lang === 'tr' ? 'Kaydediliyor...' : 'Saving...') 
                  : (translations[lang]?.dashboard?.saveSettings || 'AYARLARI KAYDET')}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SettingsTab;
