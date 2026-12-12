import React from "react";
import { FolderTree, Plus, RefreshCw, X } from "lucide-react";
import { MarketplaceCategoryMappingModal } from "@/components/marketplace/MarketplaceCategoryMappingModal";
import {
  CategoriesTabProps,
  CategoryMainNode,
  CategorySubNode,
} from "./categories/categoriesTypesAndHelpers";
import { useCategoriesStudio } from "./categories/useCategoriesStudio";
import { CategoryTreePane } from "./categories/CategoryTreePane";
import { CategoryInspectorCard } from "./categories/CategoryInspectorCard";
import { CategoryScopedProductsTable } from "./categories/CategoryScopedProductsTable";

export type { CategorySubNode, CategoryMainNode, CategoriesTabProps };

export const CategoriesTab: React.FC<CategoriesTabProps> = ({
  mode = "tab",
  isOpen = true,
  onClose,
  products,
  branding,
  setBranding,
  currentStoreId,
  isViewer = false,
  onRefreshProducts,
  onApplyTaxRule,
  onNavigateToProducts,
}) => {
  const studio = useCategoriesStudio({
    mode,
    isOpen,
    products,
    branding,
    setBranding,
    currentStoreId,
    isViewer,
    onRefreshProducts,
    onApplyTaxRule,
  });

  if (mode === "modal" && !isOpen) return null;

  const content = (
    <div className="flex flex-col h-full w-full bg-slate-50 text-slate-900 select-none">
      {/* Single Clean Module Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-white border-b border-slate-200 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-1 h-5 bg-indigo-600 rounded-full shrink-0" />
          <FolderTree className="w-4 h-4 text-indigo-600 shrink-0" />
          <h2 className="text-sm sm:text-base font-black text-slate-900 tracking-tight uppercase truncate">
            {studio.isTr ? "KATEGORİ YÖNETİMİ" : "CATEGORY MANAGEMENT"}
          </h2>
          <span className="hidden md:inline-flex items-center text-[11px] font-medium text-slate-500 font-mono tabular-nums">
            · {studio.summaryStats.totalMain} {studio.isTr ? "Ana" : "Main"} · {studio.summaryStats.totalSub} {studio.isTr ? "Alt" : "Sub"} ·{" "}
            {studio.uncategorizedStats.product_count} {studio.isTr ? "Kategorisiz" : "Uncategorized"}
            {studio.hasMenuOrShowcase
              ? ` · ${studio.summaryStats.webActiveProducts}/${studio.summaryStats.totalProducts} ${studio.isTr ? (studio.isCafe ? "Menüde" : "Vitrinde") : "Live"}`
              : ""}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={studio.fetchStudioData}
            disabled={studio.studioLoading}
            className="px-2.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
            title={studio.isTr ? "Kategori istatistiklerini yenile" : "Refresh"}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${studio.studioLoading ? "animate-spin text-indigo-600" : "text-slate-500"}`} />
            <span className="hidden sm:inline whitespace-nowrap">{studio.isTr ? "Yenile" : "Refresh"}</span>
          </button>

          {!isViewer && (
            <button
              type="button"
              onClick={() => studio.setShowNewMainInput((prev) => !prev)}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer shadow-xs whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>{studio.isTr ? "Yeni Ana Kategori" : "New Category"}</span>
            </button>
          )}

          {mode === "modal" && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg cursor-pointer transition-colors ml-1"
              title={studio.isTr ? "Kapat" : "Close"}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main Master-Detail Split Workspace */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 p-3 overflow-hidden">
        <CategoryTreePane
          isTr={studio.isTr}
          isViewer={isViewer}
          isCafe={studio.isCafe}
          isShopLp={studio.isShopLp}
          studioLoading={studio.studioLoading}
          savingTree={studio.savingTree}
          categoriesTree={studio.categoriesTree}
          filteredTree={studio.filteredTree}
          uncategorizedStats={studio.uncategorizedStats}
          treeSearch={studio.treeSearch}
          onChangeTreeSearch={studio.setTreeSearch}
          showNewMainInput={studio.showNewMainInput}
          newMainName={studio.newMainName}
          onChangeNewMainName={studio.setNewMainName}
          onCreateMainCategory={studio.handleCreateMainCategory}
          expandedCats={studio.expandedCats}
          onToggleExpandCat={(catName, nextVal) =>
            studio.setExpandedCats((prev) => ({ ...prev, [catName]: nextVal }))
          }
          selectedTarget={studio.selectedTarget}
          onSelectTarget={studio.setSelectedTarget}
          getCategoryStationInfo={studio.getCategoryStationInfo}
          getCategoryMarketplaceStatuses={studio.getCategoryMarketplaceStatuses}
          onReorderMain={studio.handleReorderMain}
          onReorderSub={studio.handleReorderSub}
        />

        {/* RIGHT PANE: Category Inspector + Operations + Products Table */}
        <div className="lg:col-span-8 xl:col-span-8 flex flex-col gap-3 min-h-0 overflow-y-auto pr-0.5">
          <CategoryInspectorCard
            mode={mode}
            onClose={onClose}
            isTr={studio.isTr}
            isViewer={isViewer}
            isCafe={studio.isCafe}
            isShopLp={studio.isShopLp}
            hasMenuOrShowcase={studio.hasMenuOrShowcase}
            selectedTarget={studio.selectedTarget}
            targetTitle={studio.targetTitle}
            targetCounts={studio.targetCounts}
            onNavigateToProducts={onNavigateToProducts}
            isBusyAction={studio.isBusyAction}
            savingTree={studio.savingTree}
            onCategoryBulkWebSale={studio.handleCategoryBulkWebSale}
            renameDraft={studio.renameDraft}
            onChangeRenameDraft={studio.setRenameDraft}
            descDraft={studio.descDraft}
            onChangeDescDraft={studio.setDescDraft}
            imgDraft={studio.imgDraft}
            onChangeImgDraft={studio.setImgDraft}
            taxDraft={studio.taxDraft}
            onChangeTaxDraft={studio.setTaxDraft}
            isVisibleDraft={studio.isVisibleDraft}
            onToggleVisibilityDraft={() => {
              if (studio.selectedTarget.type === "uncategorized") return;
              const nextVis = !studio.isVisibleDraft;
              studio.setIsVisibleDraft(nextVis);
              studio.handleToggleNodeVisibility(
                studio.selectedTarget.category,
                studio.selectedTarget.type === "sub" ? studio.selectedTarget.subCategory : undefined
              );
            }}
            onApplyCategoryTax={studio.handleApplyCategoryTax}
            onSaveInspectorChanges={studio.handleSaveInspectorChanges}
            getCategoryStationInfo={studio.getCategoryStationInfo}
            savingPrinterRoute={studio.savingPrinterRoute}
            onSetCategoryPrinterStation={studio.handleSetCategoryPrinterStation}
            getCategoryMarketplaceStatuses={studio.getCategoryMarketplaceStatuses}
            onOpenMarketplaceMapping={(market, searchKey) => {
              studio.setMappingModalMarket(market);
              studio.setMappingModalSearch(searchKey);
              studio.setMappingModalOpen(true);
            }}
            categoriesTree={studio.categoriesTree}
            activeOperation={studio.activeOperation}
            onChangeActiveOperation={studio.setActiveOperation}
            opTargetCat={studio.opTargetCat}
            onChangeOpTargetCat={studio.setOpTargetCat}
            opTargetSub={studio.opTargetSub}
            onChangeOpTargetSub={studio.setOpTargetSub}
            opNewName={studio.opNewName}
            onChangeOpNewName={studio.setOpNewName}
            deleteMode={studio.deleteMode}
            onChangeDeleteMode={studio.setDeleteMode}
            newSubName={studio.newSubName}
            onChangeNewSubName={studio.setNewSubName}
            onCreateSubCategory={studio.handleCreateSubCategory}
            onExecuteMove={studio.handleExecuteMove}
            onExecuteMerge={studio.handleExecuteMerge}
            onExecuteDelete={studio.handleExecuteDelete}
            assignPickerSearch={studio.assignPickerSearch}
            onChangeAssignPickerSearch={studio.setAssignPickerSearch}
            assignPickerIds={studio.assignPickerIds}
            onChangeAssignPickerIds={studio.setAssignPickerIds}
            assignPickerCandidates={studio.assignPickerCandidates}
            onAssignPickerSubmit={studio.handleAssignPickerSubmit}
          />

          <CategoryScopedProductsTable
            isTr={studio.isTr}
            isViewer={isViewer}
            isCafe={studio.isCafe}
            hasMenuOrShowcase={studio.hasMenuOrShowcase}
            isBusyAction={studio.isBusyAction}
            productSearch={studio.productSearch}
            onChangeProductSearch={studio.setProductSearch}
            scopedProducts={studio.scopedProducts}
            selectedProdIds={studio.selectedProdIds}
            onChangeSelectedProdIds={studio.setSelectedProdIds}
            categoriesTree={studio.categoriesTree}
            reassignTargetCat={studio.reassignTargetCat}
            onChangeReassignTargetCat={studio.setReassignTargetCat}
            reassignTargetSub={studio.reassignTargetSub}
            onChangeReassignTargetSub={studio.setReassignTargetSub}
            onBulkScopedWebSale={studio.handleBulkScopedWebSale}
            onBulkReassignScopedProducts={studio.handleBulkReassignScopedProducts}
            onToggleSingleProductWebSale={studio.handleToggleSingleProductWebSale}
            horecaPrinterConfig={studio.horecaPrinterConfig}
            savingPrinterRoute={studio.savingPrinterRoute}
            getCategoryStationInfo={studio.getCategoryStationInfo}
            onSetProductPrinterStation={studio.handleSetProductPrinterStation}
          />
        </div>
      </div>

      {/* shopLP-ONLY: Marketplace Category Mapping Modal launched directly from Categories */}
      {studio.isShopLp && studio.mappingModalOpen && (
        <MarketplaceCategoryMappingModal
          isOpen={studio.mappingModalOpen}
          onClose={() => studio.setMappingModalOpen(false)}
          branding={branding}
          currentStoreId={currentStoreId}
          products={products}
          initialMarketplace={studio.mappingModalMarket}
          initialSearchFilter={studio.mappingModalSearch}
          lang={studio.lang}
          onBrandingChange={(field, val) => {
            if (setBranding) {
              setBranding((prev: any) => ({
                ...(prev || {}),
                [field]: val,
              }));
            }
          }}
          onRefresh={() => {
            studio.fetchStudioData();
            if (onRefreshProducts) onRefreshProducts();
          }}
        />
      )}
    </div>
  );

  if (mode === "modal") {
    return (
      <div className="fixed inset-0 z-[105] bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
        <div className="w-full max-w-7xl h-[92dvh] bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col">
          {content}
        </div>
      </div>
    );
  }

  return (
    <div className="h-[calc(100dvh-110px)] min-h-[580px] w-full rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
      {content}
    </div>
  );
};

export default CategoriesTab;
