import React, { useState, useRef } from "react";
import { Building2, RefreshCw, ShieldCheck, Tag, Key, Save, CheckCircle2, FlaskConical, Truck, Upload, Eye, EyeOff, AlertTriangle, XCircle, Lock, BookOpen } from "lucide-react";
import { motion } from "motion/react";
import { api } from "../../../services/api";
import { MySoftSetupGuide } from "./MySoftSetupGuide";

interface SettingsEInvoiceTabProps {
  branding: any;
  onBrandingChange: (field: string, value: any) => void;
  lang: string;
  onSaveBranding?: () => void;
  savingBranding?: boolean;
}

export const SettingsEInvoiceTab = ({
  branding,
  onBrandingChange,
  lang,
  onSaveBranding,
  savingBranding
}: SettingsEInvoiceTabProps) => {
  const txt = (tr: string, en: string, el: string) => (lang === "tr" ? tr : lang === "el" ? el : en);
  const [testingEInvoice, setTestingEInvoice] = useState(false);
  const [testResult, setTestResult] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [showClientSecret, setShowClientSecret] = useState(false);
  const [csvImportMsg, setCsvImportMsg] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<'integrator' | 'gib' | 'prefixes' | 'guide'>('integrator');
  const csvFileInputRef = useRef<HTMLInputElement | null>(null);

  const handleTestEInvoice = async () => {
    setTestingEInvoice(true);
    setTestResult(null);
    try {
      const res = await api.testEInvoiceConnection(branding?.einvoice_settings);
      if (res.error) throw new Error(res.error);
      setTestResult({
        type: 'success',
        message: res.message || txt("Bağlantı başarılı!", "Connection successful!", "Επιτυχής σύνδεση!")
      });
    } catch (error: any) {
      setTestResult({
        type: 'error',
        message: error.message || txt("Bağlantı hatası!", "Connection error!", "Σφάλμα σύνδεσης!")
      });
    } finally {
      setTestingEInvoice(false);
    }
  };

  const handleMySoftCsvImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || '').replace(/^\uFEFF/, '').trim();
        const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
        if (lines.length === 0) throw new Error('Dosya boş.');

        // Find the data row (skip header row containing ClientId)
        const dataLine = lines.find(l => !/^["']?clientid["']?\s*[,;]/i.test(l)) || lines[lines.length - 1];
        const delimiter = dataLine.includes(';') && !dataLine.includes(',') ? ';' : ',';
        const sepIdx = dataLine.indexOf(delimiter);
        if (sepIdx === -1) {
          throw new Error('Geçersiz CSV biçimi. "ClientId,ClientSecret" sütunları bulunamadı.');
        }
        const parsedClientId = dataLine.slice(0, sepIdx).replace(/^["']|["']$/g, '').trim();
        const parsedClientSecret = dataLine.slice(sepIdx + 1).replace(/^["']|["']$/g, '').trim();

        if (!parsedClientId || !parsedClientSecret) {
          throw new Error('CSV dosyasında ClientId veya ClientSecret boş görünüyor.');
        }

        onBrandingChange('einvoice_settings', {
          ...branding.einvoice_settings,
          provider: branding.einvoice_settings?.provider === 'none' ? 'mysoft' : (branding.einvoice_settings?.provider || 'mysoft'),
          client_id: parsedClientId,
          client_secret: parsedClientSecret
        });
        setCsvImportMsg({
          type: 'success',
          message: txt(
            'MySoft Erişim Anahtarı (Client ID & Client Secret) CSV dosyasından aktarıldı. "Ayarları Kaydet" ile kaydedip test edebilirsiniz.',
            'MySoft Client ID & Client Secret imported from CSV. Click Save and Test Connection.',
            'Εισήχθησαν τα Client ID & Client Secret από CSV.'
          )
        });
        setTestResult(null);
      } catch (err: any) {
        setCsvImportMsg({
          type: 'error',
          message: err.message || txt('CSV dosyası okunamadı.', 'Failed to parse CSV.', 'Σφάλμα CSV.')
        });
      }
    };
    reader.readAsText(file);
  };

  const isActive = !!branding?.einvoice_settings?.is_active;
  const isEWaybillActive = !!branding?.einvoice_settings?.is_ewaybill_active;
  const hasClientCredentials = Boolean(
    branding?.einvoice_settings?.client_id?.trim() && branding?.einvoice_settings?.client_secret?.trim()
  );

  return (
    <motion.div 
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-7xl mx-auto space-y-4 pb-12"
    >
      {/* Top Header Card */}
      <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/60 rounded-xl text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-800">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <span>{txt('Resmi Belge & E-Fatura / E-İrsaliye', 'Official Docs & E-Invoice / E-Waybill', 'Επίσημα Έγγραφα & Ηλ. Τιμολόγιο')}</span>
              {isActive && (
                <span className="px-2 py-0.5 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold rounded-md border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  {txt('Sistem Aktif', 'System Active', 'Ενεργό')}
                </span>
              )}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {txt('GİB e-Fatura, e-Arşiv ve e-İrsaliye entegratör kimlik ve seri ayarları.', 'GIB e-Invoice, e-Archive & e-Waybill integrator credentials & prefixes.', 'Ρυθμίσεις e-Invoice & e-Archive.')}
            </p>
          </div>
        </div>

        {onSaveBranding && (
          <button
            type="button"
            onClick={onSaveBranding}
            disabled={savingBranding}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-50 ml-auto"
          >
            {savingBranding ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>{txt('Kaydediliyor...', 'Saving...', 'Aποθήκευση...')}</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                <span>{txt('Ayarları Kaydet', 'Save Settings', 'Αποθήκευση')}</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* System Toggle Toggles Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex items-center justify-between p-3.5 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div>
            <h4 className="font-bold text-slate-900 dark:text-slate-100 text-xs">{txt('E-Fatura Sistemi Aktif', 'E-Invoice System Active', 'Ενεργό Ηλ. Τιμολόγιο')}</h4>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">{txt('Resmi GİB faturalandırma modülünü etkinleştirir.', 'Enables official GIB invoicing module.', 'Ενεργοποιεί την επίσημη τιμολόγηση.')}</p>
          </div>
          <button
            type="button"
            className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors cursor-pointer shrink-0 ${isActive ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'}`}
            onClick={() => {
              const currentParams = branding?.einvoice_settings || { provider: 'none' };
              onBrandingChange('einvoice_settings', { ...currentParams, is_active: !currentParams.is_active });
            }}
          >
            <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${isActive ? 'translate-x-5' : 'translate-x-0.5'}`} />
          </button>
        </div>

        <div className="flex items-center justify-between p-3.5 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div>
            <h4 className="font-bold text-slate-900 dark:text-slate-100 text-xs">{txt('E-İrsaliye Sistemi Aktif', 'E-Waybill System Active', 'Ενεργό Ηλ. Δελτίο')}</h4>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">{txt('Sevk irsaliyesi resmi belgelendirme modülü.', 'Shipment waybill official document module.', 'Ενεργοποιεί το δελτίο αποστολής.')}</p>
          </div>
          <button
            type="button"
            className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors cursor-pointer shrink-0 ${isEWaybillActive ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'}`}
            onClick={() => {
              const currentParams = branding?.einvoice_settings || { provider: 'none' };
              onBrandingChange('einvoice_settings', { ...currentParams, is_ewaybill_active: !currentParams.is_ewaybill_active });
            }}
          >
            <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${isEWaybillActive ? 'translate-x-5' : 'translate-x-0.5'}`} />
          </button>
        </div>
      </div>

      {/* Main Form Area (If Active) */}
      {isActive && (
        <div className="space-y-3">
          {/* Sub-Nav Pill Bar */}
          <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-1.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setActiveSubTab('integrator')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  activeSubTab === 'integrator'
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60"
                }`}
              >
                <Key className="w-3.5 h-3.5" />
                <span>{txt('Entegratör', 'Integrator', 'Πάροχος')}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveSubTab('gib')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  activeSubTab === 'gib'
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60"
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{txt('GİB Kutusu', 'GIB Aliases', 'GIB Ταχυδρομείο')}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveSubTab('prefixes')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  activeSubTab === 'prefixes'
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60"
                }`}
              >
                <Tag className="w-3.5 h-3.5" />
                <span>{txt('Seriler', 'Series', 'Σειρές')}</span>
              </button>

              {branding?.einvoice_settings?.provider === 'mysoft' && (
                <button
                  type="button"
                  onClick={() => setActiveSubTab('guide')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    activeSubTab === 'guide'
                      ? "bg-indigo-600 text-white shadow-xs"
                      : "text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/50"
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{txt('Kurulum Rehberi', 'Setup Guide', 'Οδηγός Ρύθμισης')}</span>
                </button>
              )}
            </div>

            {branding?.einvoice_settings?.provider === 'mysoft' && (
              <button
                type="button"
                onClick={handleTestEInvoice}
                disabled={testingEInvoice}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold uppercase transition-all shadow-2xs cursor-pointer border shrink-0 ${
                  testingEInvoice
                    ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                    : 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100'
                }`}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${testingEInvoice ? 'animate-spin' : ''}`} />
                <span>{testingEInvoice ? txt('Test Ediliyor...', 'Testing...', 'Δοκιμή...') : txt('Bağlantıyı Test Et', 'Test Connection', 'Δοκιμή Σύνδεσης')}</span>
              </button>
            )}
          </div>

          {testResult && (
            <div
              className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 ${
                testResult.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
              }`}
            >
              <div className="flex items-center gap-2">
                {testResult.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <XCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
                )}
                <span>{testResult.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setTestResult(null)}
                className="text-[10px] font-bold opacity-70 hover:opacity-100 cursor-pointer shrink-0"
              >
                {txt('Kapat', 'Close', 'Κλείσιμο')}
              </button>
            </div>
          )}

          {/* SUB-TAB 1: INTEGRATOR & CREDENTIALS */}
          {activeSubTab === 'integrator' && (
            <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    {txt('Entegratör Servis Sağlayıcı', 'Integrator Provider', 'Πάροχος')}
                  </label>
                  <select
                    className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none"
                    value={branding.einvoice_settings?.provider || 'none'}
                    onChange={(e) => onBrandingChange('einvoice_settings', { ...branding.einvoice_settings, provider: e.target.value })}
                  >
                    <option value="none">{txt('Seçiniz (Devre Dışı)', 'Select (Disabled)', 'Επιλέξτε')}</option>
                    <option value="mysoft">MySoft Dijital Dönüşüm (GİB)</option>
                  </select>
                </div>

                <div className="space-y-1 md:col-span-2">
                  <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    MySoft E-Fatura Canlı API URL (Opsiyonel)
                  </label>
                  <input 
                    type="text" 
                    className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-900 dark:text-white outline-none"
                    placeholder="https://edocumentapi.mysoft.com.tr/api"
                    value={branding.einvoice_settings?.api_url || ''}
                    onChange={(e) => onBrandingChange('einvoice_settings', { ...branding.einvoice_settings, api_url: e.target.value })}
                  />
                </div>
              </div>

              {branding.einvoice_settings?.provider === 'mysoft' ? (
                <MySoftSetupGuide
                  einvoiceSettings={branding.einvoice_settings}
                  isEWaybillActive={isEWaybillActive}
                  lang={lang}
                  mode="compact"
                  testResult={testResult}
                  testingEInvoice={testingEInvoice}
                  onNavigateTab={setActiveSubTab}
                  onTestConnection={handleTestEInvoice}
                />
              ) : (
                <div className="px-3 py-2 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/25 border border-indigo-200/70 dark:border-indigo-800/60 text-[11px] font-medium text-indigo-900 dark:text-indigo-200 flex items-center gap-2">
                  <BookOpen className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span>
                    {txt(
                      'Adım adım API kurulum yol haritası ve dökümantasyonu görmek için yukarıdan "MySoft Dijital Dönüşüm (GİB)" sağlayıcısını seçin.',
                      'Select "MySoft Dijital Dönüşüm (GİB)" above to reveal the step-by-step API setup guide and checklist.',
                      'Επιλέξτε MySoft παραπάνω για να δείτε τον οδηγό ρύθμισης API.'
                    )}
                  </span>
                </div>
              )}

              {/* Isolated E-Waybill Sandbox / Test Mode Panel (Never touches live E-Invoice) */}
              {isEWaybillActive && branding.einvoice_settings?.provider === 'mysoft' && (
                <div className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/60 dark:bg-amber-950/20 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 rounded-lg bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300">
                        <Truck className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                          <span>{txt('Sadece E-İrsaliye Test Modu (Sandbox)', 'E-Waybill Only Test Mode (Sandbox)', 'Δοκιμαστική Λειτουργία Ηλ. Δελτίου')}</span>
                          <span className="px-1.5 py-0.5 text-[9px] font-black uppercase rounded bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            {txt('E-Fatura Canlı Sistemini Etkilemez', 'Live E-Invoice Untouched', 'Ασφαλές για E-Invoice')}
                          </span>
                        </h4>
                        <p className="text-[10px] text-slate-600 dark:text-slate-400">
                          {txt(
                            'Aktif edildiğinde E-Fatura/E-Arşiv işlemleriniz canlı sistemde normal çalışmaya devam eder; yalnızca E-İrsaliye gönderimleri test sunucusuna yönlendirilir.',
                            'When enabled, live E-Invoice/E-Archive remains untouched while only E-Waybill requests use the Sandbox endpoint.',
                            'Μόνο τα δελτία αποστολής στέλνονται στο περιβάλλον δοκιμών.'
                          )}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onBrandingChange('einvoice_settings', {
                          ...branding.einvoice_settings,
                          ewaybill_test_mode: !branding.einvoice_settings?.ewaybill_test_mode,
                          ewaybill_test_api_url: branding.einvoice_settings?.ewaybill_test_api_url || 'https://test-edocumentapi.mysoft.com.tr/api'
                        })
                      }
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase transition-all border cursor-pointer ${
                        branding.einvoice_settings?.ewaybill_test_mode
                          ? 'bg-amber-500 text-white border-amber-600 shadow-xs'
                          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <FlaskConical className="w-3.5 h-3.5" />
                      <span>
                        {branding.einvoice_settings?.ewaybill_test_mode
                          ? txt('E-İrsaliye Test Modu: AÇIK', 'E-Waybill Sandbox: ON', 'Sandbox: ΕΝΕΡΓΟ')
                          : txt('E-İrsaliye Test Modu: KAPALI (Canlı)', 'E-Waybill Sandbox: OFF (Live)', 'Sandbox: ΑΝΕΝΕΡΓΟ')}
                      </span>
                    </button>
                  </div>

                  {branding.einvoice_settings?.ewaybill_test_mode && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 pt-2 border-t border-amber-200/70 dark:border-amber-800/50">
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider">
                          E-İrsaliye Test API URL
                        </label>
                        <input
                          type="text"
                          className="w-full px-2.5 py-1 bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-lg text-[11px] font-mono text-slate-900 dark:text-white outline-none"
                          placeholder="https://test-edocumentapi.mysoft.com.tr/api"
                          value={branding.einvoice_settings?.ewaybill_test_api_url || 'https://test-edocumentapi.mysoft.com.tr/api'}
                          onChange={(e) => onBrandingChange('einvoice_settings', { ...branding.einvoice_settings, ewaybill_test_api_url: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider">
                          Test Client ID (OAuth 2.0)
                        </label>
                        <input
                          type="text"
                          name="mysoft_ewaybill_test_client_id"
                          autoComplete="off"
                          data-lpignore="true"
                          className="w-full px-2.5 py-1 bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-lg text-[11px] font-mono text-slate-900 dark:text-white outline-none"
                          placeholder={branding.einvoice_settings?.client_id || 'Opsiyonel Test Client ID'}
                          value={branding.einvoice_settings?.ewaybill_test_client_id || ''}
                          onChange={(e) => onBrandingChange('einvoice_settings', { ...branding.einvoice_settings, ewaybill_test_client_id: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider">
                          Test Client Secret (OAuth 2.0)
                        </label>
                        <input
                          type="password"
                          name="mysoft_ewaybill_test_client_secret"
                          autoComplete="new-password"
                          data-lpignore="true"
                          className="w-full px-2.5 py-1 bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-lg text-[11px] font-mono text-slate-900 dark:text-white outline-none"
                          placeholder="••••••••"
                          value={branding.einvoice_settings?.ewaybill_test_client_secret || ''}
                          onChange={(e) => onBrandingChange('einvoice_settings', { ...branding.einvoice_settings, ewaybill_test_client_secret: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider">
                          Test VKN/TCKN (Boşsa Canlı Kullanılır)
                        </label>
                        <input
                          type="text"
                          maxLength={11}
                          className="w-full px-2.5 py-1 bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-lg text-[11px] font-mono font-bold text-slate-900 dark:text-white outline-none"
                          placeholder={branding.einvoice_settings?.vkn || 'Opsiyonel Test VKN'}
                          value={branding.einvoice_settings?.ewaybill_test_vkn || ''}
                          onChange={(e) => onBrandingChange('einvoice_settings', { ...branding.einvoice_settings, ewaybill_test_vkn: e.target.value.replace(/[^0-9]/g, '') })}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider">
                          Eski Test Kullanıcı Adı (Opsiyonel)
                        </label>
                        <input
                          type="text"
                          name="mysoft_ewaybill_test_username"
                          autoComplete="off"
                          data-lpignore="true"
                          className="w-full px-2.5 py-1 bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-lg text-[11px] font-bold text-slate-900 dark:text-white outline-none"
                          placeholder={branding.einvoice_settings?.username || 'Opsiyonel Test Kullanıcısı'}
                          value={branding.einvoice_settings?.ewaybill_test_username || ''}
                          onChange={(e) => onBrandingChange('einvoice_settings', { ...branding.einvoice_settings, ewaybill_test_username: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider">
                          Eski Test Şifresi (Opsiyonel)
                        </label>
                        <input
                          type="password"
                          name="mysoft_ewaybill_test_password"
                          autoComplete="new-password"
                          data-lpignore="true"
                          className="w-full px-2.5 py-1 bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-lg text-[11px] font-bold text-slate-900 dark:text-white outline-none"
                          placeholder="••••••••"
                          value={branding.einvoice_settings?.ewaybill_test_password || ''}
                          onChange={(e) => onBrandingChange('einvoice_settings', { ...branding.einvoice_settings, ewaybill_test_password: e.target.value })}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {branding.einvoice_settings?.provider === 'mysoft' && (
                <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {/* MySoft OAuth 2.0 Client Credentials Card (Mandatory from Dec 1, 2026) */}
                  <div className={`p-3.5 rounded-xl border space-y-3 ${
                    hasClientCredentials
                      ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/70'
                      : 'bg-indigo-50/50 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-800/70'
                  }`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <div className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${
                          hasClientCredentials
                            ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300'
                            : 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300'
                        }`}>
                          <Lock className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-xs font-black text-slate-900 dark:text-white">
                              {txt('MySoft OAuth 2.0 Erişim Anahtarı (Client ID / Client Secret)', 'MySoft OAuth 2.0 Access Key (Client ID / Client Secret)', 'Κλειδί Πρόσβασης MySoft OAuth 2.0')}
                            </h4>
                            {hasClientCredentials ? (
                              <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-700 flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" />
                                {txt('Yeni OAuth 2.0 Aktif', 'OAuth 2.0 Ready', 'OAuth 2.0 Ενεργό')}
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700 flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3" />
                                {txt('1 Aralık 2026 Geçişi Zorunlu', 'Mandatory by Dec 1, 2026', 'Υποχρεωτικό έως 1 Δεκ 2026')}
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-600 dark:text-slate-400 mt-0.5">
                            {txt(
                              'MySoft Portal → Firma Bilgileri → Entegrasyon → Erişim Anahtarı menüsünden oluşturduğunuz CSV dosyasını tek tıkla yükleyebilir veya aşağıya yapıştırabilirsiniz.',
                              'Upload the CSV downloaded from MySoft Portal → Company Info → Integration → Access Key, or paste Client ID & Client Secret below.',
                              'Ανεβάστε το CSV από το MySoft Portal ή επικολλήστε τα Client ID & Client Secret.'
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0">
                        <input
                          ref={csvFileInputRef}
                          type="file"
                          accept=".csv,.txt,text/csv"
                          className="hidden"
                          onChange={handleMySoftCsvImport}
                        />
                        <button
                          type="button"
                          onClick={() => csvFileInputRef.current?.click()}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 rounded-xl text-[11px] font-bold transition-all shadow-2xs cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>{txt('MySoft CSV Yükle', 'Import MySoft CSV', 'Εισαγωγή CSV')}</span>
                        </button>
                      </div>
                    </div>

                    {csvImportMsg && (
                      <div className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold flex items-center justify-between gap-2 ${
                        csvImportMsg.type === 'success'
                          ? 'bg-emerald-100/80 dark:bg-emerald-900/40 text-emerald-900 dark:text-emerald-200'
                          : 'bg-rose-100/80 dark:bg-rose-900/40 text-rose-900 dark:text-rose-200'
                      }`}>
                        <span>{csvImportMsg.message}</span>
                        <button type="button" onClick={() => setCsvImportMsg(null)} className="text-[10px] underline cursor-pointer">
                          {txt('Tamam', 'OK', 'OK')}
                        </button>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                          Client ID (Erişim Anahtarı) *
                        </label>
                        <input
                          type="text"
                          name="mysoft_oauth_client_id"
                          autoComplete="off"
                          data-lpignore="true"
                          className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-mono font-semibold text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                          placeholder="Örn: 612ca22e-6426-4940-a905-d24d8278308c"
                          value={branding.einvoice_settings?.client_id || ''}
                          onChange={(e) => onBrandingChange('einvoice_settings', { ...branding.einvoice_settings, client_id: e.target.value })}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                          Client Secret (Gizli Anahtar) *
                        </label>
                        <div className="relative">
                          <input
                            type={showClientSecret ? "text" : "password"}
                            name="mysoft_oauth_client_secret"
                            autoComplete="new-password"
                            data-lpignore="true"
                            className="w-full pl-3 pr-9 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-mono font-semibold text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                            placeholder="MySoft Client Secret"
                            value={branding.einvoice_settings?.client_secret || ''}
                            onChange={(e) => onBrandingChange('einvoice_settings', { ...branding.einvoice_settings, client_secret: e.target.value })}
                          />
                          <button
                            type="button"
                            onClick={() => setShowClientSecret((s) => !s)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                            title={showClientSecret ? txt('Gizle', 'Hide', 'Απόκρυψη') : txt('Göster', 'Show', 'Εμφάνιση')}
                          >
                            {showClientSecret ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Firm & Technical Fields + Legacy Credentials Fallback */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        Resmi VKN / TCKN *
                      </label>
                      <input 
                        type="text" 
                        maxLength={11}
                        className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-indigo-300 dark:border-indigo-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none"
                        placeholder="10 veya 11 Hane"
                        value={branding.einvoice_settings?.vkn || ''}
                        onChange={(e) => onBrandingChange('einvoice_settings', { ...branding.einvoice_settings, vkn: e.target.value.replace(/[^0-9]/g, '') })}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        Vergi Dairesi
                      </label>
                      <input 
                        type="text" 
                        className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none"
                        placeholder="Örn: Kadıköy V.D."
                        value={branding.einvoice_settings?.tax_office || ''}
                        onChange={(e) => onBrandingChange('einvoice_settings', { ...branding.einvoice_settings, tax_office: e.target.value })}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        Tenant ID (User ID)
                      </label>
                      <input 
                        type="text" 
                        className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-900 dark:text-white outline-none"
                        placeholder="Örn: 210"
                        value={branding.einvoice_settings?.tenant_id || ''}
                        onChange={(e) => onBrandingChange('einvoice_settings', { ...branding.einvoice_settings, tenant_id: e.target.value })}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        Connector GUID
                      </label>
                      <input 
                        type="text" 
                        className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-900 dark:text-white outline-none"
                        placeholder="GUID Numarası"
                        value={branding.einvoice_settings?.connector_guid || ''}
                        onChange={(e) => onBrandingChange('einvoice_settings', { ...branding.einvoice_settings, connector_guid: e.target.value })}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        E-Arşiv UUID (GİB)
                      </label>
                      <input 
                        type="text" 
                        className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-900 dark:text-white outline-none"
                        placeholder="UUID Numarası"
                        value={branding.einvoice_settings?.earchive_uuid || ''}
                        onChange={(e) => onBrandingChange('einvoice_settings', { ...branding.einvoice_settings, earchive_uuid: e.target.value })}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        Statik Token / API Key
                      </label>
                      <input 
                        type="password" 
                        name="mysoft_static_api_token"
                        autoComplete="new-password"
                        data-lpignore="true"
                        className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-900 dark:text-white outline-none"
                        placeholder="Statik Token (Opsiyonel)"
                        value={branding.einvoice_settings?.api_token || ''}
                        onChange={(e) => onBrandingChange('einvoice_settings', { ...branding.einvoice_settings, api_token: e.target.value })}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                        {txt('Eski Kullanıcı Adı (Yedek)', 'Legacy Username', 'Παλιό Όνομα Χρήστη')}
                      </label>
                      <input 
                        type="text" 
                        name="mysoft_legacy_username"
                        autoComplete="off"
                        data-lpignore="true"
                        className="w-full px-3 py-1.5 bg-slate-50/70 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 outline-none"
                        placeholder="Eski Portal Kullanıcısı"
                        value={branding.einvoice_settings?.username || ''}
                        onChange={(e) => onBrandingChange('einvoice_settings', { ...branding.einvoice_settings, username: e.target.value })}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                        {txt('Eski Şifre (Yedek)', 'Legacy Password', 'Παλιός Κωδικός')}
                      </label>
                      <input 
                        type="password" 
                        name="mysoft_legacy_password"
                        autoComplete="new-password"
                        data-lpignore="true"
                        className="w-full px-3 py-1.5 bg-slate-50/70 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 outline-none"
                        placeholder="••••••••"
                        value={branding.einvoice_settings?.password || ''}
                        onChange={(e) => onBrandingChange('einvoice_settings', { ...branding.einvoice_settings, password: e.target.value })}
                      />
                    </div>
                  </div>

                  {/* MySoft XSLT Template & Set Mapping */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        {txt('E-Arşiv Şablon Adı (XSLT Name)', 'E-Archive Template Name (XSLT)', 'Πρότυπο E-Archive')}
                      </label>
                      <input
                        type="text"
                        className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white outline-none"
                        placeholder={txt('Boşsa MySoft varsayılan/genel dizayn', 'Blank = MySoft default', 'Κενό = προεπιλογή')}
                        value={branding.einvoice_settings?.earchive_xslt_name || ''}
                        onChange={(e) => onBrandingChange('einvoice_settings', { ...branding.einvoice_settings, earchive_xslt_name: e.target.value })}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        {txt('E-Fatura Şablon Adı (XSLT Name)', 'E-Invoice Template Name (XSLT)', 'Πρότυπο E-Invoice')}
                      </label>
                      <input
                        type="text"
                        className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white outline-none"
                        placeholder={txt('Boşsa MySoft varsayılan/genel dizayn', 'Blank = MySoft default', 'Κενό = προεπιλογή')}
                        value={branding.einvoice_settings?.einvoice_xslt_name || ''}
                        onChange={(e) => onBrandingChange('einvoice_settings', { ...branding.einvoice_settings, einvoice_xslt_name: e.target.value })}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        {txt('Şablon Seti Kodu (xsltSetCode)', 'Template Set Code (xsltSetCode)', 'Κωδικός Σετ Προτύπων')}
                      </label>
                      <input
                        type="text"
                        className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-900 dark:text-white outline-none"
                        placeholder={txt('Opsiyonel Şablon Seti Kodu', 'Optional Template Set Code', 'Προαιρετικό')}
                        value={branding.einvoice_settings?.xslt_set_code || ''}
                        onChange={(e) => onBrandingChange('einvoice_settings', { ...branding.einvoice_settings, xslt_set_code: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SUB-TAB 2: GIB POSTA KUTULARI (GB/PK) */}
          {activeSubTab === 'gib' && (
            <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3">
              <div className="pb-2 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  {txt('GİB Etiket (Alias) URN Posta Kutuları', 'GIB Mailbox URN Aliases', 'GIB Ταχυδρομεία')}
                </h3>
                <p className="text-[10px] text-slate-500">
                  {txt('Fatura UBL paketine işlenecek resmi GİB gönderici (GB) ve alıcı (PK) adresleri.', 'Official GIB URN addresses embedded into invoice UBL XML data.', 'Επίσημες διευθύνσεις GIB.')}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    {txt('Gönderici Birim Alias (GB)', 'Sender Unit Alias (GB)', 'Alias Αποστολέα (GB)')}
                  </label>
                  <input 
                    type="text" 
                    className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-900 dark:text-white outline-none"
                    placeholder="urn:mail:faturagb@firma.com"
                    value={branding.einvoice_settings?.sender_alias || ''}
                    onChange={(e) => onBrandingChange('einvoice_settings', { ...branding.einvoice_settings, sender_alias: e.target.value })}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    {txt('Posta Kutusu Alias (PK)', 'Mailbox Alias (PK)', 'Alias Ταχυδρομείου (PK)')}
                  </label>
                  <input 
                    type="text" 
                    className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-900 dark:text-white outline-none"
                    placeholder="urn:mail:faturapk@firma.com"
                    value={branding.einvoice_settings?.receiver_alias || ''}
                    onChange={(e) => onBrandingChange('einvoice_settings', { ...branding.einvoice_settings, receiver_alias: e.target.value })}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    {txt('E-Arşiv Kullanıcı Adı', 'E-Archive Username', 'Όνομα Ε-Αρχείου')}
                  </label>
                  <input 
                    type="text" 
                    className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-900 dark:text-white outline-none"
                    placeholder="E-Arşiv Kullanıcı Adı"
                    value={branding.einvoice_settings?.earchive_username || ''}
                    onChange={(e) => onBrandingChange('einvoice_settings', { ...branding.einvoice_settings, earchive_username: e.target.value })}
                  />
                </div>
              </div>
            </div>
          )}

          {/* SUB-TAB 3: PREFIXES & SERIES */}
          {activeSubTab === 'prefixes' && (
            <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3">
              <div className="pb-2 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  {txt('Resmi Fatura Seri & Ön Ek Kodları', 'Invoice Prefix Series Codes', 'Σειρές & Προθέματα Τιμολογίων')}
                </h3>
                <p className="text-[10px] text-slate-500">
                  {txt('GİB tarafından firmanıza tanımlanan 3 haneli seri harf kodları (Örn: GAP, GEA).', '3-letter series codes allocated by GIB (e.g. GAP, GEA).', '3-ψήφιοι κωδικοί σειρών GIB.')}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    {txt('E-Fatura Ön Eki (3 Harf)', 'E-Invoice Prefix (3 Chars)', 'Πρόθεμα Ηλ. Τιμολογίου')}
                  </label>
                  <input 
                    type="text" 
                    maxLength={3}
                    className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-white uppercase outline-none"
                    placeholder="GAP"
                    value={branding.einvoice_settings?.einvoice_prefix || ''}
                    onChange={(e) => onBrandingChange('einvoice_settings', { ...branding.einvoice_settings, einvoice_prefix: e.target.value.toUpperCase() })}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    {txt('E-Arşiv Ön Eki (3 Harf)', 'E-Archive Prefix (3 Chars)', 'Πρόθεμα Ηλ. Αρχείου')}
                  </label>
                  <input 
                    type="text" 
                    maxLength={3}
                    className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-white uppercase outline-none"
                    placeholder="GEA"
                    value={branding.einvoice_settings?.earchive_prefix || ''}
                    onChange={(e) => onBrandingChange('einvoice_settings', { ...branding.einvoice_settings, earchive_prefix: e.target.value.toUpperCase() })}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    {txt('E-İrsaliye Ön Eki (3 Harf)', 'E-Waybill Prefix (3 Chars)', 'Πρόθεμα Ηλ. Δελτίου')}
                  </label>
                  <input 
                    type="text" 
                    maxLength={3}
                    className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-white uppercase outline-none"
                    placeholder="IRS"
                    value={branding.einvoice_settings?.ewaybill_prefix || ''}
                    onChange={(e) => onBrandingChange('einvoice_settings', { ...branding.einvoice_settings, ewaybill_prefix: e.target.value.toUpperCase() })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-100 dark:border-slate-800">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    {txt('E-İrsaliye Başlangıç / Son Sayacı', 'E-Waybill Starting / Last Counter', 'Μετρητής Ηλ. Δελτίου')}
                  </label>
                  <input 
                    type="number" 
                    min="0"
                    className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-900 dark:text-white outline-none"
                    placeholder="37"
                    value={branding.einvoice_settings?.ewaybill_start_sequence ?? ''}
                    onChange={(e) => onBrandingChange('einvoice_settings', { ...branding.einvoice_settings, ewaybill_start_sequence: e.target.value ? parseInt(e.target.value, 10) : 0 })}
                  />
                  <p className="text-[9px] text-slate-400">
                    {txt('Entegratör portalında kesilen son irsaliye numarası (Örn: 37 yazılırsa ilk irsaliye 38 olarak kesilir).', 'Last waybill number issued directly on integrator portal.', 'Τελευταίος αριθμός.')}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* SUB-TAB 4: MYSOFT SETUP GUIDE & ROADMAP */}
          {activeSubTab === 'guide' && branding?.einvoice_settings?.provider === 'mysoft' && (
            <MySoftSetupGuide
              einvoiceSettings={branding.einvoice_settings}
              isEWaybillActive={isEWaybillActive}
              lang={lang}
              mode="full"
              testResult={testResult}
              testingEInvoice={testingEInvoice}
              savingBranding={savingBranding}
              onNavigateTab={setActiveSubTab}
              onTestConnection={handleTestEInvoice}
              onSaveBranding={onSaveBranding}
            />
          )}
        </div>
      )}
    </motion.div>
  );
};
