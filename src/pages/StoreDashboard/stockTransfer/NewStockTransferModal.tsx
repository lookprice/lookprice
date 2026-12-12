import React from 'react';
import {
  Search,
  XCircle,
  Loader2,
  Send,
  ArrowDownLeft,
  Barcode
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { matchProductSearch } from '../../../lib/searchUtils';

interface NewStockTransferModalProps {
  isOpen: boolean;
  lang: string;
  transferMode: 'shipment' | 'request';
  allStores: any[];
  sourceStoreId: number;
  targetStoreId: number;
  setTargetStoreId: (id: number) => void;
  sourceProducts: any[];
  loadingSourceProducts: boolean;
  productSearch: string;
  setProductSearch: (val: string) => void;
  transferItems: any[];
  setTransferItems: React.Dispatch<React.SetStateAction<any[]>>;
  notes: string;
  setNotes: (val: string) => void;
  isSubmitting: boolean;
  onClose: () => void;
  onToggleMode: (mode: 'shipment' | 'request') => void;
  onSourceStoreChange: (newSourceId: number) => void;
  onAddProduct: (prod: any) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const NewStockTransferModal: React.FC<NewStockTransferModalProps> = ({
  isOpen,
  lang,
  transferMode,
  allStores,
  sourceStoreId,
  targetStoreId,
  setTargetStoreId,
  sourceProducts,
  loadingSourceProducts,
  productSearch,
  setProductSearch,
  transferItems,
  setTransferItems,
  notes,
  setNotes,
  isSubmitting,
  onClose,
  onToggleMode,
  onSourceStoreChange,
  onAddProduct,
  onSubmit
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-[100] p-3 sm:p-4">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="bg-white rounded-2xl max-w-2xl w-full p-4 sm:p-5 relative shadow-2xl border border-slate-200 max-h-[92vh] flex flex-col"
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute top-4 right-4 p-1 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
            >
              <XCircle className="h-5 w-5" />
            </button>

            <div className="mb-4">
              <h2 className="text-base font-medium text-slate-900 flex items-center gap-2">
                {transferMode === 'shipment' ? (
                  <>
                    <Send className="h-4 w-4 text-indigo-600" />
                    <span>{lang === 'tr' ? 'Doğrudan Sevkiyat Yap (Şubeye Ürün Gönder)' : 'Direct Shipment (Send Products)'}</span>
                  </>
                ) : (
                  <>
                    <ArrowDownLeft className="h-4 w-4 text-emerald-600" />
                    <span>{lang === 'tr' ? 'Stok Talebi Oluştur (Şubeden Ürün İste)' : 'Create Stock Request (Pull Stock)'}</span>
                  </>
                )}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {transferMode === 'shipment'
                  ? (lang === 'tr' ? 'Çıkış mağazasının envanterinden seçip doğrudan hedef şubeye sevk edin.' : 'Ship items directly from source store inventory.')
                  : (lang === 'tr' ? 'Şubenin envanterindeki ürünlerden seçip mağazanıza transfer talebi oluşturun.' : 'Request items from branch inventory to your store.')}
              </p>
            </div>

            {/* Mode Segmented Control */}
            <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl mb-4 text-xs font-medium">
              <button
                type="button"
                onClick={() => onToggleMode('shipment')}
                className={`py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  transferMode === 'shipment'
                    ? 'bg-white text-indigo-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Send className="w-3.5 h-3.5" />
                <span>{lang === 'tr' ? '🚀 Doğrudan Sevkiyat Yap' : 'Direct Ship'}</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleMode('request')}
                className={`py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  transferMode === 'request'
                    ? 'bg-white text-emerald-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ArrowDownLeft className="w-3.5 h-3.5" />
                <span>{lang === 'tr' ? '📋 Stok Talebi Oluştur' : 'Stock Request'}</span>
              </button>
            </div>

            <form onSubmit={onSubmit} className="flex-1 flex flex-col justify-between overflow-hidden space-y-4">
              {/* Store Selectors Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 shrink-0">
                <div>
                  <label className="block text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1">
                    {lang === 'tr' ? 'Çıkış Mağazası (Kaynak)' : 'Source Store'}
                  </label>
                  <select
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800"
                    value={sourceStoreId}
                    onChange={e => onSourceStoreChange(Number(e.target.value))}
                  >
                    {allStores.map(st => (
                      <option key={st.id} value={st.id}>
                        {st.name} {st.is_main ? (lang === 'tr' ? '(Merkez)' : '(Main)') : '(Şube)'}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1">
                    {lang === 'tr' ? 'Varış Mağazası (Hedef)' : 'Target Store'}
                  </label>
                  <select
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800"
                    value={targetStoreId}
                    onChange={e => setTargetStoreId(Number(e.target.value))}
                  >
                    {allStores.filter(st => st.id !== sourceStoreId).map(st => (
                      <option key={st.id} value={st.id}>
                        {st.name} {st.is_main ? (lang === 'tr' ? '(Merkez)' : '(Main)') : '(Şube)'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Product Search & Picker */}
              <div className="space-y-2 shrink-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-800 flex items-center gap-1.5">
                    <Barcode className="w-3.5 h-3.5 text-indigo-600" />
                    {lang === 'tr' ? 'Çıkış Mağazası Envanterinden Ürün Ekle' : 'Add Products from Source Store'}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {loadingSourceProducts ? (lang === 'tr' ? 'Yükleniyor...' : 'Loading...') : `${sourceProducts.length} ${lang === 'tr' ? 'ürün mevcut' : 'available'}`}
                  </span>
                </div>

                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder={lang === 'tr' ? 'Ürün adı veya barkod ile canlı arayın...' : 'Search product name or barcode...'}
                    className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-1 focus:ring-indigo-500"
                    value={productSearch}
                    onChange={e => setProductSearch(e.target.value)}
                  />

                  {/* Live Search Autocomplete Dropdown */}
                  {productSearch.trim() && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-20 max-h-48 overflow-y-auto divide-y divide-slate-100">
                      {sourceProducts.filter(p => matchProductSearch(p, productSearch)).length === 0 ? (
                        <div className="p-3 text-xs text-slate-400 text-center italic">{lang === 'tr' ? 'Ürün bulunamadı.' : 'No products found.'}</div>
                      ) : (
                        sourceProducts.filter(p => matchProductSearch(p, productSearch)).slice(0, 15).map(p => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => onAddProduct(p)}
                            className="w-full text-left p-2 hover:bg-slate-50 flex items-center justify-between text-xs transition-colors cursor-pointer"
                          >
                            <div className="min-w-0 pr-2">
                              <div className="font-medium text-slate-800 truncate">{p.name}</div>
                              <div className="text-[10px] text-slate-400 font-mono truncate">
                                {p.barcode || '-'}
                                {(p.author || p.sector_data?.author) ? ` • ${lang === 'tr' ? 'Yazar' : 'Author'}: ${p.author || p.sector_data?.author}` : ''}
                              </div>
                            </div>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                              Number(p.stock_quantity) > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                            }`}>
                              {Math.floor(Number(p.stock_quantity))} {p.unit || 'Adet'}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Selected Items Table */}
              <div className="flex-1 overflow-y-auto max-h-52 border border-slate-200 rounded-xl bg-slate-50/50">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100/80 border-b border-slate-200 text-[10px] font-medium text-slate-500 uppercase">
                      <th className="px-3 py-1.5">{lang === 'tr' ? 'Ürün' : 'Product'}</th>
                      <th className="px-3 py-1.5">{lang === 'tr' ? 'Mevcut' : 'Stock'}</th>
                      <th className="px-3 py-1.5 w-28">{lang === 'tr' ? 'Transfer Miktarı' : 'Qty'}</th>
                      <th className="px-3 py-1.5 text-right"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {transferItems.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-3 py-6 text-center text-xs text-slate-400 italic">
                          {lang === 'tr' ? 'Henüz transfer listesine ürün eklenmedi. Yukarıdan ürün arayıp ekleyin.' : 'No products added yet.'}
                        </td>
                      </tr>
                    ) : (
                      transferItems.map((item, idx) => (
                        <tr key={idx} className="bg-white">
                          <td className="px-3 py-2">
                            <div className="font-medium text-slate-800 truncate max-w-[180px]">{item.product_name}</div>
                            <div className="text-[9px] text-slate-400 font-mono">{item.barcode || '-'}</div>
                          </td>
                          <td className="px-3 py-2">
                            <span className="font-medium text-slate-600">{Math.floor(Number(item.stock_quantity))}</span>
                          </td>
                          <td className="px-3 py-2">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  const newQty = Math.max(1, item.quantity - 1);
                                  setTransferItems(transferItems.map((i, index) => index === idx ? { ...i, quantity: newQty } : i));
                                }}
                                className="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium flex items-center justify-center cursor-pointer"
                              >
                                -
                              </button>
                              <input
                                type="number"
                                min="1"
                                max={Math.floor(Number(item.stock_quantity || 99999))}
                                value={item.quantity}
                                onChange={e => {
                                  const val = Math.max(1, Math.floor(Number(e.target.value)));
                                  setTransferItems(transferItems.map((i, index) => index === idx ? { ...i, quantity: val } : i));
                                }}
                                className="w-12 py-0.5 text-center bg-white border border-slate-200 rounded font-medium text-xs"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const newQty = item.quantity + 1;
                                  setTransferItems(transferItems.map((i, index) => index === idx ? { ...i, quantity: newQty } : i));
                                }}
                                className="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium flex items-center justify-center cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          </td>
                          <td className="px-3 py-2 text-right">
                            <button
                              type="button"
                              onClick={() => setTransferItems(transferItems.filter((_, i) => i !== idx))}
                              className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Notes Input */}
              <div className="shrink-0">
                <input
                  type="text"
                  placeholder={lang === 'tr' ? 'Transfer notu / Açıklama (opsiyonel)...' : 'Notes (optional)...'}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                />
              </div>

              {/* Submit Actions */}
              <div className="flex items-center gap-2 pt-2 border-t border-slate-100 shrink-0">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-medium text-xs transition-colors cursor-pointer"
                >
                  {lang === 'tr' ? 'Vazgeç' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || transferItems.length === 0}
                  className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium text-xs shadow-xs transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>
                        {transferMode === 'shipment'
                          ? (lang === 'tr' ? 'Sevkiyatı Başlat ve Yola Çıkar (Stok Düş)' : 'Ship Out & Deduct Stock')
                          : (lang === 'tr' ? 'Transfer Talebini Gönder (Onay Beklesin)' : 'Send Transfer Request')}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
