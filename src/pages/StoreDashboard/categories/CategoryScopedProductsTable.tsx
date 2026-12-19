import React from "react";
import { EyeOff, Globe, Search } from "lucide-react";
import {
  CategoryMainNode,
  CategoryStationInfo,
  HorecaStationValue,
} from "./categoriesTypesAndHelpers";

interface CategoryScopedProductsTableProps {
  isTr: boolean;
  isViewer: boolean;
  isCafe: boolean;
  hasMenuOrShowcase: boolean;
  isBusyAction: boolean;
  productSearch: string;
  onChangeProductSearch: (val: string) => void;
  scopedProducts: any[];
  selectedProdIds: number[];
  onChangeSelectedProdIds: React.Dispatch<React.SetStateAction<number[]>>;
  categoriesTree: CategoryMainNode[];
  reassignTargetCat: string;
  onChangeReassignTargetCat: (val: string) => void;
  reassignTargetSub: string;
  onChangeReassignTargetSub: (val: string) => void;
  onBulkScopedWebSale: (isWebSale: boolean) => void;
  onBulkReassignScopedProducts: () => void;
  onToggleSingleProductWebSale: (product: any) => void;
  horecaPrinterConfig: any;
  savingPrinterRoute: boolean;
  getCategoryStationInfo: (categoryName: string) => CategoryStationInfo;
  onSetProductPrinterStation: (
    productId: number,
    productName: string,
    station: HorecaStationValue | "default"
  ) => void;
}

export const CategoryScopedProductsTable: React.FC<CategoryScopedProductsTableProps> = ({
  isTr,
  isViewer,
  isCafe,
  hasMenuOrShowcase,
  isBusyAction,
  productSearch,
  onChangeProductSearch,
  scopedProducts,
  selectedProdIds,
  onChangeSelectedProdIds,
  categoriesTree,
  reassignTargetCat,
  onChangeReassignTargetCat,
  reassignTargetSub,
  onChangeReassignTargetSub,
  onBulkScopedWebSale,
  onBulkReassignScopedProducts,
  onToggleSingleProductWebSale,
  horecaPrinterConfig,
  savingPrinterRoute,
  getCategoryStationInfo,
  onSetProductPrinterStation,
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-xl flex-1 min-h-[260px] flex flex-col overflow-hidden">
      <div className="px-3 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 shrink-0">
        <div className="flex items-center gap-2 flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <input
            type="text"
            value={productSearch}
            onChange={(e) => onChangeProductSearch(e.target.value)}
            placeholder={isTr ? "Bu kategorideki ürünlerde ara..." : "Search products in this category..."}
            className="w-full max-w-xs px-2 py-1 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500"
          />
          <span className="text-[11px] font-mono tabular-nums text-slate-500 shrink-0">
            {scopedProducts.length} {isTr ? "ürün" : "items"}
          </span>
        </div>

        {selectedProdIds.length > 0 && !isViewer && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-indigo-700 font-mono">
              {selectedProdIds.length} {isTr ? "seçili" : "selected"}
            </span>
            {hasMenuOrShowcase && (
              <>
                <button
                  type="button"
                  disabled={isBusyAction}
                  onClick={() => onBulkScopedWebSale(true)}
                  className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                >
                  {isTr ? (isCafe ? "Menüde Yayınla" : "Vitrinde Yayınla") : "Publish"}
                </button>
                <button
                  type="button"
                  disabled={isBusyAction}
                  onClick={() => onBulkScopedWebSale(false)}
                  className="px-2 py-1 bg-slate-700 hover:bg-slate-800 text-white rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                >
                  {isTr ? (isCafe ? "Menüden Kaldır" : "Vitrinden Kaldır") : "Hide"}
                </button>
              </>
            )}
            <div className="flex items-center gap-1">
              <select
                value={reassignTargetCat}
                onChange={(e) => {
                  onChangeReassignTargetCat(e.target.value);
                  onChangeReassignTargetSub("");
                }}
                className="px-2 py-1 text-[11px] bg-white border border-slate-300 rounded text-slate-800 max-w-[140px]"
              >
                <option value="">{isTr ? "Kategoriye Taşı..." : "Move to..."}</option>
                {categoriesTree.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
              {reassignTargetCat && (
                <select
                  value={reassignTargetSub}
                  onChange={(e) => onChangeReassignTargetSub(e.target.value)}
                  className="px-2 py-1 text-[11px] bg-white border border-slate-300 rounded text-slate-800 max-w-[120px]"
                >
                  <option value="">{isTr ? "Alt Kat. Yok" : "No Sub"}</option>
                  {(categoriesTree.find((c) => c.name === reassignTargetCat)?.sub_categories || []).map((s) => (
                    <option key={s.name} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                disabled={!reassignTargetCat || isBusyAction}
                onClick={onBulkReassignScopedProducts}
                className="px-2 py-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded text-[11px] font-semibold cursor-pointer"
              >
                {isTr ? "Aktar" : "Apply"}
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 z-10">
            <tr className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
              {!isViewer && (
                <th className="pl-3 py-2 w-8">
                  <input
                    type="checkbox"
                    checked={
                      scopedProducts.length > 0 &&
                      scopedProducts.every((p) => selectedProdIds.includes(p.id))
                    }
                    onChange={() => {
                      if (
                        scopedProducts.length > 0 &&
                        scopedProducts.every((p) => selectedProdIds.includes(p.id))
                      ) {
                        onChangeSelectedProdIds([]);
                      } else {
                        onChangeSelectedProdIds(scopedProducts.map((p) => p.id));
                      }
                    }}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 cursor-pointer"
                  />
                </th>
              )}
              <th className="px-2.5 py-2">{isTr ? "Barkod" : "Barcode"}</th>
              <th className="px-2.5 py-2">{isTr ? "Ürün Adı" : "Product"}</th>
              <th className="px-2.5 py-2">{isTr ? "Kategori / Alt Kategori" : "Category"}</th>
              {isCafe && (
                <th className="px-2.5 py-2">{isTr ? "Mutfak / Bar Yazıcı" : "Printer Station"}</th>
              )}
              <th className="px-2.5 py-2 text-right">{isTr ? "Fiyat" : "Price"}</th>
              <th className="px-2.5 py-2 text-right">{isTr ? "Stok" : "Stock"}</th>
              {hasMenuOrShowcase && (
                <th className="px-3 py-2 text-right">
                  {isTr ? (isCafe ? "Menü Durumu" : "Vitrin Durumu") : "Showcase"}
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {scopedProducts.length === 0 ? (
              <tr>
                <td
                  colSpan={(hasMenuOrShowcase ? 7 : 6) + (isCafe ? 1 : 0)}
                  className="py-10 text-center text-slate-400 text-xs"
                >
                  {isTr
                    ? "Bu kategoride gösterilecek ürün bulunmuyor."
                    : "No products in this category."}
                </td>
              </tr>
            ) : (
              scopedProducts.map((p) => {
                const isSellableBlocked = isCafe && p.is_web_sale !== false && p.is_sellable === false;
                const isWebActive = p.is_web_sale !== false && !isSellableBlocked;
                const prodOverride: HorecaStationValue | "default" =
                  (isCafe && horecaPrinterConfig?.product_stations?.[String(p.id)]) || "default";
                const catStationInfo = isCafe ? getCategoryStationInfo(p.category || "") : null;
                const catResolvedLabel =
                  catStationInfo?.resolved === "bar"
                    ? "Bar"
                    : catStationInfo?.resolved === "both"
                    ? "Mutfak+Bar"
                    : catStationInfo?.resolved === "none"
                    ? "Yok"
                    : "Mutfak";

                return (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                    {!isViewer && (
                      <td className="pl-3 py-1.5">
                        <input
                          type="checkbox"
                          checked={selectedProdIds.includes(p.id)}
                          onChange={() =>
                            onChangeSelectedProdIds((prev) =>
                              prev.includes(p.id)
                                ? prev.filter((id) => id !== p.id)
                                : [...prev, p.id]
                            )
                          }
                          className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 cursor-pointer"
                        />
                      </td>
                    )}
                    <td className="px-2.5 py-1.5 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {p.barcode || "-"}
                    </td>
                    <td className="px-2.5 py-1.5 font-medium text-slate-900 max-w-[260px] truncate" title={p.name}>
                      {p.name}
                    </td>
                    <td className="px-2.5 py-1.5 text-[11px] text-slate-600 whitespace-nowrap">
                      {p.category || (isTr ? "Kategorisiz" : "None")}
                      {p.sub_category ? ` › ${p.sub_category}` : ""}
                    </td>
                    {isCafe && (
                      <td className="px-2.5 py-1.5 whitespace-nowrap">
                        <select
                          disabled={isViewer || savingPrinterRoute}
                          value={prodOverride}
                          onChange={(e) =>
                            onSetProductPrinterStation(
                              p.id,
                              p.name,
                              e.target.value as HorecaStationValue | "default"
                            )
                          }
                          className={`px-2 py-0.5 text-[11px] font-semibold rounded border cursor-pointer ${
                            prodOverride === "default"
                              ? "bg-slate-50 text-slate-700 border-slate-200"
                              : prodOverride === "bar"
                              ? "bg-sky-50 text-sky-800 border-sky-300"
                              : prodOverride === "kitchen"
                              ? "bg-amber-50 text-amber-900 border-amber-300"
                              : prodOverride === "both"
                              ? "bg-violet-50 text-violet-800 border-violet-300"
                              : "bg-slate-200 text-slate-700 border-slate-300"
                          }`}
                          title={
                            isTr
                              ? "Tek ürün için farklı yazıcı istasyonu (Ürün bazlı istisna)"
                              : "Per-product printer station override"
                          }
                        >
                          <option value="default">
                            {isTr ? `Kategori (${catResolvedLabel})` : `Category (${catResolvedLabel})`}
                          </option>
                          <option value="kitchen">{isTr ? "Mutfak (İstisna)" : "Kitchen (Override)"}</option>
                          <option value="bar">{isTr ? "Bar (İstisna)" : "Bar (Override)"}</option>
                          <option value="both">{isTr ? "Mutfak + Bar" : "Both"}</option>
                          <option value="none">{isTr ? "Yazdırma / Yok" : "Do Not Print"}</option>
                        </select>
                      </td>
                    )}
                    <td className="px-2.5 py-1.5 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                      {Number(p.price || 0).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{" "}
                      {p.currency || "TRY"}
                    </td>
                    <td className="px-2.5 py-1.5 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {Math.floor(Number(p.stock_quantity || 0))}
                    </td>
                    {hasMenuOrShowcase && (
                      <td className="px-3 py-1.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={isViewer}
                          onClick={() => onToggleSingleProductWebSale(p)}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold border transition-colors ${
                            isViewer ? "opacity-75 cursor-default" : "cursor-pointer"
                          } ${
                            isSellableBlocked
                              ? "bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100"
                              : isWebActive
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                              : "bg-slate-100 text-slate-600 border-slate-200 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200"
                          }`}
                          title={
                            isTr
                              ? isSellableBlocked
                                ? "POS satışı kapalı olduğu için dijital menüde gizli. Tıkla: İkisini de aktif et."
                                : isCafe
                                ? "Tıkla: Menü durumunu değiştir"
                                : "Tıkla: Vitrin durumunu değiştir"
                              : "Click to toggle showcase status"
                          }
                        >
                          {isWebActive ? <Globe className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                          <span>
                            {isSellableBlocked
                              ? isTr
                                ? "Satış Kapalı"
                                : "Hidden"
                              : isWebActive
                              ? isTr
                                ? isCafe
                                  ? "Menüde Aktif"
                                  : "Vitrinde Aktif"
                                : "Live"
                              : isTr
                              ? isCafe
                                ? "Menü Kapalı"
                                : "Vitrin Kapalı"
                              : "Hidden"}
                          </span>
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
