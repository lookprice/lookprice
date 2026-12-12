import React from 'react';
import { Package, Search, TrendingUp, TrendingDown, X } from 'lucide-react';
import { MovementFilterType, ProductMovementStats } from './types';

interface ProductMovementKpiAndFiltersProps {
  product: any;
  stats: ProductMovementStats;
  isTr: boolean;
  selectedFilter: MovementFilterType;
  onSelectFilter: (filter: MovementFilterType) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  formatCurrency: (val: number, cur?: string) => string;
}

export const ProductMovementKpiAndFilters: React.FC<ProductMovementKpiAndFiltersProps> = ({
  product,
  stats,
  isTr,
  selectedFilter,
  onSelectFilter,
  searchQuery,
  onSearchChange,
  formatCurrency,
}) => {
  return (
    <>
      {/* COMPACT SUMMARY KPI CARDS */}
      <div className="py-2 px-4 bg-slate-50/80 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-2.5 shrink-0">
        {/* INCOMING / PURCHASES */}
        <div className="px-3 py-2 bg-white rounded-xl border border-emerald-100/90 shadow-2xs flex items-center justify-between">
          <div className="space-y-0.5">
            <div className="text-[10px] font-medium text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <TrendingUp className="h-3 w-3 text-emerald-600" />
              {isTr ? 'Toplam Giriş / Alış' : 'Total In / Purchases'}
            </div>
            <div className="text-sm font-medium font-mono text-emerald-700">
              +{stats.totalInQty}{' '}
              <span className="text-[11px] font-normal text-slate-500">{product.unit || 'Adet'}</span>
            </div>
            <div className="text-[10px] font-mono text-slate-500 flex flex-wrap items-center gap-x-1.5">
              {Object.keys(stats.inByCurrency).length <= 1 ? (
                <span>{formatCurrency(stats.totalInAmount, stats.inCurrency)}</span>
              ) : (
                <>
                  <span>
                    {Object.entries(stats.inByCurrency)
                      .map(([cur, amt]) => formatCurrency(amt, cur))
                      .join(' + ')}
                  </span>
                  {stats.inConvertedDefault !== null && (
                    <span className="text-emerald-700 font-medium">
                      (≈ {formatCurrency(stats.inConvertedDefault, stats.storeDefCurr)})
                    </span>
                  )}
                </>
              )}
            </div>
          </div>
          <div className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/60 font-mono font-medium text-[11px]">
            {stats.purchaseCount} {isTr ? 'fat' : 'inv'}
          </div>
        </div>

        {/* OUTGOING / SALES */}
        <div className="px-3 py-2 bg-white rounded-xl border border-rose-100/90 shadow-2xs flex items-center justify-between">
          <div className="space-y-0.5">
            <div className="text-[10px] font-medium text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <TrendingDown className="h-3 w-3 text-rose-600" />
              {isTr ? 'Toplam Çıkış / Satış' : 'Total Out / Sales'}
            </div>
            <div className="text-sm font-medium font-mono text-rose-700">
              -{stats.totalOutQty}{' '}
              <span className="text-[11px] font-normal text-slate-500">{product.unit || 'Adet'}</span>
            </div>
            <div className="text-[10px] font-mono text-slate-500 flex flex-wrap items-center gap-x-1.5">
              {Object.keys(stats.outByCurrency).length <= 1 ? (
                <span>{formatCurrency(stats.totalOutAmount, stats.outCurrency)}</span>
              ) : (
                <>
                  <span>
                    {Object.entries(stats.outByCurrency)
                      .map(([cur, amt]) => formatCurrency(amt, cur))
                      .join(' + ')}
                  </span>
                  {stats.outConvertedDefault !== null && (
                    <span className="text-rose-700 font-medium">
                      (≈ {formatCurrency(stats.outConvertedDefault, stats.storeDefCurr)})
                    </span>
                  )}
                </>
              )}
            </div>
          </div>
          <div className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200/60 font-mono font-medium text-[11px]">
            {stats.salesCount + stats.posCount} {isTr ? 'işl' : 'tx'}
          </div>
        </div>

        {/* NET STOCK & BALANCE */}
        <div className="px-3 py-2 bg-indigo-50/50 rounded-xl border border-indigo-100 shadow-2xs flex items-center justify-between">
          <div className="space-y-0.5">
            <div className="text-[10px] font-medium text-indigo-900 uppercase tracking-wider flex items-center gap-1">
              <Package className="h-3 w-3 text-indigo-600" />
              {isTr ? 'Mevcut Stok Durumu' : 'Current Stock Balance'}
            </div>
            <div className="text-sm font-medium font-mono text-indigo-950">
              {stats.totalCount > 0 ? stats.netStock : (product.stock_quantity ?? 0)}{' '}
              <span className="text-[11px] font-normal text-indigo-700">{product.unit || 'Adet'}</span>
            </div>
            <div className="text-[10px] font-mono text-indigo-700">
              {isTr ? 'Satış:' : 'Price:'} {formatCurrency(product.price, product.currency || 'TRY')}
            </div>
          </div>
          <div className="px-2 py-0.5 rounded-md bg-indigo-600 text-white font-mono font-medium text-[10px] shadow-2xs">
            OK
          </div>
        </div>
      </div>

      {/* FILTER & SEARCH TOOLBAR (SINGLE LINE) */}
      <div className="px-4 py-2 bg-white border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
        {/* Filter Chips */}
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => onSelectFilter('all')}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              selectedFilter === 'all'
                ? 'bg-slate-900 text-white shadow-2xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {isTr ? 'Tümü' : 'All'} ({stats.totalCount})
          </button>
          <button
            type="button"
            onClick={() => onSelectFilter('purchase')}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              selectedFilter === 'purchase'
                ? 'bg-emerald-600 text-white shadow-2xs'
                : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200/60'
            }`}
          >
            {isTr ? 'Alış Faturaları' : 'Purchases'} ({stats.purchaseCount})
          </button>
          <button
            type="button"
            onClick={() => onSelectFilter('sales')}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              selectedFilter === 'sales'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'bg-blue-50 text-blue-800 hover:bg-blue-100 border border-blue-200/60'
            }`}
          >
            {isTr ? 'Satış Faturaları' : 'Sales'} ({stats.salesCount})
          </button>
          <button
            type="button"
            onClick={() => onSelectFilter('pos')}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              selectedFilter === 'pos'
                ? 'bg-violet-600 text-white shadow-2xs'
                : 'bg-violet-50 text-violet-800 hover:bg-violet-100 border border-violet-200/60'
            }`}
          >
            {isTr ? 'POS / Kasa' : 'POS'} ({stats.posCount})
          </button>
          {stats.otherCount > 0 && (
            <button
              type="button"
              onClick={() => onSelectFilter('other')}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                selectedFilter === 'other'
                  ? 'bg-amber-600 text-white shadow-2xs'
                  : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200/60'
              }`}
            >
              {isTr ? 'Devir / Virman' : 'Opening / Virman'} ({stats.otherCount})
            </button>
          )}
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-64 shrink-0">
          <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={isTr ? 'Fatura no, cari veya açıklama ara...' : 'Search invoice, customer...'}
            className="w-full pl-8 pr-7 py-1 text-xs bg-slate-100 border border-slate-200 rounded-lg focus:bg-white focus:border-indigo-600 focus:ring-0 transition-all font-medium text-slate-800"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2 top-1.5 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </>
  );
};
