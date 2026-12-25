import React from "react";
import { Tag, Check, X, Loader2, Pencil, MapPin } from "lucide-react";

interface ProductRowStockCellProps {
  product: any;
  isViewer: boolean;
  isShopLp: boolean;
  isNearBottom: boolean;
  isEditingStock: boolean;
  setIsEditingStock: (editing: boolean) => void;
  tempStock: string;
  setTempStock: (v: string) => void;
  isSavingStock: boolean;
  handleStartEditStock: (e?: React.MouseEvent | React.TouchEvent) => void;
  handleSaveStock: (e?: React.MouseEvent | React.FormEvent) => void;
  stockTouchTimer: React.MutableRefObject<any>;
  showReservePopover: boolean;
  setShowReservePopover: React.Dispatch<React.SetStateAction<boolean>>;
  releasingReserveId: string | null;
  handleReleaseReserve: (itemId?: number) => void;
  onOpenPlacement?: (product: any) => void;
  onEdit: (product: any) => void;
  lang: string;
}

export const ProductRowStockCell: React.FC<ProductRowStockCellProps> = ({
  product: p,
  isViewer,
  isShopLp,
  isNearBottom,
  isEditingStock,
  setIsEditingStock,
  tempStock,
  setTempStock,
  isSavingStock,
  handleStartEditStock,
  handleSaveStock,
  stockTouchTimer,
  showReservePopover,
  setShowReservePopover,
  releasingReserveId,
  handleReleaseReserve,
  onOpenPlacement,
  onEdit,
  lang,
}) => {
  return (
    <td className="px-2.5 py-1.5 whitespace-nowrap">
      {p.product_type === "service" ? (
        <span className="text-[8px] font-medium text-slate-500 border border-slate-200 bg-slate-50 px-1.5 py-0.5 rounded uppercase">
          {lang === "tr" ? "HİZMET" : "SRV"}
        </span>
      ) : p.product_type === "menu_item" ? (
        <span
          className="inline-flex items-center text-[9px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded uppercase tracking-tight"
          title={
            lang === "tr"
              ? "Kendi üretimi / menü kalemi — stok takibi yapılmaz (reçete varsa hammaddeden düşer)"
              : "Self-produced menu item — no stock tracking"
          }
        >
          {lang === "tr" ? "MENÜ / ÜRETİM" : "MENU ITEM"}
        </span>
      ) : isEditingStock ? (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <input
            type="number"
            step="1"
            autoFocus
            value={tempStock}
            onChange={(e) => setTempStock(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSaveStock(e);
              if (e.key === "Escape") setIsEditingStock(false);
            }}
            className="w-16 px-1.5 py-0.5 text-xs font-mono font-medium text-slate-900 bg-white border-2 border-indigo-600 rounded-md shadow-xs outline-none"
          />
          <button
            type="button"
            disabled={isSavingStock}
            onClick={handleSaveStock}
            className="p-1 text-white bg-emerald-600 hover:bg-emerald-700 rounded-md cursor-pointer shadow-2xs transition-colors"
            title={lang === "tr" ? "Kaydet (Enter)" : "Save (Enter)"}
          >
            {isSavingStock ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Check className="w-3 h-3" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setIsEditingStock(false)}
            className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer transition-colors"
            title={lang === "tr" ? "İptal (Esc)" : "Cancel (Esc)"}
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      ) : (
        (() => {
          let vars: any[] = [];
          if (p.variants) {
            if (typeof p.variants === "string") {
              try {
                vars = JSON.parse(p.variants);
              } catch {
                vars = [];
              }
            } else if (Array.isArray(p.variants)) {
              vars = p.variants;
            }
          }
          const hasVariants = vars.length > 0;
          const effectiveStock = hasVariants
            ? vars.reduce((sum, v) => sum + (Number(v.stock_quantity) || Number(v.stock) || 0), 0)
            : Number(p.stock_quantity) || 0;
          const reservedQty = Number(p.reserved_stock || 0);
          const sellableQty = Math.max(0, effectiveStock - reservedQty);
          const reserveDetails: any[] = (() => {
            if (Array.isArray(p.reserved_details)) return p.reserved_details;
            if (typeof p.reserved_details === "string" && p.reserved_details.trim().startsWith("[")) {
              try {
                return JSON.parse(p.reserved_details);
              } catch {
                return [];
              }
            }
            return [];
          })();
          const isLowStock = effectiveStock <= Number(p.min_stock_level || 0);

          const renderReserveBadgeAndPopover = () => {
            if (reservedQty <= 0) return null;
            return (
              <div
                className="relative mt-0.5 flex flex-col gap-0.5"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center gap-1 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setShowReservePopover((prev) => !prev)}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-900 text-[9px] font-semibold cursor-pointer transition-colors"
                    title={
                      lang === "tr"
                        ? "Rezerve detaylarını görüntüle veya kaldır"
                        : "View or release reserve"
                    }
                  >
                    <Tag className="w-2.5 h-2.5 shrink-0" />
                    <span>
                      {lang === "tr"
                        ? `Rezerve: ${Math.floor(reservedQty)}`
                        : `Reserved: ${Math.floor(reservedQty)}`}
                    </span>
                  </button>
                  <span className="text-[9px] font-medium text-slate-500">
                    {lang === "tr"
                      ? `Satılabilir: ${Math.floor(sellableQty)}`
                      : `Sellable: ${Math.floor(sellableQty)}`}
                  </span>
                </div>

                {showReservePopover && (
                  <div
                    className={`absolute right-0 w-72 bg-white border border-slate-200 rounded-xl shadow-2xl p-3 z-[120] text-left space-y-2 ${
                      isNearBottom ? "bottom-full mb-1.5" : "top-full mt-1.5"
                    }`}
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                      <span className="text-[11px] font-semibold text-slate-900 flex items-center gap-1.5">
                        <Tag className="w-3.5 h-3.5 text-amber-600" />
                        {lang === "tr" ? "Rezerve Detayları" : "Reserve Details"}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowReservePopover(false)}
                        className="p-0.5 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {reserveDetails.length === 0 ? (
                      <div className="text-[11px] text-slate-600 py-1">
                        {lang === "tr"
                          ? `Toplam ${Math.floor(reservedQty)} adet rezerve.`
                          : `${Math.floor(reservedQty)} reserved.`}
                      </div>
                    ) : (
                      <div className="max-h-48 overflow-y-auto space-y-1.5">
                        {reserveDetails.map((d: any, rIdx: number) => {
                          const itemReserveId = d.item_id ?? d.purchase_invoice_item_id;
                          return (
                            <div
                              key={itemReserveId || rIdx}
                              className="p-2 rounded-lg bg-amber-50/70 border border-amber-200 flex items-start justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="text-[11px] font-semibold text-slate-900 truncate">
                                  {d.reserved_for || (lang === "tr" ? "Belirtilmedi" : "Unspecified")}
                                </div>
                                <div className="text-[10px] text-slate-600">
                                  {Math.floor(Number(d.quantity || 0))}{" "}
                                  {lang === "tr" ? "Adet" : "Pcs"}
                                  {d.invoice_number ? ` • #${d.invoice_number}` : ""}
                                </div>
                              </div>
                              {!isViewer && itemReserveId && (
                                <button
                                  type="button"
                                  disabled={releasingReserveId === String(itemReserveId)}
                                  onClick={() => handleReleaseReserve(Number(itemReserveId))}
                                  className="px-2 py-1 bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 rounded text-[9px] font-semibold shrink-0 cursor-pointer disabled:opacity-50"
                                >
                                  {releasingReserveId === String(itemReserveId)
                                    ? "..."
                                    : lang === "tr"
                                    ? "Kaldır"
                                    : "Release"}
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {!isViewer && (
                      <div className="pt-1 border-t border-slate-100 flex justify-end">
                        <button
                          type="button"
                          disabled={releasingReserveId === "all"}
                          onClick={() => handleReleaseReserve(undefined)}
                          className="w-full py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-[10px] font-semibold cursor-pointer disabled:opacity-50"
                        >
                          {releasingReserveId === "all"
                            ? "..."
                            : lang === "tr"
                            ? "Tüm Rezerveyi Kaldır"
                            : "Release All Reserve"}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          };

          const renderShelfLocationHint = () => {
            if (!isShopLp || p.product_type === "service") return null;
            const locs = Array.isArray(p.location_summary) ? p.location_summary : [];
            const standardLocs = locs.filter((l: any) => l.system_role === "STANDARD");
            const receivingLocs = locs.filter((l: any) => l.system_role === "RECEIVING");
            const primaryLoc = standardLocs[0] || locs[0];
            const formatCompactPath = (rawPath?: string, storeName?: string) => {
              if (!rawPath) return "";
              const prefix = storeName ? `${storeName} > ` : "";
              const noStore =
                prefix && rawPath.startsWith(prefix) ? rawPath.slice(prefix.length) : rawPath;
              const parts = noStore
                .split(" > ")
                .map((x: string) => x.trim())
                .filter(Boolean);
              if (parts.length > 2) return parts.slice(-2).join(" > ");
              return noStore;
            };

            let labelText = "";
            let fullTooltip = "";
            let toneClass = "text-slate-500 hover:text-indigo-700 hover:bg-indigo-50/70";
            let iconClass = "text-slate-400";

            if (standardLocs.length > 0 && primaryLoc) {
              labelText =
                formatCompactPath(primaryLoc.full_path, p.store_name) ||
                primaryLoc.full_code ||
                primaryLoc.name;
              if (standardLocs.length > 1) labelText += ` (+${standardLocs.length - 1})`;
              fullTooltip = standardLocs
                .map(
                  (l: any) => `${l.full_path}${l.full_code ? ` [${l.full_code}]` : ""}: ${l.quantity}`
                )
                .join("\n");
              toneClass = "text-indigo-700 hover:text-indigo-900 hover:bg-indigo-50";
              iconClass = "text-indigo-600";
            } else if (receivingLocs.length > 0 && Number(receivingLocs[0]?.quantity || 0) > 0) {
              labelText = lang === "tr" ? "Mal Kabulde" : "In Receiving";
              fullTooltip = receivingLocs.map((l: any) => `${l.full_path}: ${l.quantity}`).join("\n");
              toneClass = "text-amber-700 hover:text-amber-900 hover:bg-amber-50";
              iconClass = "text-amber-600";
            } else if (p.default_location_path) {
              labelText = formatCompactPath(p.default_location_path, p.store_name);
              fullTooltip = `${lang === "tr" ? "Varsayılan Raf" : "Default Shelf"}: ${
                p.default_location_path
              }`;
              toneClass = "text-slate-500 hover:text-indigo-700 hover:bg-indigo-50/70";
              iconClass = "text-slate-400";
            } else if (effectiveStock > 0) {
              labelText = lang === "tr" ? "Raf Ata" : "Assign Shelf";
              fullTooltip =
                lang === "tr"
                  ? "Ürün henüz özel rafa yerleştirilmemiş — rafa koymak için tıklayın"
                  : "Click to assign shelf";
              toneClass = "text-slate-500 hover:text-indigo-700 hover:bg-indigo-50/70";
              iconClass = "text-slate-400";
            } else {
              return null;
            }

            const canClickPlacement = !isViewer && Boolean(onOpenPlacement || onEdit);
            return (
              <button
                type="button"
                disabled={!canClickPlacement}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!canClickPlacement) return;
                  if (onOpenPlacement) onOpenPlacement(p);
                  else onEdit(p);
                }}
                title={fullTooltip}
                className={`mt-0.5 inline-flex items-center gap-1 max-w-[165px] px-1 py-0.2 -mx-1 rounded text-[10px] font-medium transition-colors text-left ${
                  canClickPlacement ? "cursor-pointer" : "cursor-default"
                } ${toneClass}`}
              >
                <MapPin className={`w-2.5 h-2.5 shrink-0 ${iconClass}`} />
                <span className="truncate">{labelText}</span>
              </button>
            );
          };

          const displayStock = Math.round(effectiveStock * 100) / 100;
          const isNegativeStock = displayStock < 0;

          if (hasVariants) {
            return (
              <div className="flex flex-col items-start">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`text-xs font-medium tabular-nums ${
                      isNegativeStock ? "text-rose-700 font-semibold" : isLowStock ? "text-rose-600" : "text-slate-800"
                    }`}
                  >
                    {displayStock}
                  </span>
                  {isNegativeStock ? (
                    <span
                      className="px-1.5 py-0.2 bg-rose-600 text-[8px] font-semibold text-white rounded uppercase"
                      title={
                        lang === "tr"
                          ? "Ekstre bakiyesi eksi: alış faturası veya sayım revizyonu kontrol edilmeli"
                          : "Negative ledger balance: verify purchases or stock count"
                      }
                    >
                      {lang === "tr" ? "EKSİ" : "NEG"}
                    </span>
                  ) : isLowStock ? (
                    <span className="px-1 py-0.2 bg-rose-50 text-[8px] font-medium text-rose-600 border border-rose-100 rounded uppercase">
                      !
                    </span>
                  ) : null}
                </div>
                {renderShelfLocationHint()}
                {renderReserveBadgeAndPopover()}
              </div>
            );
          }

          return (
            <div className="flex flex-col items-start">
              <div
                onDoubleClick={handleStartEditStock}
                onTouchStart={(e) => {
                  stockTouchTimer.current = setTimeout(() => handleStartEditStock(e), 450);
                }}
                onTouchEnd={() => {
                  if (stockTouchTimer.current) clearTimeout(stockTouchTimer.current);
                }}
                className={`group/stock flex items-center gap-1.5 ${
                  !isViewer
                    ? "cursor-pointer hover:bg-indigo-50/60 px-1 py-0.5 -mx-1 rounded transition-colors"
                    : ""
                }`}
                title={
                  !isViewer
                    ? lang === "tr"
                      ? "Çift tıkla veya basılı tut: Hızlı Stok Değiştir"
                      : "Double-click or hold to quick edit stock"
                    : undefined
                }
              >
                <span
                  className={`text-xs font-medium tabular-nums ${
                    isNegativeStock ? "text-rose-700 font-semibold" : isLowStock ? "text-rose-600" : "text-slate-800"
                  }`}
                >
                  {displayStock}
                </span>
                {isNegativeStock ? (
                  <span
                    className="px-1.5 py-0.2 bg-rose-600 text-[8px] font-semibold text-white rounded uppercase"
                    title={
                      lang === "tr"
                        ? "Ekstre bakiyesi eksi: alış faturası veya sayım revizyonu kontrol edilmeli"
                        : "Negative ledger balance: verify purchases or stock count"
                    }
                  >
                    {lang === "tr" ? "EKSİ" : "NEG"}
                  </span>
                ) : isLowStock ? (
                  <span className="px-1 py-0.2 bg-rose-50 text-[8px] font-medium text-rose-600 border border-rose-100 rounded uppercase">
                    !
                  </span>
                ) : null}
                {!isViewer && (
                  <Pencil className="w-2.5 h-2.5 text-slate-300 group-hover/stock:text-indigo-600 opacity-0 group-hover/stock:opacity-100 transition-all" />
                )}
              </div>
              {p.product_type === "raw_material" && (
                <span
                  className="mt-0.5 text-[8px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-1 py-0.2 rounded uppercase tracking-tight"
                  title={
                    lang === "tr"
                      ? "Hammadde / sarf malzeme — menüde ve POS satışında gizlenir"
                      : "Raw material — hidden from menu & POS"
                  }
                >
                  {lang === "tr" ? "HAMMADDE" : "RAW"}
                </span>
              )}
              {renderShelfLocationHint()}
              {renderReserveBadgeAndPopover()}
            </div>
          );
        })()
      )}
    </td>
  );
};
