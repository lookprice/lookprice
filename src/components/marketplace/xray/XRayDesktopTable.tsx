import React from "react";
import {
  AlertTriangle,
  Barcode,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import {
  formatWithCurrency,
  getProductChannelScenario,
  XRayCurrencyRates,
} from "./xrayPricingEngine";

interface XRayDesktopTableProps {
  products: any[];
  branding: any;
  rates: XRayCurrencyRates;
  isTr: boolean;
}

export const XRayDesktopTable: React.FC<XRayDesktopTableProps> = ({
  products,
  branding,
  rates,
  isTr,
}) => {
  return (
    <div className="hidden md:block overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-black uppercase tracking-wider text-[10px]">
            <th className="p-3">#</th>
            <th className="p-3">
              {isTr ? "Ürün Adı & Barkod" : "Product Name & Barcode"}
            </th>
            <th className="p-3 text-center">
              {isTr ? "Reel Stok" : "Stock Qty"}
            </th>
            <th className="p-3 text-right">
              {isTr ? "Alış Maliyeti" : "Cost"}
            </th>
            <th className="p-3 text-right">
              {isTr ? "Web Satış Bedeli" : "Web Price"}
            </th>
            <th className="p-3 text-center">Hepsiburada (Canlı / Strateji)</th>
            <th className="p-3 text-center">Amazon TR (Canlı / Strateji)</th>
            <th className="p-3 text-center">Trendyol (Canlı / Strateji)</th>
            <th className="p-3 text-center">N11 (Canlı / Strateji)</th>
            <th className="p-3 text-center">Pazarama</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
          {products.map((p, idx) => {
            const sc = getProductChannelScenario(p, branding, rates);
            const isHbLive = Boolean(p.is_hepsiburada_active);
            const isTyLive = Boolean(p.is_trendyol_active);
            const isN11Live = Boolean(p.is_n11_active);
            const isPzrLive = Boolean(p.is_pazarama_active);
            const isWebLive = Boolean(p.is_web_sale);
            const stockQty = parseFloat(p.stock_quantity || 0);

            return (
              <tr
                key={p.id || idx}
                className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors ${
                  sc.hasAnyUnderpriced ? "bg-rose-50/30 dark:bg-rose-950/20" : ""
                }`}
              >
                <td className="p-3 font-bold text-slate-400 tabular-nums">
                  {idx + 1}
                </td>
                <td className="p-3">
                  <div className="font-black text-slate-900 dark:text-white max-w-xs truncate flex items-center gap-1.5">
                    {sc.hasAnyUnderpriced && (
                      <span
                        title={
                          isTr
                            ? "Pazaryerinde fiyatı formüle göre düşük kalmış!"
                            : "Underpriced in marketplace!"
                        }
                      >
                        <AlertTriangle className="h-3.5 w-3.5 text-rose-500 shrink-0 inline" />
                      </span>
                    )}
                    <span className="truncate">{p.name}</span>
                  </div>
                  <div className="text-[10px] font-mono text-slate-400 flex items-center gap-1 mt-0.5">
                    <Barcode className="h-3 w-3" />
                    <span>{p.barcode || p.sku || "N/A"}</span>
                  </div>
                </td>
                <td className="p-3 text-center">
                  <span
                    className={`inline-flex px-2 py-0.5 rounded-md font-black text-xs tabular-nums ${
                      stockQty <= 0
                        ? "bg-rose-100 text-rose-800 border border-rose-300"
                        : "bg-emerald-100 text-emerald-800 border border-emerald-300"
                    }`}
                  >
                    {stockQty} {p.unit || "Adet"}
                  </span>
                </td>

                {/* Cost Price */}
                <td className="p-3 text-right font-mono tabular-nums">
                  <div className="font-bold text-slate-700 dark:text-slate-200">
                    {formatWithCurrency(sc.costPrice, sc.costCurr)}
                  </div>
                  {sc.costCurr !== "TRY" && sc.costPrice > 0 && (
                    <div className="text-[10px] text-slate-400 font-semibold">
                      ≈{" "}
                      {sc.costPriceTry.toLocaleString("tr-TR", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{" "}
                      ₺
                    </div>
                  )}
                </td>

                {/* Web Price */}
                <td className="p-3 text-right font-mono tabular-nums">
                  <div className="font-black text-indigo-600 dark:text-indigo-400">
                    {formatWithCurrency(sc.rawWebPrice, sc.webCurr)}
                  </div>
                  {sc.webCurr !== "TRY" && sc.rawWebPrice > 0 && (
                    <div className="text-[10px] text-indigo-400 dark:text-indigo-300 font-semibold">
                      ≈{" "}
                      {sc.webPriceTry.toLocaleString("tr-TR", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{" "}
                      ₺
                    </div>
                  )}
                  <div className="text-[9px] font-bold text-slate-400 mt-0.5">
                    {isWebLive
                      ? isTr
                        ? "Web'de Aktif"
                        : "Web Live"
                      : isTr
                      ? "Web Pasif"
                      : "Web Off"}
                  </div>
                </td>

                {/* Hepsiburada */}
                <td className="p-3 text-center">
                  {isHbLive ? (
                    <div className="space-y-1">
                      <div className="flex items-center justify-center gap-1">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-black tabular-nums ${
                            sc.hbIsUnderpriced
                              ? "bg-rose-100 text-rose-900 border border-rose-300"
                              : "bg-orange-100 text-orange-900 border border-orange-300"
                          }`}
                        >
                          <CheckCircle2 className="h-3 w-3 text-orange-600 shrink-0" />
                          <span>
                            {sc.hbLivePrice.toLocaleString("tr-TR", {
                              minimumFractionDigits: 2,
                            })}{" "}
                            ₺
                          </span>
                        </span>
                        {sc.hbUrl && (
                          <a
                            href={sc.hbUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-orange-600 hover:text-orange-800 p-0.5"
                          >
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                      {sc.hbIsUnderpriced ? (
                        <div className="text-[9px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded inline-block tabular-nums">
                          ⚠️ Hedef:{" "}
                          {sc.hbTargetPrice.toLocaleString("tr-TR", {
                            minimumFractionDigits: 2,
                          })}{" "}
                          ₺ (-
                          {sc.hbPriceDiff.toLocaleString("tr-TR", {
                            minimumFractionDigits: 2,
                          })}{" "}
                          ₺)
                        </div>
                      ) : (
                        <div className="text-[8px] font-medium text-slate-400 tabular-nums">
                          Hedef:{" "}
                          {sc.hbTargetPrice.toLocaleString("tr-TR", {
                            minimumFractionDigits: 2,
                          })}{" "}
                          ₺
                        </div>
                      )}
                    </div>
                  ) : (
                    <span className="text-[10px] font-bold text-slate-400">
                      Pasif
                    </span>
                  )}
                </td>

                {/* Amazon TR */}
                <td className="p-3 text-center">
                  {sc.isAmzLive ? (
                    <div className="space-y-1">
                      <div className="flex items-center justify-center gap-1">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-black tabular-nums ${
                            sc.amzIsUnderpriced
                              ? "bg-rose-100 text-rose-900 border border-rose-300"
                              : "bg-amber-100 text-amber-900 border border-amber-300"
                          }`}
                        >
                          <CheckCircle2 className="h-3 w-3 text-amber-600 shrink-0" />
                          <span>
                            {sc.amzLivePrice.toLocaleString("tr-TR", {
                              minimumFractionDigits: 2,
                            })}{" "}
                            ₺
                          </span>
                        </span>
                        {sc.amzUrl && (
                          <a
                            href={sc.amzUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-amber-600 hover:text-amber-800 p-0.5"
                          >
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                      {sc.amzIsUnderpriced ? (
                        <div className="text-[9px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded inline-block tabular-nums">
                          ⚠️ Hedef:{" "}
                          {sc.amzTargetPrice.toLocaleString("tr-TR", {
                            minimumFractionDigits: 2,
                          })}{" "}
                          ₺ (-
                          {sc.amzPriceDiff.toLocaleString("tr-TR", {
                            minimumFractionDigits: 2,
                          })}{" "}
                          ₺)
                        </div>
                      ) : (
                        <div className="text-[8px] font-medium text-slate-400 tabular-nums">
                          Hedef:{" "}
                          {sc.amzTargetPrice.toLocaleString("tr-TR", {
                            minimumFractionDigits: 2,
                          })}{" "}
                          ₺
                        </div>
                      )}
                    </div>
                  ) : (
                    <span className="text-[10px] font-bold text-slate-400">
                      Pasif
                    </span>
                  )}
                </td>

                {/* Trendyol */}
                <td className="p-3 text-center">
                  {isTyLive ? (
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black tabular-nums ${
                        sc.tyIsUnderpriced
                          ? "bg-rose-100 text-rose-900 border border-rose-300"
                          : "bg-orange-50 text-orange-800 border border-orange-200"
                      }`}
                    >
                      <CheckCircle2 className="h-3 w-3 text-orange-500 shrink-0" />
                      <span>
                        {sc.tyLivePrice.toLocaleString("tr-TR", {
                          minimumFractionDigits: 2,
                        })}{" "}
                        ₺
                      </span>
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold text-slate-400">
                      Pasif
                    </span>
                  )}
                </td>

                {/* N11 */}
                <td className="p-3 text-center">
                  {isN11Live ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-red-50 text-red-800 border border-red-200 rounded-md text-[10px] font-black tabular-nums">
                      <CheckCircle2 className="h-3 w-3 text-red-500 shrink-0" />
                      <span>
                        {sc.n11LivePrice.toLocaleString("tr-TR", {
                          minimumFractionDigits: 2,
                        })}{" "}
                        ₺
                      </span>
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold text-slate-400">
                      Pasif
                    </span>
                  )}
                </td>

                {/* Pazarama */}
                <td className="p-3 text-center">
                  {isPzrLive ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-800 border border-blue-200 rounded-md text-[10px] font-black tabular-nums">
                      <CheckCircle2 className="h-3 w-3 text-blue-500 shrink-0" />
                      <span>
                        {sc.pzrLivePrice.toLocaleString("tr-TR", {
                          minimumFractionDigits: 2,
                        })}{" "}
                        ₺
                      </span>
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold text-slate-400">
                      Pasif
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
