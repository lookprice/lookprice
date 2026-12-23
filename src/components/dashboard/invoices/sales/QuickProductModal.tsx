import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { X, Package } from 'lucide-react';
import {
  buildCategoriesList,
  buildSubCategoriesMap,
} from '../../../../pages/StoreDashboard/modals/productModal/productModalHelpers';

interface QuickProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  isTr: boolean;
  quickProductForm: any;
  setQuickProductForm: React.Dispatch<React.SetStateAction<any>>;
  handleQuickProductSubmit: (e: React.FormEvent) => void;
  priceLabel?: string;
  products?: any[];
  branding?: any;
}

export const QuickProductModal: React.FC<QuickProductModalProps> = ({
  isOpen,
  onClose,
  isTr,
  quickProductForm,
  setQuickProductForm,
  handleQuickProductSubmit,
  priceLabel,
  products = [],
  branding,
}) => {
  const [isNewCategoryMode, setIsNewCategoryMode] = useState(false);
  const [isNewSubCategoryMode, setIsNewSubCategoryMode] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsNewCategoryMode(false);
      setIsNewSubCategoryMode(false);
    }
  }, [isOpen]);

  const categoriesList = useMemo(
    () => buildCategoriesList(branding, products, null),
    [branding, products]
  );

  const subCategoriesMap = useMemo(
    () => buildSubCategoriesMap(branding, products, null),
    [branding, products]
  );

  const selectedCategory = String(quickProductForm?.category ?? "");
  const selectedSubCategory = String(quickProductForm?.sub_category ?? "");

  const availableSubCategories = useMemo(() => {
    if (!selectedCategory) return [];
    const set = subCategoriesMap.get(selectedCategory);
    if (!set) return [];
    return Array.from(set).sort((a, b) => a.localeCompare(b, "tr"));
  }, [subCategoriesMap, selectedCategory]);

  const hasCustomCategory =
    Boolean(selectedCategory) && !categoriesList.includes(selectedCategory);
  const hasCustomSubCategory =
    Boolean(selectedSubCategory) && !availableSubCategories.includes(selectedSubCategory);

  const showCategoryInput =
    isNewCategoryMode || categoriesList.length === 0 || hasCustomCategory;
  const showSubCategoryInput =
    isNewSubCategoryMode ||
    showCategoryInput ||
    !selectedCategory ||
    availableSubCategories.length === 0 ||
    hasCustomSubCategory;

  if (!isOpen) return null;

  const resolvedPriceLabel = priceLabel || (isTr ? "Satış Fiyatı" : "Selling Price");

  const modalNode = (
    <AnimatePresence>
      <div className="fixed inset-0 z-[1050] operator-compact-layout operator-modal-portal flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-hidden">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-slate-950/65 backdrop-blur-xs"
          onClick={onClose}
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          className="relative w-full max-w-md max-h-[96dvh] sm:max-h-[92dvh] flex flex-col overflow-hidden bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200"
        >
          <div className="flex items-center justify-between px-4 py-3 bg-slate-900 text-white border-b border-slate-800 shrink-0">
            <h3 className="text-sm sm:text-base font-semibold text-white flex items-center gap-2 truncate">
              <Package className="h-4 w-4 sm:h-5 sm:w-5 text-indigo-400 shrink-0" />
              <span className="truncate">{isTr ? "Hızlı Ürün Ekle" : "Quick Add Product"}</span>
            </h3>
            <button
              type="button"
              onClick={onClose}
              className="px-2.5 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0"
            >
              <X className="h-3.5 w-3.5" />
              <span>{isTr ? "Kapat" : "Close"}</span>
            </button>
          </div>
          <form onSubmit={handleQuickProductSubmit} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-3">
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
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700">
                    {isTr ? "Kategori" : "Category"}
                  </label>
                  {categoriesList.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (showCategoryInput) {
                          setIsNewCategoryMode(false);
                          setIsNewSubCategoryMode(false);
                          if (hasCustomCategory) {
                            setQuickProductForm((prev: any) => ({
                              ...prev,
                              category: "",
                              sub_category: "",
                            }));
                          }
                        } else {
                          setIsNewCategoryMode(true);
                          setIsNewSubCategoryMode(false);
                        }
                      }}
                      className="text-[11px] font-semibold text-indigo-700 hover:text-indigo-900 cursor-pointer"
                    >
                      {showCategoryInput
                        ? isTr
                          ? "Listeden"
                          : "From List"
                        : isTr
                        ? "+ Yeni"
                        : "+ New"}
                    </button>
                  )}
                </div>
                {showCategoryInput ? (
                  <input
                    type="text"
                    value={selectedCategory}
                    onChange={(e) =>
                      setQuickProductForm((prev: any) => ({
                        ...prev,
                        category: e.target.value,
                      }))
                    }
                    placeholder={isTr ? "örn: İçecek" : "e.g. Beverage"}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                ) : (
                  <select
                    value={selectedCategory}
                    onChange={(e) => {
                      const nextCat = e.target.value;
                      const nextSubs = nextCat ? subCategoriesMap.get(nextCat) : undefined;
                      setIsNewSubCategoryMode(false);
                      setQuickProductForm((prev: any) => ({
                        ...prev,
                        category: nextCat,
                        sub_category:
                          prev?.sub_category && nextSubs?.has(String(prev.sub_category).trim())
                            ? prev.sub_category
                            : "",
                      }));
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer"
                  >
                    <option value="">
                      {isTr ? "-- Kategorisiz --" : "-- Uncategorized --"}
                    </option>
                    {categoriesList.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700">
                    {isTr ? "Alt Kategori" : "Sub Category"}
                  </label>
                  {!showCategoryInput &&
                    selectedCategory &&
                    availableSubCategories.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          if (showSubCategoryInput) {
                            setIsNewSubCategoryMode(false);
                            if (hasCustomSubCategory) {
                              setQuickProductForm((prev: any) => ({
                                ...prev,
                                sub_category: "",
                              }));
                            }
                          } else {
                            setIsNewSubCategoryMode(true);
                          }
                        }}
                        className="text-[11px] font-semibold text-indigo-700 hover:text-indigo-900 cursor-pointer"
                      >
                        {showSubCategoryInput
                          ? isTr
                            ? "Listeden"
                            : "From List"
                          : isTr
                          ? "+ Yeni"
                          : "+ New"}
                      </button>
                    )}
                </div>
                {showSubCategoryInput ? (
                  <input
                    type="text"
                    value={selectedSubCategory}
                    onChange={(e) =>
                      setQuickProductForm((prev: any) => ({
                        ...prev,
                        sub_category: e.target.value,
                      }))
                    }
                    placeholder={isTr ? "örn: Meşrubat" : "e.g. Soft Drink"}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                ) : (
                  <select
                    value={selectedSubCategory}
                    onChange={(e) =>
                      setQuickProductForm((prev: any) => ({
                        ...prev,
                        sub_category: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer"
                  >
                    <option value="">
                      {isTr ? "-- Alt Kategori --" : "-- Select --"}
                    </option>
                    {availableSubCategories.map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                )}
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

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
};
