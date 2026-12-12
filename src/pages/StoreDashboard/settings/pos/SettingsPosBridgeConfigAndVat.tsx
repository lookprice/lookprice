import React, { useState } from "react";
import {
  Copy,
  Check,
  Download,
  RefreshCw,
  Printer,
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  Terminal
} from "lucide-react";
import {
  DEFAULT_FISCAL_DEPARTMENTS,
  FiscalDepartmentMapping
} from "../../../../data/posDevices";

interface SettingsPosBridgeConfigAndVatProps {
  branding: any;
  onBrandingChange: (field: string, value: any) => void;
  isCafeRestaurant: boolean;
  selectedDevice: any;
  bridgeSettings: any;
  bridgeStatus: any;
  resolvedPaperWidth: number;
  hasSeparateThermal: boolean;
  paperWidthSetting: string;
  horecaCloseMode: 'optional_ask' | 'always_okc' | 'thermal_only';
  pairingToken: string;
  regeneratingToken: boolean;
  cardOkcMode: 'integrated_eft_pos' | 'fiscal_only_external_card' | 'no_fiscal_on_card';
  departments: FiscalDepartmentMapping[];
  effectiveVatAudit: any;
  onDownloadAgentZip: () => void;
  onUpdateBridgeSetting: (key: string, val: any) => void;
  onUpdateBridgeSettingsBatch: (patch: Record<string, any>) => void;
  onRegenerateToken: () => void;
  onSelectCardOkcMode: (mode: 'integrated_eft_pos' | 'fiscal_only_external_card' | 'no_fiscal_on_card') => void;
  onDepartmentChange: (deptNum: number, field: 'label' | 'vatRate', value: string | number) => void;
  onRunKdvAudit: () => void;
}

export const SettingsPosBridgeConfigAndVat: React.FC<SettingsPosBridgeConfigAndVatProps> = ({
  branding,
  onBrandingChange,
  isCafeRestaurant,
  selectedDevice,
  bridgeSettings,
  bridgeStatus,
  resolvedPaperWidth,
  hasSeparateThermal,
  paperWidthSetting,
  horecaCloseMode,
  pairingToken,
  regeneratingToken,
  cardOkcMode,
  departments,
  effectiveVatAudit,
  onDownloadAgentZip,
  onUpdateBridgeSetting,
  onUpdateBridgeSettingsBatch,
  onRegenerateToken,
  onSelectCardOkcMode,
  onDepartmentChange,
  onRunKdvAudit
}) => {
  const [copiedToken, setCopiedToken] = useState(false);

  return (
    <>
      {/* 3. Device Network Params + LP-Hardware-Bridge Package Download + Behavior Options */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4 text-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
              2. Ağ Parametreleri, Eşleştirme Anahtarı & Yerel Köprü (LP-Hardware-Bridge)
            </h4>
            <p className="text-[11px] text-slate-500">
              Buluttan LAN ağındaki {branding?.fiscal_ip || '192.168.1.55'}:{branding?.fiscal_port || selectedDevice.defaultPort} cihazına erişim için mağazanıza özel paketi indirip kasada başlatın.
            </p>
          </div>
          <button
            type="button"
            onClick={onDownloadAgentZip}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>LP-Hardware-Bridge İndir (.zip)</span>
          </button>
        </div>

        {/* Compact Bounded-Width Inputs (AGENTS.md §13) */}
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-44 space-y-1">
            <label className="text-[10px] font-black text-slate-600 uppercase">ÖKC Cihaz LAN IP</label>
            <input
              type="text"
              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 outline-none focus:border-indigo-500"
              placeholder="192.168.1.55"
              value={branding?.fiscal_ip || ''}
              onChange={(e) => onBrandingChange('fiscal_ip', e.target.value)}
            />
          </div>

          <div className="w-24 space-y-1">
            <label className="text-[10px] font-black text-slate-600 uppercase">ÖKC Port</label>
            <input
              type="number"
              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 outline-none focus:border-indigo-500"
              placeholder="4444"
              value={branding?.fiscal_port || selectedDevice.defaultPort || 4444}
              onChange={(e) => onBrandingChange('fiscal_port', parseInt(e.target.value, 10) || 4444)}
            />
          </div>

          <div className="w-44 space-y-1">
            <label className="text-[10px] font-black text-slate-600 uppercase">Terminal / Mali Seri No</label>
            <input
              type="text"
              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 outline-none focus:border-indigo-500"
              placeholder="HG-00123456"
              value={branding?.fiscal_terminal_id || ''}
              onChange={(e) => onBrandingChange('fiscal_terminal_id', e.target.value)}
            />
          </div>

          <div className="w-40 space-y-1">
            <label className="text-[10px] font-black text-slate-600 uppercase">Yerel Köprü IP</label>
            <input
              type="text"
              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 outline-none focus:border-indigo-500"
              placeholder="127.0.0.1"
              value={branding?.pos_bridge_ip || '127.0.0.1'}
              onChange={(e) => onBrandingChange('pos_bridge_ip', e.target.value)}
            />
          </div>

          <div className="w-24 space-y-1">
            <label className="text-[10px] font-black text-slate-600 uppercase">Köprü Port</label>
            <input
              type="text"
              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 outline-none focus:border-indigo-500"
              placeholder="1616"
              value={branding?.pos_bridge_port || '1616'}
              onChange={(e) => onBrandingChange('pos_bridge_port', e.target.value)}
            />
          </div>

          <div className="w-56 space-y-1">
            <label className="text-[10px] font-black text-slate-600 uppercase">
              Termal Fiş Kağıt Genişliği ({resolvedPaperWidth}mm)
            </label>
            <select
              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-900 outline-none focus:border-indigo-500 cursor-pointer"
              value={paperWidthSetting}
              onChange={(e) => {
                const raw = e.target.value;
                const parsed = raw === 'auto' ? 'auto' : Number(raw);
                if (hasSeparateThermal) {
                  onUpdateBridgeSettingsBatch({
                    thermal_paper_width_mm: parsed === 'auto' ? 80 : parsed,
                    paper_width_mm: parsed
                  });
                } else {
                  onUpdateBridgeSetting('paper_width_mm', parsed);
                }
              }}
            >
              {!hasSeparateThermal && (
                <option value="auto">
                  Otomatik ({Boolean(branding?.fiscal_active || bridgeSettings?.enabled) ? `Cihaz: ${selectedDevice.defaultPaperWidthMm}mm` : 'Standart: 80mm'})
                </option>
              )}
              <option value="56">56 mm (Dar YN ÖKC Rulosu)</option>
              <option value="58">58 mm (Standart Mobil/ÖKC Rulosu)</option>
              <option value="80">80 mm (Geniş Masaüstü Termal)</option>
            </select>
          </div>
        </div>

        {/* Pairing Token Strip */}
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <span className="text-[10px] font-black text-slate-500 uppercase block">
              Bulut Eşleştirme Anahtarı (Bridge Pairing Token — WebSocket & Long-Poll)
            </span>
            <span className="text-xs font-mono font-bold text-indigo-700 truncate block">
              {pairingToken || 'Kaydettikten sonra otomatik oluşturulur'}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={!pairingToken}
              onClick={() => {
                navigator.clipboard.writeText(pairingToken);
                setCopiedToken(true);
                setTimeout(() => setCopiedToken(false), 2000);
              }}
              className="px-2.5 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              {copiedToken ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedToken ? 'Kopyalandı' : 'Kopyala'}</span>
            </button>
            <button
              type="button"
              disabled={regeneratingToken}
              onClick={onRegenerateToken}
              className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${regeneratingToken ? 'animate-spin' : ''}`} />
              <span>Yenile</span>
            </button>
          </div>
        </div>

        {/* Card Payment OKC Mode Selector (2-in-1 EFT-POS vs Fiscal-Only External Card vs Cash-Only OKC) */}
        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-black text-slate-900 block">
                Kredi Kartı & 2&apos;si 1 Arada ÖKC Çalışma Modu
              </span>
              <span className="text-[10px] text-slate-600">
                Kredi kartını bağlı ÖKC üzerinden mi tahsil edeceksiniz, yoksa başka banka POS&apos;undan çekip bu cihazı sadece yazarkasa olarak mı kullanacaksınız?
              </span>
            </div>
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-black border ${
              cardOkcMode === 'fiscal_only_external_card'
                ? 'bg-sky-100 text-sky-900 border-sky-300'
                : cardOkcMode === 'no_fiscal_on_card'
                ? 'bg-slate-200 text-slate-900 border-slate-300'
                : 'bg-indigo-100 text-indigo-900 border-indigo-300'
            }`}>
              {cardOkcMode === 'fiscal_only_external_card'
                ? 'Seçili: Sadece Yazarkasa (Kart Beklemez)'
                : cardOkcMode === 'no_fiscal_on_card'
                ? 'Seçili: Kartta ÖKC Gönderme'
                : "Seçili: 2'si 1 Arada EFT-POS"}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => onSelectCardOkcMode('integrated_eft_pos')}
              className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                cardOkcMode === 'integrated_eft_pos'
                  ? 'bg-indigo-50 border-indigo-500 ring-2 ring-indigo-500/20 text-slate-900'
                  : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-black text-slate-900">2&apos;si 1 Arada (EFT-POS + Mali Fiş)</span>
                <span className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center ${
                  cardOkcMode === 'integrated_eft_pos' ? 'border-indigo-600 bg-indigo-600' : 'border-slate-300'
                }`}>
                  {cardOkcMode === 'integrated_eft_pos' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                </span>
              </div>
              <p className="text-[10px] text-slate-600 mt-1 leading-snug">
                ÖKC üzerindeki NFC/çip okuyucuyu uyandırır, müşteri PIN/kart onayından sonra slip + mali fiş basar.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onSelectCardOkcMode('fiscal_only_external_card')}
              className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                cardOkcMode === 'fiscal_only_external_card'
                  ? 'bg-sky-50 border-sky-500 ring-2 ring-sky-500/20 text-slate-900'
                  : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-black text-slate-900">Sadece Yazarkasa (Harici Banka POS)</span>
                <span className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center ${
                  cardOkcMode === 'fiscal_only_external_card' ? 'border-sky-600 bg-sky-600' : 'border-slate-300'
                }`}>
                  {cardOkcMode === 'fiscal_only_external_card' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                </span>
              </div>
              <p className="text-[10px] text-slate-600 mt-1 leading-snug">
                Kart tahsilatı başka POS&apos;tan yapılır; cihazdan kart/şifre beklemeden anında Kredi Kartlı mali fiş keser.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onSelectCardOkcMode('no_fiscal_on_card')}
              className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                cardOkcMode === 'no_fiscal_on_card'
                  ? 'bg-slate-200/80 border-slate-600 ring-2 ring-slate-500/20 text-slate-900'
                  : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-black text-slate-900">Kartta ÖKC&apos;ye Gönderme</span>
                <span className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center ${
                  cardOkcMode === 'no_fiscal_on_card' ? 'border-slate-700 bg-slate-700' : 'border-slate-300'
                }`}>
                  {cardOkcMode === 'no_fiscal_on_card' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                </span>
              </div>
              <p className="text-[10px] text-slate-600 mt-1 leading-snug">
                Kredi kartı satışlarında yazarkasa tetiklenmez; yalnızca Nakit tahsilatlarda mali fiş gönderilir.
              </p>
            </button>
          </div>
        </div>

        {/* Dual Device & Sectoral Printing Workflow (HorecaLP vs ShopLP) */}
        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                <Printer className="w-3.5 h-3.5 text-indigo-600" />
                <span>
                  {isCafeRestaurant
                    ? 'HorecaLP Çift Cihaz Akışı (Termal Adisyon + İsteğe Bağlı ÖKC Kapanışı)'
                    : 'ShopLP Yazarkasa POS & Normal Termal Yazıcı Politikası'}
                </span>
              </span>
              <span className="text-[10px] text-slate-600 block mt-0.5">
                {isCafeRestaurant
                  ? 'Adisyon/ön hesap çıktıları normal termal yazıcıdan alınır; kasa kapatmada isteğe bağlı olarak ÖKC mali fişi kesilir.'
                  : 'ShopLP mağazalarında işlemler doğrudan ÖKC ile tamamlanır; harici fiş/normal yazıcı gerektiren durumlarda normal yazıcı çalışır.'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            <label className="flex items-center justify-between p-2.5 bg-white border border-slate-200 rounded-xl cursor-pointer">
              <div className="pr-2">
                <span className="text-xs font-bold text-slate-900 block">
                  Ayrı Normal Termal Yazıcı Tanımlı (Çift Cihaz)
                </span>
                <span className="text-[10px] text-slate-500">
                  {hasSeparateThermal
                    ? `Aktif: ÖKC (${selectedDevice.defaultPaperWidthMm}mm) yanında ayrı ${resolvedPaperWidth}mm normal termal yazıcı kullanılır.`
                    : (isCafeRestaurant
                        ? 'ÖKC yanında masaüstü 80mm/58mm adisyon veya bilgi fişi yazıcısı varsa açın.'
                        : 'ÖKC yanında masaüstü 80mm/58mm bilgi fişi yazıcısı varsa açın.')}
                </span>
              </div>
              <input
                type="checkbox"
                checked={hasSeparateThermal}
                onChange={(e) => {
                  const enabled = e.target.checked;
                  onUpdateBridgeSettingsBatch({
                    has_separate_thermal_printer: enabled,
                    thermal_paper_width_mm: enabled ? (bridgeSettings?.thermal_paper_width_mm || 80) : undefined
                  });
                }}
                className="w-4 h-4 accent-indigo-600 cursor-pointer shrink-0"
              />
            </label>

            <label className="flex items-center justify-between p-2.5 bg-white border border-slate-200 rounded-xl cursor-pointer">
              <div className="pr-2">
                <span className="text-xs font-bold text-slate-900 block">
                  ÖKC Fiş Kestiyse Termalden Çift Fiş Basma
                </span>
                <span className="text-[10px] text-slate-500">
                  Kasa kapatmada ÖKC zaten mali fiş kestiyse tarayıcı yazıcısını otomatik açmaz; ÖKC kesilmezse normal yazıcı devreye girer.
                </span>
              </div>
              <input
                type="checkbox"
                checked={bridgeSettings?.skip_thermal_after_okc !== false}
                onChange={(e) => onUpdateBridgeSetting('skip_thermal_after_okc', e.target.checked)}
                className="w-4 h-4 accent-indigo-600 cursor-pointer shrink-0"
              />
            </label>
          </div>

          {isCafeRestaurant && (
            <div className="pt-2 border-t border-slate-200/80 space-y-2">
              <span className="text-[10px] font-black text-slate-700 uppercase tracking-wider block">
                HorecaLP Kasa Kapatma ÖKC Resmileştirme Tercihi (Adisyon Çıktısı Her Zaman Normal Termalden Alınır):
              </span>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateBridgeSetting('horeca_close_fiscal_mode', 'optional_ask')}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    horecaCloseMode === 'optional_ask'
                      ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-500/20 text-slate-900'
                      : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                  }`}
                >
                  <div className="text-xs font-black text-slate-900">İsteğe Bağlı (Kasadan Seç)</div>
                  <p className="text-[10px] text-slate-600 mt-0.5 leading-snug">
                    Kasa kapatırken operatör ister ÖKC ile mali fiş kesip resmileştirir, ister normal termal fişle kapatır.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onUpdateBridgeSetting('horeca_close_fiscal_mode', 'always_okc')}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    horecaCloseMode === 'always_okc'
                      ? 'bg-indigo-50 border-indigo-500 ring-2 ring-indigo-500/20 text-slate-900'
                      : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                  }`}
                >
                  <div className="text-xs font-black text-slate-900">Kasa Kapatmada Her Zaman ÖKC</div>
                  <p className="text-[10px] text-slate-600 mt-0.5 leading-snug">
                    Adisyon/garson fişleri termalden çıkar; hesap kapatıldığında doğrudan ÖKC fişi basılır.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onUpdateBridgeSetting('horeca_close_fiscal_mode', 'thermal_only')}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    horecaCloseMode === 'thermal_only'
                      ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-500/20 text-slate-900'
                      : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                  }`}
                >
                  <div className="text-xs font-black text-slate-900">Sadece Normal Termal Yazıcı</div>
                  <p className="text-[10px] text-slate-600 mt-0.5 leading-snug">
                    ÖKC tetiklenmez; hem adisyon hem kasa kapanış fişleri normal yazıcı mantığıyla alınır.
                  </p>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Fiscal Behavior Checkboxes */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1">
          <label className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer">
            <div>
              <span className="text-xs font-bold text-slate-900 block">Nakit Satışlarda Mali Fiş Gönder</span>
              <span className="text-[10px] text-slate-500">Nakit tahsilatlarda ÖKC üzerinden resmi fiş tetiklenir.</span>
            </div>
            <input
              type="checkbox"
              checked={bridgeSettings.fiscal_on_cash !== false}
              onChange={(e) => onUpdateBridgeSetting('fiscal_on_cash', e.target.checked)}
              className="w-4 h-4 accent-indigo-600 cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer">
            <div>
              <span className="text-xs font-bold text-slate-900 block">Vardiya / Gün Sonunda Otomatik Z Raporu</span>
              <span className="text-[10px] text-slate-500">Hızlı POS Gün Sonu kapatıldığında cihaza Z Raporu iletir.</span>
            </div>
            <input
              type="checkbox"
              checked={Boolean(bridgeSettings.auto_z_report_on_shift_close)}
              onChange={(e) => onUpdateBridgeSetting('auto_z_report_on_shift_close', e.target.checked)}
              className="w-4 h-4 accent-indigo-600 cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between p-2.5 bg-amber-50/70 border border-amber-200 rounded-xl cursor-pointer">
            <div>
              <span className="text-xs font-bold text-amber-950 block">Donanımsız Test / Simülasyon Modu</span>
              <span className="text-[10px] text-amber-800">Fiziksel cihaz yokken bulut/POS akışlarını test etmek için.</span>
            </div>
            <input
              type="checkbox"
              checked={Boolean(bridgeSettings.allow_simulation)}
              onChange={(e) => onUpdateBridgeSetting('allow_simulation', e.target.checked)}
              className="w-4 h-4 accent-amber-600 cursor-pointer"
            />
          </label>
        </div>
      </div>

      {/* 4. KDV & ÖKC Department 1-8 Mapping Matrix */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3 text-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
              3. KDV & ÖKC Departman (1–8) Eşleme Matrisi
            </h4>
            <p className="text-[11px] text-slate-500">
              Ürün KDV oranlarınız cihaz üzerindeki 1–8 mali departmanlarla birebir örtüşmelidir (Örn. Gıda %1 → Dep 1, Restoran %10 → Dep 2, İçecek/Genel %20 → Dep 4).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onBrandingChange('fiscal_departments', DEFAULT_FISCAL_DEPARTMENTS)}
              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-bold cursor-pointer"
            >
              Hugin Standart Şablon
            </button>
            <button
              type="button"
              onClick={onRunKdvAudit}
              className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>KDV Uyumunu Denetle</span>
            </button>
          </div>
        </div>

        {effectiveVatAudit.isSynced ? (
          <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Mağazanızdaki tüm ürün KDV oranları ({effectiveVatAudit.mappedRates.map((r: number) => `%${r}`).join(', ') || '%20'}) ÖKC Departman 1–8 tablosuyla eşleşiyor.</span>
          </div>
        ) : (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-900 space-y-1">
            <div className="font-black flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>Eksik KDV Departmanı Tespit Edildi! (Hatalı mali fişi önlemek için aşağıdan ekleyin)</span>
            </div>
            {effectiveVatAudit.suggestedFixes.map((fix: any, idx: number) => (
              <p key={idx} className="text-[11px] font-semibold">• {fix.message}</p>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {departments.map((d) => (
            <div key={d.dept} className="flex items-center gap-2 p-2 bg-slate-50 border border-slate-200 rounded-xl">
              <span className="w-12 shrink-0 text-center py-1 rounded-lg bg-slate-900 text-white text-[11px] font-black">
                Dep {d.dept}
              </span>
              <input
                type="text"
                className="flex-1 min-w-0 px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 outline-none focus:border-indigo-500"
                value={d.label}
                onChange={(e) => onDepartmentChange(d.dept, 'label', e.target.value)}
              />
              <div className="flex items-center gap-1 shrink-0">
                <span className="text-[10px] font-black text-slate-500">%</span>
                <input
                  type="number"
                  min={0}
                  max={99}
                  className="w-16 px-2 py-1 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-900 text-center outline-none focus:border-indigo-500"
                  value={d.vatRate}
                  onChange={(e) => onDepartmentChange(d.dept, 'vatRate', e.target.value)}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="text-[11px] text-slate-500 flex items-center justify-between pt-1">
          <span>* Değişikliklerin kalıcı olması için sağ üstten <strong>Ayarları Kaydet</strong> butonuna basmayı unutmayın.</span>
          <span className="font-mono text-[10px] text-slate-400">GMP3 TAG: 0xDF21</span>
        </div>
      </div>

      {/* 5. Recent Commands Log */}
      {Array.isArray(bridgeStatus?.recentCommands) && bridgeStatus.recentCommands.length > 0 && (
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2 text-slate-900">
          <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
            <Terminal className="w-3.5 h-3.5 text-indigo-600" />
            <span>Son ÖKC Köprü Komutları (Audit)</span>
          </h4>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px]">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase text-[10px]">
                  <th className="py-1.5 pr-2">Komut</th>
                  <th className="py-1.5 pr-2">Durum</th>
                  <th className="py-1.5 pr-2">Fiş / Z No</th>
                  <th className="py-1.5 pr-2">Tx ID</th>
                  <th className="py-1.5">Not / Hata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bridgeStatus.recentCommands.slice(0, 8).map((c: any) => (
                  <tr key={c.id}>
                    <td className="py-1.5 pr-2 font-black text-slate-800">{c.command}</td>
                    <td className="py-1.5 pr-2">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        c.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : c.status === 'pending'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="py-1.5 pr-2 font-mono text-slate-700">{c.receipt_no || '-'} {c.z_no ? `/ ${c.z_no}` : ''}</td>
                    <td className="py-1.5 pr-2 font-mono text-slate-400 truncate max-w-[140px]">{c.client_tx_id || '-'}</td>
                    <td className="py-1.5 text-rose-700 font-semibold truncate max-w-[200px]">{c.error_message || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
};
