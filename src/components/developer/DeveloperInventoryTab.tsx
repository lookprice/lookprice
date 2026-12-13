import React from "react";
import {
  ArrowLeft,
  Building2,
  FilterX,
  Grid,
  Layers,
  ListFilter,
  Plus,
  RotateCcw,
  Search
} from "lucide-react";
import { InventoryViewMode } from "./developerProjectUtils";
import {
  DeveloperBatchGeneratorForm,
  DeveloperSingleUnitForm,
} from "./inventory/DeveloperInventoryForms";
import {
  DeveloperGroupedTypesView,
  DeveloperBlockMatrixView,
  DeveloperUnitsTableView
} from "./inventory/DeveloperInventoryViews";

interface DeveloperInventoryTabProps {
  projects: any[];
  activeProjectDetail: any;
  activeProjectId: number;
  selectedProjectUnits: any[];
  filteredUnits: any[];
  unitTypeGroups: any[];
  unitTypeScopedUnits: any[];
  blockStackingMatrix: any[];
  availableBlocks: string[];
  availableUnitTypes: string[];
  inventoryViewMode: InventoryViewMode;
  setInventoryViewMode: (m: InventoryViewMode) => void;
  unitBlockFilter: string;
  setUnitBlockFilter: (v: string) => void;
  unitTypeFilter: string;
  setUnitTypeFilter: (v: string) => void;
  unitStatusFilter: string;
  setUnitStatusFilter: (v: string) => void;
  unitSearch: string;
  setUnitSearch: (v: string) => void;
  setSelectedPropertyTypeKey: (v: string) => void;
  onReturnToPortfolio: () => void;
  isBatchGeneratorOpen: boolean;
  setIsBatchGeneratorOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isAddUnitOpen: boolean;
  setIsAddUnitOpen: React.Dispatch<React.SetStateAction<boolean>>;
  generatingBatch: boolean;
  batchForm: any;
  setBatchForm: React.Dispatch<React.SetStateAction<any>>;
  newUnitForm: any;
  setNewUnitForm: React.Dispatch<React.SetStateAction<any>>;
  isAddingCustomBlock: boolean;
  setIsAddingCustomBlock: React.Dispatch<React.SetStateAction<boolean>>;
  newCustomBlockName: string;
  setNewCustomBlockName: (v: string) => void;
  onConfirmAddCustomBlock: (targetProjId: number, onSelectBlock?: (blk: string) => void) => void;
  onBatchGenerateUnits: (e: React.FormEvent) => void;
  onAddUnit: (e: React.FormEvent) => void;
  revisingUnit: any | null;
  setRevisingUnit: React.Dispatch<React.SetStateAction<any | null>>;
  setRevisingGroup: React.Dispatch<React.SetStateAction<any | null>>;
  onDeleteUnit: (unitId: number, unitNoLabel?: string) => void;
  onDeleteUnitGroup: (unitIds: number[], groupLabel: string) => void;
  onUnitStatusChange: (unitId: number, newStatus: string) => void;
  editingUnitPrices: Record<number, number>;
  setEditingUnitPrices: React.Dispatch<React.SetStateAction<Record<number, number>>>;
  onUnitPriceSave: (unitId: number) => void;
}

export const DeveloperInventoryTab: React.FC<DeveloperInventoryTabProps> = ({
  projects,
  activeProjectDetail,
  activeProjectId,
  selectedProjectUnits,
  filteredUnits,
  unitTypeGroups,
  unitTypeScopedUnits,
  blockStackingMatrix,
  availableBlocks,
  availableUnitTypes,
  inventoryViewMode,
  setInventoryViewMode,
  unitBlockFilter,
  setUnitBlockFilter,
  unitTypeFilter,
  setUnitTypeFilter,
  unitStatusFilter,
  setUnitStatusFilter,
  unitSearch,
  setUnitSearch,
  setSelectedPropertyTypeKey,
  onReturnToPortfolio,
  isBatchGeneratorOpen,
  setIsBatchGeneratorOpen,
  isAddUnitOpen,
  setIsAddUnitOpen,
  generatingBatch,
  batchForm,
  setBatchForm,
  newUnitForm,
  setNewUnitForm,
  isAddingCustomBlock,
  setIsAddingCustomBlock,
  newCustomBlockName,
  setNewCustomBlockName,
  onConfirmAddCustomBlock,
  onBatchGenerateUnits,
  onAddUnit,
  revisingUnit,
  setRevisingUnit,
  setRevisingGroup,
  onDeleteUnit,
  onDeleteUnitGroup,
  onUnitStatusChange,
  editingUnitPrices,
  setEditingUnitPrices,
  onUnitPriceSave
}) => {
  return (
    <div className="bg-white border border-[#E5E0D5] rounded-xl p-2.5 shadow-2xs space-y-2.5 min-w-0 max-w-full overflow-hidden">
      {/* STEP-BY-STEP INVENTORY FILTER & VIEW BAR */}
      <div className="space-y-2 pb-2 border-b border-[#E5E0D5]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={onReturnToPortfolio}
              title="Proje Portföyüne Dön"
              aria-label="Proje Portföyüne Dön"
              className="w-8 h-8 rounded-lg bg-[#FAF8F4] hover:bg-stone-100 text-slate-800 border border-[#E5E0D5] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            {/* Mobile Collapsible View Mode Select */}
            <select
              value={inventoryViewMode}
              onChange={(e) => setInventoryViewMode(e.target.value as InventoryViewMode)}
              aria-label="Görünüm Modu"
              style={{ backgroundColor: "var(--panel-primary, #101926)", color: "#FFFFFF" }}
              className="md:hidden flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs font-medium outline-none cursor-pointer"
            >
              <option value="grouped_types" className="bg-white text-slate-900">
                Görünüm: Tip & Grup
              </option>
              <option value="block_matrix" className="bg-white text-slate-900">
                Görünüm: Blok & Kat Şeması
              </option>
              <option value="table_list" className="bg-white text-slate-900">
                Görünüm: Kapı No Listesi ({filteredUnits.length})
              </option>
            </select>

            {/* Desktop View Mode Tabs */}
            <div className="hidden md:flex items-center gap-1 bg-[#FAF8F4] p-0.5 rounded-lg border border-[#E5E0D5] shrink-0">
              {[
                { id: "grouped_types", label: "Tip & Grup", icon: ListFilter },
                { id: "block_matrix", label: "Blok & Kat Şeması", icon: Grid },
                { id: "table_list", label: `Kapı No Listesi (${filteredUnits.length})`, icon: Layers }
              ].map((vm) => {
                const VIcon = vm.icon;
                const active = inventoryViewMode === vm.id;
                return (
                  <button
                    key={vm.id}
                    type="button"
                    onClick={() => setInventoryViewMode(vm.id as InventoryViewMode)}
                    style={active ? { backgroundColor: "var(--panel-primary, #101926)", color: "#FFFFFF" } : undefined}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-all ${
                      active
                        ? "shadow-2xs"
                        : "text-slate-700 hover:text-slate-950 hover:bg-white/80"
                    }`}
                  >
                    <VIcon className="w-3 h-3 shrink-0" />
                    <span>{vm.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <select
              value={unitBlockFilter}
              onChange={(e) => setUnitBlockFilter(e.target.value)}
              className="flex-1 sm:flex-initial sm:w-28 px-2 py-1.5 md:py-1 bg-slate-50 border border-slate-300 rounded-lg text-[11px] font-medium text-slate-900 outline-none shrink-0 cursor-pointer"
            >
              <option value="all">Tüm Bloklar</option>
              {availableBlocks.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>

            <div className="relative flex-1 sm:flex-initial min-w-[120px]">
              <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={unitSearch}
                onChange={(e) => setUnitSearch(e.target.value)}
                placeholder="Kapı no, tip, cephe..."
                className="pl-6 pr-2 py-1.5 md:py-1 bg-slate-50 border border-slate-300 rounded-lg text-[11px] font-normal text-slate-900 outline-none w-full sm:w-32"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                if (activeProjectDetail) {
                  setBatchForm((prev: any) => ({ ...prev, project_id: activeProjectDetail.id }));
                }
                setIsBatchGeneratorOpen((prev) => !prev);
                setIsAddUnitOpen(false);
              }}
              title="Seri Ünite Üret"
              aria-label="Seri Ünite Üret"
              className="w-8 h-8 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            >
              <Building2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (activeProjectDetail) {
                  setNewUnitForm((prev: any) => ({ ...prev, project_id: activeProjectDetail.id }));
                }
                setIsAddUnitOpen((prev) => !prev);
                setIsBatchGeneratorOpen(false);
              }}
              style={{ backgroundColor: "var(--panel-primary, #101926)", color: "#FFFFFF" }}
              title="Tekil Ünite Ekle"
              aria-label="Tekil Ünite Ekle"
              className="w-8 h-8 hover:opacity-90 rounded-lg flex items-center justify-center cursor-pointer shrink-0 transition-opacity"
            >
              <Plus className="w-4 h-4" style={{ color: "var(--panel-accent, #D8B46A)" }} />
            </button>
          </div>
        </div>

        {/* COLLAPSIBLE DROPDOWNS: 1. MÜLK TİPİ -> 2. DURUM */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#FAF8F4] px-3 py-1.5 rounded-lg border border-[#E5E0D5]">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <label className="text-[10px] font-medium uppercase text-slate-600 whitespace-nowrap">
                Mülk Tipi:
              </label>
              <select
                value={unitTypeFilter}
                onChange={(e) => {
                  const nextType = e.target.value;
                  setUnitTypeFilter(nextType);
                  if (nextType && nextType !== "all") {
                    setSelectedPropertyTypeKey(nextType);
                  }
                  setRevisingUnit(null);
                }}
                className="px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-900 cursor-pointer outline-none focus:border-indigo-600"
              >
                {availableUnitTypes.map((ut) => (
                  <option key={ut} value={ut}>
                    {ut} ({selectedProjectUnits.filter((u) => String(u.unit_type || "").trim() === ut).length} Kapı No)
                  </option>
                ))}
                <option value="all">Tüm Tipler ({selectedProjectUnits.length} Kapı No)</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <label className="text-[10px] font-medium uppercase text-slate-600 whitespace-nowrap">
                Durum:
              </label>
              <select
                value={unitStatusFilter}
                onChange={(e) => setUnitStatusFilter(e.target.value)}
                className="px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-900 cursor-pointer outline-none focus:border-indigo-600"
              >
                <option value="available">
                  Müsait ({unitTypeScopedUnits.filter((u) => u.status === "available").length})
                </option>
                <option value="negotiation">
                  Sonuçlanmakta ({unitTypeScopedUnits.filter((u) => u.status === "negotiation").length})
                </option>
                <option value="optioned">
                  Opsiyonlu ({unitTypeScopedUnits.filter((u) => u.status === "optioned").length})
                </option>
                <option value="sold">
                  Satıldı ({unitTypeScopedUnits.filter((u) => u.status === "sold").length})
                </option>
                <option value="all">Tümü ({unitTypeScopedUnits.length})</option>
              </select>
            </div>
          </div>

          <div className="text-[10px] font-normal text-slate-500">
            Seçili tip & statü korunarak işlem yapılır · Silmek için çöp kutusuna tıklayın
          </div>
        </div>
      </div>

      {/* SMART BATCH SERIES GENERATOR */}
      {isBatchGeneratorOpen && (
        <DeveloperBatchGeneratorForm
          projects={projects}
          activeProjectDetail={activeProjectDetail}
          activeProjectId={activeProjectId}
          availableBlocks={availableBlocks}
          availableUnitTypes={availableUnitTypes}
          generatingBatch={generatingBatch}
          batchForm={batchForm}
          setBatchForm={setBatchForm}
          isAddingCustomBlock={isAddingCustomBlock}
          setIsAddingCustomBlock={setIsAddingCustomBlock}
          newCustomBlockName={newCustomBlockName}
          setNewCustomBlockName={setNewCustomBlockName}
          onConfirmAddCustomBlock={onConfirmAddCustomBlock}
          onBatchGenerateUnits={onBatchGenerateUnits}
          onClose={() => setIsBatchGeneratorOpen(false)}
        />
      )}

      {/* SINGLE UNIT ADD DRAWER */}
      {isAddUnitOpen && (
        <DeveloperSingleUnitForm
          projects={projects}
          activeProjectId={activeProjectId}
          availableBlocks={availableBlocks}
          newUnitForm={newUnitForm}
          setNewUnitForm={setNewUnitForm}
          isAddingCustomBlock={isAddingCustomBlock}
          setIsAddingCustomBlock={setIsAddingCustomBlock}
          newCustomBlockName={newCustomBlockName}
          setNewCustomBlockName={setNewCustomBlockName}
          onConfirmAddCustomBlock={onConfirmAddCustomBlock}
          onAddUnit={onAddUnit}
          onClose={() => setIsAddUnitOpen(false)}
        />
      )}

      {filteredUnits.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-8 text-center space-y-2.5">
          <p className="text-xs font-medium text-slate-700">
            Seçili mülk tipi ve durum filtresine uygun bağımsız bölüm bulunamadı.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {unitStatusFilter !== "all" && (
              <button
                type="button"
                onClick={() => setUnitStatusFilter("all")}
                style={{ backgroundColor: "var(--panel-primary, #101926)", color: "#FFFFFF" }}
                title="Bu Mülk Tipinde Tüm Durumları Göster"
                aria-label="Bu Mülk Tipinde Tüm Durumları Göster"
                className="w-8 h-8 rounded-lg hover:opacity-90 flex items-center justify-center cursor-pointer transition-opacity"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
            {unitTypeFilter !== "all" && (
              <button
                type="button"
                onClick={() => {
                  setUnitTypeFilter("all");
                  setUnitStatusFilter("all");
                }}
                title="Tüm Mülk Tiplerini ve Durumları Göster"
                aria-label="Tüm Mülk Tiplerini ve Durumları Göster"
                className="w-8 h-8 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 flex items-center justify-center cursor-pointer transition-colors"
              >
                <FilterX className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* VIEW MODE 1: TİP & GRUP ÖZETİ */}
          {inventoryViewMode === "grouped_types" && (
            <DeveloperGroupedTypesView
              unitTypeGroups={unitTypeGroups}
              setRevisingUnit={setRevisingUnit}
              setRevisingGroup={setRevisingGroup}
              onDeleteUnit={onDeleteUnit}
              onDeleteUnitGroup={onDeleteUnitGroup}
            />
          )}

          {/* VIEW MODE 2: BLOK & KAT MATRİSİ */}
          {inventoryViewMode === "block_matrix" && (
            <DeveloperBlockMatrixView
              blockStackingMatrix={blockStackingMatrix}
              setRevisingUnit={setRevisingUnit}
              onDeleteUnit={onDeleteUnit}
            />
          )}

          {/* VIEW MODE 3: DETAYLI TABLO */}
          {inventoryViewMode === "table_list" && (
            <DeveloperUnitsTableView
              filteredUnits={filteredUnits}
              editingUnitPrices={editingUnitPrices}
              setEditingUnitPrices={setEditingUnitPrices}
              onUnitPriceSave={onUnitPriceSave}
              setRevisingUnit={setRevisingUnit}
              onUnitStatusChange={onUnitStatusChange}
              onDeleteUnit={onDeleteUnit}
            />
          )}
        </>
      )}
    </div>
  );
};
