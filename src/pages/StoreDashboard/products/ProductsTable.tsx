import React from "react";
import { AlertTriangle, ChevronLeft, ChevronRight, PackageSearch, RefreshCw, RotateCcw } from "lucide-react";
import { ProductTableRow } from "./ProductTableRow";

interface ProductsTableProps {
  products: any[];
  paginatedProducts: any[];
  filteredProducts: any[];
  loading: boolean;
  productsError?: string | null;
  productsInStoreScopeCount?: number;
  zeroStockHiddenCount?: number;
  includeZeroStock?: boolean;
  onShowZeroStock?: () => void;
  hasActiveFilters?: boolean;
  onResetFilters?: () => void;
  isViewer: boolean;
  isCafe: boolean;
  isCafeRestaurant?: boolean;
  isShopLp: boolean;
  isBookstore: boolean;
  showStoreName?: boolean;
  currentStoreId?: number;
  includeBranches?: boolean;
  tableManager: any;
  selectedIds: number[];
  toggleSelect: (id: number) => void;
  toggleSelectAll: () => void;
  highlightedProductId: number | null;
  openActionMenuId: number | null;
  setOpenActionMenuId: (id: number | null) => void;
  badgePopoverProductId: number | null;
  setBadgePopoverProductId: (id: number | null) => void;
  handleToggleBookBadge: (e: React.MouseEvent, p: any, badgeId: string) => void;
  hasProductBadgeLocal: (p: any, badgeId: string) => boolean;
  getProductBadgesLocal: (p: any) => string[];
  getIsBestseller: (p: any) => boolean;
  calculateProfitMargin: (p: any) => any;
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
  handleAutoFindImages: (params: any) => void;
  onEdit: (product: any) => void;
  onOpenPlacement?: (product: any) => void;
  onDelete: (id: number) => void;
  onConvertToSingle?: (product: any) => void;
  setRecipeProduct: (p: any) => void;
  setSharingProduct: (p: any) => void;
  setSelectedProduct: (p: any) => void;
  page: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  totalPages: number;
  lang: string;
  t: any;
  onRefresh?: () => void;
  onToggleWebSale?: (product: any) => void;
  onToggleDigitalMenu?: (product: any) => void;
}

export const ProductsTable: React.FC<ProductsTableProps> = ({
  products,
  paginatedProducts,
  filteredProducts,
  loading,
  productsError,
  productsInStoreScopeCount = 0,
  zeroStockHiddenCount = 0,
  includeZeroStock = true,
  onShowZeroStock,
  hasActiveFilters = false,
  onResetFilters,
  isViewer,
  isCafe,
  isCafeRestaurant,
  isShopLp,
  isBookstore,
  showStoreName,
  currentStoreId,
  includeBranches,
  tableManager,
  selectedIds,
  toggleSelect,
  toggleSelectAll,
  highlightedProductId,
  openActionMenuId,
  setOpenActionMenuId,
  badgePopoverProductId,
  setBadgePopoverProductId,
  handleToggleBookBadge,
  hasProductBadgeLocal,
  getProductBadgesLocal,
  getIsBestseller,
  calculateProfitMargin,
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
  handleAutoFindImages,
  onEdit,
  onOpenPlacement,
  onDelete,
  onConvertToSingle,
  setRecipeProduct,
  setSharingProduct,
  setSelectedProduct,
  page,
  setPage,
  totalPages,
  lang,
  t,
  onRefresh,
  onToggleWebSale,
  onToggleDigitalMenu,
}) => {
  return (
    <div className="os-panel overflow-hidden">
      {/* Table View */}
      <div className="overflow-x-auto overflow-y-hidden min-h-[360px]">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-200">
              {!isViewer && (
                <th className="pl-3 py-2 w-8">
                  <input 
                    type="checkbox" 
                    className="h-3.5 w-3.5 border-2 border-slate-300 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    checked={paginatedProducts.length > 0 && paginatedProducts.every(p => selectedIds.includes(p.id))}
                    onChange={toggleSelectAll}
                  />
                </th>
              )}
              {tableManager.isColumnVisible('barcode') && (
                <th className="px-2.5 py-2 text-[10px] font-medium text-slate-500 uppercase tracking-wider">{t.barcode}</th>
              )}
              {tableManager.isColumnVisible('image') && (
                <th className="px-2 py-2 w-12 text-center text-[10px] font-medium text-slate-500 uppercase tracking-wider">{lang === 'tr' ? 'Görsel' : 'Image'}</th>
              )}
              {tableManager.isColumnVisible('name') && (
                <th className="px-2.5 py-2 text-[10px] font-medium text-slate-500 uppercase tracking-wider">{t.productName}</th>
              )}
              {tableManager.isColumnVisible('category') && (
                <th className="px-2.5 py-2 text-[10px] font-medium text-slate-500 uppercase tracking-wider">{t.category}</th>
              )}
              {showStoreName && tableManager.isColumnVisible('branch') && (
                <th className="px-2.5 py-2 text-[10px] font-medium text-slate-500 uppercase tracking-wider">{t.branch}</th>
              )}
              {tableManager.isColumnVisible('price') && (
                <th className="px-2.5 py-2 text-[10px] font-medium text-slate-500 uppercase tracking-wider">{t.price}</th>
              )}
              {tableManager.isColumnVisible('cost') && (
                <th className="px-2.5 py-2 text-[10px] font-medium text-slate-500 uppercase tracking-wider">{t.cost}</th>
              )}
              {tableManager.isColumnVisible('stock') && (
                <th className="px-2.5 py-2 text-[10px] font-medium text-slate-500 uppercase tracking-wider">{t.stock}</th>
              )}
              {tableManager.isColumnVisible('actions') && (
                <th className="px-2.5 py-2 text-[10px] font-medium text-slate-500 uppercase tracking-wider text-right">{t.actions}</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(loading && products.length === 0) ? (
              <tr>
                <td colSpan={10} className="px-3.5 py-8 text-center">
                  <div className="animate-spin h-6 w-6 border-2 border-slate-900 border-t-transparent rounded-full mx-auto mb-2 shadow-xs"></div>
                  <p className="text-slate-500 text-[11px] font-medium uppercase tracking-wider">{t.loading}</p>
                </td>
              </tr>
            ) : (productsError && products.length === 0) ? (
              <tr>
                <td colSpan={10} className="px-4 py-8 text-center">
                  <div className="max-w-md mx-auto rounded-xl border border-rose-200 bg-rose-50 px-4 py-4 text-rose-900">
                    <div className="flex items-center justify-center gap-2 font-semibold text-xs mb-1">
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>{lang === 'tr' ? 'Ürünler yüklenemedi' : 'Failed to load products'}</span>
                    </div>
                    <p className="text-[11px] text-rose-700 mb-3 break-words">{productsError}</p>
                    {onRefresh && (
                      <button
                        type="button"
                        onClick={() => onRefresh()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold cursor-pointer transition-colors"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>{lang === 'tr' ? 'Tekrar Dene' : 'Retry'}</span>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ) : (products.length > 0 && paginatedProducts.length === 0) ? (
              <tr>
                <td colSpan={10} className="px-4 py-8 text-center">
                  <div className="max-w-lg mx-auto rounded-xl border border-amber-200 bg-amber-50 px-4 py-4 text-slate-900">
                    <div className="flex items-center justify-center gap-2 font-semibold text-xs mb-1 text-amber-900">
                      <PackageSearch className="w-4 h-4 text-amber-700 shrink-0" />
                      <span>
                        {lang === 'tr'
                          ? `Kayıtlı ${productsInStoreScopeCount || products.length} ürün var ancak aktif filtreler nedeniyle gizli`
                          : `${productsInStoreScopeCount || products.length} products exist but are hidden by active filters`}
                      </span>
                    </div>
                    {!includeZeroStock && zeroStockHiddenCount > 0 && (
                      <p className="text-[11px] text-amber-800 mb-3">
                        {lang === 'tr'
                          ? `${zeroStockHiddenCount} ürün sıfır stoklu olduğu için gizlenmiş durumda.`
                          : `${zeroStockHiddenCount} products are hidden because stock is 0.`}
                      </p>
                    )}
                    <div className="flex items-center justify-center gap-2 flex-wrap mt-2">
                      {!includeZeroStock && zeroStockHiddenCount > 0 && onShowZeroStock && (
                        <button
                          type="button"
                          onClick={onShowZeroStock}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-[11px] font-semibold cursor-pointer transition-colors"
                        >
                          <span>
                            {lang === 'tr'
                              ? `0 Stoklu Ürünleri Göster (${zeroStockHiddenCount})`
                              : `Show Out-of-Stock (${zeroStockHiddenCount})`}
                          </span>
                        </button>
                      )}
                      {hasActiveFilters && onResetFilters && (
                        <button
                          type="button"
                          onClick={onResetFilters}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold cursor-pointer transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>{lang === 'tr' ? 'Tüm Filtreleri Temizle' : 'Clear All Filters'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </td>
              </tr>
            ) : paginatedProducts.length === 0 ? (
              <tr>
                <td colSpan={10} className="px-3.5 py-10 text-center text-slate-500 text-[11px] font-medium uppercase tracking-wider italic">
                  {t.noProducts}
                </td>
              </tr>
            ) : (
              paginatedProducts.map((p, idx) => (
                <ProductTableRow
                  key={p.id}
                  product={p}
                  rowIndex={idx}
                  totalRows={paginatedProducts.length}
                  isViewer={isViewer}
                  isCafe={isCafe}
                  isCafeRestaurant={isCafeRestaurant}
                  isShopLp={isShopLp}
                  isBookstore={isBookstore}
                  showStoreName={showStoreName}
                  currentStoreId={currentStoreId}
                  tableManager={tableManager}
                  selectedIds={selectedIds}
                  toggleSelect={toggleSelect}
                  highlightedProductId={highlightedProductId}
                  openActionMenuId={openActionMenuId}
                  setOpenActionMenuId={setOpenActionMenuId}
                  badgePopoverProductId={badgePopoverProductId}
                  setBadgePopoverProductId={setBadgePopoverProductId}
                  handleToggleBookBadge={handleToggleBookBadge}
                  hasProductBadgeLocal={hasProductBadgeLocal}
                  getProductBadgesLocal={getProductBadgesLocal}
                  getIsBestseller={getIsBestseller}
                  calculateProfitMargin={calculateProfitMargin}
                  getHepsiburadaUrl={getHepsiburadaUrl}
                  isHepsiburadaPending={isHepsiburadaPending}
                  getTrendyolUrl={getTrendyolUrl}
                  getN11Url={getN11Url}
                  getAmazonUrl={getAmazonUrl}
                  getPazaramaUrl={getPazaramaUrl}
                  connectedMarketplaces={connectedMarketplaces}
                  setShowMarketplaceListingsModal={setShowMarketplaceListingsModal}
                  setMarketplaceModalTab={setMarketplaceModalTab}
                  setMarketplaceModalStatus={setMarketplaceModalStatus}
                  handleAutoFindImages={handleAutoFindImages}
                  onEdit={onEdit}
                  onOpenPlacement={onOpenPlacement}
                  onDelete={onDelete}
                  onConvertToSingle={onConvertToSingle}
                  setRecipeProduct={setRecipeProduct}
                  setSharingProduct={setSharingProduct}
                  setSelectedProduct={setSelectedProduct}
                  lang={lang}
                  t={t}
                  onRefresh={onRefresh}
                  onToggleWebSale={onToggleWebSale}
                  onToggleDigitalMenu={onToggleDigitalMenu}
                />
              ))
            )}
            {openActionMenuId !== null && paginatedProducts.length < 4 && (
              <tr className="border-none hover:bg-transparent bg-transparent">
                <td colSpan={15} className="p-0 border-none bg-transparent">
                  <div className="h-48 bg-transparent pointer-events-none" />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">
            {filteredProducts.length} {lang === 'tr' ? 'ürün' : 'products'}
          </p>
          <div className="flex items-center space-x-1.5">
            <button 
              type="button"
              disabled={page === 1}
              onClick={() => setPage(p => p - 1)}
              className="p-1 text-slate-400 hover:text-slate-900 border border-slate-200 hover:border-slate-300 rounded-lg transition-all active:scale-90 disabled:opacity-20 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            
            <div className="text-xs font-semibold text-slate-700 tabular-nums flex items-center">
              <span className="px-2 py-0.5 bg-white border border-slate-200 rounded shadow-2xs">
                {page} <span className="text-slate-300 mx-0.5">/</span> {totalPages}
              </span>
            </div>

            <button 
              type="button"
              disabled={page === totalPages}
              onClick={() => setPage(p => p + 1)}
              className="p-1 text-slate-400 hover:text-slate-900 border border-slate-200 hover:border-slate-300 rounded-lg transition-all active:scale-90 disabled:opacity-20 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
