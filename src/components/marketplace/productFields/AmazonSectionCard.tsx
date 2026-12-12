import React from "react";
import { Layers, Lock, ExternalLink, X } from "lucide-react";

export interface AmazonSectionCardProps {
  isTr: boolean;
  product: any;
  amzData: {
    asin: string;
    sku: string;
    productUrl: string;
  };
  amzAsinInput: string;
  amzLiveUrl: string | null;
  onAmzAsinChange: (val: string) => void;
}

export const AmazonSectionCard: React.FC<AmazonSectionCardProps> = ({
  isTr,
  product,
  amzData,
  amzAsinInput,
  amzLiveUrl,
  onAmzAsinChange,
}) => {
  return (
    <div className="p-3.5 bg-amber-50/40 dark:bg-amber-950/20 rounded-2xl border border-amber-200/90 dark:border-amber-900/50 space-y-2.5">
      <div className="flex items-center justify-between border-b border-amber-200/60 pb-2">
        <div className="flex items-center space-x-2">
          <div className="p-1.5 bg-amber-600 text-white rounded-lg shadow-2xs">
            <Layers className="h-3.5 w-3.5" />
          </div>
          <div>
            <span className="text-xs font-black text-amber-950 dark:text-amber-200 uppercase tracking-wider block">
              {isTr ? "Amazon TR Entegrasyonu" : "Amazon TR Integration"}
            </span>
          </div>
        </div>

        {product?.amazon_asin || amzData.asin ? (
          <span className="inline-flex items-center space-x-1 text-[10px] font-black px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-300">
            <Lock className="h-3 w-3 text-emerald-600" />
            <span>ASIN: {product?.amazon_asin || amzData.asin}</span>
          </span>
        ) : (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
            {isTr ? "ASIN Bekliyor" : "No ASIN"}
          </span>
        )}
      </div>

      <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-amber-200 dark:border-amber-800 space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-[10px] font-black text-slate-800 dark:text-slate-200 uppercase tracking-tight flex items-center gap-1.5">
            <Lock className="w-3 h-3 text-amber-600" />
            <span>{isTr ? "Amazon ASIN / Linki" : "Amazon ASIN / URL"}</span>
          </label>
          {amzLiveUrl && (
            <a
              href={amzLiveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[10px] font-bold text-amber-600 hover:text-amber-800 dark:text-amber-400 flex items-center gap-1 hover:underline"
            >
              <span>{isTr ? "Amazon İlanını Aç" : "Open Amazon"}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <input
            type="text"
            placeholder={isTr ? "örn: B07QJ32SJR veya https://www.amazon.com.tr/dp/B07QJ32SJR" : "e.g. B07QJ32SJR or Amazon URL"}
            value={amzAsinInput}
            onChange={(e) => onAmzAsinChange(e.target.value)}
            className="flex-1 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono font-bold text-slate-900 dark:text-slate-100 focus:bg-white focus:border-amber-500 outline-none"
          />
          {amzAsinInput && (
            <button
              type="button"
              onClick={() => onAmzAsinChange("")}
              className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title={isTr ? "ASIN Temizle" : "Clear"}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <p className="text-[9px] text-slate-500 dark:text-slate-400">
          {isTr
            ? "Aktif ürünün ASIN kodunu veya linkini buraya yapıştırarak ürünü canlı Amazon ilanına bağlayabilirsiniz."
            : "Paste the Amazon ASIN or URL to connect this product directly to the Amazon listing."}
        </p>
      </div>
    </div>
  );
};
