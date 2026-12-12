import React from "react";
import { Send } from "lucide-react";
import { TestSkuConfig } from "./useIntegratorHub";

interface IntegratorInventoryTabProps {
  customSku1: TestSkuConfig;
  setCustomSku1: (val: TestSkuConfig) => void;
  customSku2: TestSkuConfig;
  setCustomSku2: (val: TestSkuConfig) => void;
  listingTrackingId: string;
  listingTaskStatus: any;
  onSendSpecific: (productData: TestSkuConfig) => void;
  onSendBoth: () => void;
  onCheckListingStatus: (trackingId: string) => void;
}

export const IntegratorInventoryTab: React.FC<IntegratorInventoryTabProps> = ({
  customSku1,
  setCustomSku1,
  customSku2,
  setCustomSku2,
  listingTrackingId,
  listingTaskStatus,
  onSendSpecific,
  onSendBoth,
  onCheckListingStatus,
}) => {
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-bold text-base text-slate-900">
            Hepsiburada Fiyat & Stok Revizyon Testi (Inventory V2)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Gerçek SKU ve Satıcı Kodu eşleşmesiyle anlık fiyat/stok güncellemesi
          </p>
        </div>
        <button
          onClick={onSendBoth}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-2"
        >
          <Send className="w-4 h-4" /> Her İki Ürünü Birlikte Güncelle (SIT)
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Card 1 */}
        <div className="p-4 border border-slate-200 rounded-2xl bg-slate-50/70 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold px-2 py-0.5 bg-indigo-100 text-indigo-800 rounded-md">
              Varyantlı Ürün
            </span>
            <span className="text-[11px] font-mono text-slate-500">
              HB SKU:{" "}
              <strong className="text-slate-800">
                {customSku1.hepsiburadaSku}
              </strong>
            </span>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-900">{customSku1.name}</p>
            <p className="text-[11px] font-mono text-slate-500 mt-0.5">
              Barkod / Satıcı Kodu:{" "}
              <strong className="text-indigo-600">{customSku1.merchantSku}</strong>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <div>
              <label className="text-[10px] uppercase font-bold text-slate-500">
                Fiyat (TRY)
              </label>
              <input
                type="number"
                value={customSku1.price}
                onChange={(e) =>
                  setCustomSku1({ ...customSku1, price: Number(e.target.value) })
                }
                className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs font-bold text-slate-900"
              />
            </div>
            <div>
              <label className="text-[10px] uppercase font-bold text-slate-500">
                Stok Adedi
              </label>
              <input
                type="number"
                value={customSku1.stock}
                onChange={(e) =>
                  setCustomSku1({ ...customSku1, stock: Number(e.target.value) })
                }
                className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs font-bold text-slate-900"
              />
            </div>
          </div>

          <button
            onClick={() => onSendSpecific(customSku1)}
            className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" /> Fiyat & Stok Güncelle (SIT)
          </button>
        </div>

        {/* Card 2 */}
        <div className="p-4 border border-slate-200 rounded-2xl bg-slate-50/70 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md">
              Tekil Ürün
            </span>
            <span className="text-[11px] font-mono text-slate-500">
              HB SKU:{" "}
              <strong className="text-slate-800">
                {customSku2.hepsiburadaSku}
              </strong>
            </span>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-900">{customSku2.name}</p>
            <p className="text-[11px] font-mono text-slate-500 mt-0.5">
              Barkod / Satıcı Kodu:{" "}
              <strong className="text-emerald-600">
                {customSku2.merchantSku}
              </strong>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <div>
              <label className="text-[10px] uppercase font-bold text-slate-500">
                Fiyat (TRY)
              </label>
              <input
                type="number"
                value={customSku2.price}
                onChange={(e) =>
                  setCustomSku2({ ...customSku2, price: Number(e.target.value) })
                }
                className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs font-bold text-slate-900"
              />
            </div>
            <div>
              <label className="text-[10px] uppercase font-bold text-slate-500">
                Stok Adedi
              </label>
              <input
                type="number"
                value={customSku2.stock}
                onChange={(e) =>
                  setCustomSku2({ ...customSku2, stock: Number(e.target.value) })
                }
                className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs font-bold text-slate-900"
              />
            </div>
          </div>

          <button
            onClick={() => onSendSpecific(customSku2)}
            className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" /> Fiyat & Stok Güncelle (SIT)
          </button>
        </div>
      </div>

      {listingTrackingId && (
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm space-y-3">
          <div className="flex items-center justify-between">
            <p className="font-bold text-slate-800">
              Son Envanter Tracking ID:{" "}
              <span className="font-mono text-indigo-600 font-extrabold">
                {listingTrackingId}
              </span>
            </p>
            <button
              onClick={() => onCheckListingStatus(listingTrackingId)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm"
            >
              Durumu Sorgula
            </button>
          </div>
          {listingTaskStatus && (
            <pre className="mt-2 text-xs bg-slate-900 text-emerald-400 p-3.5 rounded-xl overflow-x-auto font-mono">
              {JSON.stringify(listingTaskStatus, null, 2)}
            </pre>
          )}
        </div>
      )}
    </div>
  );
};
