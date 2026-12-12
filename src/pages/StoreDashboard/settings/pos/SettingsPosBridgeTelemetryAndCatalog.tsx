import React from "react";
import {
  Cpu,
  ExternalLink,
  RefreshCw,
  Wifi,
  WifiOff,
  FileText,
  Printer,
  Wrench,
  Activity
} from "lucide-react";
import {
  UNIVERSAL_POS_DEVICES,
  USB_VCP_DRIVERS
} from "../../../../data/posDevices";

interface SettingsPosBridgeTelemetryAndCatalogProps {
  branding: any;
  onBrandingChange: (field: string, value: any) => void;
  txt: (tr: string, en: string, el: string) => string;
  agentOnline: boolean;
  bridgeStatus: any;
  bridgeSettings: any;
  cardOkcMode: 'integrated_eft_pos' | 'fiscal_only_external_card' | 'no_fiscal_on_card';
  selectedDevice: any;
  resolvedPaperWidth: number;
  effectiveVatAudit: any;
  runningCmd: string | null;
  loadingStatus: boolean;
  lastCmdResponse: any;
  onRunBridgeCommand: (command: 'PING_STATUS' | 'LAST_TX' | 'X_REPORT' | 'Z_REPORT', simulateScenario?: string) => void;
  onFetchBridgeStatus: () => void;
  onSelectDevice: (deviceId: string) => void;
}

export const SettingsPosBridgeTelemetryAndCatalog: React.FC<SettingsPosBridgeTelemetryAndCatalogProps> = ({
  branding,
  onBrandingChange,
  txt,
  agentOnline,
  bridgeStatus,
  bridgeSettings,
  cardOkcMode,
  selectedDevice,
  resolvedPaperWidth,
  effectiveVatAudit,
  runningCmd,
  loadingStatus,
  lastCmdResponse,
  onRunBridgeCommand,
  onFetchBridgeStatus,
  onSelectDevice
}) => {
  return (
    <>
      {/* 1. Activation & Live Agent Telemetry Strip */}
      <div className="bg-slate-900 text-white p-5 rounded-2xl border border-slate-800 shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-500/20 rounded-xl text-indigo-300 border border-indigo-500/30">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-black text-white">
                  {txt('Üniversal YN ÖKC & LP-Hardware-Bridge', 'Universal Fiscal OKC & Edge Hardware Bridge', 'Καθολική Γέφυρα POS')}
                </h3>
                <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase flex items-center gap-1 ${
                  agentOnline ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                }`}>
                  {agentOnline ? <Wifi className="w-2.5 h-2.5" /> : <WifiOff className="w-2.5 h-2.5" />}
                  {agentOnline
                    ? `Ajan Bağlı (${bridgeStatus?.agent?.transport === 'websocket' ? 'WebSocket' : 'Long-Poll'})`
                    : 'Yerel Ajan Çevrimdışı'}
                </span>
                {bridgeSettings?.allow_simulation && (
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-amber-400/20 text-amber-300 border border-amber-400/40">
                    Test / Simülasyon Açık
                  </span>
                )}
                <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase border ${
                  cardOkcMode === 'fiscal_only_external_card'
                    ? 'bg-sky-500/20 text-sky-200 border-sky-400/40'
                    : cardOkcMode === 'no_fiscal_on_card'
                    ? 'bg-slate-700/60 text-slate-200 border-slate-500/40'
                    : 'bg-indigo-500/20 text-indigo-200 border-indigo-400/40'
                }`}>
                  {cardOkcMode === 'fiscal_only_external_card'
                    ? 'Sadece Yazarkasa (Harici POS)'
                    : cardOkcMode === 'no_fiscal_on_card'
                    ? 'Kartta ÖKC Kapalı'
                    : "2'si 1 Arada EFT-POS"}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5">
                {txt(
                  'Hugin T300 Spectra (TCP 4444 GMP3) ve tüm yaygın YN ÖKC cihazlarıyla çift yönlü bulut/yerel kasa entegrasyonu.',
                  'Bi-directional Cloud WebSocket + Local TCP/GMP3 bridge for Hugin T300 Spectra and major fiscal ECR devices.',
                  'Αμφίδρομη σύνδεση με ταμειακές μηχανές.'
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <label className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-xl cursor-pointer">
              <span className="text-[11px] font-black text-white">Mali ÖKC Aktif</span>
              <input
                type="checkbox"
                checked={Boolean(branding?.fiscal_active)}
                onChange={(e) => {
                  const val = e.target.checked;
                  onBrandingChange('fiscal_active', val);
                  if (val) onBrandingChange('pos_bridge_enabled', true);
                }}
                className="w-4 h-4 accent-emerald-400 cursor-pointer"
              />
            </label>

            <label className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-xl cursor-pointer">
              <span className="text-[11px] font-black text-white">POS Köprüsü</span>
              <input
                type="checkbox"
                checked={Boolean(branding?.pos_bridge_enabled)}
                onChange={(e) => onBrandingChange('pos_bridge_enabled', e.target.checked)}
                className="w-4 h-4 accent-indigo-400 cursor-pointer"
              />
            </label>
          </div>
        </div>

        {/* Live Heartbeat Telemetry & Remote Hardware Actions */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-white/10 text-xs">
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl px-3 py-2">
            <span className="text-[9px] uppercase font-bold text-slate-400 block">PC Modu / Bağlantı</span>
            <span className={`font-black ${bridgeStatus?.agent?.pcMode ? 'text-emerald-300' : 'text-slate-300'}`}>
              {agentOnline ? (bridgeStatus?.agent?.pcMode ? 'PC Modu Hazır' : 'PC Modu Kapalı') : 'Bekleniyor'}
            </span>
          </div>
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl px-3 py-2">
            <span className="text-[9px] uppercase font-bold text-slate-400 block">Kağıt Rulosu</span>
            <span className={`font-black ${bridgeStatus?.agent?.paperOk !== false ? 'text-emerald-300' : 'text-rose-400'}`}>
              {bridgeStatus?.agent?.paperOk === false ? 'Kağıt Bitti / Kapak Açık' : 'Kağıt Dolu / OK'}
            </span>
          </div>
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl px-3 py-2">
            <span className="text-[9px] uppercase font-bold text-slate-400 block">Seçili Protokol & Rulo</span>
            <span className="font-mono font-bold text-indigo-300">{selectedDevice.protocol} :{branding?.fiscal_port || selectedDevice.defaultPort} • {resolvedPaperWidth}mm</span>
          </div>
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl px-3 py-2">
            <span className="text-[9px] uppercase font-bold text-slate-400 block">KDV Departman Uyumu</span>
            <span className={`font-black ${effectiveVatAudit.isSynced ? 'text-emerald-300' : 'text-amber-300'}`}>
              {effectiveVatAudit.isSynced ? '8 Departman Uyumlu' : `Eksik: %${effectiveVatAudit.unmappedRates.join(', %')}`}
            </span>
          </div>
        </div>

        {/* Hardware Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            disabled={!!runningCmd}
            onClick={() => onRunBridgeCommand('PING_STATUS')}
            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black rounded-xl transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Activity className="w-3.5 h-3.5" />
            <span>{runningCmd === 'PING_STATUS' ? 'Sorgulanıyor...' : 'PING / STATUS (Kasa & Kağıt Kontrol)'}</span>
          </button>
          <button
            type="button"
            disabled={!!runningCmd}
            onClick={() => onRunBridgeCommand('LAST_TX')}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Son İşlem Sorgula (LAST_TX)</span>
          </button>
          <button
            type="button"
            disabled={!!runningCmd}
            onClick={() => onRunBridgeCommand('X_REPORT')}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>X Raporu</span>
          </button>
          <button
            type="button"
            disabled={!!runningCmd}
            onClick={() => onRunBridgeCommand('Z_REPORT')}
            className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black rounded-xl transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Gün Sonu Z Raporu Gönder</span>
          </button>
          <button
            type="button"
            onClick={onFetchBridgeStatus}
            disabled={loadingStatus}
            className="ml-auto px-2.5 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingStatus ? 'animate-spin' : ''}`} />
            <span>Yenile</span>
          </button>
        </div>

        {lastCmdResponse && (
          <div className={`p-3 rounded-xl border text-xs space-y-1 ${
            lastCmdResponse.success ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-100' : 'bg-rose-950/60 border-rose-700/60 text-rose-100'
          }`}>
            <div className="flex items-center justify-between font-black">
              <span>Son Komut: {lastCmdResponse.command}</span>
              <span>{lastCmdResponse.success ? `OK • ${lastCmdResponse.fiscal?.receiptNo || ''}` : `HATA • ${lastCmdResponse.error_code || ''}`}</span>
            </div>
            {lastCmdResponse.message && <p className="text-[11px]">{lastCmdResponse.message}</p>}
            {lastCmdResponse.gmp3Hex && (
              <p className="font-mono text-[10px] text-slate-300 break-all bg-black/30 p-1.5 rounded">
                GMP3 HEX: {lastCmdResponse.gmp3Hex}
              </p>
            )}
          </div>
        )}
      </div>

      {/* 2. Universal OKC Device Selector + Official Driver / SDK Portal */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4 text-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
              1. Desteklenen YN ÖKC Cihaz Kataloğu & Sürücüler
            </h4>
            <p className="text-[11px] text-slate-500">
              Yeni şube/mağaza açılışlarında cihaz markasını seçin; port, protokol, kurulum adımları ve resmi sürücü linkleri otomatik hazırlanır.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {UNIVERSAL_POS_DEVICES.map((dev) => {
            const isSelected = selectedDevice.id === dev.id;
            return (
              <button
                key={dev.id}
                type="button"
                onClick={() => onSelectDevice(dev.id)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-50 border-indigo-500 ring-2 ring-indigo-500/20 text-slate-900'
                    : 'bg-slate-50/70 border-slate-200 hover:border-slate-300 text-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-black uppercase text-indigo-700">{dev.brand}</span>
                  <div className="flex items-center gap-1">
                    <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800">
                      {dev.defaultPaperWidthMm}mm
                    </span>
                    <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                      :{dev.defaultPort}
                    </span>
                  </div>
                </div>
                <div className="text-xs font-black text-slate-900 mt-1 leading-snug">{dev.model}</div>
                <div className="text-[10px] text-slate-500 font-semibold mt-1">{dev.protocol}</div>
              </button>
            );
          })}
        </div>

        {/* Selected Device Setup Guide + Driver Links */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2">
          <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h5 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5 text-indigo-600" />
                <span>{selectedDevice.model} — Kurulum & PC Modu Adımları</span>
              </h5>
              <span className="text-[10px] font-bold px-2 py-0.5 bg-indigo-100 text-indigo-800 rounded">
                {selectedDevice.connectionTypes[0]}
              </span>
            </div>
            <p className="text-[11px] text-slate-600 font-medium">{selectedDevice.notes}</p>
            <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-800 font-semibold pt-1">
              {selectedDevice.setupSteps.map((step: string, i: number) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>

          <div className="lg:col-span-5 bg-indigo-50/50 border border-indigo-200/80 rounded-xl p-4 space-y-2.5">
            <h5 className="text-xs font-black text-indigo-950 uppercase tracking-wider">
              Resmi Sürücü (Driver), USB-VCP & SDK Linkleri
            </h5>
            <a
              href={selectedDevice.driverUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between p-2.5 bg-white hover:bg-indigo-50 border border-indigo-200 rounded-lg text-xs font-bold text-indigo-800 transition-all"
            >
              <span className="truncate">{selectedDevice.driverLabel}</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0 ml-2" />
            </a>
            <a
              href={selectedDevice.sdkDocUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between p-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-bold text-slate-800 transition-all"
            >
              <span className="truncate">{selectedDevice.brand} Geliştirici / GMP3 Dokümantasyonu</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0 ml-2" />
            </a>
            <div className="pt-1 border-t border-indigo-200/60 space-y-1.5">
              <span className="text-[10px] font-black text-slate-600 uppercase block">Ortak Kasa Kablo & Runtime Araçları:</span>
              {USB_VCP_DRIVERS.map((drv, idx) => (
                <a
                  key={idx}
                  href={drv.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between text-[11px] font-bold text-slate-800 hover:text-indigo-700"
                  title={drv.description}
                >
                  <span className="truncate">• {drv.name}</span>
                  <ExternalLink className="w-3 h-3 shrink-0 ml-1" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
