import React from "react";
import {
  Calculator,
  ChevronLeft,
  ChevronRight,
  Eye,
  Maximize2,
  MessageCircle,
  RotateCcw
} from "lucide-react";
import {
  DeveloperThemeMeta,
  DisplayCurrency,
  FinancialBreakdown,
  formatGbp,
  formatInSelectedCurrency,
  getStatusBadgeStyle,
  SelectedUnitVisualsMap,
  UnitVisualTab
} from "./developerThemesAndHelpers";
import {
  DEVELOPER_WEBSITE_COPY_I18N,
  translateBlockName,
  translateFloorLevel,
  translateUnitType,
  translateViewDirection,
  WebLang
} from "./developerWebsiteI18n";

interface DeveloperInventoryAndSimulatorProps {
  companyName: string;
  theme: DeveloperThemeMeta;
  webLang?: WebLang;
  activeProject: any;
  projectUnits: any[];
  availableUnitTypes: string[];
  filteredProjectUnits: any[];
  unitTypeFilter: string;
  onChangeUnitTypeFilter: (val: string) => void;
  unitStatusFilter: string;
  onChangeUnitStatusFilter: (val: string) => void;
  displayCurrency: DisplayCurrency;
  onChangeDisplayCurrency: (val: DisplayCurrency) => void;
  selectedUnit: any;
  selectedUnitVisualTab: UnitVisualTab;
  onChangeSelectedUnitVisualTab: (tab: UnitVisualTab) => void;
  selectedUnitVisualIndex: number;
  onChangeSelectedUnitVisualIndex: React.Dispatch<React.SetStateAction<number>>;
  selectedUnitVisuals: SelectedUnitVisualsMap;
  onInspectUnit: (u: any, scrollToShowcase?: boolean) => void;
  onOpenMediaModal: (payload: any, galleryIndex?: number) => void;
  onWhatsAppDirect: (customText?: string) => void;
  simulatorTab: "payment_plan" | "tax_costs";
  onChangeSimulatorTab: (tab: "payment_plan" | "tax_costs") => void;
  simulatorBudget: number;
  onChangeSimulatorBudget: (val: number) => void;
  customDownPct: number;
  onChangeCustomDownPct: (val: number) => void;
  customMonths: number;
  onChangeCustomMonths: (val: number) => void;
  buyerDeedRate: 6 | 12;
  onChangeBuyerDeedRate: (rate: 6 | 12) => void;
  includeLegalFee: boolean;
  onChangeIncludeLegalFee: (val: boolean) => void;
  financialBreakdown: FinancialBreakdown;
}

export const DeveloperInventoryAndSimulator: React.FC<DeveloperInventoryAndSimulatorProps> = ({
  companyName,
  theme,
  webLang = "tr",
  activeProject,
  projectUnits,
  availableUnitTypes,
  filteredProjectUnits,
  unitTypeFilter,
  onChangeUnitTypeFilter,
  unitStatusFilter,
  onChangeUnitStatusFilter,
  displayCurrency,
  onChangeDisplayCurrency,
  selectedUnit,
  selectedUnitVisualTab,
  onChangeSelectedUnitVisualTab,
  selectedUnitVisualIndex,
  onChangeSelectedUnitVisualIndex,
  selectedUnitVisuals,
  onInspectUnit,
  onOpenMediaModal,
  onWhatsAppDirect,
  simulatorTab,
  onChangeSimulatorTab,
  simulatorBudget,
  onChangeSimulatorBudget,
  customDownPct,
  onChangeCustomDownPct,
  customMonths,
  onChangeCustomMonths,
  buyerDeedRate,
  onChangeBuyerDeedRate,
  includeLegalFee,
  onChangeIncludeLegalFee,
  financialBreakdown
}) => {
  const I18N = DEVELOPER_WEBSITE_COPY_I18N[webLang] || DEVELOPER_WEBSITE_COPY_I18N.tr;
  const INV = I18N.inventory;
  const S = I18N.statuses;

  const formatConverted = (val: number | string) =>
    formatInSelectedCurrency(val, displayCurrency);

  return (
    <section id="unit-availability" className={`border-y py-16 ${theme.surfaceBg} ${theme.borderClass}`}>
      <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-10">
        {/* Section Header + Clean Filter Controls */}
        <div className={`flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b pb-6 ${theme.borderClass}`}>
          <div className="space-y-1.5">
            <div className={`text-xs font-medium tracking-wide ${theme.accentText}`}>
              {INV.eyebrow}
            </div>
            <h2 className={`text-2xl lg:text-4xl font-semibold ${theme.headingFontClass}`}>
              {activeProject?.name || I18N.portfolio.projectLabel} — {INV.headingSuffix}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={unitTypeFilter}
              onChange={e => onChangeUnitTypeFilter(e.target.value)}
              className={`px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer ${theme.cardBg} ${theme.borderClass}`}
            >
              <option value="all">{INV.allTypes} ({projectUnits.length})</option>
              {availableUnitTypes.map(tName => (
                <option key={tName} value={tName}>
                  {translateUnitType(tName, webLang)}
                </option>
              ))}
            </select>

            <select
              value={unitStatusFilter}
              onChange={e => onChangeUnitStatusFilter(e.target.value)}
              className={`px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer ${theme.cardBg} ${theme.borderClass}`}
            >
              <option value="all">{INV.allStatuses}</option>
              <option value="available">{S.available}</option>
              <option value="negotiation">{S.negotiation}</option>
              <option value="optioned">{S.optioned}</option>
              <option value="sold">{S.sold}</option>
            </select>

            <select
              value={displayCurrency}
              onChange={e => onChangeDisplayCurrency(e.target.value as DisplayCurrency)}
              className={`px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer ${theme.cardBg} ${theme.borderClass}`}
              title={INV.currencyTitle}
            >
              <option value="GBP">GBP (£)</option>
              <option value="EUR">EUR (€)</option>
              <option value="USD">USD ($)</option>
              <option value="TRY">TRY (₺)</option>
            </select>
          </div>
        </div>

        {/* FULL-WIDTH INVENTORY TABLE — Fits all columns comfortably with zero right-side clipping */}
        <div className={`rounded-2xl border overflow-hidden shadow-xs ${theme.cardBg} ${theme.borderClass}`}>
          {filteredProjectUnits.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className={`text-sm font-medium ${theme.textSecondary}`}>
                {INV.emptyMsg}
              </p>
              <button
                type="button"
                onClick={() => {
                  onChangeUnitTypeFilter("all");
                  onChangeUnitStatusFilter("all");
                }}
                title={INV.showAllUnits}
                aria-label={INV.showAllUnits}
                className={`w-10 h-10 mx-auto rounded-xl flex items-center justify-center cursor-pointer ${theme.accentBg}`}
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className={`border-b ${theme.surfaceBg} ${theme.borderClass} text-[11px] font-semibold ${theme.textMuted}`}>
                    <th className="py-3.5 px-4">{INV.colUnitBlock}</th>
                    <th className="py-3.5 px-4">{INV.colType}</th>
                    <th className="py-3.5 px-4">{INV.colArea}</th>
                    <th className="py-3.5 px-4">{INV.colFloorView}</th>
                    <th className="py-3.5 px-4">{INV.colPrice}</th>
                    <th className="py-3.5 px-4">{INV.colStatus}</th>
                    <th className="py-3.5 px-4 text-right">{INV.colAction}</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${theme.borderClass}`}>
                  {filteredProjectUnits.map(u => {
                    const isUnitSelected = Number(selectedUnit?.id) === Number(u.id);
                    const statusMeta = getStatusBadgeStyle(u.status, theme.isDark, webLang);
                    const locType = translateUnitType(u.unit_type, webLang);
                    const locBlock = translateBlockName(u.block_name, webLang);
                    const locFloor = translateFloorLevel(u.floor_level, webLang);
                    const locView = translateViewDirection(u.view_direction, webLang);
                    return (
                      <tr
                        key={u.id}
                        onClick={() => onInspectUnit(u, true)}
                        className={`cursor-pointer transition-colors ${
                          isUnitSelected
                            ? theme.isDark
                              ? "bg-[#C5A059]/15"
                              : "bg-amber-50/75"
                            : "hover:bg-stone-50 dark:hover:bg-white/5"
                        }`}
                      >
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-mono font-semibold text-sm">{u.unit_number}</div>
                          <div className={`text-[11px] ${theme.textMuted}`}>{locBlock}</div>
                        </td>
                        <td className="py-3.5 px-4 font-medium whitespace-nowrap">{locType}</td>
                        <td className="py-3.5 px-4 font-mono tabular-nums whitespace-nowrap">
                          {u.gross_sqm} m² {INV.grossShort} · {u.net_sqm} m² {INV.netShort}{" "}
                          <span className={theme.textMuted}>(+{u.terrace_sqm} m²)</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-medium">{locFloor}</div>
                          <div className={`text-[11px] ${theme.textMuted}`}>{locView}</div>
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums whitespace-nowrap">
                          <div className="text-sm font-semibold">{formatGbp(u.price)}</div>
                          {displayCurrency !== "GBP" && (
                            <div className={`text-[11px] ${theme.textMuted}`}>
                              ≈ {formatConverted(u.price)}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-[11px] font-medium ${statusMeta.className}`}
                          >
                            {statusMeta.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              onInspectUnit(u, true);
                            }}
                            title={isUnitSelected ? INV.selectedUnitBtn : INV.inspectUnitBtn}
                            aria-label={isUnitSelected ? INV.selectedUnitBtn : INV.inspectUnitBtn}
                            className={`w-8 h-8 rounded-lg inline-flex items-center justify-center cursor-pointer transition-colors ${
                              isUnitSelected
                                ? "bg-emerald-600 text-white"
                                : theme.accentBg
                            }`}
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* TWO-COLUMN SHOWCASE BELOW TABLE: LEFT = SELECTED PROPERTY VISUAL & SPECS | RIGHT = PAYMENT & TAX SIMULATOR */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* LEFT 6 COLS: SHOWSTOPPING SELECTED PROPERTY SHOWCASE */}
          <div
            id="selected-unit-showcase"
            className={`lg:col-span-6 rounded-2xl border p-6 flex flex-col justify-between space-y-5 scroll-mt-24 ${theme.cardBg} ${theme.borderClass} shadow-sm`}
          >
            {selectedUnit ? (
              <>
                <div className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className={`text-xs font-medium ${theme.accentText}`}>
                        {INV.selectedShowcaseEyebrow} · {activeProject?.name}
                      </div>
                      <h3 className={`text-2xl font-semibold mt-0.5 ${theme.headingFontClass}`}>
                        {selectedUnit.unit_number} — {translateUnitType(selectedUnit.unit_type, webLang)}
                      </h3>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-semibold font-mono tabular-nums">
                        {formatGbp(selectedUnit.price)}
                      </div>
                      {displayCurrency !== "GBP" && (
                        <div className={`text-xs font-mono ${theme.textMuted}`}>
                          ≈ {formatConverted(selectedUnit.price)}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Interactive Unit Visual Stage (Exterior, Interior, 3D Floorplan, Lifestyle) */}
                  {(() => {
                    const activeVisual = selectedUnitVisuals[selectedUnitVisualTab];
                    const items = activeVisual.items || [];
                    const itemCount = items.length;
                    const safeSlideIdx = itemCount > 0 ? selectedUnitVisualIndex % itemCount : 0;
                    const currentSlide = items[safeSlideIdx] || {
                      title: activeVisual.title,
                      url: activeVisual.fallback
                    };
                    return (
                      <div className="space-y-2.5">
                        <div
                          onClick={() => {
                            onOpenMediaModal(
                              {
                                name: currentSlide.title,
                                category: `${selectedUnit.unit_number} · ${translateUnitType(selectedUnit.unit_type, webLang)}`,
                                type: "photos",
                                cover: currentSlide.url,
                                gallery: items,
                                projectName: activeProject?.name || companyName
                              },
                              safeSlideIdx
                            );
                          }}
                          className="relative aspect-[16/10] w-full rounded-xl overflow-hidden border border-stone-200 cursor-pointer group"
                        >
                          <img
                            src={currentSlide.url}
                            alt={currentSlide.title}
                            referrerPolicy="no-referrer"
                            onError={e => {
                              (e.currentTarget as HTMLImageElement).src = activeVisual.fallback;
                            }}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
                          {itemCount > 1 && (
                            <>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onChangeSelectedUnitVisualIndex(
                                    (prev) => (prev - 1 + itemCount) % itemCount
                                  );
                                }}
                                className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-white/90 hover:bg-white text-slate-900 shadow-sm cursor-pointer transition-colors"
                                title={INV.prevImage}
                              >
                                <ChevronLeft className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onChangeSelectedUnitVisualIndex((prev) => (prev + 1) % itemCount);
                                }}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-white/90 hover:bg-white text-slate-900 shadow-sm cursor-pointer transition-colors"
                                title={INV.nextImage}
                              >
                                <ChevronRight className="w-4 h-4" />
                              </button>
                              <span className="absolute top-3 left-3 px-2 py-0.5 rounded-md bg-slate-950/75 text-white font-mono text-[11px] font-medium">
                                {safeSlideIdx + 1} / {itemCount}
                              </span>
                            </>
                          )}
                          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-white">
                            <span className="font-medium truncate pr-3">
                              {currentSlide.title}
                            </span>
                            <span
                              title={INV.zoomLabel}
                              className="w-8 h-8 rounded-lg bg-white/95 text-slate-900 flex items-center justify-center shrink-0 shadow-sm"
                            >
                              <Maximize2 className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </div>

                        {/* Visual Perspective Selector Tabs */}
                        <div className="grid grid-cols-4 gap-2">
                          {(
                            [
                              { id: "exterior", label: INV.tabExterior },
                              { id: "interior", label: INV.tabInterior },
                              { id: "floorplan", label: INV.tabFloorplan },
                              { id: "lifestyle", label: INV.tabLifestyle }
                            ] as const
                          ).map(vTab => {
                            const tabCount = selectedUnitVisuals[vTab.id].syncedCount;
                            return (
                              <button
                                key={vTab.id}
                                type="button"
                                onClick={() => {
                                  onChangeSelectedUnitVisualTab(vTab.id);
                                  onChangeSelectedUnitVisualIndex(0);
                                }}
                                className={`py-2 px-2 rounded-lg text-xs font-medium border cursor-pointer transition-colors whitespace-nowrap truncate ${
                                  selectedUnitVisualTab === vTab.id
                                    ? `${theme.accentBg} border-transparent`
                                    : `${theme.surfaceBg} ${theme.borderClass} ${theme.textSecondary} hover:opacity-85`
                                }`}
                              >
                                {vTab.label}
                                {tabCount > 0 ? ` (${tabCount})` : ""}
                              </button>
                            );
                          })}
                        </div>

                        {itemCount > 1 && (
                          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                            {items.map((thumbItem, tIdx) => (
                              <button
                                key={`${thumbItem.url}_${tIdx}`}
                                type="button"
                                onClick={() => onChangeSelectedUnitVisualIndex(tIdx)}
                                className={`relative w-16 h-11 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer transition-all ${
                                  tIdx === safeSlideIdx
                                    ? "border-[#C5A059] ring-1 ring-[#C5A059]"
                                    : "border-stone-200 opacity-75 hover:opacity-100"
                                }`}
                              >
                                <img
                                  src={thumbItem.url}
                                  alt={thumbItem.title}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Complete Architectural Unit Specs */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                    <div className={`p-3 rounded-xl border ${theme.surfaceBg} ${theme.borderClass}`}>
                      <div className={`text-[11px] ${theme.textMuted}`}>{INV.blockFloor}</div>
                      <div className="text-xs font-semibold mt-0.5">{translateBlockName(selectedUnit.block_name, webLang)}</div>
                      <div className={`text-[11px] ${theme.textMuted}`}>{translateFloorLevel(selectedUnit.floor_level, webLang)}</div>
                    </div>
                    <div className={`p-3 rounded-xl border ${theme.surfaceBg} ${theme.borderClass}`}>
                      <div className={`text-[11px] ${theme.textMuted}`}>{INV.grossNetArea}</div>
                      <div className="text-xs font-semibold font-mono tabular-nums mt-0.5">
                        {selectedUnit.gross_sqm} m² {INV.grossShort}
                      </div>
                      <div className={`text-[11px] font-mono ${theme.textMuted}`}>
                        {selectedUnit.net_sqm} m² {INV.netShort}
                      </div>
                    </div>
                    <div className={`p-3 rounded-xl border ${theme.surfaceBg} ${theme.borderClass}`}>
                      <div className={`text-[11px] ${theme.textMuted}`}>{INV.terraceGarden}</div>
                      <div className="text-xs font-semibold font-mono tabular-nums mt-0.5">
                        +{selectedUnit.terrace_sqm} m²
                      </div>
                      <div className={`text-[11px] ${theme.textMuted}`}>{INV.privateOpenArea}</div>
                    </div>
                    <div className={`p-3 rounded-xl border ${theme.surfaceBg} ${theme.borderClass}`}>
                      <div className={`text-[11px] ${theme.textMuted}`}>{INV.viewAspect}</div>
                      <div className="text-xs font-semibold mt-0.5">{translateViewDirection(selectedUnit.view_direction, webLang)}</div>
                      <div className={`text-[11px] ${theme.textMuted}`}>
                        {getStatusBadgeStyle(selectedUnit.status, theme.isDark, webLang).label}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Unit Direct Conversion Action */}
                <div className={`pt-4 border-t ${theme.borderClass} flex items-center justify-end gap-2.5`}>
                  <button
                    type="button"
                    onClick={() =>
                      onWhatsAppDirect(
                        webLang === "en"
                          ? `Hello ${companyName}, please send me the floorplan and official sales offer for unit ${selectedUnit.unit_number} (${translateUnitType(selectedUnit.unit_type, webLang)}, ${selectedUnit.gross_sqm} m², ${formatGbp(selectedUnit.price)}) in ${activeProject?.name}.`
                          : webLang === "ru"
                          ? `Здравствуйте, ${companyName}! Прошу направить планировку и официальное предложение по объекту ${selectedUnit.unit_number} (${translateUnitType(selectedUnit.unit_type, webLang)}, ${selectedUnit.gross_sqm} м², ${formatGbp(selectedUnit.price)}) в проекте ${activeProject?.name}.`
                          : `Merhaba ${companyName}, ${activeProject?.name} projesindeki ${selectedUnit.unit_number} (${selectedUnit.unit_type}, ${selectedUnit.gross_sqm} m², ${formatGbp(selectedUnit.price)}) bağımsız bölümü için kat planı ve resmi satış teklifini rica ediyorum.`
                      )
                    }
                    title={INV.requestOfferBtn}
                    aria-label={INV.requestOfferBtn}
                    className="w-11 h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center cursor-pointer transition-colors shadow-sm"
                  >
                    <MessageCircle className="w-5 h-5" />
                  </button>
                </div>
              </>
            ) : (
              <div className="py-12 text-center text-sm">
                {INV.selectPrompt}
              </div>
            )}
          </div>

          {/* RIGHT 6 COLS: FINANCIAL ENGINEERING ENGINE (PAYMENT SIMULATOR + SIDE COSTS & TAXES) */}
          <div
            id="financial-simulator"
            className={`lg:col-span-6 rounded-2xl border p-6 flex flex-col justify-between space-y-5 scroll-mt-24 ${theme.cardBg} ${theme.borderClass} shadow-sm`}
          >
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className={`text-xs font-medium ${theme.accentText}`}>
                    {INV.finEyebrow}
                  </div>
                  <h3 className={`text-2xl font-semibold mt-0.5 ${theme.headingFontClass}`}>
                    {selectedUnit
                      ? `${selectedUnit.unit_number} ${INV.finFileSuffix}`
                      : `${activeProject?.name || companyName} ${INV.finPlanSuffix}`}
                  </h3>
                </div>

                {/* 2-Mode Simulator Switcher */}
                <div className={`inline-flex p-1 rounded-xl border ${theme.surfaceBg} ${theme.borderClass}`}>
                  <button
                    type="button"
                    onClick={() => onChangeSimulatorTab("payment_plan")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                      simulatorTab === "payment_plan" ? theme.accentBg : theme.textSecondary
                    }`}
                  >
                    {INV.tabZeroInterest}
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeSimulatorTab("tax_costs")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                      simulatorTab === "tax_costs" ? theme.accentBg : theme.textSecondary
                    }`}
                  >
                    {INV.tabSideCosts}
                  </button>
                </div>
              </div>

              {/* Interactive Property Budget Control */}
              <div className={`p-4 rounded-xl border ${theme.surfaceBg} ${theme.borderClass} space-y-2.5`}>
                <div className="flex items-center justify-between text-xs">
                  <span className={theme.textSecondary}>{INV.calcBudgetLabel}</span>
                  <div className="text-right font-mono tabular-nums">
                    <span className="text-base font-semibold">{formatGbp(simulatorBudget)}</span>
                    {displayCurrency !== "GBP" && (
                      <span className={`ml-2 text-xs ${theme.textMuted}`}>
                        (≈ {formatConverted(simulatorBudget)})
                      </span>
                    )}
                  </div>
                </div>
                <input
                  type="range"
                  min={80000}
                  max={1250000}
                  step={5000}
                  value={simulatorBudget}
                  onChange={e => onChangeSimulatorBudget(Number(e.target.value))}
                  className="w-full accent-[#B68D40] cursor-pointer"
                />
              </div>

              {simulatorTab === "payment_plan" ? (
                <div className="space-y-4">
                  {/* Down Payment & Term Controls */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className={`p-3.5 rounded-xl border ${theme.surfaceBg} ${theme.borderClass} space-y-2`}>
                      <div className="flex items-center justify-between text-xs">
                        <span className={theme.textSecondary}>{INV.downRatioLabel}</span>
                        <span className="font-mono font-semibold tabular-nums">%{customDownPct}</span>
                      </div>
                      <input
                        type="range"
                        min={30}
                        max={75}
                        step={5}
                        value={customDownPct}
                        onChange={e => onChangeCustomDownPct(Number(e.target.value))}
                        className="w-full accent-[#B68D40] cursor-pointer"
                      />
                    </div>

                    <div className={`p-3.5 rounded-xl border ${theme.surfaceBg} ${theme.borderClass} space-y-2`}>
                      <div className={`text-xs ${theme.textSecondary}`}>{INV.installmentTermLabel}</div>
                      <div className="grid grid-cols-5 gap-1">
                        {[12, 18, 24, 36, 48].map(m => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => onChangeCustomMonths(m)}
                            className={`py-1.5 rounded-lg text-xs font-mono font-medium cursor-pointer transition-colors ${
                              customMonths === m
                                ? theme.accentBg
                                : `${theme.cardBg} border ${theme.borderClass} ${theme.textSecondary}`
                            }`}
                          >
                            {m}{INV.monthUnit}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Payment Breakdown Rows */}
                  <div className="space-y-2.5 text-xs">
                    <div className={`flex justify-between py-2 border-b ${theme.borderClass}`}>
                      <span className={theme.textSecondary}>{INV.depositRow}</span>
                      <span className="font-mono font-semibold tabular-nums">
                        {formatGbp(financialBreakdown.reservationDeposit)}
                      </span>
                    </div>
                    <div className={`flex justify-between py-2 border-b ${theme.borderClass}`}>
                      <span className={theme.textSecondary}>
                        {INV.contractDownRow} (%{customDownPct}):
                      </span>
                      <span className="font-mono font-semibold tabular-nums">
                        {formatGbp(financialBreakdown.downPayment)}
                      </span>
                    </div>
                    <div className={`flex justify-between py-2 border-b ${theme.borderClass}`}>
                      <span className={theme.textSecondary}>
                        {INV.remainingRow} (%{100 - customDownPct}):
                      </span>
                      <span className="font-mono font-semibold tabular-nums">
                        {formatGbp(financialBreakdown.remaining)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-2">
                      <span className="font-medium">
                        {customMonths} {INV.fixedInstallmentRow}
                      </span>
                      <div className="text-right">
                        <div className={`font-mono text-lg font-semibold tabular-nums ${theme.accentText}`}>
                          {formatGbp(financialBreakdown.monthly)} / {INV.perMonth}
                        </div>
                        {displayCurrency !== "GBP" && (
                          <div className={`text-[11px] font-mono ${theme.textMuted}`}>
                            ≈ {formatConverted(financialBreakdown.monthly)} / {INV.perMonth}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Rental Offset Projection */}
                  <div className={`p-3.5 rounded-xl border ${theme.surfaceBg} ${theme.borderClass} flex items-center justify-between text-xs`}>
                    <span className={theme.textSecondary}>
                      {INV.estRentalRow} (%{financialBreakdown.rentalYieldPct} GBP):
                    </span>
                    <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      ~{formatGbp(financialBreakdown.annualRentalIncome)} / {INV.perYear}
                    </span>
                  </div>
                </div>
              ) : (
                /* TAX & ACQUISITION SIDE-COSTS SIMULATOR */
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onChangeBuyerDeedRate(6)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                          buyerDeedRate === 6
                            ? theme.accentBg
                            : `${theme.surfaceBg} ${theme.borderClass} ${theme.textSecondary}`
                        }`}
                      >
                        {INV.firstHomeBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeBuyerDeedRate(12)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                          buyerDeedRate === 12
                            ? theme.accentBg
                            : `${theme.surfaceBg} ${theme.borderClass} ${theme.textSecondary}`
                        }`}
                      >
                        {INV.foreignBuyerBtn}
                      </button>
                    </div>

                    <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includeLegalFee}
                        onChange={e => onChangeIncludeLegalFee(e.target.checked)}
                        className="w-3.5 h-3.5 accent-[#B68D40]"
                      />
                      <span className={theme.textSecondary}>{INV.legalFeeLabel}</span>
                    </label>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className={`flex justify-between py-2 border-b ${theme.borderClass}`}>
                      <span className={theme.textSecondary}>{INV.stampDutyRow}</span>
                      <span className="font-mono font-semibold tabular-nums">
                        {formatGbp(financialBreakdown.stampDuty)}
                      </span>
                    </div>
                    <div className={`flex justify-between py-2 border-b ${theme.borderClass}`}>
                      <span className={theme.textSecondary}>{INV.vatRow}</span>
                      <span className="font-mono font-semibold tabular-nums">
                        {formatGbp(financialBreakdown.vatAmount)}
                      </span>
                    </div>
                    <div className={`flex justify-between py-2 border-b ${theme.borderClass}`}>
                      <span className={theme.textSecondary}>
                        {INV.deedTransferRow} (%{buyerDeedRate}):
                      </span>
                      <span className="font-mono font-semibold tabular-nums">
                        {formatGbp(financialBreakdown.deedTransferFee)}
                      </span>
                    </div>
                    <div className={`flex justify-between py-2 border-b ${theme.borderClass}`}>
                      <span className={theme.textSecondary}>{INV.transformerRow}</span>
                      <span className="font-mono font-semibold tabular-nums">
                        {formatGbp(financialBreakdown.transformerFee)}
                      </span>
                    </div>
                    {includeLegalFee && (
                      <div className={`flex justify-between py-2 border-b ${theme.borderClass}`}>
                        <span className={theme.textSecondary}>{INV.legalFeeRow}</span>
                        <span className="font-mono font-semibold tabular-nums">
                          {formatGbp(financialBreakdown.legalFee)}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className={`p-4 rounded-xl border ${theme.surfaceBg} ${theme.borderClass} space-y-1.5`}>
                    <div className="flex justify-between text-xs">
                      <span className={theme.textSecondary}>{INV.totalSideCostsRow}</span>
                      <span className="font-mono font-semibold tabular-nums">
                        {formatGbp(financialBreakdown.totalSideCosts)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center pt-1 border-t border-stone-200/70">
                      <span className="text-xs font-semibold">{INV.turnkeyBudgetRow}</span>
                      <span className={`font-mono text-lg font-semibold tabular-nums ${theme.accentText}`}>
                        {formatGbp(financialBreakdown.turnkeyTotal)}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() =>
                  onWhatsAppDirect(
                    webLang === "en"
                      ? `Hello ${companyName}, I would like an official offer for ${activeProject?.name || ""} ${
                          selectedUnit ? `(${selectedUnit.unit_number} - ${translateUnitType(selectedUnit.unit_type, webLang)})` : ""
                        } based on ${formatGbp(simulatorBudget)}, ${customDownPct}% down payment, ${customMonths} months 0% interest (${formatGbp(
                          financialBreakdown.monthly
                        )}/mo) and ${formatGbp(financialBreakdown.totalSideCosts)} closing costs.`
                      : webLang === "ru"
                      ? `Здравствуйте, ${companyName}! Прошу официальное предложение по объекту ${activeProject?.name || ""} ${
                          selectedUnit ? `(${selectedUnit.unit_number} - ${translateUnitType(selectedUnit.unit_type, webLang)})` : ""
                        }: бюджет ${formatGbp(simulatorBudget)}, взнос ${customDownPct}%, рассрочка 0% на ${customMonths} мес. (${formatGbp(
                          financialBreakdown.monthly
                        )}/мес) и сборы ${formatGbp(financialBreakdown.totalSideCosts)}.`
                      : `Merhaba ${companyName}, ${activeProject?.name || ""} ${
                          selectedUnit ? `(${selectedUnit.unit_number} - ${selectedUnit.unit_type})` : ""
                        } için ${formatGbp(simulatorBudget)} bütçeli %${customDownPct} peşinatlı ${customMonths} ay %0 faizli ödeme planı (Aylık ${formatGbp(
                          financialBreakdown.monthly
                        )}) ve tahmini ${formatGbp(
                          financialBreakdown.totalSideCosts
                        )} yan maliyet dosyası hakkında resmi teklif almak istiyorum.`
                  )
                }
                title={INV.convertOfferBtn}
                aria-label={INV.convertOfferBtn}
                className={`w-11 h-11 rounded-xl flex items-center justify-center cursor-pointer transition-opacity hover:opacity-90 ${theme.accentBg}`}
              >
                <Calculator className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
