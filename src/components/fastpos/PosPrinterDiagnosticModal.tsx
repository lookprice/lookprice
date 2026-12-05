import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Printer, X, RefreshCw, Activity, ExternalLink, CheckCircle2, AlertTriangle, ChefHat, Wine, Wifi, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { extractReceiptBrandingOptions, printThermalReceipt } from "../../utils/thermalPrinter";
import { api } from "../../services/api";
import { getPosDeviceById, resolvePrinterPaperWidth } from "../../data/posDevices";

export interface PosPrinterDiagnosticModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: string;
  storeId?: number;
  branding?: any;
  autoPrintOnOrder: boolean;
  autoPrintOnPay: boolean;
  onToggleAutoPrintOrder: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onToggleAutoPrintPay: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export const PosPrinterDiagnosticModal: React.FC<PosPrinterDiagnosticModalProps> = ({
  isOpen,
  onClose,
  lang,
  storeId,
  branding,
  autoPrintOnOrder,
  autoPrintOnPay,
  onToggleAutoPrintOrder,
  onToggleAutoPrintPay
}) => {
  const [printerDiagScenario, setPrinterDiagScenario] = useState<'success' | 'ip_conflict' | 'offline' | 'paper_jam'>('success');
  const [printerDiagStep, setPrinterDiagStep] = useState<'idle' | 'testing' | 'result'>('idle');
  const [okcTesting, setOkcTesting] = useState(false);
  const [okcResult, setOkcResult] = useState<any>(null);

  const isHorecaOrHotel = Boolean(
    branding?.store_type === 'cafe_restaurant' ||
    branding?.page_layout_settings?.sector === 'horeca' ||
    branding?.hotel_module_enabled
  );

  const [horecaConfig, setHorecaConfig] = useState<any>(branding?.pos_bridge_settings?.horeca_printers || null);
  const [horecaAgent, setHorecaAgent] = useState<any>(null);
  const [testingStation, setTestingStation] = useState<'kitchen' | 'bar' | null>(null);

  useEffect(() => {
    if (isOpen && isHorecaOrHotel && storeId) {
      api.getHorecaPrintersConfig(storeId)
        .then((res) => {
          if (res?.config) setHorecaConfig(res.config);
          if (res?.agent) setHorecaAgent(res.agent);
        })
        .catch(() => {});
    }
  }, [isOpen, isHorecaOrHotel, storeId]);

  const handleTestHorecaStation = async (station: 'kitchen' | 'bar') => {
    if (!storeId) return;
    try {
      setTestingStation(station);
      const stationCfg = horecaConfig?.printers?.[station];
      const res = await api.testHorecaPrinter(station, stationCfg, storeId);
      if (res?.delivered) {
        toast.success(`${station === 'kitchen' ? 'Mutfak' : 'Bar'} yazıcısına test fişi anında iletildi!`);
      } else {
        toast.warning(`Test fişi kuyruğa alındı. Kasa bilgisayarındaki LP-Hardware-Bridge uygulamasının açık olduğundan emin olun.`);
      }
    } catch (err: any) {
      toast.error(err?.message || 'Test fişi gönderilemedi.');
    } finally {
      setTestingStation(null);
    }
  };

  const deviceSpec = getPosDeviceById(branding?.fiscal_brand);
  const detectedPaperWidth = resolvePrinterPaperWidth(
    branding?.fiscal_brand,
    branding?.pos_bridge_settings,
    Boolean(branding?.fiscal_active)
  );
  const runOkcDiagnostic = async (cmd: 'PING_STATUS' | 'LAST_TX') => {
    if (!storeId) return;
    try {
      setOkcTesting(true);
      const res = await api.sendPosBridgeCommand({
        command: cmd,
        deviceIp: branding?.fiscal_ip || '127.0.0.1',
        devicePort: Number(branding?.fiscal_port || deviceSpec.defaultPort || 4444),
        simulate: Boolean(branding?.pos_bridge_settings?.allow_simulation),
        timeoutMs: 10000
      }, storeId);
      setOkcResult(res);
    } catch (err: any) {
      setOkcResult({ success: false, command: cmd, message: err?.message || 'ÖKC erişilemedi' });
    } finally {
      setOkcTesting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
    >
      <motion.div 
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        className="bg-white rounded-3xl max-w-xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[85vh] border border-slate-100 p-6"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-amber-50 rounded-xl flex items-center justify-center text-amber-600 border border-amber-100">
              <Printer className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-800 text-base">
                {lang === 'tr' ? 'Yazıcı Durumu ve Ağ Tanı Aracı' : 'Printer Status & Diagnostics'}
              </h3>
              <p className="text-xs text-slate-400 font-semibold">
                {lang === 'tr' ? 'Yerel ağ ve donanım sorun gidericisi' : 'Local network & hardware troubleshooter'}
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-slate-100 text-slate-400 hover:text-slate-600 rounded-xl transition-all cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {printerDiagStep === 'idle' && (
          <div className="space-y-4 overflow-y-auto pr-1">
            {/* Live Horeca / Hotel Multi-Printer Routing Status & Test Card */}
            {isHorecaOrHotel && (
              <div className="bg-slate-900 text-white p-4 rounded-2xl border border-orange-500/40 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wide flex items-center gap-1.5 text-orange-300">
                      <ChefHat className="w-4 h-4" />
                      <span>Mutfak & Bar Çoklu Termal Yazıcı Sistemi</span>
                    </h4>
                    <p className="text-[11px] text-slate-300 mt-0.5">
                      Ayarlar &gt; POS &gt; Mutfak &amp; Bar Yazıcısı ile tam entegre çalışır. Siparişler istasyonlara otomatik ayrıştırılır.
                    </p>
                  </div>
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase flex items-center gap-1 shrink-0 ${horecaAgent?.online ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'}`}>
                    {horecaAgent?.online ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                    <span>{horecaAgent?.online ? `Köprü Aktif (${horecaAgent?.hostname || 'PC'})` : 'Köprü Bekleniyor'}</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {/* Kitchen Station */}
                  <div className="p-2.5 rounded-xl bg-slate-800/90 border border-slate-700 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-black text-orange-300">
                        <ChefHat className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{horecaConfig?.printers?.kitchen?.label || 'MUTFAK'}</span>
                      </div>
                      <p className="text-[10px] text-slate-300 truncate mt-0.5">
                        {horecaConfig?.printers?.kitchen?.connectionType === 'lan'
                          ? `LAN: ${horecaConfig?.printers?.kitchen?.ip}:${horecaConfig?.printers?.kitchen?.port || 9100}`
                          : `USB: ${horecaConfig?.printers?.kitchen?.usbPrinterName || 'MUTFAK'}`}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={testingStation === 'kitchen'}
                      onClick={() => handleTestHorecaStation('kitchen')}
                      className="px-2.5 py-1.5 bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white rounded-lg text-[10px] font-black cursor-pointer shrink-0"
                    >
                      {testingStation === 'kitchen' ? 'Gönderiliyor...' : 'Mutfak Test'}
                    </button>
                  </div>

                  {/* Bar Station */}
                  <div className="p-2.5 rounded-xl bg-slate-800/90 border border-slate-700 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-black text-sky-300">
                        <Wine className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{horecaConfig?.printers?.bar?.label || 'BAR'}</span>
                      </div>
                      <p className="text-[10px] text-slate-300 truncate mt-0.5">
                        {horecaConfig?.printers?.bar?.connectionType === 'lan'
                          ? `LAN: ${horecaConfig?.printers?.bar?.ip}:${horecaConfig?.printers?.bar?.port || 9100}`
                          : `USB: ${horecaConfig?.printers?.bar?.usbPrinterName || 'BAR'}`}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={testingStation === 'bar'}
                      onClick={() => handleTestHorecaStation('bar')}
                      className="px-2.5 py-1.5 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white rounded-lg text-[10px] font-black cursor-pointer shrink-0"
                    >
                      {testingStation === 'bar' ? 'Gönderiliyor...' : 'Bar Test'}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800 text-[10px] text-slate-300">
                  <span>
                    Durum: <strong className={horecaConfig?.enabled ? 'text-emerald-400' : 'text-amber-400'}>{horecaConfig?.enabled ? 'Otomatik Yönlendirme Aktif' : 'Pasif (Tarayıcı Modu)'}</strong>
                  </span>
                  <span>
                    Hesap Fişi Çıkışı: <strong className="text-white">{horecaConfig?.bill_printer_station === 'kitchen' ? 'Mutfak Yazıcısı' : horecaConfig?.bill_printer_station === 'browser' ? 'Tarayıcı Yazdır' : 'Bar Yazıcısı'}</strong>
                  </span>
                </div>
              </div>
            )}

            {/* Live OKC Hardware Bridge Card */}
            {(branding?.fiscal_active || branding?.pos_bridge_enabled) && storeId && (
              <div className="bg-slate-900 text-white p-4 rounded-2xl border border-indigo-700/60 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wide flex items-center gap-1.5 text-indigo-300">
                      <Activity className="w-4 h-4" />
                      <span>Canlı YN ÖKC Tanı ({deviceSpec.model})</span>
                    </h4>
                    <p className="text-[11px] text-slate-300">
                      Hedef: {branding?.fiscal_ip || '127.0.0.1'}:{branding?.fiscal_port || deviceSpec.defaultPort} ({deviceSpec.protocol})
                    </p>
                    <p className="text-[10px] font-bold text-sky-300 mt-0.5">
                      Kart Modu: {
                        (branding?.pos_bridge_settings?.card_okc_mode || (branding?.pos_bridge_settings?.fiscal_on_card === false ? 'no_fiscal_on_card' : 'integrated_eft_pos')) === 'fiscal_only_external_card'
                          ? 'Sadece Yazarkasa (Harici Banka POS — Kart Beklemez)'
                          : (branding?.pos_bridge_settings?.card_okc_mode || (branding?.pos_bridge_settings?.fiscal_on_card === false ? 'no_fiscal_on_card' : 'integrated_eft_pos')) === 'no_fiscal_on_card'
                          ? 'Kartlı Satışta ÖKC Kapalı'
                          : "2'si 1 Arada (EFT-POS + Mali Fiş)"
                      }
                    </p>
                    <p className="text-[10px] font-semibold text-emerald-300 mt-0.5">
                      Termal Yazıcı: {detectedPaperWidth}mm • {branding?.pos_bridge_settings?.skip_thermal_after_okc !== false ? 'ÖKC fiş kestiyse çift fiş basmaz' : 'ÖKC sonrası da termal basar'}
                    </p>
                  </div>
                  <a
                    href={deviceSpec.driverUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 bg-white/10 hover:bg-white/20 text-white rounded-lg text-[10px] font-bold flex items-center gap-1"
                  >
                    <span>Sürücü</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={okcTesting}
                    onClick={() => runOkcDiagnostic('PING_STATUS')}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black rounded-xl cursor-pointer disabled:opacity-50"
                  >
                    {okcTesting ? 'Sorgulanıyor...' : 'PING / STATUS (PC Modu & Kağıt)'}
                  </button>
                  <button
                    type="button"
                    disabled={okcTesting}
                    onClick={() => runOkcDiagnostic('LAST_TX')}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-xs font-bold rounded-xl cursor-pointer disabled:opacity-50"
                  >
                    Son İşlem Sorgula (LAST_TX)
                  </button>
                </div>
                {okcResult && (
                  <div className={`p-2.5 rounded-xl text-[11px] border ${okcResult.success ? 'bg-emerald-950/70 border-emerald-700 text-emerald-100' : 'bg-rose-950/70 border-rose-700 text-rose-100'}`}>
                    <div className="flex items-center gap-1.5 font-black">
                      {okcResult.success ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />}
                      <span>{okcResult.success ? `Hazır • ${okcResult.fiscal?.receiptNo || 'ACK OK'}` : (okcResult.message || 'Bağlantı Hatası')}</span>
                    </div>
                    {okcResult.gmp3Hex && (
                      <p className="mt-1 font-mono text-[9px] text-slate-300 break-all">GMP3: {okcResult.gmp3Hex}</p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Real Thermal Printer Test Card */}
            <div className="bg-gradient-to-br from-amber-50 to-orange-50 p-4 rounded-2xl border border-amber-200/80 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-black text-amber-900 uppercase tracking-wide flex items-center gap-1.5">
                    <Printer className="w-4 h-4 text-amber-600" />
                    Termal Yazıcı Sınama Fişi ({detectedPaperWidth}mm • {deviceSpec.brand})
                  </h4>
                  <p className="text-[11px] text-amber-800/80 font-medium">
                    Tanımlı cihaz ve kağıt genişliğine ({detectedPaperWidth}mm) uygun resmi firma başlıklı sınama çıktısı alın.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    printThermalReceipt({
                      ...extractReceiptBrandingOptions(branding),
                      title: "TERMAL YAZICI SINAMA FİŞİ",
                      tableNo: "KASA TEST 1",
                      saleId: "9999",
                      items: [
                        { name: "Örnek Ürün / Hizmet Kalemi", quantity: 1, price: 45 },
                        { name: "İkinci Ürün Örneği", quantity: 2, price: 30 }
                      ],
                      totalAmount: 105,
                      paymentMethod: "TEST OK",
                      notes: `Yazıcı Sınama (${detectedPaperWidth}mm) Başarılı!`
                    });
                  }}
                  className="px-3 py-2 bg-amber-600 hover:bg-amber-700 active:scale-95 text-white text-xs font-black rounded-xl transition-all shadow-md flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Printer className="w-4 h-4 text-amber-200" />
                  <span>Sınama Fişi Al</span>
                </button>
              </div>

              <div className="pt-2 border-t border-amber-200/60 space-y-2">
                <span className="text-[10px] font-black text-amber-900 uppercase tracking-wider block">
                  {branding?.store_type === 'cafe_restaurant' || branding?.page_layout_settings?.sector === 'horeca'
                    ? 'Otomatik Adisyon & Ödeme Fişi Ayarları:'
                    : 'Otomatik Satış & Ödeme Fişi Ayarları:'}
                </span>
                {(branding?.store_type === 'cafe_restaurant' || branding?.page_layout_settings?.sector === 'horeca') && (
                  <label className="flex items-center justify-between bg-white p-2.5 rounded-xl border border-amber-200/80 cursor-pointer hover:bg-amber-50/50 transition-all">
                    <span className="text-xs font-bold text-slate-700">Adisyona Kaydet dediğimde otomatik yazdır</span>
                    <input
                      type="checkbox"
                      checked={autoPrintOnOrder}
                      onChange={onToggleAutoPrintOrder}
                      className="w-4 h-4 text-amber-600 rounded focus:ring-amber-500 cursor-pointer"
                    />
                  </label>
                )}
                <label className="flex items-center justify-between bg-white p-2.5 rounded-xl border border-amber-200/80 cursor-pointer hover:bg-amber-50/50 transition-all">
                  <span className="text-xs font-bold text-slate-700">
                    {branding?.store_type === 'cafe_restaurant' || branding?.page_layout_settings?.sector === 'horeca'
                      ? 'Hesabı Kapat / Öde dediğimde otomatik yazdır'
                      : 'Satışı Tamamla dediğimde otomatik yazdır'}
                  </span>
                  <input
                    type="checkbox"
                    checked={autoPrintOnPay}
                    onChange={onToggleAutoPrintPay}
                    className="w-4 h-4 text-amber-600 rounded focus:ring-amber-500 cursor-pointer"
                  />
                </label>
              </div>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              {lang === 'tr' 
                ? 'Aşağıdaki panel, kasa ve ağ yazıcılarının IP çakışmaları, kablo bağlantı hataları veya yazıcı çevrimdışı durumlarını tespit edip yönlendirme sunar.' 
                : 'This panel detects printer IP conflicts, cable disconnected errors, or offline status and provides user-friendly instructions.'}
            </p>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">
                {lang === 'tr' ? 'Simüle Edilecek Durumu Seçin:' : 'Select Scenario to Simulate:'}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button 
                  onClick={() => setPrinterDiagScenario('success')}
                  className={`p-3 rounded-xl border text-left text-xs font-bold transition-all ${printerDiagScenario === 'success' ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}
                >
                  ✅ {lang === 'tr' ? 'Her Şey Yolunda (Sorunsuz)' : 'All Good (Healthy)'}
                </button>
                <button 
                  onClick={() => setPrinterDiagScenario('ip_conflict')}
                  className={`p-3 rounded-xl border text-left text-xs font-bold transition-all ${printerDiagScenario === 'ip_conflict' ? 'bg-amber-50 border-amber-200 text-amber-700' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}
                >
                  ⚠️ {lang === 'tr' ? 'IP Adresi Çakışması Hatası' : 'IP Address Conflict'}
                </button>
                <button 
                  onClick={() => setPrinterDiagScenario('offline')}
                  className={`p-3 rounded-xl border text-left text-xs font-bold transition-all ${printerDiagScenario === 'offline' ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}
                >
                  🔌 {lang === 'tr' ? 'Yazıcı Çevrimdışı / Kablo Yok' : 'Printer Offline / Cable Loose'}
                </button>
                <button 
                  onClick={() => setPrinterDiagScenario('paper_jam')}
                  className={`p-3 rounded-xl border text-left text-xs font-bold transition-all ${printerDiagScenario === 'paper_jam' ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}
                >
                  📄 {lang === 'tr' ? 'Kapak Açık / Kağıt Bitti' : 'Cover Open / Out of Paper'}
                </button>
              </div>
            </div>

            <button
              onClick={() => {
                setPrinterDiagStep('testing');
                setTimeout(() => {
                  setPrinterDiagStep('result');
                }, 1500);
              }}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-500/10 active:scale-98 transition-all flex items-center justify-center gap-2"
            >
              <RefreshCw className="h-4 w-4 animate-spin-slow" />
              <span>{lang === 'tr' ? 'Tanılamayı Başlat (Ping & Durum)' : 'Start Diagnostics (Ping & Status)'}</span>
            </button>
          </div>
        )}

        {printerDiagStep === 'testing' && (
          <div className="py-12 flex flex-col items-center justify-center space-y-4">
            <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-sm font-bold text-slate-600 animate-pulse">
              {lang === 'tr' ? 'Yazıcıya Ping Gönderiliyor, Ağ Durumu Analiz Ediliyor...' : 'Pinging printer, analyzing network state...'}
            </p>
          </div>
        )}

        {printerDiagStep === 'result' && (
          <div className="space-y-4">
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-500">{lang === 'tr' ? 'Termal Yazıcı IP Adresi' : 'Thermal Printer IP'}</span>
                <span className="text-slate-700">192.168.1.102</span>
              </div>
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-500">{lang === 'tr' ? 'Print Server İletişimi' : 'Print Server Link'}</span>
                <span className={printerDiagScenario === 'offline' ? 'text-rose-600' : 'text-emerald-600'}>
                  {printerDiagScenario === 'offline' ? 'FAILED' : 'OK'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-500">{lang === 'tr' ? 'Ağ Paket Kaybı (Loss)' : 'Packet Loss'}</span>
                <span className={printerDiagScenario === 'offline' ? 'text-rose-600' : 'text-emerald-600'}>
                  {printerDiagScenario === 'offline' ? '100%' : '0%'}
                </span>
              </div>
            </div>

            {printerDiagScenario === 'success' && (
              <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl text-emerald-800 text-xs font-medium leading-relaxed">
                <h4 className="font-bold text-sm mb-1">✅ {lang === 'tr' ? 'Yazıcı Sağlıklı Çalışıyor' : 'Printer is Healthy'}</h4>
                {lang === 'tr' 
                  ? 'Yazıcınız yerel ağda başarıyla tespit edildi. Kağıt rulosu yeterli ve herhangi bir IP çakışması saptanmadı. Fiş çıktısı alabilirsiniz.' 
                  : 'Your printer is successfully detected. Paper is sufficient and no IP conflict found. You can print orders.'}
              </div>
            )}

            {printerDiagScenario === 'ip_conflict' && (
              <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl text-amber-900 text-xs leading-relaxed">
                <h4 className="font-bold text-sm mb-1 text-amber-800">⚠️ {lang === 'tr' ? 'IP Adresi Çakışması Tespit Edildi!' : 'IP Address Conflict Detected!'}</h4>
                <p className="mb-2">
                  {lang === 'tr'
                    ? 'Termal Yazıcının IP adresi (192.168.1.102) yerel ağdaki başka bir akıllı cihaz veya cep telefonu tarafından işgal edilmiş durumda!'
                    : 'The Printer IP address (192.168.1.102) is being used by another device (like a smartphone or TV) on your network.'}
                </p>
                <span className="font-bold block mt-2 text-amber-900">{lang === 'tr' ? 'Çözüm Önerisi:' : 'Solution:'}</span>
                <ul className="list-disc list-inside space-y-1 mt-1 font-semibold text-amber-800">
                  <li>{lang === 'tr' ? 'Termal yazıcıyı kapatıp tekrar açın.' : 'Turn the printer off and on again.'}</li>
                  <li>{lang === 'tr' ? 'Yazıcınıza modem arayüzünden statik (sabit) bir IP adresi atayın.' : 'Assign a static IP address to the printer via your router settings.'}</li>
                  <li>{lang === 'tr' ? 'Yerel ağdaki diğer cihazların DHCP üzerinden çakışma yapmasını önlemek için modemi yeniden başlatın.' : 'Restart the router to clear DHCP IP allocation conflicts.'}</li>
                </ul>
              </div>
            )}

            {printerDiagScenario === 'offline' && (
              <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl text-rose-900 text-xs leading-relaxed">
                <h4 className="font-bold text-sm mb-1 text-rose-800">🔌 {lang === 'tr' ? 'Yazıcı Çevrimdışı / Bağlantı Koptu' : 'Printer Offline / Disconnected'}</h4>
                <p className="mb-2">
                  {lang === 'tr'
                    ? 'Yazıcı ile yerel ağ üzerinden bağlantı kurulamadı. Print Server (Print-Daemon) çalışıyor ancak fiziksel yazıcıya erişemiyor.'
                    : 'Could not connect to the printer over the local network. The Print Server daemon is running but cannot reach the hardware.'}
                </p>
                <span className="font-bold block mt-2 text-rose-900">{lang === 'tr' ? 'Çözüm Önerisi:' : 'Solution:'}</span>
                <ul className="list-disc list-inside space-y-1 mt-1 font-semibold text-rose-800">
                  <li>{lang === 'tr' ? 'Ethernet / LAN kablosunun yazıcının arkasına ve modeme tam oturduğundan emin olun.' : 'Ensure the Ethernet/LAN cable is plugged securely into the printer and router.'}</li>
                  <li>{lang === 'tr' ? 'Yazıcının güç ışığının yandığından emin olun.' : 'Check if the printer power light is green.'}</li>
                  <li>{lang === 'tr' ? 'Modemdeki yeşil LAN ışığının yanıp söndüğünü kontrol edin.' : 'Verify if the green LAN light is flashing on your router.'}</li>
                </ul>
              </div>
            )}

            {printerDiagScenario === 'paper_jam' && (
              <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl text-rose-900 text-xs leading-relaxed">
                <h4 className="font-bold text-sm mb-1 text-rose-800">📄 {lang === 'tr' ? 'Kağıt Sıkışması / Kapak Açık' : 'Paper Jam / Cover Open'}</h4>
                <p className="mb-2">
                  {lang === 'tr'
                    ? 'Yazıcı ağda aktif ancak donanım hatası bildiriyor. Kağıt rulosu bitmiş, rulo sıkışmış veya üst kapak tam kapanmamış.'
                    : 'Printer is active on the network but reporting a hardware error. Paper is empty, jammed, or the top lid is not closed properly.'}
                </p>
                <span className="font-bold block mt-2 text-rose-900">{lang === 'tr' ? 'Çözüm Önerisi:' : 'Solution:'}</span>
                <ul className="list-disc list-inside space-y-1 mt-1 font-semibold text-rose-800">
                  <li>{lang === 'tr' ? 'Yazıcının kapağını açıp kağıt rulosunu düzeltin veya yeni bir rulo takın.' : 'Open the lid, adjust the paper roll, or install a new paper roll.'}</li>
                  <li>{lang === 'tr' ? 'Kapağı sertçe bastırarak tam oturduğundan emin olun.' : 'Ensure the cover click-locks completely shut.'}</li>
                  <li>{lang === 'tr' ? 'Hata ışığının sönüp sönmediğini takip edin.' : 'Check if the red error LED goes off.'}</li>
                </ul>
              </div>
            )}

            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setPrinterDiagStep('idle')}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all"
              >
                {lang === 'tr' ? 'Yeniden Test Et' : 'Test Again'}
              </button>
              <button
                onClick={onClose}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all"
              >
                {lang === 'tr' ? 'Kapat' : 'Close'}
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};
