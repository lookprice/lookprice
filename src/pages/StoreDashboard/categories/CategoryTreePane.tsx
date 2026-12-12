import React from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ChefHat,
  ChevronDown,
  ChevronRight,
  CornerDownRight,
  EyeOff,
  Folder,
  FolderOpen,
  Loader2,
  Search,
  Wine,
  X,
} from "lucide-react";
import {
  CategoryMainNode,
  CategoryMarketplaceStatus,
  CategoryStationInfo,
  SelectionTarget,
  UncategorizedStats,
} from "./categoriesTypesAndHelpers";

interface CategoryTreePaneProps {
  isTr: boolean;
  isViewer: boolean;
  isCafe: boolean;
  isShopLp: boolean;
  studioLoading: boolean;
  savingTree: boolean;
  categoriesTree: CategoryMainNode[];
  filteredTree: CategoryMainNode[];
  uncategorizedStats: UncategorizedStats;
  treeSearch: string;
  onChangeTreeSearch: (val: string) => void;
  showNewMainInput: boolean;
  newMainName: string;
  onChangeNewMainName: (val: string) => void;
  onCreateMainCategory: (e?: React.FormEvent) => void;
  expandedCats: Record<string, boolean>;
  onToggleExpandCat: (catName: string, nextVal: boolean) => void;
  selectedTarget: SelectionTarget;
  onSelectTarget: (target: SelectionTarget) => void;
  getCategoryStationInfo: (categoryName: string) => CategoryStationInfo;
  getCategoryMarketplaceStatuses: (categoryName: string, subCategoryName?: string) => CategoryMarketplaceStatus[];
  onReorderMain: (idx: number, dir: -1 | 1) => void;
  onReorderSub: (catName: string, subIdx: number, dir: -1 | 1) => void;
}

export const CategoryTreePane: React.FC<CategoryTreePaneProps> = ({
  isTr,
  isViewer,
  isCafe,
  isShopLp,
  studioLoading,
  savingTree,
  categoriesTree,
  filteredTree,
  uncategorizedStats,
  treeSearch,
  onChangeTreeSearch,
  showNewMainInput,
  newMainName,
  onChangeNewMainName,
  onCreateMainCategory,
  expandedCats,
  onToggleExpandCat,
  selectedTarget,
  onSelectTarget,
  getCategoryStationInfo,
  getCategoryMarketplaceStatuses,
  onReorderMain,
  onReorderSub,
}) => {
  return (
    <div className="lg:col-span-4 xl:col-span-4 bg-white border border-slate-200 rounded-xl flex flex-col min-h-0 overflow-hidden">
      <div className="p-2.5 border-b border-slate-200 space-y-2 shrink-0">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={treeSearch}
            onChange={(e) => onChangeTreeSearch(e.target.value)}
            placeholder={isTr ? "Kategori veya alt kategori ara..." : "Search categories..."}
            className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
          />
          {treeSearch && (
            <button
              type="button"
              onClick={() => onChangeTreeSearch("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {showNewMainInput && !isViewer && (
          <form onSubmit={onCreateMainCategory} className="flex items-center gap-1.5">
            <input
              type="text"
              autoFocus
              value={newMainName}
              onChange={(e) => onChangeNewMainName(e.target.value)}
              placeholder={isTr ? "Örn: Elektronik Aksesuar" : "Category name..."}
              className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-indigo-400 rounded-lg text-slate-900 focus:outline-none"
            />
            <button
              type="submit"
              disabled={savingTree || !newMainName.trim()}
              className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg text-xs font-bold cursor-pointer shrink-0"
            >
              {isTr ? "Ekle" : "Add"}
            </button>
          </form>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {/* Virtual Uncategorized Bucket */}
        <button
          type="button"
          onClick={() => onSelectTarget({ type: "uncategorized" })}
          className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition-colors cursor-pointer border ${
            selectedTarget.type === "uncategorized"
              ? "bg-amber-50 border-amber-300 text-amber-950 font-semibold"
              : "bg-slate-50/60 border-slate-200/70 text-slate-700 hover:bg-slate-100"
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span className="truncate">{isTr ? "Kategorisiz Ürünler" : "Uncategorized Products"}</span>
          </div>
          <span className="font-mono tabular-nums text-[11px] font-semibold text-amber-800 shrink-0">
            {uncategorizedStats.product_count}
          </span>
        </button>

        <div className="pt-1 border-t border-slate-100" />

        {studioLoading && categoriesTree.length === 0 ? (
          <div className="py-10 text-center text-slate-400 text-xs flex flex-col items-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
            <span>{isTr ? "Kategoriler yükleniyor..." : "Loading categories..."}</span>
          </div>
        ) : filteredTree.length === 0 ? (
          <div className="py-8 text-center text-slate-400 text-xs">
            {isTr ? "Kategori bulunamadı." : "No categories found."}
          </div>
        ) : (
          filteredTree.map((cat, idx) => {
            const isSelectedMain =
              selectedTarget.type === "main" && selectedTarget.category === cat.name;
            const isExpanded = expandedCats[cat.name] ?? (cat.sub_categories.length > 0 && idx < 4);
            const fullIdx = categoriesTree.findIndex((c) => c.name === cat.name);
            const stationInfo = isCafe ? getCategoryStationInfo(cat.name) : null;
            const shopMappedCount = isShopLp
              ? getCategoryMarketplaceStatuses(cat.name).filter((m) => m.isMapped).length
              : 0;

            return (
              <div key={cat.name} className="space-y-0.5">
                <div
                  onClick={() => onSelectTarget({ type: "main", category: cat.name })}
                  className={`group flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg text-xs transition-colors cursor-pointer border ${
                    isSelectedMain
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white hover:bg-slate-50 text-slate-800 border-transparent hover:border-slate-200"
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleExpandCat(cat.name, !isExpanded);
                      }}
                      className={`p-0.5 rounded cursor-pointer shrink-0 ${
                        isSelectedMain ? "hover:bg-white/15 text-slate-300" : "hover:bg-slate-200 text-slate-400"
                      }`}
                    >
                      {cat.sub_categories.length > 0 ? (
                        isExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5" />
                        )
                      ) : (
                        <span className="w-3.5 h-3.5 inline-block" />
                      )}
                    </button>
                    {isSelectedMain ? (
                      <FolderOpen className="w-3.5 h-3.5 text-indigo-300 shrink-0" />
                    ) : (
                      <Folder className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    )}
                    <span className="truncate font-semibold">{cat.name}</span>
                    {!cat.is_visible && (
                      <EyeOff
                        className={`w-3 h-3 shrink-0 ${isSelectedMain ? "text-amber-300" : "text-rose-500"}`}
                        title={isTr ? (isCafe ? "Menüde Gizli" : "Vitrinde Gizli") : "Hidden on Storefront"}
                      />
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {isCafe && stationInfo && (
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 ${
                          isSelectedMain
                            ? "bg-white/15 text-white"
                            : stationInfo.resolved === "bar"
                            ? "bg-sky-50 text-sky-700 border border-sky-200"
                            : stationInfo.resolved === "both"
                            ? "bg-violet-50 text-violet-700 border border-violet-200"
                            : stationInfo.resolved === "none"
                            ? "bg-slate-100 text-slate-500 border border-slate-200"
                            : "bg-amber-50 text-amber-800 border border-amber-200"
                        }`}
                        title={
                          stationInfo.explicit === "auto"
                            ? "Otomatik Algılama (Değiştirmek için kategoriyi seçin)"
                            : "Manuel tanımlı yazıcı çıkış istasyonu"
                        }
                      >
                        {stationInfo.resolved === "bar" ? (
                          <>
                            <Wine className="w-2.5 h-2.5" />
                            <span>Bar</span>
                          </>
                        ) : stationInfo.resolved === "both" ? (
                          <span>M+B</span>
                        ) : stationInfo.resolved === "none" ? (
                          <span>Yok</span>
                        ) : (
                          <>
                            <ChefHat className="w-2.5 h-2.5" />
                            <span>Mutfak</span>
                          </>
                        )}
                      </span>
                    )}

                    {isShopLp && shopMappedCount > 0 && (
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          isSelectedMain
                            ? "bg-emerald-500/25 text-emerald-200"
                            : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        }`}
                        title={`${shopMappedCount} E-Mağaza (Pazaryeri) ile eşleştirilmiş`}
                      >
                        {shopMappedCount} E-Mğz
                      </span>
                    )}

                    {!isViewer && !treeSearch && (
                      <div
                        className="hidden group-hover:flex items-center gap-0.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          disabled={fullIdx <= 0 || savingTree}
                          onClick={() => onReorderMain(fullIdx, -1)}
                          className={`p-0.5 rounded cursor-pointer disabled:opacity-25 ${
                            isSelectedMain ? "hover:bg-white/20 text-white" : "hover:bg-slate-200 text-slate-600"
                          }`}
                          title={isTr ? "Yukarı Taşı" : "Move Up"}
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={fullIdx >= categoriesTree.length - 1 || savingTree}
                          onClick={() => onReorderMain(fullIdx, 1)}
                          className={`p-0.5 rounded cursor-pointer disabled:opacity-25 ${
                            isSelectedMain ? "hover:bg-white/20 text-white" : "hover:bg-slate-200 text-slate-600"
                          }`}
                          title={isTr ? "Aşağı Taşı" : "Move Down"}
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                    <span
                      className={`font-mono tabular-nums text-[11px] px-1.5 py-0.5 rounded ${
                        isSelectedMain ? "bg-white/15 text-white" : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {cat.product_count}
                    </span>
                  </div>
                </div>

                {/* Sub-Categories */}
                {isExpanded && cat.sub_categories.length > 0 && (
                  <div className="pl-5 space-y-0.5 border-l border-slate-200 ml-3.5">
                    {cat.sub_categories.map((sub, subIdx) => {
                      const isSelectedSub =
                        selectedTarget.type === "sub" &&
                        selectedTarget.category === cat.name &&
                        selectedTarget.subCategory === sub.name;

                      return (
                        <div
                          key={`${cat.name}::${sub.name}`}
                          onClick={() =>
                            onSelectTarget({
                              type: "sub",
                              category: cat.name,
                              subCategory: sub.name,
                            })
                          }
                          className={`group/sub flex items-center justify-between gap-1 px-2 py-1 rounded-lg text-[11.5px] transition-colors cursor-pointer ${
                            isSelectedSub
                              ? "bg-indigo-600 text-white font-semibold"
                              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                          }`}
                        >
                          <div className="flex items-center gap-1.5 min-w-0 flex-1">
                            <CornerDownRight
                              className={`w-3 h-3 shrink-0 ${
                                isSelectedSub ? "text-indigo-200" : "text-slate-400"
                              }`}
                            />
                            <span className="truncate">{sub.name}</span>
                            {!sub.is_visible && (
                              <EyeOff
                                className={`w-3 h-3 shrink-0 ${
                                  isSelectedSub ? "text-amber-200" : "text-rose-500"
                                }`}
                                title={isTr ? (isCafe ? "Menüde Gizli" : "Vitrinde Gizli") : "Hidden on Storefront"}
                              />
                            )}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {!isViewer && !treeSearch && (
                              <div
                                className="hidden group-hover/sub:flex items-center gap-0.5"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  disabled={subIdx <= 0 || savingTree}
                                  onClick={() => onReorderSub(cat.name, subIdx, -1)}
                                  className={`p-0.5 rounded cursor-pointer disabled:opacity-25 ${
                                    isSelectedSub ? "hover:bg-white/20 text-white" : "hover:bg-slate-200 text-slate-600"
                                  }`}
                                  title={isTr ? "Yukarı Taşı" : "Move Up"}
                                >
                                  <ArrowUp className="w-2.5 h-2.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={subIdx >= cat.sub_categories.length - 1 || savingTree}
                                  onClick={() => onReorderSub(cat.name, subIdx, 1)}
                                  className={`p-0.5 rounded cursor-pointer disabled:opacity-25 ${
                                    isSelectedSub ? "hover:bg-white/20 text-white" : "hover:bg-slate-200 text-slate-600"
                                  }`}
                                  title={isTr ? "Aşağı Taşı" : "Move Down"}
                                >
                                  <ArrowDown className="w-2.5 h-2.5" />
                                </button>
                              </div>
                            )}
                            <span
                              className={`font-mono tabular-nums text-[10.5px] px-1 rounded ${
                                isSelectedSub ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {sub.product_count}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
