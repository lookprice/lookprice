import React from "react";
import { Printer, ChefHat, Wine, Usb, Network } from "lucide-react";
import type { StationKey, StationPrinterConfig } from "./types";

export interface StationPrinterCardProps {
  station: StationKey;
  stationConfig: StationPrinterConfig;
  localPrinters: string[];
  testingStation: StationKey | null;
  onUpdateStation: (station: StationKey, patch: Partial<StationPrinterConfig>) => void;
  onTestPrint: (station: StationKey) => void;
}

export const StationPrinterCard: React.FC<StationPrinterCardProps> = ({
  station,
  stationConfig: st,
  localPrinters,
  testingStation,
  onUpdateStation,
  onTestPrint,
}) => {
  const isKitchen = station === "kitchen";
  const Icon = isKitchen ? ChefHat : Wine;
  const accentBg = isKitchen
    ? "bg-orange-50 border-orange-200 text-orange-700"
    : "bg-sky-50 border-sky-200 text-sky-700";

  return (
    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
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
            onChange={(e) => onUpdateStation(station, { enabled: e.target.checked })}
            className="w-4 h-4 accent-indigo-600 cursor-pointer"
          />
          <span>Aktif</span>
        </label>
      </div>

      {/* Connection Type Toggle: USB vs Ethernet LAN */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onUpdateStation(station, { connectionType: "usb" })}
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
          onClick={() => onUpdateStation(station, { connectionType: "lan" })}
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
                onChange={(e) => onUpdateStation(station, { usbPrinterName: e.target.value })}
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
                    if (e.target.value) onUpdateStation(station, { usbPrinterName: e.target.value });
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
              onChange={(e) => onUpdateStation(station, { ip: e.target.value })}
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
              onChange={(e) => onUpdateStation(station, { port: Number(e.target.value) || 9100 })}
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
            onChange={(e) => onUpdateStation(station, { label: e.target.value })}
            maxLength={24}
            className="w-full px-2 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-900"
          />
        </div>
        <div className="w-24">
          <label className="text-[10px] font-black text-slate-600 uppercase block mb-1">Kağıt</label>
          <select
            value={st.paperWidthMm}
            onChange={(e) => onUpdateStation(station, { paperWidthMm: Number(e.target.value) === 58 ? 58 : 80 })}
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
            onChange={(e) => onUpdateStation(station, { copies: Number(e.target.value) === 2 ? 2 : 1 })}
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
            onChange={(e) => onUpdateStation(station, { cutPaper: e.target.checked })}
            className="w-3.5 h-3.5 accent-indigo-600"
          />
          <span>Oto-Kes</span>
        </label>
        <label className="flex items-center gap-1.5 px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-bold text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={st.buzzer}
            onChange={(e) => onUpdateStation(station, { buzzer: e.target.checked })}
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
          onClick={() => onTestPrint(station)}
          disabled={testingStation !== null}
          className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-lg text-xs font-black flex items-center gap-1.5 cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5 text-amber-400" />
          <span>{testingStation === station ? "Gönderiliyor..." : "Test Fişi Yazdır"}</span>
        </button>
      </div>
    </div>
  );
};
