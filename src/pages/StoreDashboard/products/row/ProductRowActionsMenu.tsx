import React from "react";
import {
  Edit2,
  Trash2,
  Share2,
  History,
  Sparkles,
  MoreVertical,
  Unlink,
  Globe,
  EyeOff,
  MapPin,
  QrCode,
} from "lucide-react";

interface ProductRowActionsMenuProps {
  product: any;
  isViewer: boolean;
  isCafe: boolean;
  isCafeRestaurant?: boolean;
  isShopLp: boolean;
  isNearBottom: boolean;
  openActionMenuId: number | null;
  setOpenActionMenuId: (id: number | null) => void;
  onEdit: (product: any) => void;
  onOpenPlacement?: (product: any) => void;
  onDelete: (id: number) => void;
  onConvertToSingle?: (product: any) => void;
  onToggleWebSale?: (product: any) => void;
  onToggleDigitalMenu?: (product: any) => void;
  setRecipeProduct: (p: any) => void;
  setSharingProduct: (p: any) => void;
  setSelectedProduct: (p: any) => void;
  lang: string;
  t: any;
}

export const ProductRowActionsMenu: React.FC<ProductRowActionsMenuProps> = ({
  product: p,
  isViewer,
  isCafe,
  isCafeRestaurant,
  isShopLp,
  isNearBottom,
  openActionMenuId,
  setOpenActionMenuId,
  onEdit,
  onOpenPlacement,
  onDelete,
  onConvertToSingle,
  onToggleWebSale,
  onToggleDigitalMenu,
  setRecipeProduct,
  setSharingProduct,
  setSelectedProduct,
  lang,
  t,
}) => {
  return (
    <td
      className={`px-2.5 py-1.5 text-right whitespace-nowrap ${
        openActionMenuId === p.id ? "relative z-[95]" : "relative z-0"
      }`}
    >
      {!isViewer && (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => onEdit(p)}
            className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all border border-slate-200/60 bg-slate-50/50 hover:border-amber-200 cursor-pointer"
            title={t.edit}
          >
            <Edit2 className="h-3.5 w-3.5" />
          </button>

          {/* Collapsible Actions Dropdown Menu Trigger */}
          <div
            className={`relative inline-block text-left ${
              openActionMenuId === p.id ? "z-[100]" : "z-0"
            }`}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setOpenActionMenuId(openActionMenuId === p.id ? null : p.id);
              }}
              className={`action-menu-trigger p-1.5 rounded-lg transition-all flex items-center gap-1 border cursor-pointer ${
                openActionMenuId === p.id
                  ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                  : "text-slate-600 hover:text-indigo-600 hover:bg-indigo-50/80 bg-white border-slate-200 shadow-2xs"
              }`}
              title={lang === "tr" ? "Tüm İşlemler Menüsü" : "All Actions Menu"}
            >
              <MoreVertical className="h-3.5 w-3.5" />
              <span className="text-[10px] font-medium hidden sm:inline-block pr-0.5">
                {lang === "tr" ? "İşlem" : "More"}
              </span>
            </button>

            {/* Dropdown Popup Menu */}
            {openActionMenuId === p.id && (
              <div
                className={`action-menu-dropdown absolute right-0 w-48 bg-white rounded-xl shadow-2xl border border-slate-200/90 py-1.5 z-[110] text-left animate-in fade-in zoom-in-95 duration-100 ring-1 ring-black/5 ${
                  isNearBottom
                    ? "bottom-full mb-1.5 origin-bottom-right"
                    : "top-full mt-1.5 origin-top-right"
                }`}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-3 py-1.5 border-b border-slate-100 flex items-center justify-between">
                  <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400 truncate max-w-[140px]">
                    {p.name || (lang === "tr" ? "Ürün İşlemleri" : "Product Actions")}
                  </span>
                </div>

                <div className="py-1">
                  {isCafeRestaurant && (
                    <button
                      type="button"
                      onClick={() => {
                        setOpenActionMenuId(null);
                        setRecipeProduct(p);
                      }}
                      className="w-full px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-amber-50 hover:text-amber-700 flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span>{lang === "tr" ? "Ürün Reçetesi" : "Product Recipe"}</span>
                    </button>
                  )}

                  {!isCafeRestaurant && (
                    <button
                      type="button"
                      onClick={() => {
                        setOpenActionMenuId(null);
                        setSharingProduct(p);
                      }}
                      className="w-full px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                      <span>{lang === "tr" ? "Sosyal Medya Afişi" : "Social Media Poster"}</span>
                    </button>
                  )}

                  {isCafe && !isViewer && onToggleDigitalMenu && String(p.product_type || "").toLowerCase() !== "raw_material" && (
                    <button
                      type="button"
                      onClick={() => {
                        setOpenActionMenuId(null);
                        onToggleDigitalMenu(p);
                      }}
                      className={`w-full px-3 py-1.5 text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer ${
                        p.is_digital_menu !== false && p.is_sellable !== false
                          ? "text-slate-700 hover:bg-rose-50 hover:text-rose-700"
                          : "text-emerald-700 hover:bg-emerald-50"
                      }`}
                    >
                      {p.is_digital_menu !== false && p.is_sellable !== false ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          <span>{lang === "tr" ? "QR Menüden Gizle" : "Hide from QR Menu"}</span>
                        </>
                      ) : (
                        <>
                          <QrCode className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>{lang === "tr" ? "QR Menüde Yayınla" : "Show on QR Menu"}</span>
                        </>
                      )}
                    </button>
                  )}

                  {(isShopLp || isCafe) && !isViewer && onToggleWebSale && (
                    <button
                      type="button"
                      onClick={() => {
                        setOpenActionMenuId(null);
                        onToggleWebSale(p);
                      }}
                      className={`w-full px-3 py-1.5 text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer ${
                        p.is_web_sale !== false
                          ? "text-slate-700 hover:bg-rose-50 hover:text-rose-700"
                          : "text-indigo-700 hover:bg-indigo-50"
                      }`}
                    >
                      {p.is_web_sale !== false ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          <span>
                            {lang === "tr"
                              ? isCafe
                                ? "Web Vitrininden Kaldır"
                                : "Vitrinden Kaldır (Pasif)"
                              : "Hide from Website"}
                          </span>
                        </>
                      ) : (
                        <>
                          <Globe className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                          <span>
                            {lang === "tr"
                              ? isCafe
                                ? "Web Vitrininde Göster"
                                : "Vitrinde Yayınla (Aktif)"
                              : "Publish to Website"}
                          </span>
                        </>
                      )}
                    </button>
                  )}

                  {isShopLp && p.product_type !== "service" && (
                    <button
                      type="button"
                      onClick={() => {
                        setOpenActionMenuId(null);
                        if (onOpenPlacement) onOpenPlacement(p);
                        else onEdit(p);
                      }}
                      className="w-full px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                      <span>{lang === "tr" ? "Raf & Yerleşim (Taşı)" : "Shelf & Placement"}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setOpenActionMenuId(null);
                      setSelectedProduct(p);
                    }}
                    className="w-full px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <History className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span>{t.movementHistory}</span>
                  </button>

                  {onConvertToSingle &&
                    (Boolean(p.has_variants) ||
                      (Array.isArray(p.variants) && p.variants.length > 0)) && (
                      <button
                        type="button"
                        onClick={() => {
                          setOpenActionMenuId(null);
                          onConvertToSingle(p);
                        }}
                        className="w-full px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-50 flex items-center gap-2.5 transition-colors cursor-pointer"
                      >
                        <Unlink className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>
                          {lang === "tr" ? "Varyantları Kaldır (Tekil)" : "Remove Variants"}
                        </span>
                      </button>
                    )}

                  <div className="my-1 border-t border-slate-100" />

                  <button
                    type="button"
                    onClick={() => {
                      setOpenActionMenuId(null);
                      if (
                        window.confirm(
                          lang === "tr"
                            ? "Bu ürünü silmek istediğinize emin misiniz?"
                            : "Are you sure you want to delete this product?"
                        )
                      ) {
                        onDelete(p.id);
                      }
                    }}
                    className="w-full px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                    <span>{t.delete}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </td>
  );
};
