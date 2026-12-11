import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Package } from 'lucide-react';

interface QuickProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  isTr: boolean;
  quickProductForm: any;
  setQuickProductForm: React.Dispatch<React.SetStateAction<any>>;
  handleQuickProductSubmit: (e: React.FormEvent) => void;
  priceLabel?: string;
}

export const QuickProductModal: React.FC<QuickProductModalProps> = ({
  isOpen,
  onClose,
  isTr,
  quickProductForm,
  setQuickProductForm,
  handleQuickProductSubmit,
  priceLabel
}) => {
  if (!isOpen) return null;

  const resolvedPriceLabel = priceLabel || (isTr ? "Satış Fiyatı" : "Selling Price");

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
          onClick={onClose}
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-md max-h-[92vh] overflow-y-auto bg-white rounded-2xl shadow-xl border border-slate-200"
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
              <Package className="h-5 w-5 text-indigo-600" />
              {isTr ? "Hızlı Ürün Ekle" : "Quick Add Product"}
            </h3>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <form onSubmit={handleQuickProductSubmit} className="p-5 space-y-3.5">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">{isTr ? "Ürün Adı" : "Product Name"} *</label>
              <input
                type="text"
                required
                autoFocus
                value={quickProductForm.name ?? ""}
                onChange={(e) => setQuickProductForm((prev: any) => ({ ...prev, name: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">{isTr ? "Kategori" : "Category"}</label>
                <input
                  type="text"
                  value={quickProductForm.category ?? ""}
                  onChange={(e) => setQuickProductForm((prev: any) => ({ ...prev, category: e.target.value }))}
                  placeholder={isTr ? "örn: İçecek" : "e.g. Beverage"}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">{isTr ? "Alt Kategori" : "Sub Category"}</label>
                <input
                  type="text"
                  value={quickProductForm.sub_category ?? ""}
                  onChange={(e) => setQuickProductForm((prev: any) => ({ ...prev, sub_category: e.target.value }))}
                  placeholder={isTr ? "örn: Meşrubat" : "e.g. Soft Drink"}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">{isTr ? "Barkod" : "Barcode"}</label>
                <input
                  type="text"
                  value={quickProductForm.barcode ?? ""}
                  onChange={(e) => setQuickProductForm((prev: any) => ({ ...prev, barcode: e.target.value }))}
                  maxLength={14}
                  className="w-44 max-w-[190px] px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono text-slate-900 bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">{isTr ? "KDV %" : "Tax %"}</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  value={quickProductForm.tax_rate ?? "20"}
                  onChange={(e) => setQuickProductForm((prev: any) => ({ ...prev, tax_rate: e.target.value }))}
                  className="w-24 px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">{resolvedPriceLabel} *</label>
              <div className="flex gap-2 items-center">
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={quickProductForm.price ?? ""}
                  onChange={(e) => setQuickProductForm((prev: any) => ({ ...prev, price: e.target.value }))}
                  className="flex-1 min-w-[120px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                />
                <select
                  value={quickProductForm.currency || "TRY"}
                  onChange={(e) => setQuickProductForm((prev: any) => ({ ...prev, currency: e.target.value }))}
                  className="w-24 px-2.5 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-900 bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  <option value="TRY">TL</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
              >
                {isTr ? "İptal" : "Cancel"}
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors cursor-pointer"
              >
                {isTr ? "Kaydet" : "Save"}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
