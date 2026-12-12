import React, { useState } from "react";
import { Building2, Scan, ExternalLink, Copy, Check } from "lucide-react";
import { motion } from "motion/react";
import { QRCodeSVG } from "qrcode.react";

interface SettingsPosHotelSectionProps {
  branding: any;
  onBrandingChange: (field: string, value: any) => void;
  onOpenUpgradeModal: () => void;
  txt: (tr: string, en: string, el: string) => string;
}

export const SettingsPosHotelSection: React.FC<SettingsPosHotelSectionProps> = ({
  branding,
  onBrandingChange,
  onOpenUpgradeModal,
  txt
}) => {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      <div className="bg-slate-900 text-white p-5 rounded-2xl border border-indigo-800/80 shadow-xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-indigo-800/60 rounded-2xl text-amber-400 border border-indigo-700">
              <Building2 className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-black text-white leading-tight">Otel & Oda Adisyon Entegrasyonu</h3>
                {!branding.hotel_license_enabled && (
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-slate-800 text-slate-300 border border-slate-700">
                    {txt('🔒 Üst Paket', '🔒 Upgrade Required', '🔒 Απαιτείται αναβάθμιση')}
                  </span>
                )}
                <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${branding.hotel_module_enabled ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300'}`}>
                  {branding.hotel_module_enabled ? txt('Aktif (Hibrit)', 'Active (Hybrid)', 'Ενεργό') : txt('Pasif', 'Inactive', 'Ανενεργό')}
                </span>
              </div>
              <p className="text-xs text-indigo-200 font-medium mt-1">
                {txt('Otel misafirleri için adisyonu odaya kaydetme ve resepsiyon senkronizasyonu.', 'Transfer restaurant tab to hotel rooms automatically.', 'Μεταφορά λογαριασμού στο δωμάτιο.')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            {!branding.hotel_license_enabled && (
              <button
                type="button"
                onClick={onOpenUpgradeModal}
                className="px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black rounded-xl transition-all cursor-pointer shadow-xs"
              >
                {txt('Yükselt', 'Upgrade', 'Αναβάθμιση')}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (!branding.hotel_module_enabled && !branding.hotel_license_enabled) {
                  onOpenUpgradeModal();
                  return;
                }
                onBrandingChange('hotel_module_enabled', !branding.hotel_module_enabled);
              }}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer shrink-0 ${branding.hotel_module_enabled ? 'bg-amber-400' : 'bg-slate-800'}`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full bg-slate-950 transition-transform ${branding.hotel_module_enabled ? 'translate-x-[1.4rem]' : 'translate-x-[0.2rem]'}`} />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

interface SettingsPosKioskSectionProps {
  scanUrl: string;
  txt: (tr: string, en: string, el: string) => string;
}

export const SettingsPosKioskSection: React.FC<SettingsPosKioskSectionProps> = ({
  scanUrl,
  txt
}) => {
  const [copiedScanUrl, setCopiedScanUrl] = useState(false);

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm text-slate-900">
        <div className="flex items-center space-x-3 pb-4 border-b border-slate-100 mb-4">
          <div className="p-2.5 bg-amber-50 rounded-xl text-amber-600 border border-amber-200">
            <Scan className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900">
              {txt("Mağaza İçi 'Fiyat Gör' QR & Barkod Kiosk", "In-Store Price Check Kiosk", "Έλεγχος Τιμών QR & Barkod")}
            </h3>
            <p className="text-[10px] text-slate-500 font-bold uppercase">
              {txt('Müşteri Self-Servis Fiyat Tarayıcı', 'Customer Self-Service Price Scanner', 'Self-Service Έλεγχος')}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col items-center text-center">
            <QRCodeSVG
              value={scanUrl}
              size={120}
              level="H"
              includeMargin={true}
            />
            <span className="mt-2 text-[10px] font-mono font-bold text-slate-500 truncate max-w-[160px]">
              {scanUrl}
            </span>
          </div>

          <div className="md:col-span-2 space-y-3">
            <p className="text-xs text-slate-600 font-medium leading-relaxed">
              {txt("Müşterileriniz mağaza reyonlarındaki QR kodu okutarak barkod ile fiyat ve stok sorgular.", "Customers scan this QR code in-store to check prices.", "Οι πελάτες σαρώνουν το QR code για να δουν τις τιμές.")}
            </p>

            <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-2">
              <span className="text-xs font-mono text-indigo-600 font-bold truncate">
                {scanUrl}
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(scanUrl);
                  setCopiedScanUrl(true);
                  setTimeout(() => setCopiedScanUrl(false), 2000);
                }}
                className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-bold transition-all flex items-center gap-1 shrink-0 cursor-pointer"
              >
                {copiedScanUrl ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-slate-500" />}
                <span>{copiedScanUrl ? txt('Kopyalandı', 'Copied', 'Αντιγράφηκε') : txt('Kopyala', 'Copy', 'Αντιγραφή')}</span>
              </button>
            </div>

            <a
              href={scanUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold transition-all"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>{txt("Sayfayı Canlı Aç", "Open Scanner", "Άνοιγμα")}</span>
            </a>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
