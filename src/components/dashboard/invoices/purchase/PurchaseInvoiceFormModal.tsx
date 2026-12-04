import React from 'react';
import { 
  X, 
  Save, 
  Building2, 
  Calendar, 
  Hash, 
  Package, 
  Plus, 
  Trash2, 
  CreditCard, 
  Percent, 
  TrendingUp, 
  Loader2 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AutocompleteSelect } from '../../../AutocompleteSelect';
import { resolveDomainId } from '../../../../utils/sectorCapability';

interface PurchaseInvoiceFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  isTr: boolean;
  editingInvoiceId: number | null;
  isOfficialEInvoice?: boolean;
  handleSubmit: (e: React.FormEvent) => void;
  isSubmitting: boolean;
  companies: any[];
  companyId: string;
  setCompanyId: (val: string) => void;
  companySearch: string;
  setCompanySearch: (val: string) => void;
  invoiceNumber: string;
  setInvoiceNumber: (val: string) => void;
  waybillNumber: string;
  setWaybillNumber: (val: string) => void;
  invoiceDate: string;
  setInvoiceDate: (val: string) => void;
  isExpense: boolean;
  setIsExpense: (val: boolean) => void;
  expenseCategory: string;
  setExpenseCategory: (val: string) => void;
  expenseCenter: string;
  setExpenseCenter: (val: string) => void;
  isTaxInclusive: boolean;
  setIsTaxInclusive: (val: boolean) => void;
  items: any[];
  updateItem: (index: number, field: string, value: any) => void;
  removeItem: (index: number) => void;
  productSearch: string;
  setProductSearch: (val: string) => void;
  showProductDropdown: boolean;
  setShowProductDropdown: (val: boolean) => void;
  filteredProducts: any[];
  handleAddProduct: (product: any, variant?: any) => void;
  setShowQuickProductModal: (val: boolean) => void;
  paymentMethod: 'term' | 'cash' | 'credit_card' | 'bank' | 'check_promissory' | 'marketplace_vault';
  setPaymentMethod: (val: any) => void;
  financialAccounts?: any[];
  financialAccountId?: string;
  setFinancialAccountId?: (val: string) => void;
  financialAccountName?: string;
  setFinancialAccountName?: (val: string) => void;
  checkInstrumentType?: 'check' | 'promissory_note';
  setCheckInstrumentType?: (val: 'check' | 'promissory_note') => void;
  checkNoteNo?: string;
  setCheckNoteNo?: (val: string) => void;
  checkDueDate?: string;
  setCheckDueDate?: (val: string) => void;
  checkBankName?: string;
  setCheckBankName?: (val: string) => void;
  currency: string;
  setCurrency: (val: string) => void;
  exchangeRate: string;
  setExchangeRate: (val: string) => void;
  notes: string;
  setNotes: (val: string) => void;
  totals: any;
  branding: any;
  onQuickCariAdd?: (searchStr: string) => void;
  onEditProduct?: (item: any) => void;
  expenseCenters?: { id?: number; key: string; name: string }[];
  onAddExpenseCenter?: (name: string) => Promise<{ id?: number; key: string; name: string } | null>;
}

export const PurchaseInvoiceFormModal: React.FC<PurchaseInvoiceFormModalProps> = ({
  isOpen,
  onClose,
  isTr,
  editingInvoiceId,
  isOfficialEInvoice = false,
  handleSubmit,
  isSubmitting,
  companies,
  companyId,
  setCompanyId,
  companySearch,
  setCompanySearch,
  invoiceNumber,
  setInvoiceNumber,
  waybillNumber,
  setWaybillNumber,
  invoiceDate,
  setInvoiceDate,
  isExpense,
  setIsExpense,
  expenseCategory,
  setExpenseCategory,
  expenseCenter,
  setExpenseCenter,
  isTaxInclusive,
  setIsTaxInclusive,
  items,
  updateItem,
  removeItem,
  productSearch,
  setProductSearch,
  showProductDropdown,
  setShowProductDropdown,
  filteredProducts,
  handleAddProduct,
  setShowQuickProductModal,
  paymentMethod,
  setPaymentMethod,
  financialAccounts = [],
  financialAccountId = "",
  setFinancialAccountId,
  financialAccountName = "",
  setFinancialAccountName,
  checkInstrumentType = 'check',
  setCheckInstrumentType,
  checkNoteNo = "",
  setCheckNoteNo,
  checkDueDate = "",
  setCheckDueDate,
  checkBankName = "",
  setCheckBankName,
  currency,
  setCurrency,
  exchangeRate,
  setExchangeRate,
  notes,
  setNotes,
  totals,
  branding,
  onQuickCariAdd,
  onEditProduct,
  expenseCenters = [],
  onAddExpenseCenter
}) => {
  const isCafeRestaurant = branding?.store_type === 'cafe_restaurant' || branding?.page_layout_settings?.sector === 'cafe_restaurant';
  const [addingCenter, setAddingCenter] = React.useState(false);
  const [newCenterName, setNewCenterName] = React.useState('');
  const [savingCenter, setSavingCenter] = React.useState(false);

  const effectiveCenters = expenseCenters.length > 0 ? expenseCenters : [
    { key: 'showroom', name: 'Showroom' },
    { key: 'service', name: 'Servis / Atölye' },
    { key: 'office', name: 'Ofis / İdari' },
    { key: 'marketing', name: 'Pazarlama / Reklam' },
    { key: 'personnel', name: 'Personel' },
    { key: 'other', name: 'Diğer' },
  ];

  const hasCurrentCenter = !expenseCenter || effectiveCenters.some((c) => c.key === expenseCenter);

  const handleSaveNewCenter = async () => {
    if (!newCenterName.trim() || !onAddExpenseCenter) return;
    setSavingCenter(true);
    try {
      const created = await onAddExpenseCenter(newCenterName.trim());
      if (created?.key) {
        setExpenseCenter(created.key);
        setAddingCenter(false);
        setNewCenterName('');
      }
    } finally {
      setSavingCenter(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 bg-slate-900/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-white w-full max-w-7xl xl:max-w-[1440px] rounded-2xl shadow-2xl flex flex-col max-h-[96vh] overflow-hidden border border-slate-200"
      >
        <div className="px-5 py-3 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <div>
            <h3 className="text-base sm:text-lg font-semibold text-slate-900 tracking-tight flex items-center gap-2">
              {editingInvoiceId ? <Save className="h-4 w-4 text-indigo-600" /> : <Plus className="h-4 w-4 text-indigo-600" />}
              {editingInvoiceId ? (isTr ? "Faturayı Düzenle" : "Edit Invoice") : (isTr ? "Yeni Alış Faturası" : "New Purchase Invoice")}
            </h3>
            <p className="text-[10px] font-medium text-slate-400 mt-0.5 uppercase tracking-widest">
              {isTr ? "Fatura Bilgilerini Girin" : "Enter Invoice Details"}
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-slate-200 rounded-lg transition-all text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 scrollbar-hide">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
             <div className="lg:col-span-6 space-y-3">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 shadow-2xs">
                  <AutocompleteSelect
                    label={isTr ? 'Tedarikçi / Cari Seçimi' : 'Supplier / Company Selection'}
                    items={companies.map(c => ({ ...c, display: c.title || c.company_title, type: 'company' }))}
                    displayField="display"
                    secondaryField="phone"
                    value={companySearch}
                    onSearchChange={(val) => {
                      setCompanySearch(val);
                    }}
                    onSelect={(item) => {
                      if (!item) {
                        setCompanyId('');
                        setCompanySearch('');
                        return;
                      }
                      setCompanyId(item.id);
                      setCompanySearch(item.display);
                    }}
                    type="company"
                    lang={isTr ? 'tr' : 'en'}
                    placeholder={isTr ? 'Tedarikçi arayın...' : 'Search supplier...'}
                    onQuickAdd={onQuickCariAdd}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-medium text-slate-400 uppercase tracking-widest px-1">{isTr ? 'Fatura No' : 'Invoice No'}</label>
                    <input 
                      type="text"
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-500 focus:bg-white transition-all text-xs font-medium text-slate-700"
                      value={invoiceNumber}
                      onChange={(e) => setInvoiceNumber(e.target.value.toUpperCase())}
                      placeholder="ALIS-0001"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-medium text-slate-400 uppercase tracking-widest px-1">{isTr ? 'İrsaliye No' : 'Waybill No'}</label>
                    <input 
                      type="text"
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-500 focus:bg-white transition-all text-xs font-medium text-slate-700"
                      value={waybillNumber}
                      onChange={(e) => setWaybillNumber(e.target.value.toUpperCase())}
                      placeholder="İRS-0001"
                    />
                  </div>
                </div>
             </div>

             <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50/50 p-4 rounded-2xl border border-slate-200">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-medium text-slate-400 uppercase tracking-widest px-1">{isTr ? 'Fatura Tarihi' : 'Invoice Date'}</label>
                  <input 
                    type="date"
                    className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl focus:border-indigo-500 transition-all text-xs font-medium text-slate-700"
                    value={invoiceDate}
                    onChange={(e) => setInvoiceDate(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                    <div className="flex items-center justify-between px-1">
                      <label className="text-[10px] font-medium text-slate-400 uppercase tracking-widest">{isTr ? 'Fiyat Ayarı' : 'Tax Setting'}</label>
                      {isOfficialEInvoice && (
                        <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                          {isTr ? 'GİB Korumalı' : 'e-Invoice Locked'}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                       <button
                         type="button"
                         disabled={isOfficialEInvoice}
                         onClick={() => setIsTaxInclusive(true)}
                         className={`flex-1 py-2 text-[11px] font-medium rounded-lg border transition-all ${isOfficialEInvoice ? 'opacity-45 cursor-not-allowed bg-slate-100 border-slate-200 text-slate-400' : 'cursor-pointer'} ${!isOfficialEInvoice && isTaxInclusive ? 'bg-indigo-600 text-white border-indigo-600' : !isOfficialEInvoice ? 'bg-white border-slate-200 text-slate-600 hover:border-indigo-500' : ''}`}
                       >
                         {isTr ? "KDV DAHİL" : "TAX INCL."}
                       </button>
                       <button
                         type="button"
                         disabled={isOfficialEInvoice}
                         onClick={() => setIsTaxInclusive(false)}
                         className={`flex-1 py-2 text-[11px] font-medium rounded-lg border transition-all ${isOfficialEInvoice ? 'cursor-not-allowed bg-indigo-600 text-white border-indigo-600' : 'cursor-pointer'} ${!isOfficialEInvoice && !isTaxInclusive ? 'bg-indigo-600 text-white border-indigo-600' : !isOfficialEInvoice ? 'bg-white border-slate-200 text-slate-600 hover:border-indigo-500' : ''}`}
                       >
                         {isTr ? "KDV HARİÇ" : "TAX EXCL."}
                       </button>
                    </div>
                </div>

                <div className="space-y-1.5">
                    <label className="text-[10px] font-medium text-slate-400 uppercase tracking-widest px-1">{isTr ? 'Fatura Tipi' : 'Invoice Type'}</label>
                    <div className="flex items-center gap-1.5">
                       <button
                         type="button"
                         onClick={() => setIsExpense(false)}
                         className={`flex-1 py-2 text-[11px] font-medium rounded-lg border transition-all cursor-pointer ${!isExpense ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-500'}`}
                       >
                         {isTr ? "STOKLU ALIM" : "STOCK BUY"}
                       </button>
                       <button
                         type="button"
                         onClick={() => setIsExpense(true)}
                         className={`flex-1 py-2 text-[11px] font-medium rounded-lg border transition-all cursor-pointer ${isExpense ? 'bg-amber-600 text-white border-amber-600' : 'bg-white border-slate-200 text-slate-600 hover:border-amber-500'}`}
                       >
                         {isTr ? "GİDER" : "EXPENSE"}
                       </button>
                    </div>
                </div>

                {isExpense && (
                  <div className="space-y-1.5 sm:col-span-2">
                    <div className="flex items-center justify-between px-1">
                      <label className="text-[10px] font-medium text-amber-600 uppercase tracking-widest">{isTr ? 'Gider Yeri' : 'Expense Center'}</label>
                      {onAddExpenseCenter && !addingCenter && (
                        <button
                          type="button"
                          onClick={() => setAddingCenter(true)}
                          className="text-[10px] font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                        >
                          + {isTr ? 'Yeni Gider Yeri' : 'Add Center'}
                        </button>
                      )}
                    </div>
                    <select
                      value={expenseCenter}
                      onChange={(e) => setExpenseCenter(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:border-amber-500 transition-all font-medium text-slate-700 text-xs"
                    >
                      <option value="">{isTr ? "Gider Yeri Seçin" : "Select Center"}</option>
                      {!hasCurrentCenter && (
                        <option value={expenseCenter}>{expenseCenter}</option>
                      )}
                      {effectiveCenters.map((c) => (
                        <option key={c.key} value={c.key}>{c.name}</option>
                      ))}
                    </select>
                    {addingCenter && (
                      <div className="flex items-center gap-2 pt-1">
                        <input
                          type="text"
                          value={newCenterName}
                          onChange={(e) => setNewCenterName(e.target.value)}
                          placeholder={isTr ? 'Örn: Kargo, Depo Kira...' : 'New center name...'}
                          className="flex-1 px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-lg outline-none focus:border-indigo-500 text-slate-800"
                        />
                        <button
                          type="button"
                          disabled={savingCenter || !newCenterName.trim()}
                          onClick={handleSaveNewCenter}
                          className="px-2.5 py-1 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                        >
                          {savingCenter ? '...' : (isTr ? 'Ekle' : 'Add')}
                        </button>
                        <button
                          type="button"
                          onClick={() => { setAddingCenter(false); setNewCenterName(''); }}
                          className="px-2 py-1 text-xs text-slate-500 hover:text-slate-700 cursor-pointer"
                        >
                          {isTr ? 'İptal' : 'Cancel'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
             </div>
          </div>

          <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-200 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h4 className="text-[10px] font-medium text-slate-400 uppercase tracking-[0.2em]">{isTr ? "KALEMLER" : "ITEMS"}</h4>
              <div className="flex items-center gap-4">
                {isExpense && (
                  <div className="flex items-center gap-2">
                    <select
                      value={expenseCenter}
                      onChange={(e) => setExpenseCenter(e.target.value)}
                      className="text-xs font-medium px-2 py-1 bg-amber-50 border border-amber-200 text-amber-800 rounded-lg outline-none"
                    >
                      <option value="">{isTr ? "Gider Yeri Seçin" : "Select Expense Center"}</option>
                      {!hasCurrentCenter && (
                        <option value={expenseCenter}>{expenseCenter}</option>
                      )}
                      {effectiveCenters.map((c) => (
                        <option key={c.key} value={c.key}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                )}
                <label className="flex items-center gap-2 cursor-pointer group">
                  <input 
                    type="checkbox" 
                    checked={isExpense} 
                    onChange={(e) => setIsExpense(e.target.checked)} 
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
                  />
                  <span className="text-xs font-medium text-slate-600 group-hover:text-amber-600 transition-colors">{isTr ? "GİDER OLARAK İŞLE" : "MARK AS EXPENSE"}</span>
                </label>
                <label className={`flex items-center gap-2 group ${isOfficialEInvoice ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
                  <input 
                    type="checkbox" 
                    checked={isTaxInclusive} 
                    disabled={isOfficialEInvoice}
                    onChange={(e) => setIsTaxInclusive(e.target.checked)} 
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600 disabled:cursor-not-allowed"
                  />
                  <span className="text-xs font-medium text-slate-600 group-hover:text-indigo-600 transition-colors">{isTr ? "FİYATLAR KDV DAHİL" : "PRICES VAT INCLUSIVE"}</span>
                </label>
              </div>
            </div>

            <div className="relative">
              <div className="relative group">
                <Package className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
                <input
                  type="text"
                  placeholder={isTr ? "Ürün adı, barkod veya ürün kodu ile ara..." : "Search by product name, barcode or product code..."}
                  value={productSearch}
                  onChange={(e) => {
                    setProductSearch(e.target.value);
                    setShowProductDropdown(true);
                  }}
                  onFocus={() => setShowProductDropdown(true)}
                  className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-2xl text-sm font-medium shadow-sm focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all outline-none"
                />
              </div>
              
              <AnimatePresence>
                {showProductDropdown && productSearch.length > 0 && (
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute left-0 right-0 mt-2 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden z-20 max-h-64 overflow-y-auto p-2"
                  >
                    <div className="p-1.5 border-b border-slate-100 mb-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setShowQuickProductModal(true);
                          setShowProductDropdown(false);
                        }}
                        className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-indigo-50 border border-indigo-100 rounded-xl text-xs font-medium text-indigo-600 hover:bg-indigo-100 transition-all shadow-sm"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {isTr ? `Hızlı Ürün Ekle: "${productSearch}"` : `Quick Add Product: "${productSearch}"`}
                      </button>
                    </div>
                    {filteredProducts.map((p: any) => {
                      const pHasVariants = !!p.has_variants || (Array.isArray(p.variants) && p.variants.length > 0);
                      const variantsList = Array.isArray(p.variants) ? p.variants : [];

                      return (
                        <div key={p.id} className="border-b border-slate-100 last:border-0 rounded-xl overflow-hidden mb-1">
                          <button
                            type="button"
                            onClick={() => handleAddProduct(p)}
                            className="w-full px-4 py-3 flex items-center justify-between hover:bg-slate-50 transition-all text-left"
                          >
                            <div className="flex items-center gap-3">
                              <div className="p-2 bg-slate-100 rounded-lg">
                                <Package className="h-4 w-4 text-slate-500" />
                              </div>
                              <div>
                                <p className="text-sm font-medium text-slate-900 tracking-tight flex items-center gap-2">
                                  <span>{p.name}</span>
                                  {pHasVariants && (
                                    <span className="text-[9px] font-medium text-indigo-600 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded">
                                      {variantsList.length} {isTr ? "Varyant" : "Variants"}
                                    </span>
                                  )}
                                </p>
                                <p className="text-[10px] font-medium text-slate-400 uppercase truncate">
                                  {p.barcode || '-'}
                                  {p.product_code ? ` • Kod: ${p.product_code}` : ''}
                                  {(p.author || p.sector_data?.author) ? ` • ${isTr ? 'Yazar' : 'Author'}: ${p.author || p.sector_data?.author}` : ''}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-xs font-medium text-emerald-600">{Number(p.cost_price || p.price).toLocaleString()} {p.currency}</p>
                              <p className="text-[10px] font-medium text-slate-400 tracking-widest text-right">STOK: {p.stock_quantity}</p>
                            </div>
                          </button>

                          {pHasVariants && variantsList.length > 0 && (
                            <div className="bg-slate-50/90 px-4 py-2 border-t border-slate-100 space-y-1.5">
                              <p className="text-[9px] font-medium text-indigo-600 uppercase tracking-wider">
                                {isTr ? "Varyant / Çeşit Doğrudan Ekle:" : "Select Variant:"}
                              </p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                {variantsList.map((v: any, vIdx: number) => {
                                  const vCost = v.cost_price && parseFloat(v.cost_price) > 0 
                                    ? v.cost_price 
                                    : (v.price && parseFloat(v.price) > 0 ? v.price : (p.cost_price || p.price));
                                  const vStock = v.stock_quantity !== undefined && v.stock_quantity !== null && v.stock_quantity !== "" ? v.stock_quantity : 0;
                                  return (
                                    <button
                                      key={v.id || vIdx}
                                      type="button"
                                      onClick={() => handleAddProduct(p, v)}
                                      className="flex items-center justify-between p-2 bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 rounded-lg text-left transition-all text-xs group"
                                    >
                                      <div className="min-w-0 pr-2">
                                        <span className="font-medium text-slate-800 group-hover:text-indigo-700 block truncate">
                                          {v.name}
                                        </span>
                                        {v.barcode && (
                                          <span className="text-[9px] font-mono text-slate-400 block truncate">
                                            {v.barcode}
                                          </span>
                                        )}
                                      </div>
                                      <div className="text-right shrink-0">
                                        <span className="text-[10px] font-medium text-emerald-600 block">
                                          {Number(vCost).toLocaleString()} {p.currency}
                                        </span>
                                        <span className="text-[9px] font-medium text-slate-400 block">
                                          {isTr ? `Stok: ${vStock}` : `Stock: ${vStock}`}
                                        </span>
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {filteredProducts.length === 0 && (
                      <div className="p-4 text-center">
                        <p className="text-sm text-slate-500 mb-1">{isTr ? "Eşleşen başka ürün bulunamadı." : "No other matching products found."}</p>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="overflow-x-auto -mx-4 px-4">
              <table className="w-full border-separate border-spacing-y-2">
                <thead>
                  <tr className="text-[10px] font-medium text-slate-400 uppercase tracking-widest">
                    <th className="pb-2 pl-4 text-left">{isTr ? "ÜRÜN / HİZMET" : "PRODUCT / SERVICE"}</th>
                    {isCafeRestaurant ? (
                      <>
                        <th className="pb-2 text-center w-28">{isTr ? "FATURA MİKTARI / BİRİMİ" : "INVOICE QTY / UNIT"}</th>
                        <th className="pb-2 text-center w-28">{isTr ? "SİSTEM MİKTARI / BİRİMİ" : "SYSTEM QTY / UNIT"}</th>
                      </>
                    ) : (
                      <th className="pb-2 text-center w-24">{isTr ? "MİKTAR" : "QTY"}</th>
                    )}
                    <th className="pb-2 text-right w-32">{isTr ? "BİRİM FİYAT" : "UNIT PRICE"}</th>
                    <th className="pb-2 text-center w-20">{isTr ? "KDV %" : "VAT %"}</th>
                    <th className="pb-2 text-right w-32">{isTr ? "TOPLAM" : "TOTAL"}</th>
                    <th className="pb-2 pr-4 text-right w-12"></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, index) => {
                     const qty = Number(String(item.quantity).replace(',','.')) || 0;
                     const price = Number(String(item.unit_price).replace(',','.')) || 0;
                     const tax = Number(String(item.tax_rate).replace(',','.')) || 0;
                     const total = isTaxInclusive ? (qty * price) : (qty * price * (1 + tax / 100));

                     return (
                       <tr key={index} className="bg-white shadow-sm ring-1 ring-slate-200 rounded-xl">
                         <td className="py-4 pl-4 rounded-l-xl">
                           <div className="flex items-center gap-1.5 flex-wrap">
                             <button
                               type="button"
                               onClick={(e) => {
                                 e.preventDefault();
                                 if (onEditProduct) {
                                   onEditProduct({
                                     ...item,
                                     inv_currency: currency || 'TRY',
                                     currency: item.currency || currency || 'TRY',
                                     cost_currency: item.cost_currency || currency || 'TRY'
                                   });
                                 }
                               }}
                               className={`text-left text-sm font-medium text-slate-900 tracking-tight hover:text-indigo-600 transition-colors ${onEditProduct ? 'cursor-pointer underline decoration-indigo-200 decoration-dashed underline-offset-4' : ''}`}
                             >
                               {item.product_name || item.name || '-'}
                             </button>
                             {item.variant_name && (
                               <span className="text-[10px] font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 rounded-md">
                                 {item.variant_name}
                               </span>
                             )}
                           </div>
                           <p className="text-[10px] font-medium text-slate-400 uppercase">{item.barcode || '-'}</p>
                         </td>
                         {isCafeRestaurant ? (
                           <>
                             <td className="py-4">
                               <div className="flex flex-col gap-1 items-center">
                                 <input
                                   type="text"
                                   inputMode="numeric"
                                   value={item.quantity || ''}
                                   onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                                   placeholder={isTr ? "Miktar" : "Qty"}
                                   className="w-24 px-2 py-1 bg-slate-50 border border-slate-200 rounded text-center text-xs font-medium focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                                 />
                                 <input
                                   type="text"
                                   value={item.unit_code || ''}
                                   onChange={(e) => updateItem(index, 'unit_code', e.target.value)}
                                   placeholder={isTr ? "Birim (Kasa...)" : "Unit"}
                                   className="w-24 px-2 py-1 bg-slate-50 border border-slate-200 rounded text-center text-xs focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                                 />
                               </div>
                             </td>
                             <td className="py-4">
                               <div className="flex flex-col gap-1 items-center">
                                 <input
                                   type="text"
                                   inputMode="numeric"
                                   value={item.system_quantity || ''}
                                   onChange={(e) => updateItem(index, 'system_quantity', e.target.value)}
                                   placeholder={isTr ? "Sis. Miktar" : "Sys Qty"}
                                   className="w-24 px-2 py-1 bg-slate-50 border border-slate-200 rounded text-center text-xs font-medium focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                                 />
                                 <input
                                   type="text"
                                   value={item.system_unit_code || ''}
                                   onChange={(e) => updateItem(index, 'system_unit_code', e.target.value)}
                                   placeholder={isTr ? "Sis. Birim" : "Sys Unit"}
                                   className="w-24 px-2 py-1 bg-slate-50 border border-slate-200 rounded text-center text-xs focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                                 />
                               </div>
                             </td>
                           </>
                         ) : (
                            <td className="py-4">
                             <input
                               type="text"
                               inputMode="numeric"
                               readOnly={isOfficialEInvoice}
                               value={item.quantity}
                               onChange={(e) => !isOfficialEInvoice && updateItem(index, 'quantity', e.target.value)}
                               className={`w-20 mx-auto block px-3 py-1.5 border border-slate-200 rounded-lg text-center text-sm font-medium outline-none transition-all ${isOfficialEInvoice ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : 'bg-slate-50 focus:ring-2 focus:ring-indigo-500/20'}`}
                             />
                           </td>
                         )}
                         <td className="py-4">
                           <input
                             type="text"
                             readOnly={isOfficialEInvoice}
                             value={item.unit_price}
                             onChange={(e) => !isOfficialEInvoice && updateItem(index, 'unit_price', e.target.value)}
                             className={`w-28 ml-auto block px-3 py-1.5 border border-slate-200 rounded-lg text-right text-sm font-medium outline-none transition-all ${isOfficialEInvoice ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : 'bg-slate-50 focus:ring-2 focus:ring-indigo-500/20'}`}
                           />
                         </td>
                         <td className="py-4 px-2">
                           <input
                             type="text"
                             maxLength={2}
                             readOnly={isOfficialEInvoice}
                             value={Math.floor(Number(item.tax_rate) || 0)}
                             onChange={(e) => !isOfficialEInvoice && updateItem(index, 'tax_rate', e.target.value)}
                             className={`w-12 mx-auto block px-2 py-1.5 border border-slate-200 rounded-lg text-center text-sm font-medium outline-none transition-all ${isOfficialEInvoice ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : 'bg-slate-50 focus:ring-2 focus:ring-indigo-500/20'}`}
                           />
                         </td>
                         <td className="py-4 text-right pr-4 font-medium text-slate-900 text-sm">
                           {total.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                         </td>
                         <td className="py-4 pr-4 rounded-r-xl">
                           {!isOfficialEInvoice && (
                             <button
                               type="button"
                               onClick={() => removeItem(index)}
                               className="p-1.5 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                             >
                               <Trash2 className="h-4 w-4" />
                             </button>
                           )}
                         </td>
                       </tr>
                     );
                  })}
                  {items.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-12 text-center">
                        <Package className="h-12 w-12 text-slate-200 mx-auto mb-3" />
                        <p className="text-xs font-medium text-slate-300 uppercase tracking-widest">{isTr ? "HENÜZ ÜRÜN EKLENMEMİŞ" : "NO ITEMS ADDED YET"}</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="md:col-span-2 space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-medium text-slate-500 uppercase tracking-widest flex items-center gap-1.5 ml-1">
                    <CreditCard className="h-3 w-3" />
                    {isTr ? "ÖDEME ŞEKLİ" : "PAYMENT METHOD"}
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPaymentMethod(val);
                      if (val === 'cash') {
                        setFinancialAccountId?.("");
                        setFinancialAccountName?.(`${currency} Nakit Kasa`);
                      } else if (val === 'term' || val === 'check_promissory') {
                        setFinancialAccountId?.("");
                        setFinancialAccountName?.("");
                      } else {
                        setFinancialAccountId?.("");
                        setFinancialAccountName?.("");
                      }
                    }}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none"
                  >
                    <option value="term">{isTr ? "Açık Hesap (Vadeli)" : "Term / Open Account"}</option>
                    <option value="cash">{isTr ? "Nakit" : "Cash"}</option>
                    <option value="bank">{isTr ? "Banka Havalesi / EFT" : "Bank Transfer"}</option>
                    <option value="credit_card">{isTr ? "Kredi Kartı" : "Credit Card"}</option>
                    <option value="check_promissory">{isTr ? "Çek / Senet (Kambiyo)" : "Check / Promissory Note"}</option>
                    {(resolveDomainId(branding) === 'RETAIL' || paymentMethod === 'marketplace_vault') && (
                      <option value="marketplace_vault">{isTr ? "Pazaryeri Kasası (Hakediş Mahsup)" : "Marketplace Vault (Settlement)"}</option>
                    )}
                  </select>
                </div>
                 <div className="grid grid-cols-2 gap-2">
                   <div className="space-y-1.5">
                    <label className="text-[10px] font-medium text-slate-500 uppercase tracking-widest flex items-center gap-1.5 ml-1">
                      {isTr ? "BİRİM" : "CURRENCY"}
                    </label>
                    <select
                      value={currency}
                      onChange={(e) => {
                        const newCurr = e.target.value;
                        setCurrency(newCurr);
                        if (newCurr === 'TRY') {
                          setExchangeRate("1");
                        } else if (branding?.currency_rates?.[newCurr]) {
                          setExchangeRate(String(branding.currency_rates[newCurr]));
                        }
                      }}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none"
                    >
                      <option value="TRY">TRY</option>
                      <option value="USD">USD</option>
                      <option value="EUR">EUR</option>
                      <option value="GBP">GBP</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between ml-1">
                      <label className="text-[10px] font-medium text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                        {isTr ? "KUR" : "RATE"}
                      </label>
                      {currency !== 'TRY' && branding?.currency_rates?.[currency] && (
                        <button
                          type="button"
                          onClick={() => setExchangeRate(String(branding.currency_rates[currency]))}
                          className="text-[9px] text-indigo-600 hover:text-indigo-800 font-bold uppercase tracking-wider cursor-pointer"
                          title="TCMB güncel ForexBuying kurunu ata"
                        >
                          TCMB: {Number(branding.currency_rates[currency]).toFixed(4)} ₺
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={exchangeRate}
                      disabled={currency === 'TRY'}
                      onChange={(e) => setExchangeRate(e.target.value)}
                      placeholder={currency === 'TRY' ? '1.0000' : 'Örn: 49.6584'}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none disabled:opacity-50"
                    />
                  </div>
                </div>
              </div>

              {(paymentMethod === 'cash' || paymentMethod === 'bank' || paymentMethod === 'credit_card' || paymentMethod === 'marketplace_vault') && (
                <div className="bg-indigo-50/70 border border-indigo-200/80 rounded-2xl p-3 space-y-1.5">
                  <label className="text-[10px] font-semibold text-indigo-800 uppercase tracking-wider flex items-center gap-1.5">
                    {paymentMethod === 'cash'
                      ? (isTr ? "KASA SEÇİMİ (GELİR-GİDER KASA ENTEGRASYONU)" : "CASH VAULT")
                      : paymentMethod === 'bank'
                        ? (isTr ? "BANKA HESABI SEÇİMİ" : "BANK ACCOUNT")
                        : paymentMethod === 'marketplace_vault'
                          ? (isTr ? "PAZARYERİ KASASI SEÇİMİ (HAKEDİŞ MAHSUP)" : "MARKETPLACE VAULT")
                          : (isTr ? "KREDİ KARTI HESABI SEÇİMİ" : "CREDIT CARD ACCOUNT")}
                  </label>
                  <select
                    value={financialAccountId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFinancialAccountId?.(val);
                      if (!val) {
                        setFinancialAccountName?.(paymentMethod === 'cash' ? `${currency} Nakit Kasa` : "");
                      } else {
                        const acc = financialAccounts.find((a: any) => String(a.id) === val);
                        if (acc) {
                          setFinancialAccountName?.(acc.account_name);
                        }
                      }
                    }}
                    className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    {paymentMethod === 'cash' ? (
                      <option value="">{currency} Nakit Kasa ({isTr ? "Standart Döviz Kasası" : "Default Currency Cash"})</option>
                    ) : paymentMethod === 'marketplace_vault' ? (
                      <option value="">{isTr ? "— Tedariğe Göre Otomatik Pazaryeri Kasası —" : "— Auto-Match Marketplace Vault —"}</option>
                    ) : (
                      <option value="">{isTr ? `— ${currency} Nakit / Genel Hesap —` : "— General Account —"}</option>
                    )}
                    {financialAccounts
                      .filter((a: any) =>
                        paymentMethod === 'cash'
                          ? a.account_type === 'cash'
                          : paymentMethod === 'bank'
                            ? a.account_type === 'bank'
                            : paymentMethod === 'marketplace_vault'
                              ? a.account_type === 'marketplace'
                              : a.account_type === 'credit_card'
                      )
                      .map((acc: any) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.account_name} {acc.bank_name ? `(${acc.bank_name})` : ""} — {acc.currency}
                        </option>
                      ))}
                  </select>
                </div>
              )}

              {paymentMethod === 'check_promissory' && (
                <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <label className="text-[10px] font-semibold text-amber-800 uppercase block mb-0.5">{isTr ? "Evrak Türü" : "Type"}</label>
                    <select
                      value={checkInstrumentType}
                      onChange={(e) => setCheckInstrumentType?.(e.target.value as 'check' | 'promissory_note')}
                      className="w-full px-2.5 py-1.5 bg-white border border-amber-200 rounded-lg text-xs font-medium text-slate-800"
                    >
                      <option value="check">{isTr ? "Verilen Çek" : "Issued Check"}</option>
                      <option value="promissory_note">{isTr ? "Borç Senedi" : "Promissory Note"}</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-amber-800 uppercase block mb-0.5">{isTr ? "Çek / Senet No" : "Doc No"}</label>
                    <input
                      type="text"
                      value={checkNoteNo}
                      onChange={(e) => setCheckNoteNo?.(e.target.value)}
                      placeholder={isTr ? "Örn: CK-1024" : "No"}
                      className="w-full px-2.5 py-1.5 bg-white border border-amber-200 rounded-lg text-xs font-medium text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-amber-800 uppercase block mb-0.5">{isTr ? "Vade Tarihi" : "Due Date"}</label>
                    <input
                      type="date"
                      value={checkDueDate}
                      onChange={(e) => setCheckDueDate?.(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-amber-200 rounded-lg text-xs font-medium text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-amber-800 uppercase block mb-0.5">{isTr ? "Banka / Şube" : "Bank"}</label>
                    <input
                      type="text"
                      value={checkBankName}
                      onChange={(e) => setCheckBankName?.(e.target.value)}
                      placeholder={isTr ? "Örn: İş Bankası" : "Bank name"}
                      className="w-full px-2.5 py-1.5 bg-white border border-amber-200 rounded-lg text-xs font-medium text-slate-800"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[10px] font-medium text-slate-500 uppercase tracking-widest ml-1">{isTr ? "FATURA NOTLARI" : "INVOICE NOTES"}</label>
                <textarea
                  rows={4}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={isTr ? "Opsiyonel notlar..." : "Optional notes..."}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all outline-none resize-none"
                />
              </div>
            </div>

            <div className="bg-slate-900 rounded-3xl p-8 space-y-6 text-white h-fit shadow-2xl shadow-slate-900/40">
              <div className="space-y-4">
                <div className="flex justify-between items-center group">
                  <span className="text-[10px] font-medium text-slate-400 uppercase tracking-[0.2em] group-hover:text-white transition-colors">{isTr ? "MATRAH" : "SUBTOTAL"}</span>
                  <span className="text-sm font-medium text-slate-200">{totals.subtotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {currency}</span>
                </div>
                <div className="flex justify-between items-center group">
                  <span className="text-[10px] font-medium text-slate-400 uppercase tracking-[0.2em] group-hover:text-white transition-colors">{isTr ? "KDV TOPLAM" : "VAT TOTAL"}</span>
                  <span className="text-sm font-medium text-slate-200">{totals.taxTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {currency}</span>
                </div>
                <div className="pt-4 border-t border-slate-800 space-y-2">
                  <div className="flex justify-between items-end">
                    <div className="space-y-1">
                      <span className="text-[11px] font-medium text-indigo-400 uppercase tracking-[0.3em] block">{isTr ? "GENEL TOPLAM" : "GRAND TOTAL"}</span>
                      <span className="text-3xl font-medium tracking-tighter block">{totals.grandTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</span>
                    </div>
                    <span className="text-lg font-medium text-slate-500 mb-1 ml-2">{currency}</span>
                  </div>
                  {currency !== 'TRY' && (() => {
                    const parsedR = parseFloat(String(exchangeRate).replace(',', '.').trim()) || 1;
                    const tryEquivalent = totals.grandTotal * parsedR;
                    return (
                      <div className="bg-slate-800/80 rounded-xl p-2.5 border border-slate-700/60 flex justify-between items-center mt-2">
                        <span className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider">
                          {isTr ? "TL Karşılığı (Kur: " + parsedR.toFixed(4) + " ₺)" : "TRY Equiv (Rate: " + parsedR.toFixed(4) + ")"}
                        </span>
                        <span className="text-sm font-bold text-white font-mono">
                          ₺ {tryEquivalent.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                    );
                  })()}
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-medium text-sm uppercase tracking-widest shadow-xl shadow-indigo-600/20 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 group"
              >
                {isSubmitting ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>
                    <Save className="h-5 w-5 group-hover:rotate-12 transition-transform" />
                    {isTr ? "FATURAYI KAYDET" : "SAVE INVOICE"}
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
