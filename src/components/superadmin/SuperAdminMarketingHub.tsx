import React, { useState, useMemo, useEffect } from 'react';
import {
  Send, Copy, Check, Download, Printer,
  Mail, Instagram, Plus, RefreshCw
} from 'lucide-react';
import type {
  MarketingSectorKey,
  MarketingToneKey,
  MarketingChannelKey,
  SectorCustomizationStep,
  SectorValuePillar,
  SectorMarketingConfig,
  SavedProspectCampaign,
  SuperAdminMarketingHubProps
} from './marketing/marketingTypes';
import {
  MARKETING_CAMPAIGNS_STORAGE_KEY,
  SECTOR_CONFIGS
} from './marketing/marketingSectorConfigs';
import { generateMarketingCopy } from './marketing/marketingCopyGenerator';
import {
  downloadMarketingBrochurePng,
  printMarketingA4Brochure
} from './marketing/marketingBrochureExport';
import { MarketingProspectConfigColumn } from './marketing/MarketingProspectConfigColumn';
import { MarketingBrochurePreviewCard } from './marketing/MarketingBrochurePreviewCard';
import { MarketingSavedCampaignsTable } from './marketing/MarketingSavedCampaignsTable';

export type {
  MarketingSectorKey,
  MarketingToneKey,
  MarketingChannelKey,
  SectorCustomizationStep,
  SectorValuePillar,
  SectorMarketingConfig,
  SavedProspectCampaign
};

export const SuperAdminMarketingHub: React.FC<SuperAdminMarketingHubProps> = ({ stores = [] }) => {
  const [selectedSector, setSelectedSector] = useState<MarketingSectorKey>('shoplp');
  const [selectedTone, setSelectedTone] = useState<MarketingToneKey>('direct_hook');
  const [activeChannel, setActiveChannel] = useState<MarketingChannelKey>('whatsapp');

  // Prospect details
  const [businessName, setBusinessName] = useState<string>('Seçkin Grup Mağazaları');
  const [contactPerson, setContactPerson] = useState<string>('Firma Yetkilisi');
  const [branchCount, setBranchCount] = useState<number>(2);
  const [city, setCity] = useState<string>('Lefkoşa');
  const [phone, setPhone] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [instagramHandle, setInstagramHandle] = useState<string>('');
  const [currentSystemNote, setCurrentSystemNote] = useState<string>('Geleneksel Masaüstü Paket Yazılım');

  // Demo Links & Credentials
  const sectorConfig = SECTOR_CONFIGS[selectedSector];
  const baseOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://lookprice.net';

  const [customWebDemoUrl, setCustomWebDemoUrl] = useState<string>(`${baseOrigin}/@${SECTOR_CONFIGS.shoplp.webLpDemoSlug}`);
  const [customSectorDemoUrl, setCustomSectorDemoUrl] = useState<string>(`${baseOrigin}/@${SECTOR_CONFIGS.shoplp.demoSlug}`);
  const [demoLoginEmail, setDemoLoginEmail] = useState<string>(SECTOR_CONFIGS.shoplp.defaultLoginEmail);
  const [demoLoginPass, setDemoLoginPass] = useState<string>(SECTOR_CONFIGS.shoplp.defaultLoginPass);
  const [includeCredentials, setIncludeCredentials] = useState<boolean>(true);
  const [senderName, setSenderName] = useState<string>('LookPrice Kurumsal Çözüm Ekibi');
  const [senderPhone, setSenderPhone] = useState<string>('+90 (548) 800 00 00');

  // Editable Copy Override
  const [isCustomCopyEdited, setIsCustomCopyEdited] = useState<boolean>(false);
  const [customCopyText, setCustomCopyText] = useState<string>('');
  const [customEmailSubject, setCustomEmailSubject] = useState<string>('');
  const [copiedType, setCopiedType] = useState<string | null>(null);
  const [isGeneratingPng, setIsGeneratingPng] = useState<boolean>(false);

  // Saved Prospect Campaigns
  const [savedCampaigns, setSavedCampaigns] = useState<SavedProspectCampaign[]>(() => {
    try {
      const raw = localStorage.getItem(MARKETING_CAMPAIGNS_STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(MARKETING_CAMPAIGNS_STORAGE_KEY, JSON.stringify(savedCampaigns));
    } catch {
      // ignore
    }
  }, [savedCampaigns]);

  const handleSelectSector = (sec: MarketingSectorKey) => {
    setSelectedSector(sec);
    const cfg = SECTOR_CONFIGS[sec];
    setCustomWebDemoUrl(`${baseOrigin}/@${cfg.webLpDemoSlug}`);
    setCustomSectorDemoUrl(`${baseOrigin}/@${cfg.demoSlug}`);
    setDemoLoginEmail(cfg.defaultLoginEmail);
    setDemoLoginPass(cfg.defaultLoginPass);
    setIsCustomCopyEdited(false);
  };

  const handleSelectExistingStoreAsDemo = (storeSlug: string) => {
    if (!storeSlug) return;
    setCustomSectorDemoUrl(`${baseOrigin}/@${storeSlug}`);
    setIsCustomCopyEdited(false);
  };

  const generatedCopy = useMemo(
    () =>
      generateMarketingCopy({
        selectedSector,
        selectedTone,
        activeChannel,
        businessName,
        contactPerson,
        branchCount,
        city,
        customWebDemoUrl,
        customSectorDemoUrl,
        demoLoginEmail,
        demoLoginPass,
        includeCredentials,
        senderName,
        senderPhone,
        baseOrigin
      }),
    [
      selectedSector,
      selectedTone,
      activeChannel,
      businessName,
      contactPerson,
      branchCount,
      city,
      customWebDemoUrl,
      customSectorDemoUrl,
      demoLoginEmail,
      demoLoginPass,
      includeCredentials,
      senderName,
      senderPhone,
      baseOrigin
    ]
  );

  const effectiveCopyText = isCustomCopyEdited ? customCopyText : generatedCopy.body;
  const effectiveEmailSubject = isCustomCopyEdited ? customEmailSubject : generatedCopy.subject;

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(label);
      setTimeout(() => setCopiedType(null), 2500);
    } catch {
      // ignore
    }
  };

  const handleSendWhatsApp = () => {
    const cleanPhone = phone.replace(/[^\d+]/g, '').replace(/^\+/, '');
    const encoded = encodeURIComponent(effectiveCopyText);
    const targetUrl = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;
    window.open(targetUrl, '_blank', 'noopener,noreferrer');
  };

  const handleSendEmail = () => {
    const subjectEnc = encodeURIComponent(effectiveEmailSubject);
    const bodyEnc = encodeURIComponent(effectiveCopyText);
    const mailto = `mailto:${email.trim()}?subject=${subjectEnc}&body=${bodyEnc}`;
    window.location.href = mailto;
  };

  const handleOpenInstagram = async () => {
    await handleCopyText(effectiveCopyText, 'instagram_dm');
    const cleanHandle = instagramHandle.replace(/^@/, '').trim();
    const targetUrl = cleanHandle
      ? `https://www.instagram.com/${cleanHandle}/`
      : 'https://www.instagram.com/';
    window.open(targetUrl, '_blank', 'noopener,noreferrer');
  };

  const handleSaveProspect = (status: SavedProspectCampaign['status'] = 'draft') => {
    const newEntry: SavedProspectCampaign = {
      id: `camp_${Date.now()}`,
      businessName: businessName.trim() || 'İsimsiz Firma',
      contactPerson: contactPerson.trim(),
      branchCount,
      city: city.trim(),
      sector: selectedSector,
      phone: phone.trim(),
      email: email.trim(),
      instagramHandle: instagramHandle.trim(),
      currentSystemNote: currentSystemNote.trim(),
      customWebDemoUrl,
      customSectorDemoUrl,
      demoLoginEmail,
      demoLoginPass,
      includeCredentials,
      status,
      createdAt: new Date().toISOString()
    };
    setSavedCampaigns((prev) => [newEntry, ...prev]);
  };

  const handleLoadProspect = (item: SavedProspectCampaign) => {
    setSelectedSector(item.sector);
    setBusinessName(item.businessName);
    setContactPerson(item.contactPerson);
    setBranchCount(item.branchCount);
    setCity(item.city);
    setPhone(item.phone);
    setEmail(item.email);
    setInstagramHandle(item.instagramHandle);
    setCurrentSystemNote(item.currentSystemNote);
    setCustomWebDemoUrl(item.customWebDemoUrl);
    setCustomSectorDemoUrl(item.customSectorDemoUrl);
    setDemoLoginEmail(item.demoLoginEmail);
    setDemoLoginPass(item.demoLoginPass);
    setIncludeCredentials(item.includeCredentials);
    setIsCustomCopyEdited(false);
  };

  const handleDeleteProspect = (id: string) => {
    setSavedCampaigns((prev) => prev.filter((item) => item.id !== id));
  };

  const handleUpdateProspectStatus = (id: string, status: SavedProspectCampaign['status']) => {
    setSavedCampaigns((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status } : item))
    );
  };

  const brochureParams = {
    selectedSector,
    businessName,
    customWebDemoUrl,
    customSectorDemoUrl,
    baseOrigin,
    includeCredentials,
    demoLoginEmail,
    demoLoginPass,
    senderName,
    senderPhone
  };

  const handleDownloadBrochurePng = async () => {
    setIsGeneratingPng(true);
    try {
      await downloadMarketingBrochurePng(brochureParams);
    } finally {
      setIsGeneratingPng(false);
    }
  };

  const handlePrintA4Brochure = () => {
    printMarketingA4Brochure(brochureParams);
  };

  return (
    <div className="space-y-4">
      {/* Top Corporate Bar — Aligned with lookprice.net dark slate & blue theme */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-white shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-400">
              <span>LOOKPRICE.NET KURUMSAL BÜYÜME & PAZARLAMA MERKEZİ</span>
            </div>
            <h2 className="text-lg font-bold text-white tracking-tight mt-0.5">
              &ldquo;Kurumsal Web Siteniz Hazır&rdquo; Kişiselleştirme & Sektörel Bulut Tanıtım Stüdyosu
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Potansiyel müşterilerinize önce hazır kurumsal web sitelerini nasıl kişiselleştirebileceklerini gösterin, ardından çok şubeli LookPrice bulut ekosisteminin büyük resmini sunun.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadBrochurePng}
              disabled={isGeneratingPng}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isGeneratingPng ? 'Broşür Hazırlanıyor...' : 'Kurumsal Broşür İndir (PNG)'}</span>
            </button>
            <button
              type="button"
              onClick={handlePrintA4Brochure}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-sky-400" />
              <span>A4 Katalog / PDF Yazdır</span>
            </button>
            <button
              type="button"
              onClick={() => handleSaveProspect('draft')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-400" />
              <span>Aday Listesine Kaydet</span>
            </button>
          </div>
        </div>

        {/* Sector Selector Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 mt-4 pt-3 border-t border-slate-800">
          {(Object.keys(SECTOR_CONFIGS) as MarketingSectorKey[]).map((secKey) => {
            const cfg = SECTOR_CONFIGS[secKey];
            const isSelected = selectedSector === secKey;
            return (
              <button
                key={secKey}
                type="button"
                onClick={() => handleSelectSector(secKey)}
                className={`text-left px-3 py-2 rounded-lg border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-blue-600/20 border-blue-500 text-white shadow-sm'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                    {secKey.toUpperCase()}
                  </span>
                  {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />}
                </div>
                <div className="text-xs font-semibold text-white truncate mt-0.5">{cfg.shortLabel}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 12-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Column (4 cols): Target Prospect & Link Configuration */}
        <MarketingProspectConfigColumn
          sectorConfig={sectorConfig}
          stores={stores}
          businessName={businessName}
          contactPerson={contactPerson}
          branchCount={branchCount}
          city={city}
          phone={phone}
          instagramHandle={instagramHandle}
          email={email}
          customWebDemoUrl={customWebDemoUrl}
          customSectorDemoUrl={customSectorDemoUrl}
          includeCredentials={includeCredentials}
          demoLoginEmail={demoLoginEmail}
          demoLoginPass={demoLoginPass}
          senderName={senderName}
          senderPhone={senderPhone}
          selectedTone={selectedTone}
          onChangeBusinessName={(val) => {
            setBusinessName(val);
            setIsCustomCopyEdited(false);
          }}
          onChangeContactPerson={(val) => {
            setContactPerson(val);
            setIsCustomCopyEdited(false);
          }}
          onChangeBranchCount={(val) => {
            setBranchCount(val);
            setIsCustomCopyEdited(false);
          }}
          onChangeCity={(val) => {
            setCity(val);
            setIsCustomCopyEdited(false);
          }}
          onChangePhone={setPhone}
          onChangeInstagramHandle={setInstagramHandle}
          onChangeEmail={setEmail}
          onChangeCustomWebDemoUrl={(val) => {
            setCustomWebDemoUrl(val);
            setIsCustomCopyEdited(false);
          }}
          onChangeCustomSectorDemoUrl={(val) => {
            setCustomSectorDemoUrl(val);
            setIsCustomCopyEdited(false);
          }}
          onSelectExistingStoreAsDemo={handleSelectExistingStoreAsDemo}
          onChangeIncludeCredentials={(val) => {
            setIncludeCredentials(val);
            setIsCustomCopyEdited(false);
          }}
          onChangeDemoLoginEmail={(val) => {
            setDemoLoginEmail(val);
            setIsCustomCopyEdited(false);
          }}
          onChangeDemoLoginPass={(val) => {
            setDemoLoginPass(val);
            setIsCustomCopyEdited(false);
          }}
          onChangeSenderName={(val) => {
            setSenderName(val);
            setIsCustomCopyEdited(false);
          }}
          onChangeSenderPhone={(val) => {
            setSenderPhone(val);
            setIsCustomCopyEdited(false);
          }}
          onSelectTone={(tone) => {
            setSelectedTone(tone);
            setIsCustomCopyEdited(false);
          }}
        />

        {/* Center Column (4 cols): Ready-to-Send Copy Editor & Channel Dispatch */}
        <div className="lg:col-span-4 flex flex-col space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex-1 flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                  Kurumsal Tanıtım Metni (Sıfır Emoji / Düzenlenebilir)
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  1. Web Siteniz Hazır &rarr; 2. Nasıl Kişiselleştirilir? &rarr; 3. Büyük Resim
                </p>
              </div>
              {isCustomCopyEdited && (
                <button
                  type="button"
                  onClick={() => setIsCustomCopyEdited(false)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-sky-400 hover:underline cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Şablona Sıfırla</span>
                </button>
              )}
            </div>

            {/* Channel Tabs */}
            <div className="grid grid-cols-3 gap-1.5 my-3 bg-slate-100 dark:bg-slate-950 p-1 rounded-lg border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setActiveChannel('whatsapp');
                  setIsCustomCopyEdited(false);
                }}
                className={`py-1.5 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  activeChannel === 'whatsapp'
                    ? 'bg-slate-900 text-white dark:bg-blue-600'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                WhatsApp Mesajı
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveChannel('instagram');
                  setIsCustomCopyEdited(false);
                }}
                className={`py-1.5 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  activeChannel === 'instagram'
                    ? 'bg-slate-900 text-white dark:bg-blue-600'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Instagram DM
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveChannel('email');
                  setIsCustomCopyEdited(false);
                }}
                className={`py-1.5 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  activeChannel === 'email'
                    ? 'bg-slate-900 text-white dark:bg-blue-600'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Kurumsal E-Posta
              </button>
            </div>

            {activeChannel === 'email' && (
              <div className="mb-2.5">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  E-Posta Konu Başlığı
                </label>
                <input
                  type="text"
                  value={effectiveEmailSubject}
                  onChange={(e) => {
                    setCustomEmailSubject(e.target.value);
                    if (!isCustomCopyEdited) {
                      setCustomCopyText(generatedCopy.body);
                      setIsCustomCopyEdited(true);
                    }
                  }}
                  className="w-full px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                />
              </div>
            )}

            <div className="flex-1 flex flex-col">
              <textarea
                rows={18}
                value={effectiveCopyText}
                onChange={(e) => {
                  setCustomCopyText(e.target.value);
                  if (!isCustomCopyEdited) {
                    setCustomEmailSubject(generatedCopy.subject);
                    setIsCustomCopyEdited(true);
                  }
                }}
                className="w-full flex-1 p-3 text-xs leading-relaxed font-sans rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500 resize-y"
              />
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => handleCopyText(effectiveCopyText, 'main_copy')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                {copiedType === 'main_copy' ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Metin Kopyalandı</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-sky-400" />
                    <span>Tanıtım Metnini Kopyala</span>
                  </>
                )}
              </button>

              {activeChannel === 'whatsapp' && (
                <button
                  type="button"
                  onClick={handleSendWhatsApp}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>WhatsApp İle Gönder</span>
                </button>
              )}

              {activeChannel === 'instagram' && (
                <button
                  type="button"
                  onClick={handleOpenInstagram}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Instagram className="w-3.5 h-3.5" />
                  <span>Metni Kopyala & Instagram Aç</span>
                </button>
              )}

              {activeChannel === 'email' && (
                <button
                  type="button"
                  onClick={handleSendEmail}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>E-Posta İstemcisinde Aç</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right Column (4 cols): Live Executive Brochure Preview */}
        <MarketingBrochurePreviewCard
          sectorConfig={sectorConfig}
          businessName={businessName}
          customWebDemoUrl={customWebDemoUrl}
          customSectorDemoUrl={customSectorDemoUrl}
          includeCredentials={includeCredentials}
          baseOrigin={baseOrigin}
          demoLoginEmail={demoLoginEmail}
          demoLoginPass={demoLoginPass}
        />
      </div>

      {/* Saved Prospect Campaigns Table */}
      <MarketingSavedCampaignsTable
        campaigns={savedCampaigns}
        onLoad={handleLoadProspect}
        onDelete={handleDeleteProspect}
        onUpdateStatus={handleUpdateProspectStatus}
      />
    </div>
  );
};

export default SuperAdminMarketingHub;
