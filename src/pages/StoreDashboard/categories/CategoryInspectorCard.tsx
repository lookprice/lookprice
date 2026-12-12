import React from "react";
import {
  ChefHat,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  Link2,
  Loader2,
  Printer,
  Save,
  ShoppingBag,
  Wine,
} from "lucide-react";
import { MarketplaceType } from "@/components/marketplace/MarketplaceCategoryMappingModal";
import {
  ActiveOperationType,
  CategoryMainNode,
  CategoryMarketplaceStatus,
  CategoryStationInfo,
  DeleteCategoryMode,
  HorecaStationValue,
  SelectionTarget,
  UncategorizedStats,
} from "./categoriesTypesAndHelpers";
import { CategoryInspectorOperations } from "./CategoryInspectorOperations";

interface CategoryInspectorCardProps {
  mode: "tab" | "modal";
  onClose?: () => void;
  isTr: boolean;
  isViewer: boolean;
  isCafe: boolean;
  isShopLp: boolean;
  hasMenuOrShowcase: boolean;
  selectedTarget: SelectionTarget;
  targetTitle: string;
  targetCounts: UncategorizedStats;
  onNavigateToProducts?: (category?: string) => void;
  isBusyAction: boolean;
  savingTree: boolean;
  onCategoryBulkWebSale: (isWebSale: boolean) => void;
  renameDraft: string;
  onChangeRenameDraft: (val: string) => void;
  descDraft: string;
  onChangeDescDraft: (val: string) => void;
  imgDraft: string;
  onChangeImgDraft: (val: string) => void;
  taxDraft: string;
  onChangeTaxDraft: (val: string) => void;
  isVisibleDraft: boolean;
  onToggleVisibilityDraft: () => void;
  onApplyCategoryTax: () => void;
  onSaveInspectorChanges: () => void;
  getCategoryStationInfo: (categoryName: string) => CategoryStationInfo;
  savingPrinterRoute: boolean;
  onSetCategoryPrinterStation: (categoryName: string, station: HorecaStationValue | "auto") => void;
  getCategoryMarketplaceStatuses: (categoryName: string, subCategoryName?: string) => CategoryMarketplaceStatus[];
  onOpenMarketplaceMapping: (market: MarketplaceType, searchKey: string) => void;
  categoriesTree: CategoryMainNode[];
  activeOperation: ActiveOperationType;
  onChangeActiveOperation: (op: ActiveOperationType) => void;
  opTargetCat: string;
  onChangeOpTargetCat: (val: string) => void;
  opTargetSub: string;
  onChangeOpTargetSub: (val: string) => void;
  opNewName: string;
  onChangeOpNewName: (val: string) => void;
  deleteMode: DeleteCategoryMode;
  onChangeDeleteMode: (mode: DeleteCategoryMode) => void;
  newSubName: string;
  onChangeNewSubName: (val: string) => void;
  onCreateSubCategory: (e?: React.FormEvent) => void;
  onExecuteMove: () => void;
  onExecuteMerge: () => void;
  onExecuteDelete: () => void;
  assignPickerSearch: string;
  onChangeAssignPickerSearch: (val: string) => void;
  assignPickerIds: number[];
  onChangeAssignPickerIds: React.Dispatch<React.SetStateAction<number[]>>;
  assignPickerCandidates: any[];
  onAssignPickerSubmit: () => void;
}

export const CategoryInspectorCard: React.FC<CategoryInspectorCardProps> = ({
  mode,
  onClose,
  isTr,
  isViewer,
  isCafe,
  isShopLp,
  hasMenuOrShowcase,
  selectedTarget,
  targetTitle,
  targetCounts,
  onNavigateToProducts,
  isBusyAction,
  savingTree,
  onCategoryBulkWebSale,
  renameDraft,
  onChangeRenameDraft,
  descDraft,
  onChangeDescDraft,
  imgDraft,
  onChangeImgDraft,
  taxDraft,
  onChangeTaxDraft,
  isVisibleDraft,
  onToggleVisibilityDraft,
  onApplyCategoryTax,
  onSaveInspectorChanges,
  getCategoryStationInfo,
  savingPrinterRoute,
  onSetCategoryPrinterStation,
  getCategoryMarketplaceStatuses,
  onOpenMarketplaceMapping,
  categoriesTree,
  activeOperation,
  onChangeActiveOperation,
  opTargetCat,
  onChangeOpTargetCat,
  opTargetSub,
  onChangeOpTargetSub,
  opNewName,
  onChangeOpNewName,
  deleteMode,
  onChangeDeleteMode,
  newSubName,
  onChangeNewSubName,
  onCreateSubCategory,
  onExecuteMove,
  onExecuteMerge,
  onExecuteDelete,
  assignPickerSearch,
  onChangeAssignPickerSearch,
  assignPickerIds,
  onChangeAssignPickerIds,
  assignPickerCandidates,
  onAssignPickerSubmit,
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-3 shrink-0">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
        <div className="min-w-0">
          <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
            {selectedTarget.type === "uncategorized"
              ? isTr
                ? "KATEGORİSİZ HAVUZ"
                : "UNCATEGORIZED BUCKET"
              : selectedTarget.type === "sub"
              ? isTr
                ? "ALT KATEGORİ DÜZENLEYİCİ"
                : "SUB-CATEGORY INSPECTOR"
              : isTr
              ? "ANA KATEGORİ DÜZENLEYİCİ"
              : "MAIN CATEGORY INSPECTOR"}
          </div>
          <h3 className="text-base font-bold text-slate-950 truncate">{targetTitle}</h3>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-slate-600 font-mono tabular-nums">
            <span>
              <strong className="text-slate-900">{targetCounts.product_count}</strong> {isTr ? "Ürün" : "Products"}
            </span>
            {hasMenuOrShowcase && (
              <>
                <span>·</span>
                <span className="text-emerald-700">
                  <strong>{targetCounts.web_active_count}</strong>{" "}
                  {isTr ? (isCafe ? "Menüde Aktif" : "Vitrinde Aktif") : "Active"}
                </span>
                <span>·</span>
                <span className="text-rose-700">
                  <strong>{targetCounts.web_passive_count}</strong>{" "}
                  {isTr ? (isCafe ? "Menü Kapalı" : "Vitrin Kapalı") : "Passive"}
                </span>
              </>
            )}
            <span>·</span>
            <span>
              {isTr ? "Toplam Stok:" : "Stock:"}{" "}
              <strong className="text-slate-900">{Math.floor(Number(targetCounts.total_stock || 0))}</strong>
            </span>
          </div>
        </div>

        {/* Quick Navigation to Products Tab + Bulk Showcase / Menu Actions */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {onNavigateToProducts && (
            <button
              type="button"
              onClick={() => {
                const targetCat =
                  selectedTarget.type === "uncategorized" ? "all" : selectedTarget.category;
                onNavigateToProducts(targetCat);
                if (mode === "modal" && onClose) onClose();
              }}
              className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
              title={
                isTr
                  ? "Ürünler modülünde bu kategoriyi filtreleyerek aç (toplu fiyat, varyant, stok düzenle)"
                  : "Open in Products tab pre-filtered to this category"
              }
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{isTr ? "Ürünler Sekmesinde Aç" : "Open in Products"}</span>
            </button>
          )}

          {!isViewer && hasMenuOrShowcase && (
            <>
              <button
                type="button"
                disabled={isBusyAction || targetCounts.product_count === 0}
                onClick={() => onCategoryBulkWebSale(true)}
                className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                title={isTr ? (isCafe ? "Bu kapsamdaki tüm ürünleri menüde yayınla" : "Bu kapsamdaki tüm ürünleri vitrinde yayınla") : "Publish all products in category"}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{isTr ? (isCafe ? "Tümünü Menüye Aç" : "Tümünü Vitrine Aç") : "Publish All"}</span>
              </button>
              <button
                type="button"
                disabled={isBusyAction || targetCounts.product_count === 0}
                onClick={() => onCategoryBulkWebSale(false)}
                className="px-2.5 py-1.5 bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-700 border border-slate-200 hover:border-rose-200 disabled:opacity-40 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                title={isTr ? (isCafe ? "Bu kapsamdaki tüm ürünleri menüden gizle" : "Bu kapsamdaki tüm ürünleri vitrinden gizle") : "Hide all products in category"}
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span>{isTr ? (isCafe ? "Tümünü Menüden Kaldır" : "Tümünü Vitrinden Kaldır") : "Hide All"}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Category Governance Controls (when main or sub category selected) */}
      {selectedTarget.type !== "uncategorized" && !isViewer && (
        <div className="space-y-3">
          {/* Row 1: Name, Storefront Category Visibility, VAT Rate */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
            <div className="md:col-span-5">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                {isTr ? "Kategori Adı" : "Category Name"}
              </label>
              <input
                type="text"
                value={renameDraft}
                onChange={(e) => onChangeRenameDraft(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 font-medium focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="md:col-span-4">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                {isTr ? (isCafe ? "Menü & Vitrin Görünürlüğü" : "Vitrin Menü Görünürlüğü") : "Storefront Menu Visibility"}
              </label>
              <button
                type="button"
                onClick={onToggleVisibilityDraft}
                className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-semibold border flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  isVisibleDraft
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                    : "bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100"
                }`}
              >
                {isVisibleDraft ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>
                  {isVisibleDraft
                    ? isTr
                      ? isCafe
                        ? "Menüde Görünür"
                        : "Vitrinde Görünür"
                      : "Visible"
                    : isTr
                    ? isCafe
                      ? "Menüde Gizli"
                      : "Vitrinde Gizli"
                    : "Hidden"}
                </span>
              </button>
            </div>

            {selectedTarget.type === "main" && (
              <div className="md:col-span-3">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  {isTr ? "Varsayılan KDV (%)" : "Default VAT (%)"}
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={taxDraft}
                    onChange={(e) => onChangeTaxDraft(e.target.value)}
                    placeholder="20"
                    className="w-20 px-2 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    disabled={isBusyAction || taxDraft.trim() === ""}
                    onClick={onApplyCategoryTax}
                    className="px-2 py-1.5 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200 rounded-lg text-[11px] font-semibold cursor-pointer disabled:opacity-40 whitespace-nowrap"
                    title={isTr ? "Bu KDV oranını kategorideki tüm ürünlere uygula" : "Apply VAT to all products"}
                  >
                    {isTr ? "Uygula" : "Apply"}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Row 2: Optional Description & Image URL + Save */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
            <div className="md:col-span-5">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                {isTr ? "Açıklama (Opsiyonel)" : "Description (Optional)"}
              </label>
              <input
                type="text"
                value={descDraft}
                onChange={(e) => onChangeDescDraft(e.target.value)}
                placeholder={isTr ? "Kategori tanıtım notu..." : "Category description..."}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="md:col-span-5">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                {isTr ? "Kapak Görseli URL (Opsiyonel)" : "Cover Image URL"}
              </label>
              <input
                type="text"
                value={imgDraft}
                onChange={(e) => onChangeImgDraft(e.target.value)}
                placeholder="https://..."
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="md:col-span-2">
              <button
                type="button"
                disabled={isBusyAction || savingTree}
                onClick={onSaveInspectorChanges}
                className="w-full px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
              >
                {isBusyAction ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>{isTr ? "Kaydet" : "Save"}</span>
              </button>
            </div>
          </div>

          {/* HorecaLP-ONLY: Kitchen & Bar Thermal Printer Routing Station Selector */}
          {isCafe && (() => {
            const catInfo = getCategoryStationInfo(selectedTarget.category);
            return (
              <div className="p-2.5 rounded-xl bg-amber-50/60 border border-amber-200/80 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Printer className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                    <span className="text-xs font-bold text-slate-900">
                      {isTr
                        ? `Mutfak & Bar Termal Yazıcı Çıkış İstasyonu (${selectedTarget.category})`
                        : `Kitchen & Bar Printer Routing (${selectedTarget.category})`}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    {(
                      [
                        {
                          id: "auto",
                          label: isTr
                            ? `Otomatik (${catInfo.suggested === "bar" ? "Bar" : "Mutfak"})`
                            : "Auto",
                        },
                        { id: "kitchen", label: isTr ? "Mutfak Yazıcısı" : "Kitchen" },
                        { id: "bar", label: isTr ? "Bar Yazıcısı" : "Bar" },
                        { id: "both", label: isTr ? "Mutfak + Bar" : "Both" },
                        { id: "none", label: isTr ? "Yazdırma" : "None" },
                      ] as const
                    ).map((opt) => {
                      const active = catInfo.explicit === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={savingPrinterRoute}
                          onClick={() =>
                            onSetCategoryPrinterStation(selectedTarget.category, opt.id)
                          }
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer flex items-center gap-1 ${
                            active
                              ? opt.id === "bar"
                                ? "bg-sky-600 text-white border-sky-600"
                                : opt.id === "kitchen"
                                ? "bg-amber-600 text-white border-amber-600"
                                : opt.id === "both"
                                ? "bg-violet-600 text-white border-violet-600"
                                : "bg-slate-900 text-white border-slate-900"
                              : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                          }`}
                        >
                          {opt.id === "kitchen" && <ChefHat className="w-3 h-3" />}
                          {opt.id === "bar" && <Wine className="w-3 h-3" />}
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <p className="text-[11px] text-slate-600 leading-snug">
                  {isTr
                    ? "Adisyon ve QR siparişlerinde bu kategorideki tüm ürünler seçilen yazıcı istasyonuna yönlendirilir (Ayarlar > POS > Mutfak & Bar Yazıcı Matrisi ile tam senkron). Tek bir ürün için farklı istasyon gerekirse aşağıdaki tablodan ürün bazlı istisna seçebilirsiniz."
                    : "All orders in this category route to the selected printer station. Use the product table below for single-product overrides."}
                </p>
              </div>
            );
          })()}

          {/* shopLP-ONLY: E-Store (Marketplace) Category Mapping Status & Direct Trigger */}
          {isShopLp && (() => {
            const mpStatuses = getCategoryMarketplaceStatuses(
              selectedTarget.category,
              selectedTarget.type === "sub" ? selectedTarget.subCategory : undefined
            );
            const mappedCount = mpStatuses.filter((m) => m.isMapped).length;
            const searchKey =
              selectedTarget.type === "sub"
                ? `${selectedTarget.category} > ${selectedTarget.subCategory}`
                : selectedTarget.category;

            return (
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <ShoppingBag className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <span className="text-xs font-bold text-slate-900">
                      {isTr
                        ? "E-Mağaza (Pazaryeri) Kategori Eşleştirme Durumu"
                        : "E-Store Marketplace Category Mappings"}
                    </span>
                    <span
                      className={`text-[10.5px] font-bold px-1.5 py-0.5 rounded ${
                        mappedCount > 0
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {mappedCount}/{mpStatuses.length} {isTr ? "Eşleşti" : "Mapped"}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const firstUnmapped = mpStatuses.find((m) => !m.isMapped);
                      onOpenMarketplaceMapping(firstUnmapped ? firstUnmapped.key : "trendyol", searchKey);
                    }}
                    className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer shadow-2xs"
                  >
                    <Link2 className="w-3 h-3" />
                    <span>{isTr ? "Pazaryeri Kategori Eşleştir" : "Map Marketplace Categories"}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-1.5">
                  {mpStatuses.map((mp) => (
                    <button
                      key={mp.key}
                      type="button"
                      onClick={() => onOpenMarketplaceMapping(mp.key, searchKey)}
                      className={`text-left px-2 py-1.5 rounded-lg border transition-colors cursor-pointer flex flex-col justify-between gap-0.5 ${
                        mp.isMapped
                          ? "bg-emerald-50/70 border-emerald-200 hover:bg-emerald-100/70"
                          : "bg-white border-slate-200 hover:bg-slate-100"
                      }`}
                      title={
                        mp.isMapped
                          ? `${mp.label}: ${mp.mappedName || "Kategori"} (#${mp.mappedId}) — Düzenlemek için tıklayın`
                          : `${mp.label} için kategori eşleştirmek üzere tıklayın`
                      }
                    >
                      <div className="flex items-center justify-between gap-1 w-full">
                        <span className="text-[11px] font-bold text-slate-900">{mp.label}</span>
                        <span
                          className={`text-[9.5px] font-bold px-1 py-0.2 rounded ${
                            mp.isMapped
                              ? "bg-emerald-600 text-white"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {mp.isMapped ? `#${mp.mappedId}` : isTr ? "Eşleşmedi" : "Unmapped"}
                        </span>
                      </div>
                      <div className="text-[10.5px] truncate w-full text-slate-600">
                        {mp.isMapped
                          ? mp.mappedName || (isTr ? `Kategori #${mp.mappedId}` : `Category #${mp.mappedId}`)
                          : isTr
                          ? "Eşleştirmek için tıkla →"
                          : "Click to map →"}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}

          <CategoryInspectorOperations
            isTr={isTr}
            isCafe={isCafe}
            isBusyAction={isBusyAction}
            savingTree={savingTree}
            selectedTarget={selectedTarget}
            targetTitle={targetTitle}
            targetProductCount={targetCounts.product_count}
            categoriesTree={categoriesTree}
            activeOperation={activeOperation}
            onChangeActiveOperation={onChangeActiveOperation}
            opTargetCat={opTargetCat}
            onChangeOpTargetCat={onChangeOpTargetCat}
            opTargetSub={opTargetSub}
            onChangeOpTargetSub={onChangeOpTargetSub}
            opNewName={opNewName}
            onChangeOpNewName={onChangeOpNewName}
            deleteMode={deleteMode}
            onChangeDeleteMode={onChangeDeleteMode}
            newSubName={newSubName}
            onChangeNewSubName={onChangeNewSubName}
            onCreateSubCategory={onCreateSubCategory}
            onExecuteMove={onExecuteMove}
            onExecuteMerge={onExecuteMerge}
            onExecuteDelete={onExecuteDelete}
            assignPickerSearch={assignPickerSearch}
            onChangeAssignPickerSearch={onChangeAssignPickerSearch}
            assignPickerIds={assignPickerIds}
            onChangeAssignPickerIds={onChangeAssignPickerIds}
            assignPickerCandidates={assignPickerCandidates}
            onAssignPickerSubmit={onAssignPickerSubmit}
          />
        </div>
      )}
    </div>
  );
};
