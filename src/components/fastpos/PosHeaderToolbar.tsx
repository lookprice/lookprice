import React, { useEffect, useRef } from "react";
import {
  ArrowLeft,
  ShoppingCart,
  Coffee,
  Tag,
  QrCode,
  Calendar,
  Printer,
  Flame,
  Calculator,
  PauseCircle,
  Zap,
  ChevronDown,
  Wrench,
} from "lucide-react";

export interface PosHeaderToolbarProps {
  lang: string;
  isCafeRestaurant: boolean;
  selectedTable: string | null;
  activeSaleId: number | null;
  setSelectedTable: (table: string | null) => void;
  setActiveSaleId: (id: number | null) => void;
  setCart: (cart: any[]) => void;
  fetchPendingSales: () => void;
  tableNicknames: Record<string, string>;
  setActiveNicknameModal: (table: string | null) => void;
  setActiveNicknameInput: (input: string) => void;
  branding: any;
  showCafeTools: boolean;
  setShowCafeTools: (show: boolean) => void;
  setShowQrModal: (show: boolean) => void;
  setShowReportModal: (show: boolean) => void;
  setPrinterDiagStep: (step: any) => void;
  setShowPrinterDiagnosticModal: (show: boolean) => void;
  setShowHappyHourModal: (show: boolean) => void;
  isHappyHourActive: boolean;
  bridgeDetected: boolean | null;
  bridgeHealth?: {
    online?: boolean;
    pcMode?: boolean;
    paperOk?: boolean;
    transport?: string;
    simulated?: boolean;
  } | null;
  parkedCount?: number;
  onOpenParkedCarts?: () => void;
  onOpenQuickKeysManager?: () => void;
  touchNumpadEnabled?: boolean;
  onToggleTouchNumpad?: () => void;
  horecaPrintAlertCount?: number;
  onOpenHorecaPrintQueue?: () => void;
}

export const PosHeaderToolbar: React.FC<PosHeaderToolbarProps> = ({
  lang,
  isCafeRestaurant,
  selectedTable,
  activeSaleId,
  setSelectedTable,
  setActiveSaleId,
  setCart,
  fetchPendingSales,
  tableNicknames,
  setActiveNicknameModal,
  setActiveNicknameInput,
  branding,
  showCafeTools,
  setShowCafeTools,
  setShowQrModal,
  setShowReportModal,
  setPrinterDiagStep,
  setShowPrinterDiagnosticModal,
  setShowHappyHourModal,
  isHappyHourActive,
  bridgeDetected,
  bridgeHealth,
  parkedCount = 0,
  onOpenParkedCarts,
  onOpenQuickKeysManager,
  touchNumpadEnabled = true,
  onToggleTouchNumpad,
  horecaPrintAlertCount = 0,
  onOpenHorecaPrintQueue,
}) => {
  const actionsMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!showCafeTools) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        actionsMenuRef.current &&
        !actionsMenuRef.current.contains(event.target as Node)
      ) {
        setShowCafeTools(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShowCafeTools(false);
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showCafeTools, setShowCafeTools]);

  return (
    <div className="bg-white px-2.5 py-1.5 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between gap-2 shrink-0 min-w-0">
      {/* Left: Back + Active Table / Store Title */}
      <div className="flex items-center gap-2 min-w-0 flex-1">
        {isCafeRestaurant && selectedTable !== null && (
          <button
            type="button"
            onClick={() => {
              setSelectedTable(null);
              setActiveSaleId(null);
              setCart([]);
              fetchPendingSales();
            }}
            className="h-7 w-7 hover:bg-slate-100 text-slate-600 hover:text-slate-900 rounded-lg transition-all flex items-center justify-center border border-slate-200 shadow-2xs cursor-pointer shrink-0"
            title={lang === "tr" ? "Masalara Geri Dön" : "Back to Tables"}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
        )}
        <div className="h-7 w-7 bg-indigo-50 rounded-lg flex items-center justify-center text-indigo-600 border border-indigo-100 shrink-0">
          {isCafeRestaurant && selectedTable !== null ? (
            <Coffee className="h-3.5 w-3.5 text-rose-500" />
          ) : (
            <ShoppingCart className="h-3.5 w-3.5" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <h2 className="text-xs font-black text-slate-800 uppercase tracking-tight leading-tight truncate">
              {isCafeRestaurant && selectedTable !== null
                ? `${selectedTable} ${
                    activeSaleId !== null
                      ? `(${lang === "tr" ? "Açık Adisyon" : "Open Bill"})`
                      : `(${lang === "tr" ? "Yeni Sipariş" : "New Order"})`
                  }`
                : branding?.store_name ||
                  branding?.name ||
                  (lang === "tr" ? "Seçkin Mağaza" : "Premium Store")}
            </h2>

            {isCafeRestaurant &&
              selectedTable !== null &&
              (() => {
                const cleanNum = selectedTable.replace(/^Masa\s+/i, "").trim();
                const nick =
                  tableNicknames[cleanNum] || tableNicknames[selectedTable];
                return (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveNicknameModal(selectedTable);
                      setActiveNicknameInput(nick || "");
                    }}
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-black flex items-center gap-1 transition-all cursor-pointer shrink-0 whitespace-nowrap ${
                      nick
                        ? "bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-200 shadow-2xs"
                        : "bg-slate-100 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 border border-slate-200"
                    }`}
                    title={
                      lang === "tr"
                        ? "Masa Takma Adı / Müşteri Notu Düzenle"
                        : "Edit Table Nickname / Note"
                    }
                  >
                    <Tag className="h-2.5 w-2.5 text-amber-600 shrink-0" />
                    <span className="max-w-[90px] truncate">
                      {nick ||
                        (lang === "tr" ? "+ Not" : "+ Note")}
                    </span>
                  </button>
                );
              })()}
          </div>
          <p className="text-[10px] text-slate-400 font-medium leading-none mt-0.5 truncate">
            {isCafeRestaurant && selectedTable !== null
              ? branding?.store_name ||
                branding?.name ||
                (lang === "tr" ? "Seçkin Restoran" : "Premium Restaurant")
              : lang === "tr"
              ? "Hızlı Satış & POS Terminali"
              : "Quick Sales & POS Terminal"}
          </p>
        </div>
      </div>

      {/* Right: Single-Row Controls (Askıda + Günlük Kasa Raporu [icon only] + İşlemler dropdown) */}
      <div className="flex items-center gap-1.5 shrink-0 flex-nowrap">
        {/* Bridge / OKC Compact Status Indicator */}
        {(branding?.pos_bridge_enabled || branding?.fiscal_active) &&
          (() => {
            const isPaperOut = bridgeHealth?.paperOk === false;
            const isSim = Boolean(
              branding?.pos_bridge_settings?.allow_simulation &&
                !bridgeDetected &&
                !bridgeHealth?.online
            );
            const isReady =
              Boolean(bridgeDetected || bridgeHealth?.online) && !isPaperOut;
            return (
              <button
                type="button"
                onClick={() => {
                  setPrinterDiagStep("idle");
                  setShowPrinterDiagnosticModal(true);
                }}
                className={`px-2 py-1 rounded-lg border text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-all whitespace-nowrap shrink-0 ${
                  isPaperOut
                    ? "bg-amber-50 border-amber-200 text-amber-800"
                    : isReady
                    ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                    : isSim
                    ? "bg-indigo-50 border-indigo-200 text-indigo-700"
                    : "bg-rose-50 border-rose-200 text-rose-700"
                }`}
                title={
                  lang === "tr"
                    ? "ÖKC & Köprü Tanı Ekranını Aç"
                    : "Open OKC & Bridge Diagnostics"
                }
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                    isPaperOut
                      ? "bg-amber-500"
                      : isReady
                      ? "bg-emerald-500"
                      : isSim
                      ? "bg-indigo-500"
                      : "bg-rose-500"
                  }`}
                />
                <span className="hidden xl:inline">
                  {isPaperOut
                    ? lang === "tr"
                      ? "ÖKC Kağıt Bitti"
                      : "Paper Out"
                    : isReady
                    ? lang === "tr"
                      ? "ÖKC Hazır"
                      : "OKC Ready"
                    : isSim
                    ? lang === "tr"
                      ? "ÖKC Sim"
                      : "OKC Sim"
                    : lang === "tr"
                    ? "Köprü Yok"
                    : "Disconnected"}
                </span>
              </button>
            );
          })()}

        {/* Parked / Held Customer Carts (Always Outside) */}
        {onOpenParkedCarts && (
          <button
            type="button"
            onClick={onOpenParkedCarts}
            className={`px-2 py-1.5 rounded-lg border text-xs font-black transition-all shadow-2xs active:scale-95 cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 ${
              parkedCount > 0
                ? "bg-amber-100 hover:bg-amber-200 text-amber-950 border-amber-300"
                : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
            }`}
            title={
              lang === "tr"
                ? "Askıya alınan müşteri sepetlerini aç"
                : "Open parked carts"
            }
          >
            <PauseCircle
              className={`h-3.5 w-3.5 shrink-0 ${
                parkedCount > 0 ? "text-amber-700" : "text-slate-500"
              }`}
            />
            <span>{lang === "tr" ? "Askıda" : "Parked"}</span>
            {parkedCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-amber-600 text-white text-[10px] font-black leading-tight">
                {parkedCount}
              </span>
            )}
          </button>
        )}

        {/* Daily Cash Report (Icon Only, Always Outside) */}
        <button
          type="button"
          onClick={() => setShowReportModal(true)}
          className="h-8 w-8 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg border border-indigo-500 transition-all shadow-xs active:scale-95 cursor-pointer flex items-center justify-center shrink-0"
          title={
            lang === "tr"
              ? "Günlük Kasa Raporu (Z-Raporu)"
              : "Daily Cash Report (Z-Report)"
          }
          aria-label={
            lang === "tr"
              ? "Günlük Kasa Raporu (Z-Raporu)"
              : "Daily Cash Report (Z-Report)"
          }
        >
          <Calendar className="h-4 w-4" />
        </button>

        {/* "İşlemler" Dropdown Menu (Contains Hızlı Tuşlar, Numpad, Mutfak/Bar, QR, Yazıcı Tanı, Happy Hour) */}
        <div className="relative shrink-0" ref={actionsMenuRef}>
          <button
            type="button"
            onClick={() => setShowCafeTools(!showCafeTools)}
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-all shadow-2xs active:scale-95 cursor-pointer flex items-center gap-1 whitespace-nowrap ${
              showCafeTools
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
            }`}
            title={lang === "tr" ? "İşlemler ve Araçlar" : "Actions & Tools"}
          >
            <span>{lang === "tr" ? "İşlemler" : "Actions"}</span>
            {isCafeRestaurant && horecaPrintAlertCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[10px] font-black leading-tight">
                {horecaPrintAlertCount}
              </span>
            )}
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-150 ${
                showCafeTools ? "rotate-180" : ""
              }`}
            />
          </button>

          {showCafeTools && (
            <div className="absolute right-0 top-full mt-1.5 w-60 bg-white rounded-xl border border-slate-200 shadow-xl p-1.5 z-50 space-y-0.5">
              {onOpenQuickKeysManager && (
                <button
                  type="button"
                  onClick={() => {
                    setShowCafeTools(false);
                    onOpenQuickKeysManager();
                  }}
                  className="w-full px-2.5 py-2 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-100 flex items-center justify-between gap-2 transition-colors cursor-pointer text-left"
                >
                  <span className="flex items-center gap-2">
                    <Zap className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                    <span>{lang === "tr" ? "Hızlı Tuşlar" : "Quick Keys"}</span>
                  </span>
                </button>
              )}

              {onToggleTouchNumpad && (
                <button
                  type="button"
                  onClick={() => {
                    onToggleTouchNumpad();
                  }}
                  className="w-full px-2.5 py-2 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-100 flex items-center justify-between gap-2 transition-colors cursor-pointer text-left"
                >
                  <span className="flex items-center gap-2">
                    <Calculator
                      className={`h-3.5 w-3.5 shrink-0 ${
                        touchNumpadEnabled ? "text-sky-600" : "text-slate-400"
                      }`}
                    />
                    <span>{lang === "tr" ? "Numpad" : "Touch Numpad"}</span>
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-black ${
                      touchNumpadEnabled
                        ? "bg-sky-100 text-sky-800"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {touchNumpadEnabled
                      ? lang === "tr"
                        ? "Açık"
                        : "On"
                      : lang === "tr"
                      ? "Kapalı"
                      : "Off"}
                  </span>
                </button>
              )}

              {isCafeRestaurant && onOpenHorecaPrintQueue && (
                <button
                  type="button"
                  onClick={() => {
                    setShowCafeTools(false);
                    onOpenHorecaPrintQueue();
                  }}
                  className="w-full px-2.5 py-2 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-100 flex items-center justify-between gap-2 transition-colors cursor-pointer text-left"
                >
                  <span className="flex items-center gap-2">
                    <Printer
                      className={`h-3.5 w-3.5 shrink-0 ${
                        horecaPrintAlertCount > 0
                          ? "text-rose-600"
                          : "text-emerald-600"
                      }`}
                    />
                    <span>
                      {lang === "tr" ? "Mutfak / Bar" : "Kitchen / Bar"}
                    </span>
                  </span>
                  {horecaPrintAlertCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black leading-none">
                      {horecaPrintAlertCount}
                    </span>
                  )}
                </button>
              )}

              <div className="my-1 border-t border-slate-100" />

              {isCafeRestaurant && (
                <button
                  type="button"
                  onClick={() => {
                    setShowCafeTools(false);
                    setShowQrModal(true);
                  }}
                  className="w-full px-2.5 py-2 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-2 transition-colors cursor-pointer text-left"
                >
                  <QrCode className="h-3.5 w-3.5 text-rose-600 shrink-0" />
                  <span>
                    {lang === "tr"
                      ? "Masa QR & Barkod"
                      : "Table QR & Barcodes"}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setShowCafeTools(false);
                  setPrinterDiagStep("idle");
                  setShowPrinterDiagnosticModal(true);
                }}
                className="w-full px-2.5 py-2 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-2 transition-colors cursor-pointer text-left"
              >
                <Wrench className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                <span>
                  {lang === "tr"
                    ? "Yazıcı & ÖKC Tanısı"
                    : "Printer & OKC Diagnosis"}
                </span>
              </button>

              {isCafeRestaurant && (
                <button
                  type="button"
                  onClick={() => {
                    setShowCafeTools(false);
                    setShowHappyHourModal(true);
                  }}
                  className="w-full px-2.5 py-2 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-100 flex items-center justify-between gap-2 transition-colors cursor-pointer text-left"
                >
                  <span className="flex items-center gap-2">
                    <Flame
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isHappyHourActive ? "text-rose-600" : "text-indigo-600"
                      }`}
                    />
                    <span>{lang === "tr" ? "Happy Hour" : "Happy Hour"}</span>
                  </span>
                  {isHappyHourActive && (
                    <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-black">
                      {lang === "tr" ? "Aktif" : "Active"}
                    </span>
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
