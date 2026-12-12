import React from "react";
import {
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Send,
  Sparkles,
} from "lucide-react";

interface IntegratorCatalogTabProps {
  fetchingCategories: boolean;
  categories: any[];
  selectedCategoryId: string;
  setSelectedCategoryId: (id: string) => void;
  categoryAttributes: any[];
  fetchingAttributes: boolean;
  catalogSending: boolean;
  useUniqueBarcode: boolean;
  setUseUniqueBarcode: (val: boolean) => void;
  catalogTrackingId: string;
  catalogTaskStatus: any;
  onFetchCategories: () => void;
  onFetchAttributes: (categoryId: string) => void;
  onSendSingle: () => void;
  onSendVariant: () => void;
  onCheckStatus: (trackingId: string) => void;
}

export const IntegratorCatalogTab: React.FC<IntegratorCatalogTabProps> = ({
  fetchingCategories,
  categories,
  selectedCategoryId,
  setSelectedCategoryId,
  categoryAttributes,
  fetchingAttributes,
  catalogSending,
  useUniqueBarcode,
  setUseUniqueBarcode,
  catalogTrackingId,
  catalogTaskStatus,
  onFetchCategories,
  onFetchAttributes,
  onSendSingle,
  onSendVariant,
  onCheckStatus,
}) => {
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="p-4 bg-indigo-50/50 border border-indigo-100 rounded-2xl space-y-2">
        <div className="flex items-center gap-2 text-indigo-900 font-bold text-sm">
          <Sparkles className="w-4 h-4 text-indigo-600" />
          <span>Hepsiburada Katalog Entegrasyon & Onay Protokolü</span>
        </div>
        <p className="text-xs text-indigo-800 leading-relaxed">
          Hepsiburada test onayında <strong>en az 1 tekil</strong> ve{" "}
          <strong>1 varyantlı ürün (ortak variantGroupID ile)</strong>{" "}
          gönderilmelidir. Test ortamı (SIT) kategori ağacı canlı ortamdan
          farklıdır.
        </p>
      </div>

      {/* 1.1 Category & Attribute Explorer */}
      <div className="p-4 border border-slate-200 rounded-2xl space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-sm font-bold text-slate-900">
              SIT Yaprak Kategoriler & Zorunlu Özellikler
            </h4>
            <p className="text-xs text-slate-500">
              Hepsiburada SIT ortamında onaylanan aktif yaprak (leaf) kategoriler
            </p>
          </div>
          <button
            onClick={onFetchCategories}
            disabled={fetchingCategories}
            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${fetchingCategories ? "animate-spin" : ""}`}
            />
            {fetchingCategories ? "Çekiliyor..." : "Kategorileri Yenile"}
          </button>
        </div>

        <div className="space-y-3 pt-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold text-slate-600">
                  Onaylı Yaprak Kategori Seçimi
                </label>
                <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-semibold border border-emerald-200">
                  Leaf & Available Aktif
                </span>
              </div>
              <div className="flex gap-1.5">
                <select
                  className="w-full border border-slate-200 p-2 rounded-xl text-xs bg-white font-medium truncate"
                  value={selectedCategoryId}
                  onChange={(e) => {
                    setSelectedCategoryId(e.target.value);
                    onFetchAttributes(e.target.value);
                  }}
                >
                  <option value="">Kategori seçiniz...</option>
                  {categories.map((c: any) => {
                    const pathText = Array.isArray(c.paths)
                      ? c.paths.join(" > ")
                      : c.paths || c.name || c.displayName;
                    return (
                      <option
                        key={c.categoryId || c.id}
                        value={c.categoryId || c.id}
                      >
                        {c.displayName || c.name} (ID: {c.categoryId || c.id}){" "}
                        {pathText ? `- ${pathText}` : ""}
                      </option>
                    );
                  })}
                </select>
                <input
                  type="text"
                  placeholder="ID"
                  className="w-24 border border-slate-200 p-2 rounded-xl text-xs font-mono bg-white text-center font-bold"
                  value={selectedCategoryId}
                  onChange={(e) => {
                    setSelectedCategoryId(e.target.value);
                    onFetchAttributes(e.target.value);
                  }}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-600">
                Zorunlu / Seçili Özellikler
              </label>
              <div className="p-2 border border-slate-200 rounded-xl text-xs bg-slate-50 min-h-[40px] max-h-32 overflow-y-auto">
                {fetchingAttributes ? (
                  <span className="text-slate-400">Özellikler yükleniyor...</span>
                ) : categoryAttributes.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {categoryAttributes.map((attr: any, idx: number) => (
                      <span
                        key={idx}
                        className={`text-[10px] px-2 py-0.5 rounded font-mono ${
                          attr.mandatory
                            ? "bg-rose-100 text-rose-800 font-bold"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {attr.name || attr.attributeName}{" "}
                        {attr.mandatory ? "*" : ""}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="text-slate-400 text-[11px]">
                    Kategori seçildiğinde zorunlu nitelikler otomatik doldurulur ve
                    gönderime eklenir.
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between p-2.5 bg-indigo-50/70 border border-indigo-100 rounded-xl text-xs">
            <label className="flex items-center gap-2 cursor-pointer select-none font-medium text-indigo-950">
              <input
                type="checkbox"
                checked={useUniqueBarcode}
                onChange={(e) => setUseUniqueBarcode(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
              />
              <span>
                Her test gönderiminde <strong>benzersiz rastgele barkod/SKU</strong>{" "}
                üret (Hepsiburada "Barcode must be unique" hatasını önler)
              </span>
            </label>
          </div>
        </div>
      </div>

      {/* 1.2 Send Test Catalog Products */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 border border-slate-200 rounded-2xl bg-slate-50/70 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold px-2 py-0.5 bg-indigo-100 text-indigo-800 rounded-md">
              1. Adım: Tekil Ürün Testi
            </span>
            <span className="text-[11px] font-mono text-slate-500">
              LookPrice Tekil Ürün
            </span>
          </div>
          <div className="text-xs space-y-1">
            <p className="font-bold text-slate-900">LookPrice SIT Test Ürünü</p>
            <p className="text-slate-500">
              Seçili Kategori ID:{" "}
              <strong className="text-indigo-600 font-mono">
                {selectedCategoryId || 26012174}
              </strong>
            </p>
            <p className="text-slate-500">Fiyat: 349 TRY | Stok: 45 Adet</p>
          </div>
          <button
            onClick={onSendSingle}
            disabled={catalogSending}
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" /> Tekil Test Ürününü Kataloğa Gönder
            (SIT)
          </button>
        </div>

        <div className="p-4 border border-slate-200 rounded-2xl bg-slate-50/70 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md">
              2. Adım: Varyantlı Ürün Grubu Testi
            </span>
            <span className="text-[11px] font-mono text-slate-500">
              LookPrice Varyant Grubu
            </span>
          </div>
          <div className="text-xs space-y-1">
            <p className="font-bold text-slate-900">
              LookPrice Varyantlı Ürün Grubu (Siyah & Gri Varyantları)
            </p>
            <p className="text-slate-500">
              Seçili Kategori ID:{" "}
              <strong className="text-emerald-600 font-mono">
                {selectedCategoryId || 26012174}
              </strong>
            </p>
            <p className="text-slate-500">
              Ortak Grup ID: Otomatik{" "}
              <strong className="text-slate-700 font-mono">variantGroupID</strong>{" "}
              ile bağlanır
            </p>
          </div>
          <button
            onClick={onSendVariant}
            disabled={catalogSending}
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" /> Varyantlı Grubu Kataloğa Gönder (SIT)
          </button>
        </div>
      </div>

      {/* Catalog Tracking Status */}
      {catalogTrackingId && (
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-bold text-slate-800">
                Aktif Katalog Tracking ID:{" "}
                <span className="font-mono text-indigo-600 font-extrabold">
                  {catalogTrackingId}
                </span>
              </p>
              <p className="text-xs text-slate-500">
                Hepsiburada ürün aktarım ve onay motoru durum kontrolü
              </p>
            </div>
            <button
              onClick={() => onCheckStatus(catalogTrackingId)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Onay Durumunu Sorgula
            </button>
          </div>

          {catalogTaskStatus && (
            <div className="space-y-2">
              {Array.isArray(catalogTaskStatus.data) &&
                catalogTaskStatus.data.length > 0 && (
                  <div className="space-y-2">
                    {catalogTaskStatus.data.map((item: any, idx: number) => {
                      const isSuccess = item.importStatus === "SUCCESS";
                      const isFailed = item.importStatus === "FAILED";

                      return (
                        <div
                          key={idx}
                          className={`p-3 rounded-xl border text-xs flex flex-col gap-1.5 ${
                            isSuccess
                              ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                              : isFailed
                              ? "bg-rose-50 border-rose-200 text-rose-950"
                              : "bg-amber-50 border-amber-200 text-amber-950"
                          }`}
                        >
                          <div className="flex items-center justify-between font-bold">
                            <span className="flex items-center gap-1.5">
                              {isSuccess && (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                              )}
                              {isFailed && (
                                <AlertCircle className="w-4 h-4 text-rose-600" />
                              )}
                              {item.productName ||
                                item.merchantSku ||
                                `Ürün #${idx + 1}`}{" "}
                              (Barkod: {item.barcode})
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-md font-mono text-[11px] font-extrabold ${
                                isSuccess
                                  ? "bg-emerald-200 text-emerald-900"
                                  : isFailed
                                  ? "bg-rose-200 text-rose-900"
                                  : "bg-amber-200 text-amber-900"
                              }`}
                            >
                              {item.importStatus || "İŞLENİYOR"}
                            </span>
                          </div>

                          {item.importMessages &&
                            item.importMessages.length > 0 && (
                              <div className="mt-1 space-y-1 bg-white/80 p-2 rounded-lg border border-rose-100">
                                {item.importMessages.map(
                                  (m: any, mIdx: number) => (
                                    <div
                                      key={mIdx}
                                      className="text-rose-700 text-[11px] font-medium flex items-start gap-1"
                                    >
                                      <span className="font-bold">
                                        • {m.severity}:
                                      </span>{" "}
                                      {m.message}
                                    </div>
                                  )
                                )}
                              </div>
                            )}

                          {isSuccess && (
                            <div className="text-emerald-700 text-[11px] font-semibold flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              Hepsiburada kataloğuna başarıyla kabul edildi ve
                              onaylandı.
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

              <pre className="mt-2 text-xs bg-slate-900 text-emerald-400 p-3.5 rounded-xl overflow-x-auto font-mono max-h-60">
                {JSON.stringify(catalogTaskStatus, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
