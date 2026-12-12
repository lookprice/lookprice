import React from 'react';
import {
  Search,
  Plus,
  Package,
  Store,
  Loader2,
  Send,
  Building2
} from 'lucide-react';
import { motion } from 'motion/react';
import { matchProductSearch } from '../../../lib/searchUtils';

interface BranchStockInspectorPanelProps {
  storeId: number;
  lang: string;
  isViewer?: boolean;
  allStores: any[];
  inspectedBranchId: number | null;
  setInspectedBranchId: (id: number) => void;
  inspectedBranchStock: any[];
  loadingInspectedStock: boolean;
  inspectedSearch: string;
  setInspectedSearch: (val: string) => void;
  fetchBranchStock: (branchId: number) => void;
  onOpenTransferModal: (mode: 'shipment' | 'request', presetBranchId?: number) => void;
  onQuickRequestProduct: (branchId: number, item: any) => void;
}

export const BranchStockInspectorPanel: React.FC<BranchStockInspectorPanelProps> = ({
  storeId,
  lang,
  isViewer,
  allStores,
  inspectedBranchId,
  setInspectedBranchId,
  inspectedBranchStock,
  loadingInspectedStock,
  inspectedSearch,
  setInspectedSearch,
  fetchBranchStock,
  onOpenTransferModal,
  onQuickRequestProduct
}) => {
  return (
    <div className="lg:col-span-1 space-y-3">
      <div className="bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-medium text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
            <Store className="h-3.5 w-3.5 text-indigo-600" />
            {lang === 'tr' ? 'Şube & Lokasyonlar' : 'Branch Locations'}
          </h3>
          <span className="text-[10px] text-slate-400 font-mono">#{allStores.length}</span>
        </div>

        <div className="space-y-1.5">
          {allStores.map(st => {
            const isCurrent = st.id === storeId;
            const isInspected = inspectedBranchId === st.id;

            return (
              <div
                key={st.id}
                onClick={() => {
                  if (!isCurrent) {
                    setInspectedBranchId(st.id);
                    fetchBranchStock(st.id);
                  }
                }}
                className={`p-2.5 rounded-xl border transition-all cursor-pointer select-none ${
                  isCurrent
                    ? 'bg-indigo-50/50 border-indigo-200/80 text-indigo-900'
                    : isInspected
                    ? 'bg-amber-50/60 border-amber-200 text-amber-900 shadow-xs'
                    : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`h-7 w-7 rounded-lg flex items-center justify-center shrink-0 ${
                      st.is_main ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                    }`}>
                      {st.is_main ? <Building2 className="w-3.5 h-3.5" /> : <Store className="w-3.5 h-3.5" />}
                    </div>
                    <div>
                      <div className="text-xs font-medium truncate max-w-[150px]">{st.name}</div>
                      <div className="text-[10px] text-slate-400 truncate max-w-[150px]">
                        {st.is_main ? (lang === 'tr' ? 'Ana Merkez / Yönetim' : 'Main Center') : (st.address || 'Şube Lokasyonu')}
                      </div>
                    </div>
                  </div>

                  {!isCurrent && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenTransferModal('shipment', st.id);
                      }}
                      className="px-2 py-1 bg-white hover:bg-indigo-50 text-indigo-600 border border-slate-200 rounded-lg text-[10px] font-medium transition-all shadow-2xs flex items-center gap-1 shrink-0"
                      title={lang === 'tr' ? 'Bu şubeye sevkiyat yap' : 'Ship to branch'}
                    >
                      <Send className="w-2.5 h-2.5" />
                      <span>{lang === 'tr' ? 'Sevk Et' : 'Ship'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Inspected Branch Stock Quick Panel */}
      {inspectedBranchId && inspectedBranchId !== storeId && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs space-y-2.5"
        >
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-1.5">
              <Package className="h-3.5 w-3.5 text-amber-600" />
              <span className="text-xs font-medium text-slate-900 truncate max-w-[160px]">
                {allStores.find(s => s.id === inspectedBranchId)?.name}
              </span>
            </div>
            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
              {inspectedBranchStock.length} {lang === 'tr' ? 'Ürün' : 'Products'}
            </span>
          </div>

          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder={lang === 'tr' ? 'Şube stoklarında ara...' : 'Search branch stock...'}
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:bg-white focus:ring-1 focus:ring-indigo-500"
              value={inspectedSearch}
              onChange={e => setInspectedSearch(e.target.value)}
            />
          </div>

          <div className="max-h-56 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
            {loadingInspectedStock ? (
              <div className="flex justify-center py-4">
                <Loader2 className="h-5 w-5 text-indigo-600 animate-spin" />
              </div>
            ) : inspectedBranchStock.filter(s => matchProductSearch(s, inspectedSearch)).length === 0 ? (
              <p className="text-[11px] text-slate-400 text-center py-4 italic">{lang === 'tr' ? 'Ürün bulunamadı.' : 'No products found.'}</p>
            ) : (
              inspectedBranchStock
                .filter(s => matchProductSearch(s, inspectedSearch))
                .slice(0, 30)
                .map(item => (
                  <div key={item.id} className="flex items-center justify-between p-1.5 hover:bg-slate-50 rounded-lg text-xs group">
                    <div className="min-w-0 flex-1 pr-2">
                      <div className="font-semibold text-slate-800 truncate">{item.name}</div>
                      <div className="text-[9px] text-slate-400 font-mono truncate">{item.barcode || '-'}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-xs font-medium ${Number(item.stock_quantity) > 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
                        {Math.floor(Number(item.stock_quantity))} {item.unit || 'Adet'}
                      </span>
                      {!isViewer && (
                        <button
                          type="button"
                          onClick={() => onQuickRequestProduct(inspectedBranchId, item)}
                          className="p-1 text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                          title={lang === 'tr' ? 'Bu ürünü stok talebine ekle' : 'Request this product'}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
};
