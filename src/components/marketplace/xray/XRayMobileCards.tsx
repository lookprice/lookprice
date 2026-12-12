import React from "react";
import { AlertTriangle, ExternalLink } from "lucide-react";
import {
  formatWithCurrency,
  getProductChannelScenario,
  XRayCurrencyRates,
} from "./xrayPricingEngine";

interface XRayMobileCardsProps {
  products: any[];
  branding: any;
  rates: XRayCurrencyRates;
  isTr: boolean;
}

export const XRayMobileCards: React.FC<XRayMobileCardsProps> = ({
  products,
  branding,
  rates,
  isTr,
}) => {
  return (
    <div className="md:hidden space-y-2.5">
      {products.map((p, idx) => {
        const sc = getProductChannelScenario(p, branding, rates);
        const isHbLive = Boolean(p.is_hepsiburada_active);
        const isTyLive = Boolean(p.is_trendyol_active);
        const isN11Live = Boolean(p.is_n11_active);
        const isPzrLive = Boolean(p.is_pazarama_active);
        const isWebLive = Boolean(p.is_web_sale);
        const stockQty = parseFloat(p.stock_quantity || 0);

        return (
          <div
            key={p.id || idx}
            className={`rounded-2xl border p-3 space-y-2.5 transition-all ${
              sc.hasAnyUnderpriced
                ? "bg-rose-50/40 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/80"
                : "bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold text-slate-400 tabular-nums">
                    #{idx + 1}
                  </span>
                  {sc.hasAnyUnderpriced && (
                    <AlertTriangle className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                  )}
                  <h4 className="text-xs font-black text-slate-900 dark:text-white line-clamp-1">
                    {p.name}
                  </h4>
                </div>
                <div className="text-[10px] font-mono text-slate-400 flex items-center gap-1.5 mt-0.5">
                  <span>{p.barcode || p.sku || "Barkodsuz"}</span>
                  {isWebLive && (
                    <span className="text-indigo-600 dark:text-indigo-400 font-sans font-bold">
                      · Web Aktif
                    </span>
                  )}
                </div>
              </div>

              <span
                className={`px-2 py-0.5 rounded-lg font-black text-[10px] shrink-0 tabular-nums ${
                  stockQty <= 0
                    ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                    : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                }`}
              >
                {stockQty} {p.unit || "Adet"}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-950/80 border border-slate-100 dark:border-slate-800/80 text-[11px]">
              <div>
                <span className="text-[9px] font-bold text-slate-400 uppercase block">
                  {isTr ? "Alış Maliyeti" : "Cost"}
                </span>
                <span className="font-mono font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                  {formatWithCurrency(sc.costPrice, sc.costCurr)}
                </span>
                {sc.costCurr !== "TRY" && sc.costPrice > 0 && (
                  <span className="text-[9px] font-mono text-slate-400 block tabular-nums">
                    ≈{" "}
                    {sc.costPriceTry.toLocaleString("tr-TR", {
                      maximumFractionDigits: 0,
                    })}{" "}
                    ₺
                  </span>
                )}
              </div>

              <div className="text-right">
                <span className="text-[9px] font-bold text-slate-400 uppercase block">
                  {isTr ? "Web Satış" : "Web Price"}
                </span>
                <span className="font-mono font-black text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {formatWithCurrency(sc.rawWebPrice, sc.webCurr)}
                </span>
                {sc.webCurr !== "TRY" && sc.rawWebPrice > 0 && (
                  <span className="text-[9px] font-mono text-indigo-400 block tabular-nums">
                    ≈{" "}
                    {sc.webPriceTry.toLocaleString("tr-TR", {
                      maximumFractionDigits: 0,
                    })}{" "}
                    ₺
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[10px]">
              {/* Hepsiburada */}
              <div
                className={`p-2 rounded-xl border flex flex-col justify-between ${
                  !isHbLive
                    ? "bg-slate-50/50 dark:bg-slate-950/30 border-slate-100 dark:border-slate-800/50 opacity-60"
                    : sc.hbIsUnderpriced
                    ? "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800"
                    : "bg-orange-50/50 dark:bg-orange-950/20 border-orange-200/70 dark:border-orange-900/50"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-black text-orange-600 dark:text-orange-400">
                    Hepsiburada
                  </span>
                  {isHbLive && sc.hbUrl && (
                    <a
                      href={sc.hbUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-orange-600 p-0.5"
                    >
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                {isHbLive ? (
                  <div className="mt-1">
                    <div className="font-mono font-black text-xs text-slate-900 dark:text-white tabular-nums">
                      {sc.hbLivePrice.toLocaleString("tr-TR", {
                        minimumFractionDigits: 2,
                      })}{" "}
                      ₺
                    </div>
                    <div
                      className={`text-[9px] font-semibold tabular-nums ${
                        sc.hbIsUnderpriced
                          ? "text-rose-600 font-bold"
                          : "text-slate-400"
                      }`}
                    >
                      Hedef:{" "}
                      {sc.hbTargetPrice.toLocaleString("tr-TR", {
                        maximumFractionDigits: 0,
                      })}{" "}
                      ₺
                      {sc.hbIsUnderpriced &&
                        ` (-${sc.hbPriceDiff.toLocaleString("tr-TR", {
                          maximumFractionDigits: 0,
                        })}₺)`}
                    </div>
                  </div>
                ) : (
                  <span className="text-[9px] font-semibold text-slate-400 mt-1">
                    Pasif
                  </span>
                )}
              </div>

              {/* Amazon TR */}
              <div
                className={`p-2 rounded-xl border flex flex-col justify-between ${
                  !sc.isAmzLive
                    ? "bg-slate-50/50 dark:bg-slate-950/30 border-slate-100 dark:border-slate-800/50 opacity-60"
                    : sc.amzIsUnderpriced
                    ? "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800"
                    : "bg-amber-50/50 dark:bg-amber-950/20 border-amber-200/70 dark:border-amber-900/50"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-black text-amber-600 dark:text-amber-400">
                    Amazon TR
                  </span>
                  {sc.isAmzLive && sc.amzUrl && (
                    <a
                      href={sc.amzUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-amber-600 p-0.5"
                    >
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                {sc.isAmzLive ? (
                  <div className="mt-1">
                    <div className="font-mono font-black text-xs text-slate-900 dark:text-white tabular-nums">
                      {sc.amzLivePrice.toLocaleString("tr-TR", {
                        minimumFractionDigits: 2,
                      })}{" "}
                      ₺
                    </div>
                    <div
                      className={`text-[9px] font-semibold tabular-nums ${
                        sc.amzIsUnderpriced
                          ? "text-rose-600 font-bold"
                          : "text-slate-400"
                      }`}
                    >
                      Hedef:{" "}
                      {sc.amzTargetPrice.toLocaleString("tr-TR", {
                        maximumFractionDigits: 0,
                      })}{" "}
                      ₺
                      {sc.amzIsUnderpriced &&
                        ` (-${sc.amzPriceDiff.toLocaleString("tr-TR", {
                          maximumFractionDigits: 0,
                        })}₺)`}
                    </div>
                  </div>
                ) : (
                  <span className="text-[9px] font-semibold text-slate-400 mt-1">
                    Pasif
                  </span>
                )}
              </div>

              {/* N11 */}
              <div
                className={`p-2 rounded-xl border flex items-center justify-between ${
                  isN11Live
                    ? "bg-red-50/50 dark:bg-red-950/20 border-red-200/70 dark:border-red-900/50"
                    : "bg-slate-50/50 dark:bg-slate-950/30 border-slate-100 dark:border-slate-800/50 opacity-60"
                }`}
              >
                <span className="font-black text-red-600 dark:text-red-400">
                  N11
                </span>
                {isN11Live ? (
                  <span className="font-mono font-black text-[11px] text-slate-900 dark:text-white tabular-nums">
                    {sc.n11LivePrice.toLocaleString("tr-TR", {
                      maximumFractionDigits: 0,
                    })}{" "}
                    ₺
                  </span>
                ) : (
                  <span className="text-[9px] font-semibold text-slate-400">
                    Pasif
                  </span>
                )}
              </div>

              {/* Trendyol */}
              <div
                className={`p-2 rounded-xl border flex items-center justify-between ${
                  isTyLive || isPzrLive
                    ? "bg-orange-50/50 dark:bg-orange-950/20 border-orange-200/70 dark:border-orange-900/50"
                    : "bg-slate-50/50 dark:bg-slate-950/30 border-slate-100 dark:border-slate-800/50 opacity-60"
                }`}
              >
                <span className="font-black text-orange-500">Trendyol</span>
                {isTyLive ? (
                  <span className="font-mono font-black text-[11px] text-slate-900 dark:text-white tabular-nums">
                    {sc.tyLivePrice.toLocaleString("tr-TR", {
                      maximumFractionDigits: 0,
                    })}{" "}
                    ₺
                  </span>
                ) : (
                  <span className="text-[9px] font-semibold text-slate-400">
                    Pasif
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
