import React from "react";
import {
  Sparkles,
  Clock,
  AlertCircle,
  Flame,
  Star,
  Award,
  Crown,
  Tag,
  Globe,
  EyeOff,
  QrCode,
} from "lucide-react";
import { BookstoreBadgePopover } from "../BookstoreBadgePopover";
import { getSectorBadges } from "@/data/bookstoreBadges";

interface ProductRowInlineBadgesProps {
  product: any;
  isViewer: boolean;
  isCafe: boolean;
  isShopLp: boolean;
  isBookstore: boolean;
  badgePopoverProductId: number | null;
  setBadgePopoverProductId: (id: number | null) => void;
  handleToggleBookBadge: (e: React.MouseEvent, p: any, badgeId: string) => void;
  hasProductBadgeLocal: (p: any, badgeId: string) => boolean;
  getProductBadgesLocal: (p: any) => string[];
  getIsBestseller: (p: any) => boolean;
  getHepsiburadaUrl: (p: any) => string | null;
  isHepsiburadaPending: (p: any) => boolean;
  getTrendyolUrl: (p: any) => string | null;
  getN11Url: (p: any) => string | null;
  getAmazonUrl: (p: any) => string | null;
  getPazaramaUrl: (p: any) => string | null;
  connectedMarketplaces: any;
  setShowMarketplaceListingsModal: (show: boolean) => void;
  setMarketplaceModalTab: (tab: any) => void;
  setMarketplaceModalStatus: (status: any) => void;
  onToggleWebSale?: (product: any) => void;
  onToggleDigitalMenu?: (product: any) => void;
  lang: string;
}

export const ProductRowInlineBadges: React.FC<ProductRowInlineBadgesProps> = ({
  product: p,
  isViewer,
  isCafe,
  isShopLp,
  isBookstore,
  badgePopoverProductId,
  setBadgePopoverProductId,
  handleToggleBookBadge,
  hasProductBadgeLocal,
  getProductBadgesLocal,
  getIsBestseller,
  getHepsiburadaUrl,
  isHepsiburadaPending,
  getTrendyolUrl,
  getN11Url,
  getAmazonUrl,
  getPazaramaUrl,
  connectedMarketplaces,
  setShowMarketplaceListingsModal,
  setMarketplaceModalTab,
  setMarketplaceModalStatus,
  onToggleWebSale,
  onToggleDigitalMenu,
  lang,
}) => {
  return (
    <div className="flex overflow-x-auto whitespace-nowrap scrollbar-hide items-center gap-1 mt-0.5 max-w-[200px] sm:max-w-xs md:max-w-md w-full">
      {(() => {
        if (!p.updated_at) return null;
        const date = new Date(p.updated_at);
        const now = new Date();
        const diffDays = (now.getTime() - date.getTime()) / (1000 * 3600 * 24);
        if (diffDays < 3) {
          return (
            <span className="text-[8px] font-medium text-white bg-indigo-600 px-1 py-0.2 rounded uppercase">
              {lang === "tr" ? "YENİ" : "NEW"}
            </span>
          );
        }
        return null;
      })()}
      {isShopLp &&
        p.product_type !== "service" &&
        connectedMarketplaces.hepsiburada &&
        p.is_hepsiburada_active &&
        getHepsiburadaUrl(p) && (
          <a
            href={getHepsiburadaUrl(p)!}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="text-[8px] font-medium text-orange-700 bg-orange-100 hover:bg-orange-200 border border-orange-300 px-1.5 py-0.5 rounded uppercase inline-flex items-center gap-0.5 shadow-2xs transition-colors"
            title={
              lang === "tr"
                ? p.hepsiburada_sku
                  ? `Hepsiburada İlanı (${p.hepsiburada_sku})`
                  : "Hepsiburada Canlı İlan"
                : "HB Live"
            }
          >
            <span className="w-1 h-1 rounded-full bg-orange-500 animate-pulse"></span>
            HB ↗
          </a>
        )}
      {isShopLp &&
        p.product_type !== "service" &&
        connectedMarketplaces.hepsiburada &&
        isHepsiburadaPending(p) && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMarketplaceModalTab("hepsiburada");
              setMarketplaceModalStatus("pending");
              setShowMarketplaceListingsModal(true);
            }}
            className="text-[8px] font-medium text-amber-800 bg-amber-100 hover:bg-amber-200 border border-amber-300 px-1.5 py-0.5 rounded uppercase inline-flex items-center gap-0.5 shadow-2xs transition-colors cursor-pointer"
            title={
              lang === "tr"
                ? "Hepsiburada katalog ve barkod onay incelemesinde (Tıkla ve İncele)"
                : "HB Catalog Pending Review"
            }
          >
            <Clock className="w-2.5 h-2.5 text-amber-600 animate-spin" />
            HB ONAY
          </button>
        )}
      {isShopLp &&
        p.product_type !== "service" &&
        connectedMarketplaces.hepsiburada &&
        !p.is_hepsiburada_active &&
        p.hepsiburada_last_error && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMarketplaceModalTab("hepsiburada");
              setMarketplaceModalStatus("error");
              setShowMarketplaceListingsModal(true);
            }}
            className="text-[8px] font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-1 py-0.2 rounded uppercase inline-flex items-center gap-0.5 cursor-pointer"
            title={`Hepsiburada Hatası: ${p.hepsiburada_last_error}`}
          >
            <AlertCircle className="w-2.5 h-2.5 text-rose-600" />
            HB Hatalı
          </button>
        )}
      {isShopLp &&
        p.product_type !== "service" &&
        connectedMarketplaces.trendyol &&
        p.is_trendyol_active &&
        getTrendyolUrl(p) && (
          <a
            href={getTrendyolUrl(p)!}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="text-[8px] font-medium text-amber-800 bg-amber-100 hover:bg-amber-200 border border-amber-300 px-1.5 py-0.5 rounded uppercase inline-flex items-center gap-0.5 shadow-2xs transition-colors"
            title={lang === "tr" ? "Trendyol Canlı İlan" : "Trendyol Live"}
          >
            <span className="w-1 h-1 rounded-full bg-amber-500 animate-pulse"></span>
            TY ↗
          </a>
        )}
      {isShopLp &&
        p.product_type !== "service" &&
        connectedMarketplaces.trendyol &&
        !p.is_trendyol_active &&
        (String(p.trendyol_last_error || "").includes("incele") ||
          String(p.trendyol_last_error || "").includes("bekleniyor") ||
          String(p.trendyol_last_error || "").includes("kuyruğunda") ||
          (!p.trendyol_last_error && p.marketplace_data?.trendyol?.batchRequestId)) && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMarketplaceModalTab("trendyol");
              setMarketplaceModalStatus("pending");
              setShowMarketplaceListingsModal(true);
            }}
            className="text-[8px] font-medium text-amber-800 bg-amber-100 hover:bg-amber-200 border border-amber-300 px-1.5 py-0.5 rounded uppercase inline-flex items-center gap-0.5 shadow-2xs transition-colors cursor-pointer"
            title={
              lang === "tr"
                ? "Trendyol katalog ve barkod onay incelemesinde (Tıkla ve İncele)"
                : "Trendyol Catalog Pending Review"
            }
          >
            <Clock className="w-2.5 h-2.5 text-amber-600 animate-spin" />
            TY ONAY
          </button>
        )}
      {isShopLp &&
        p.product_type !== "service" &&
        connectedMarketplaces.trendyol &&
        !p.is_trendyol_active &&
        p.trendyol_last_error &&
        !String(p.trendyol_last_error).includes("incele") &&
        !String(p.trendyol_last_error).includes("bekleniyor") &&
        !String(p.trendyol_last_error).includes("kuyruğunda") && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMarketplaceModalTab("trendyol");
              setMarketplaceModalStatus("error");
              setShowMarketplaceListingsModal(true);
            }}
            className="text-[8px] font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-1 py-0.2 rounded uppercase inline-flex items-center gap-0.5 cursor-pointer"
            title={`Trendyol Hatası: ${p.trendyol_last_error}`}
          >
            <AlertCircle className="w-2.5 h-2.5 text-rose-600" />
            TY Hatalı
          </button>
        )}
      {isShopLp &&
        p.product_type !== "service" &&
        connectedMarketplaces.n11 &&
        p.is_n11_active &&
        p.n11_id &&
        String(p.n11_id).trim().toLowerCase() !== "null" &&
        String(p.n11_id).trim().toUpperCase() !== "PUBLISHED" &&
        getN11Url(p) && (
          <a
            href={getN11Url(p) || undefined}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="text-[8px] font-medium text-red-800 bg-red-100 hover:bg-red-200 border border-red-300 px-1.5 py-0.5 rounded uppercase inline-flex items-center gap-0.5 shadow-2xs transition-colors"
            title={lang === "tr" ? "N11 Canlı İlan" : "N11 Live"}
          >
            <span className="w-1 h-1 rounded-full bg-red-500 animate-pulse"></span>
            N11 ↗
          </a>
        )}
      {isShopLp &&
        p.product_type !== "service" &&
        connectedMarketplaces.n11 &&
        !p.is_n11_active &&
        !p.n11_last_error &&
        (p.marketplace_data?.n11?.status === "PENDING" ||
          String(p.marketplace_data?.n11?.approvalStatus || "") === "5" ||
          String(p.marketplace_data?.n11?.rawStatus || "") === "InApproval") && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMarketplaceModalTab("n11");
              setMarketplaceModalStatus("pending");
              setShowMarketplaceListingsModal(true);
            }}
            className="text-[8px] font-medium text-amber-800 bg-amber-100 hover:bg-amber-200 border border-amber-300 px-1.5 py-0.5 rounded uppercase inline-flex items-center gap-0.5 cursor-pointer"
            title={
              lang === "tr"
                ? "N11 katalog onay incelemesinde (InApproval)"
                : "Pending N11 catalog review"
            }
          >
            <span className="w-1 h-1 rounded-full bg-amber-500 animate-ping"></span>
            N11 ONAY
          </button>
        )}
      {isShopLp &&
        p.product_type !== "service" &&
        connectedMarketplaces.n11 &&
        !p.is_n11_active &&
        p.n11_last_error &&
        Number(p.stock_quantity || 0) > 0 &&
        Number(p.price || 0) > 0 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMarketplaceModalTab("n11");
              setMarketplaceModalStatus("error");
              setShowMarketplaceListingsModal(true);
            }}
            className="text-[8px] font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-1 py-0.2 rounded uppercase inline-flex items-center gap-0.5 cursor-pointer"
            title={`N11 Hatası: ${p.n11_last_error}`}
          >
            <AlertCircle className="w-2.5 h-2.5 text-rose-600" />
            N11 Hatalı
          </button>
        )}
      {isShopLp &&
        p.product_type !== "service" &&
        connectedMarketplaces.amazon &&
        p.is_amazon_active &&
        p.amazon_asin &&
        String(p.amazon_asin).trim().length >= 9 &&
        String(p.amazon_asin).toLowerCase() !== "null" && (
          <a
            href={getAmazonUrl(p) || undefined}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="text-[8px] font-medium text-amber-300 bg-slate-900 hover:bg-black border border-amber-500/40 px-1.5 py-0.5 rounded uppercase inline-flex items-center gap-0.5 shadow-2xs transition-colors"
            title={lang === "tr" ? "Amazon Canlı İlan" : "Amazon Live"}
          >
            <span className="w-1 h-1 rounded-full bg-amber-400 animate-pulse"></span>
            AMZ ↗
          </a>
        )}
      {isShopLp && connectedMarketplaces.pazarama && p.is_pazarama_active && (
        <a
          href={getPazaramaUrl(p) || undefined}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="text-[8px] font-medium text-blue-800 bg-blue-100 hover:bg-blue-200 border border-blue-300 px-1.5 py-0.5 rounded uppercase inline-flex items-center gap-0.5 shadow-2xs transition-colors"
          title={lang === "tr" ? "Pazarama Canlı İlan" : "Pazarama Live"}
        >
          <span className="w-1 h-1 rounded-full bg-blue-500 animate-pulse"></span>
          PZR ↗
        </a>
      )}
      {(p.sub_category || p.category) && (
        <span
          className="text-[9px] font-medium text-slate-600 bg-slate-100 px-1.5 py-0.2 rounded truncate max-w-[140px]"
          title={
            p.sub_category && p.category && p.sub_category !== p.category
              ? `${p.category} > ${p.sub_category}`
              : p.sub_category || p.category
          }
        >
          {p.sub_category || p.category}
        </span>
      )}
      {isBookstore &&
        (() => {
          let sec = p.sector_data;
          if (typeof sec === "string") {
            try {
              sec = JSON.parse(sec);
            } catch {
              sec = {};
            }
          }
          const bookAuthor = String(p.author || sec?.author || sec?.writer || "").trim();
          if (!bookAuthor) return null;
          return (
            <span
              className="text-[9px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-1.5 py-0.2 rounded truncate max-w-[140px]"
              title={`${lang === "tr" ? "Yazar" : "Author"}: ${bookAuthor}`}
            >
              {bookAuthor}
            </span>
          );
        })()}
      {p.brand && (
        <span className="text-[9px] font-medium text-slate-400 bg-white border border-slate-200 px-1 py-0.2 rounded">
          {p.brand}
        </span>
      )}
      {isCafe && getIsBestseller(p) && (
        <span className="text-[8px] font-medium text-white bg-orange-500 px-1.5 py-0.2 rounded uppercase inline-flex items-center gap-0.5">
          <Flame className="h-2.5 w-2.5 fill-white text-white" />
          {lang === "tr" ? "ÇOK SATAN" : "BESTSELLER"}
        </span>
      )}
      {/* Sectoral Modern Showcase Badges & Quick Popover */}
      {(() => {
        const rowSector = isBookstore ? "bookstore" : isCafe ? "cafe" : isShopLp ? "shoplp" : "shoplp";
        const activeBadges = getProductBadgesLocal(p);
        const sectorBadgesList = getSectorBadges(rowSector);

        return (
          <>
            {activeBadges.map((badgeKey) => {
              const def = sectorBadgesList.find(
                (b) =>
                  b.id.toLowerCase() === badgeKey.toLowerCase() ||
                  b.labelTr.toLowerCase() === badgeKey.toLowerCase() ||
                  b.badgeTr.toLowerCase() === badgeKey.toLowerCase() ||
                  b.aliases.some((a) => a.toLowerCase() === badgeKey.toLowerCase())
              );
              if (!def) return null;
              const IconComp =
                def.iconName === "Flame"
                  ? Flame
                  : def.iconName === "Sparkles"
                  ? Sparkles
                  : def.iconName === "Star"
                  ? Star
                  : def.iconName === "Award"
                  ? Award
                  : def.iconName === "Crown"
                  ? Crown
                  : def.iconName === "Clock"
                  ? Clock
                  : Tag;
              return (
                <span
                  key={`table-badge-${p.id}-${def.id}`}
                  className={`text-[8px] font-medium px-1.5 py-0.2 rounded inline-flex items-center gap-0.5 shadow-2xs ${def.badgeBgClass}`}
                  title={`${lang === "tr" ? def.labelTr : def.labelEn} (${
                    lang === "tr" ? def.gridTitleTr : def.gridTitleEn
                  })`}
                >
                  <IconComp className="w-2.5 h-2.5 shrink-0" />
                  <span>{lang === "tr" ? def.badgeTr : def.badgeEn}</span>
                </span>
              );
            })}

            {/* Quick Rozet/Izgara Secici Popover Trigger for All Sectors */}
            <div className="relative inline-block book-badge-popover">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setBadgePopoverProductId(badgePopoverProductId === p.id ? null : p.id);
                }}
                className={`text-[8px] font-medium px-1.5 py-0.2 rounded inline-flex items-center gap-0.5 transition-all cursor-pointer ${
                  badgePopoverProductId === p.id
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/80"
                }`}
                title={lang === "tr" ? "Rozetleri Değiştir" : "Edit Badges"}
              >
                <Sparkles className="w-2.5 h-2.5 text-indigo-600" />
                <span>{lang === "tr" ? "Rozet" : "Badge"}</span>
              </button>

              <BookstoreBadgePopover
                product={p}
                isOpen={badgePopoverProductId === p.id}
                onClose={() => setBadgePopoverProductId(null)}
                onToggleBadge={handleToggleBookBadge}
                hasProductBadge={hasProductBadgeLocal}
                lang={lang}
                storeType={rowSector}
              />
            </div>
          </>
        );
      })()}
      {isShopLp || isCafe ? (
        <>
          {isCafe && (
            (() => {
              const isRawMat = String(p.product_type || "").toLowerCase() === "raw_material";
              const isMenuOn = !isRawMat && p.is_digital_menu !== false && p.is_sellable !== false;
              return (
                <button
                  type="button"
                  disabled={isViewer || !onToggleDigitalMenu || isRawMat}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!isViewer && onToggleDigitalMenu && !isRawMat) onToggleDigitalMenu(p);
                  }}
                  className={`text-[8.5px] font-semibold px-1.5 py-0.5 rounded inline-flex items-center gap-0.5 border transition-colors ${
                    isViewer || !onToggleDigitalMenu || isRawMat ? "cursor-default" : "cursor-pointer"
                  } ${
                    isRawMat
                      ? "text-slate-500 bg-slate-100 border-slate-200"
                      : isMenuOn
                      ? "text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border-emerald-200"
                      : "text-rose-700 bg-rose-50 hover:bg-rose-100 border-rose-200"
                  }`}
                  title={
                    isRawMat
                      ? lang === "tr"
                        ? "Hammadde QR menüde yayınlanmaz"
                        : "Raw materials are hidden from QR menu"
                      : lang === "tr"
                      ? "Tıkla: QR Dijital Menüde Yayınla / Gizle"
                      : "Click to toggle QR Digital Menu visibility"
                  }
                >
                  {isMenuOn ? <QrCode className="w-2.5 h-2.5" /> : <EyeOff className="w-2.5 h-2.5" />}
                  <span>
                    {isRawMat
                      ? lang === "tr"
                        ? "Hammadde"
                        : "RAW"
                      : isMenuOn
                      ? lang === "tr"
                        ? "QR Menü"
                        : "QR ON"
                      : lang === "tr"
                      ? "QR Kapalı"
                      : "QR OFF"}
                  </span>
                </button>
              );
            })()
          )}
          <button
            type="button"
            disabled={isViewer || !onToggleWebSale}
            onClick={(e) => {
              e.stopPropagation();
              if (!isViewer && onToggleWebSale) onToggleWebSale(p);
            }}
            className={`text-[8.5px] font-semibold px-1.5 py-0.5 rounded inline-flex items-center gap-0.5 border transition-colors ${
              isViewer || !onToggleWebSale ? "cursor-default" : "cursor-pointer"
            } ${
              p.is_web_sale !== false
                ? "text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border-indigo-200"
                : "text-slate-600 bg-slate-100 hover:bg-slate-200 border-slate-200"
            }`}
            title={
              !isViewer
                ? lang === "tr"
                  ? isCafe
                    ? "Tıkla: Web Sitesi Vitrininde Göster / Gizle"
                    : "Tıkla: Vitrinde Yayınla / Kaldır"
                  : "Click to toggle website showcase visibility"
                : undefined
            }
          >
            {p.is_web_sale !== false ? (
              <Globe className="w-2.5 h-2.5" />
            ) : (
              <EyeOff className="w-2.5 h-2.5" />
            )}
            <span>
              {p.is_web_sale !== false
                ? lang === "tr"
                  ? isCafe
                    ? "Web"
                    : "Vitrinde"
                  : "WEB"
                : lang === "tr"
                ? isCafe
                  ? "Web Kapalı"
                  : "Vitrin Kapalı"
                : "WEB OFF"}
            </span>
          </button>
        </>
      ) : p.is_web_sale === false || (isCafe && (p.is_digital_menu === false || p.is_sellable === false)) ? (
        <span className="text-[8px] font-medium text-rose-500 bg-rose-50 border border-rose-100 px-1 py-0.2 rounded uppercase">
          {lang === "tr" ? "KAPALI" : "OFFLINE"}
        </span>
      ) : null}
    </div>
  );
};
