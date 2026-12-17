import React from 'react';
import { createPortal } from 'react-dom';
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
  Loader2,
  Edit3,
  Sparkles,
  RefreshCw,
  Ban,
  Settings2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AutocompleteSelect } from '../../../AutocompleteSelect';
import { resolveDomainId } from '../../../../utils/sectorCapability';
import {
  STANDARD_INVOICE_UNITS,
  STANDARD_SYSTEM_UNITS,
  computeSystemUnitCost,
  deriveConversionFactor,
  extractPackMultiplierFromName,
  normalizeUnitLabel,
} from '../../../../utils/purchaseUnitConversion';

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
  onOpenQuickProduct?: (initialQuery: string) => void;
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
  expenseCenters?: { id?: number; key: string; name: string; keywords?: string | null; linked_category?: string | null }[];
  onAddExpenseCenter?: (data: string | { name: string; keywords?: string; linked_category?: string }) => Promise<{ id?: number; key: string; name: string; keywords?: string | null; linked_category?: string | null } | null>;
  onUpdateExpenseCenter?: (key: string, data: { name?: string; keywords?: string; linked_category?: string }) => Promise<{ id?: number; key: string; name: string; keywords?: string | null; linked_category?: string | null } | null>;
  onAutoMatchExpenseCenters?: () => Promise<void>;
  onAddManualItem?: () => void;
}

const EXPENSE_CATEGORIES = [
  { value: 'ELEKTRIK', tr: 'Elektrik', en: 'Electricity' },
  { value: 'SU', tr: 'Su', en: 'Water' },
  { value: 'DOGALGAZ', tr: 'Doğalgaz / Isınma', en: 'Gas / Heating' },
  { value: 'TELEKOM', tr: 'İnternet / Telekom', en: 'Internet / Telecom' },
  { value: 'AKARYAKIT', tr: 'Akaryakıt / Taşıt', en: 'Fuel / Vehicle' },
  { value: 'ARAC_MUAYENE', tr: 'Araç Muayene / Ekspertiz', en: 'Vehicle Inspection' },
  { value: 'KARGO', tr: 'Kargo / Lojistik', en: 'Cargo / Logistics' },
  { value: 'KIRA', tr: 'Kira / Aidat', en: 'Rent / Dues' },
  { value: 'PAZARYERI_KOMISYON', tr: 'Pazaryeri Komisyon & Hizmet', en: 'Marketplace Commission' },
  { value: 'HIZMET', tr: 'Genel Hizmet / Danışmanlık', en: 'Service / Consulting' },
  { value: 'OFIS', tr: 'Ofis / Kırtasiye / Sarf', en: 'Office / Consumables' },
  { value: 'VERGI', tr: 'Vergi / Harç / Resmi Ödeme', en: 'Tax / Official Fee' },
  { value: 'PERSONEL', tr: 'Personel / Yan Hak', en: 'Staff / Benefits' },
  { value: 'diger', tr: 'Diğer Gider', en: 'Other Expense' },
];

const LINKED_TREASURY_CATEGORIES = [
  { value: '', tr: 'Otomatik Kategori', en: 'Auto Category' },
  { value: 'rent_utilities', tr: 'Kira, Elektrik, Su & Faturalar', en: 'Rent & Utilities' },
  { value: 'vehicle', tr: 'Taşıt, Muayene, Bakım & Yakıt', en: 'Vehicle & Fuel' },
  { value: 'shipping_logistics', tr: 'Kargo, Lojistik & Paketleme', en: 'Shipping & Logistics' },
  { value: 'marketplace_commission', tr: 'Pazaryeri Komisyon & Hizmet', en: 'Marketplace Fees' },
  { value: 'marketing', tr: 'Reklam & Pazarlama', en: 'Marketing & Ads' },
  { value: 'staff_payroll', tr: 'Personel Maaş & Yan Hak', en: 'Staff & Payroll' },
  { value: 'tax_official', tr: 'Vergi, Resmi Harç & Noter', en: 'Tax & Official Fees' },
  { value: 'office_supplies', tr: 'Ofis, Kırtasiye & Sarf', en: 'Office Supplies' },
  { value: 'maintenance_cleaning', tr: 'Bakım, Onarım & Temizlik', en: 'Maintenance' },
  { value: 'other', tr: 'Diğer Giderler', en: 'Other Expenses' },
];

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
  onOpenQuickProduct,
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
  onAddExpenseCenter,
  onUpdateExpenseCenter,
  onAutoMatchExpenseCenters,
  onAddManualItem
}) => {
  const domainId = resolveDomainId(branding);
  const isCafeRestaurant =
    domainId === 'HORECA' ||
    domainId === 'HOTEL' ||
    branding?.store_type === 'cafe_restaurant' ||
    branding?.page_layout_settings?.sector === 'cafe_restaurant';
  const [addingCenter, setAddingCenter] = React.useState(false);
  const [editingCenter, setEditingCenter] = React.useState(false);
  const [newCenterName, setNewCenterName] = React.useState('');
  const [newCenterKeywords, setNewCenterKeywords] = React.useState('');
  const [newCenterLinkedCat, setNewCenterLinkedCat] = React.useState('');
  const [savingCenter, setSavingCenter] = React.useState(false);
  const [autoMatching, setAutoMatching] = React.useState(false);

  const effectiveCenters = expenseCenters.length > 0 ? expenseCenters : [
    { key: 'showroom', name: 'Showroom' },
    { key: 'service', name: 'Servis / Atölye' },
    { key: 'office', name: 'Ofis / İdari' },
    { key: 'marketing', name: 'Pazarlama / Reklam' },
    { key: 'personnel', name: 'Personel' },
    { key: 'other', name: 'Diğer' },
  ];

  const hasCurrentCenter = !expenseCenter || effectiveCenters.some((c) => c.key === expenseCenter);
  const selectedCenterObj = effectiveCenters.find((c) => c.key === expenseCenter);

  const handleOpenEditCenter = () => {
    if (!selectedCenterObj) return;
    setNewCenterName(selectedCenterObj.name || '');
    setNewCenterKeywords(selectedCenterObj.keywords || '');
    setNewCenterLinkedCat(selectedCenterObj.linked_category || '');
    setAddingCenter(false);
    setEditingCenter((prev) => !prev);
  };

  const handleSaveNewCenter = async () => {
    if (!newCenterName.trim()) return;
    setSavingCenter(true);
    try {
      if (editingCenter && expenseCenter && onUpdateExpenseCenter) {
        const updated = await onUpdateExpenseCenter(expenseCenter, {
          name: newCenterName.trim(),
          keywords: newCenterKeywords.trim(),
          linked_category: newCenterLinkedCat.trim()
        });
        if (updated?.key) {
          setEditingCenter(false);
          setNewCenterName('');
          setNewCenterKeywords('');
          setNewCenterLinkedCat('');
        }
      } else if (onAddExpenseCenter) {
        const created = await onAddExpenseCenter({
          name: newCenterName.trim(),
          keywords: newCenterKeywords.trim(),
          linked_category: newCenterLinkedCat.trim()
        });
        if (created?.key) {
          setExpenseCenter(created.key);
          setAddingCenter(false);
          setNewCenterName('');
          setNewCenterKeywords('');
          setNewCenterLinkedCat('');
        }
      }
    } finally {
      setSavingCenter(false);
    }
  };

  const handleTriggerAutoMatch = async () => {
    if (!onAutoMatchExpenseCenters) return;
    setAutoMatching(true);
    try {
      await onAutoMatchExpenseCenters();
    } finally {
      setAutoMatching(false);
    }
  };

  if (!isOpen) return null;

  const modalNode = (
    <div className="fixed inset-0 z-[999] operator-compact-layout operator-modal-portal flex items-end sm:items-center justify-center p-0 sm:p-3 bg-slate-950/70 backdrop-blur-xs overflow-hidden">
      <motion.div 
        initial={{ opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-white w-full max-w-7xl xl:max-w-[1440px] h-[100dvh] max-h-[100dvh] sm:h-auto sm:max-h-[94dvh] rounded-none sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden border-0 sm:border border-slate-200"
      >
        <div className="px-3 py-2 sm:px-5 sm:py-3 pt-[max(0.5rem,env(safe-area-inset-top))] sm:pt-3 border-b border-slate-800 flex justify-between items-center gap-2 bg-slate-900 text-white shrink-0">
          <div className="min-w-0 flex-1">
            <h3 className="text-sm sm:text-base font-semibold text-white tracking-tight flex items-center gap-2 truncate">
              {editingInvoiceId ? <Save className="h-4 w-4 text-indigo-400 shrink-0" /> : <Plus className="h-4 w-4 text-indigo-400 shrink-0" />}
              <span className="truncate">
                {editingInvoiceId ? (isTr ? "Alış Faturasını Düzenle" : "Edit Purchase Invoice") : (isTr ? "Yeni Alış Faturası" : "New Purchase Invoice")}
              </span>
            </h3>
            <p className="hidden sm:block text-[10px] font-medium text-slate-400 mt-0.5 uppercase tracking-widest">
              {isTr ? "Fatura Bilgilerini Girin" : "Enter Invoice Details"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 active:bg-rose-700 text-white text-xs font-semibold flex items-center gap-1 transition-colors shrink-0 cursor-pointer shadow-xs"
            title={isTr ? "Kapat" : "Close"}
          >
            <X className="h-4 w-4 shrink-0" />
            <span>{isTr ? "Kapat" : "Close"}</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2.5 sm:p-5 space-y-3 sm:space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-start">
             <div className="lg:col-span-6 space-y-2.5 sm:space-y-3">
                <div className="bg-slate-50 p-3 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 shadow-2xs">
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
                        <span className="text-[9px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 rounded">
                          {isTr ? 'e-Fatura • Revize Edilebilir' : 'e-Invoice • Editable'}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                       <button
                         type="button"
                         onClick={() => setIsTaxInclusive(true)}
                         className={`flex-1 py-2 text-[11px] font-medium rounded-lg border transition-all cursor-pointer ${isTaxInclusive ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-500'}`}
                       >
                         {isTr ? "KDV DAHİL" : "TAX INCL."}
                       </button>
                       <button
                         type="button"
                         onClick={() => setIsTaxInclusive(false)}
                         className={`flex-1 py-2 text-[11px] font-medium rounded-lg border transition-all cursor-pointer ${!isTaxInclusive ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-500'}`}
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
                  <div className="space-y-2 sm:col-span-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label className="text-[10px] font-medium text-amber-700 uppercase tracking-wider px-1">
                          {isTr ? 'Gider Kategorisi' : 'Expense Category'}
                        </label>
                        <select
                          value={expenseCategory}
                          onChange={(e) => setExpenseCategory(e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:border-amber-500 transition-all font-medium text-slate-700 text-xs"
                        >
                          <option value="">{isTr ? "Kategori Seçin" : "Select Category"}</option>
                          {expenseCategory && !EXPENSE_CATEGORIES.some((ec) => ec.value === expenseCategory) && (
                            <option value={expenseCategory}>{expenseCategory}</option>
                          )}
                          {EXPENSE_CATEGORIES.map((ec) => (
                            <option key={ec.value} value={ec.value}>{isTr ? ec.tr : ec.en}</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between px-1 gap-1.5">
                          <label className="text-[10px] font-medium text-amber-700 uppercase tracking-wider">{isTr ? 'Gider Yeri' : 'Expense Center'}</label>
                          <div className="flex items-center gap-2">
                            {onUpdateExpenseCenter && expenseCenter && selectedCenterObj && (
                              <button
                                type="button"
                                onClick={handleOpenEditCenter}
                                className="text-[10px] font-semibold text-slate-600 hover:text-indigo-700 inline-flex items-center gap-0.5 cursor-pointer"
                                title={isTr ? "Seçili gider yeri kuralını & anahtar kelimelerini düzenle" : "Edit expense center"}
                              >
                                <Settings2 className="w-3 h-3" />
                                {isTr ? 'Düzenle' : 'Edit'}
                              </button>
                            )}
                            {onAddExpenseCenter && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCenter(false);
                                  setNewCenterName('');
                                  setNewCenterKeywords('');
                                  setNewCenterLinkedCat('');
                                  setAddingCenter((prev) => !prev);
                                }}
                                className="text-[10px] font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                              >
                                + {isTr ? 'Yeni' : 'Add'}
                              </button>
                            )}
                            {onAutoMatchExpenseCenters && (
                              <button
                                type="button"
                                disabled={autoMatching}
                                onClick={handleTriggerAutoMatch}
                                className="text-[10px] font-semibold text-amber-700 hover:text-amber-900 inline-flex items-center gap-0.5 cursor-pointer disabled:opacity-50"
                                title={isTr ? "Tanımlı anahtar kelimelerle tüm gider faturalarını ve kasa hareketlerini eşleştir" : "Auto-match expense centers"}
                              >
                                <Sparkles className={`w-3 h-3 ${autoMatching ? 'animate-spin' : ''}`} />
                                {isTr ? 'Oto. Eşleştir' : 'Auto-Match'}
                              </button>
                            )}
                          </div>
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
                      </div>
                    </div>

                    {(addingCenter || editingCenter) && (
                      <div className="p-2.5 bg-white border border-indigo-200 rounded-xl space-y-2 shadow-2xs">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">
                            {editingCenter ? (isTr ? 'Gider Yeri Kuralını Düzenle' : 'Edit Expense Center') : (isTr ? 'Yeni Gider Yeri Tanımla' : 'Define Expense Center')}
                          </span>
                          <button
                            type="button"
                            onClick={() => { setAddingCenter(false); setEditingCenter(false); }}
                            className="text-[10px] text-slate-500 hover:text-slate-800 cursor-pointer"
                          >
                            {isTr ? 'Kapat' : 'Close'}
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                          <input
                            type="text"
                            value={newCenterName}
                            onChange={(e) => setNewCenterName(e.target.value)}
                            placeholder={isTr ? 'Gider yeri adı (Örn: Araç Muayene)' : 'Center name...'}
                            className="sm:col-span-4 px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-indigo-500 text-slate-900"
                          />
                          <input
                            type="text"
                            value={newCenterKeywords}
                            onChange={(e) => setNewCenterKeywords(e.target.value)}
                            placeholder={isTr ? 'Otomatik eşleşme kelimeleri (virgüllü: tüvtürk, muayene)' : 'Comma-separated keywords...'}
                            className="sm:col-span-5 px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-indigo-500 text-slate-900"
                          />
                          <select
                            value={newCenterLinkedCat}
                            onChange={(e) => setNewCenterLinkedCat(e.target.value)}
                            className="sm:col-span-3 px-2 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-indigo-500 text-slate-800"
                            title={isTr ? "Kasa takibinde eşlenecek kategori" : "Linked treasury category"}
                          >
                            {LINKED_TREASURY_CATEGORIES.map((lc) => (
                              <option key={lc.value} value={lc.value}>{isTr ? lc.tr : lc.en}</option>
                            ))}
                          </select>
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            disabled={savingCenter || !newCenterName.trim()}
                            onClick={handleSaveNewCenter}
                            className="px-3 py-1 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                          >
                            {savingCenter ? '...' : (editingCenter ? (isTr ? 'Kuralı Güncelle' : 'Update') : (isTr ? 'Kaydet & Seç' : 'Save & Select'))}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
             </div>
          </div>

          <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-200 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <h4 className="text-[10px] font-medium text-slate-400 uppercase tracking-[0.2em]">{isTr ? "KALEMLER" : "ITEMS"}</h4>
                {onAddManualItem && (
                  <button
                    type="button"
                    onClick={onAddManualItem}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50 text-indigo-700 text-[11px] font-semibold transition-colors cursor-pointer shadow-2xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {isTr ? "Manuel Satır Ekle" : "Add Manual Row"}
                  </button>
                )}
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer group">
                  <input 
                    type="checkbox" 
                    checked={isExpense} 
                    onChange={(e) => setIsExpense(e.target.checked)} 
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
                  />
                  <span className="text-xs font-medium text-slate-600 group-hover:text-amber-600 transition-colors">{isTr ? "GİDER OLARAK İŞLE" : "MARK AS EXPENSE"}</span>
                </label>
                <label className="flex items-center gap-2 group cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={isTaxInclusive} 
                    onChange={(e) => setIsTaxInclusive(e.target.checked)} 
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600 cursor-pointer"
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
                          if (onOpenQuickProduct) {
                            onOpenQuickProduct(productSearch);
                          } else {
                            setShowQuickProductModal(true);
                          }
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
                        <th className="pb-2 text-center w-36">{isTr ? "FATURA MİKTARI / BİRİMİ" : "INVOICE QTY / UNIT"}</th>
                        <th className="pb-2 text-center w-64">{isTr ? "BİRİM DÖNÜŞÜMÜ (SİSTEM STOK)" : "UNIT CONVERSION (STOCK)"}</th>
                      </>
                    ) : (
                      <th className="pb-2 text-center w-24">{isTr ? "MİKTAR" : "QTY"}</th>
                    )}
                    <th className="pb-2 text-right w-28">{isTr ? "BİRİM FİYAT" : "UNIT PRICE"}</th>
                    <th className="pb-2 text-center w-20">{isTr ? "KDV %" : "VAT %"}</th>
                    <th className="pb-2 text-right w-28">{isTr ? "TOPLAM" : "TOTAL"}</th>
                    <th className="pb-2 pr-4 text-right w-12"></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, index) => {
                     const isExcluded = Boolean(item.is_excluded);
                     const qty = Number(String(item.quantity).replace(',','.')) || 0;
                     const price = Number(String(item.unit_price).replace(',','.')) || 0;
                     const tax = Number(String(item.tax_rate).replace(',','.')) || 0;
                     const total = isExcluded ? 0 : (isTaxInclusive ? (qty * price) : (qty * price * (1 + tax / 100)));

                     const invUnitVal = normalizeUnitLabel(item.unit_code || 'Adet', 'Adet');
                     const sysUnitVal = normalizeUnitLabel(item.system_unit_code || invUnitVal, invUnitVal);
                     const hasCustomInvUnit = invUnitVal && !STANDARD_INVOICE_UNITS.some(u => u.value === invUnitVal);
                     const hasCustomSysUnit = sysUnitVal && !STANDARD_SYSTEM_UNITS.some(u => u.value === sysUnitVal);
                     const effectiveFactor = deriveConversionFactor(item.quantity, item.system_quantity, item.conversion_factor);
                     const factorDisplay = item.conversion_factor !== undefined && item.conversion_factor !== ''
                       ? item.conversion_factor
                       : String(effectiveFactor || 1);
                     const sysQtyDisplay = item.system_quantity !== undefined && item.system_quantity !== ''
                       ? item.system_quantity
                       : (qty > 0 ? String(Number((qty * (effectiveFactor || 1)).toFixed(4))) : '');
                     const costPreview = computeSystemUnitCost({
                       quantity: item.quantity,
                       system_quantity: sysQtyDisplay || item.quantity,
                       unit_price: item.unit_price,
                       tax_rate: item.tax_rate,
                       isTaxInclusive,
                       is_excluded: isExcluded,
                     });
                     const detectedPackHint = !isExcluded ? extractPackMultiplierFromName(item.product_name) : null;
                     const showConversionHighlight =
                       !isExcluded &&
                       (Math.abs(costPreview.factor - 1) > 0.001 || invUnitVal !== sysUnitVal);

                     return (
                       <tr key={index} className={`${isExcluded ? 'bg-slate-100/85 ring-1 ring-slate-300 opacity-80' : 'bg-white shadow-sm ring-1 ring-slate-200'} rounded-xl transition-colors`}>
                         <td className="py-2.5 pl-3 pr-2 rounded-l-xl align-top">
                           <div className="flex items-center gap-1.5">
                             <input
                               type="text"
                               value={item.product_name ?? item.name ?? ''}
                               onChange={(e) => updateItem(index, 'product_name', e.target.value)}
                               placeholder={isTr ? "Ürün / Hizmet adı..." : "Product / Service name..."}
                               className={`flex-1 min-w-[180px] px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:bg-white focus:border-indigo-500 outline-none ${isExcluded ? 'line-through text-slate-500' : 'text-slate-900'}`}
                             />
                             {onEditProduct && item.product_id && !isExcluded && (
                               <button
                                 type="button"
                                 onClick={(e) => {
                                   e.preventDefault();
                                   onEditProduct({
                                     ...item,
                                     inv_currency: currency || 'TRY',
                                     currency: item.currency || currency || 'TRY',
                                     cost_currency: item.cost_currency || currency || 'TRY'
                                   });
                                 }}
                                 className="p-1.5 text-indigo-600 hover:bg-indigo-50 border border-indigo-200 rounded-lg transition-colors shrink-0 cursor-pointer"
                                 title={isTr ? "Stok ürün kartını aç" : "Open product card"}
                               >
                                 <Edit3 className="w-3.5 h-3.5" />
                               </button>
                             )}
                             <button
                               type="button"
                               onClick={() => updateItem(index, 'is_excluded', !isExcluded)}
                               className={`px-2 py-1 rounded-lg text-[10px] font-semibold border inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors ${
                                 isExcluded
                                   ? 'bg-slate-800 text-white border-slate-800'
                                   : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-amber-50 hover:text-amber-800 hover:border-amber-300'
                               }`}
                               title={isTr ? "Bilgi satırı / toplamdan hariç tut (örn. ödeme bilgilendirme satırı)" : "Exclude informational line from totals"}
                             >
                               <Ban className="w-3 h-3" />
                               {isExcluded ? (isTr ? 'Hariç Tutuldu' : 'Excluded') : (isTr ? 'Bilgi / Hariç' : 'Exclude')}
                             </button>
                           </div>
                           <div className="flex items-center gap-2 mt-1 flex-wrap">
                             {item.variant_name && (
                               <span className="text-[10px] font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 rounded-md">
                                 {item.variant_name}
                               </span>
                             )}
                             {item.barcode && (
                               <span className="text-[10px] font-medium text-slate-400 uppercase">{item.barcode}</span>
                             )}
                             {isExcluded && (
                               <span className="text-[10px] font-semibold text-amber-700">
                                 {isTr ? 'Toplama & KDV’ye dahil edilmez' : 'Excluded from subtotal & VAT'}
                               </span>
                             )}
                             {isCafeRestaurant && detectedPackHint && Math.abs(costPreview.factor - detectedPackHint) > 0.001 && costPreview.factor === 1 && (
                               <button
                                 type="button"
                                 onClick={() => updateItem(index, 'conversion_factor', String(detectedPackHint))}
                                 className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[10px] font-semibold cursor-pointer transition-colors"
                                 title={isTr ? `Ürün adından ${detectedPackHint}'li paket algılandı. Uygulamak için tıklayın.` : `Detected ${detectedPackHint}-pack`}
                               >
                                 <Sparkles className="w-2.5 h-2.5" />
                                 {isTr ? `${detectedPackHint}'li uygula (×${detectedPackHint})` : `Apply ×${detectedPackHint}`}
                               </button>
                             )}
                           </div>
                         </td>
                         {isCafeRestaurant ? (
                           <>
                             <td className="py-2.5 px-1 align-top">
                               <div className="flex items-center justify-center gap-1">
                                 <input
                                   type="text"
                                   inputMode="decimal"
                                   value={item.quantity ?? ''}
                                   onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                                   placeholder={isTr ? "Miktar" : "Qty"}
                                   title={isTr ? "Faturada yazan miktar" : "Invoice quantity"}
                                   className="w-16 px-1.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-center text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                                 />
                                 <select
                                   value={invUnitVal}
                                   onChange={(e) => updateItem(index, 'unit_code', e.target.value)}
                                   title={isTr ? "Fatura birimi (Koli, Paket, Kg, Adet...)" : "Invoice unit"}
                                   className="w-24 px-1.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 outline-none cursor-pointer"
                                 >
                                   {hasCustomInvUnit && (
                                     <option value={invUnitVal}>{invUnitVal}</option>
                                   )}
                                   {STANDARD_INVOICE_UNITS.map((u) => (
                                     <option key={u.value} value={u.value}>
                                       {isTr ? u.labelTr : u.labelEn}
                                     </option>
                                   ))}
                                 </select>
                               </div>
                             </td>
                             <td className="py-2.5 px-1.5 align-top">
                               <div className="flex flex-col gap-1 items-center">
                                 <div className="flex items-center justify-center gap-1">
                                   <div className="flex items-center bg-indigo-50/70 border border-indigo-200 rounded-lg px-1" title={isTr ? "1 Fatura Birimi kaç Sistem Birimi eder? (Örn: 12'li paket için 12, Kg→Gr için 1000)" : "Pack/Unit multiplier"}>
                                     <span className="text-[10px] font-bold text-indigo-600 pr-0.5 select-none">×</span>
                                     <input
                                       type="text"
                                       inputMode="decimal"
                                       value={factorDisplay}
                                       onChange={(e) => updateItem(index, 'conversion_factor', e.target.value)}
                                       placeholder="1"
                                       className="w-12 py-1 bg-transparent text-center text-xs font-semibold text-indigo-900 outline-none"
                                     />
                                   </div>
                                   <span className="text-[10px] font-bold text-slate-400 select-none">=</span>
                                   <input
                                     type="text"
                                     inputMode="decimal"
                                     value={sysQtyDisplay}
                                     onChange={(e) => updateItem(index, 'system_quantity', e.target.value)}
                                     placeholder={isTr ? "Stok" : "Stock"}
                                     title={isTr ? "Stoğa girecek toplam sistem miktarı" : "Total stock quantity"}
                                     className="w-16 px-1.5 py-1 bg-emerald-50/70 border border-emerald-200 rounded-lg text-center text-xs font-semibold text-emerald-900 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all"
                                   />
                                   <select
                                     value={sysUnitVal}
                                     onChange={(e) => updateItem(index, 'system_unit_code', e.target.value)}
                                     title={isTr ? "Envanter / Reçete sistem birimi (Adet, Gr, Ml...)" : "System stock unit"}
                                     className="w-24 px-1.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 outline-none cursor-pointer"
                                   >
                                     {hasCustomSysUnit && (
                                       <option value={sysUnitVal}>{sysUnitVal}</option>
                                     )}
                                     {STANDARD_SYSTEM_UNITS.map((u) => (
                                       <option key={u.value} value={u.value}>
                                         {isTr ? u.labelTr : u.labelEn}
                                       </option>
                                     ))}
                                   </select>
                                 </div>
                                 {!isExcluded && (
                                   <div className={`text-[10px] leading-tight text-center px-1.5 py-0.5 rounded ${
                                     showConversionHighlight
                                       ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold'
                                       : 'text-slate-500'
                                   }`}>
                                     {showConversionHighlight && (
                                       <span>
                                         {qty} {invUnitVal} × {Number(costPreview.factor.toFixed(4))} = <strong>{costPreview.sysQty.toLocaleString('tr-TR', { maximumFractionDigits: 4 })} {sysUnitVal}</strong>
                                         {' • '}
                                       </span>
                                     )}
                                     <span>
                                       {isTr ? 'Maliyet:' : 'Cost:'}{' '}
                                       <strong>
                                         {costPreview.unitCostExcl.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })} {currency}/{sysUnitVal}
                                       </strong>
                                     </span>
                                   </div>
                                 )}
                               </div>
                             </td>
                           </>
                         ) : (
                            <td className="py-2.5">
                             <input
                               type="text"
                               inputMode="numeric"
                               value={item.quantity}
                               onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                               className="w-20 mx-auto block px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-center text-xs font-medium focus:bg-white focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                             />
                           </td>
                         )}
                         <td className="py-2.5">
                           <input
                             type="text"
                             value={item.unit_price}
                             onChange={(e) => updateItem(index, 'unit_price', e.target.value)}
                             className="w-28 ml-auto block px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-right text-xs font-medium focus:bg-white focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                           />
                         </td>
                         <td className="py-2.5 px-2">
                           <input
                             type="text"
                             maxLength={2}
                             value={Math.floor(Number(item.tax_rate) || 0)}
                             onChange={(e) => updateItem(index, 'tax_rate', e.target.value)}
                             className="w-16 mx-auto block px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-center text-xs font-medium focus:bg-white focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                           />
                         </td>
                         <td className={`py-2.5 text-right pr-3 font-medium text-xs ${isExcluded ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                           {total.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                         </td>
                         <td className="py-2.5 pr-3 rounded-r-xl text-right">
                           <button
                             type="button"
                             onClick={() => removeItem(index)}
                             className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                             title={isTr ? "Satırı sil" : "Delete row"}
                           >
                             <Trash2 className="h-4 w-4" />
                           </button>
                         </td>
                       </tr>
                     );
                  })}
                  {items.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-10 text-center">
                        <Package className="h-10 w-10 text-slate-200 mx-auto mb-2" />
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
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={isTr ? "Opsiyonel notlar..." : "Optional notes..."}
                  className="w-full px-3 py-2 sm:px-4 sm:py-3 bg-slate-50 border border-slate-200 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-medium focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all outline-none resize-none"
                />
              </div>
            </div>

            <div className="bg-slate-900 rounded-2xl sm:rounded-3xl p-4 sm:p-6 space-y-3 sm:space-y-5 text-white h-fit shadow-xl shadow-slate-900/30">
              <div className="space-y-2.5 sm:space-y-3.5">
                <div className="flex justify-between items-center group">
                  <span className="text-[10px] font-medium text-slate-400 uppercase tracking-[0.2em] group-hover:text-white transition-colors">{isTr ? "MATRAH" : "SUBTOTAL"}</span>
                  <span className="text-xs sm:text-sm font-medium text-slate-200">{totals.subtotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {currency}</span>
                </div>
                <div className="flex justify-between items-center group">
                  <span className="text-[10px] font-medium text-slate-400 uppercase tracking-[0.2em] group-hover:text-white transition-colors">{isTr ? "KDV TOPLAM" : "VAT TOTAL"}</span>
                  <span className="text-xs sm:text-sm font-medium text-slate-200">{totals.taxTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {currency}</span>
                </div>
                <div className="pt-3 border-t border-slate-800 space-y-2">
                  <div className="flex justify-between items-end">
                    <div className="space-y-0.5">
                      <span className="text-[10px] sm:text-[11px] font-medium text-indigo-400 uppercase tracking-[0.25em] block">{isTr ? "GENEL TOPLAM" : "GRAND TOTAL"}</span>
                      <span className="text-2xl sm:text-3xl font-medium tracking-tighter block">{totals.grandTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</span>
                    </div>
                    <span className="text-sm sm:text-lg font-medium text-slate-400 mb-0.5 ml-2">{currency}</span>
                  </div>
                  {currency !== 'TRY' && (() => {
                    const parsedR = parseFloat(String(exchangeRate).replace(',', '.').trim()) || 1;
                    const tryEquivalent = totals.grandTotal * parsedR;
                    return (
                      <div className="bg-slate-800/80 rounded-xl p-2 border border-slate-700/60 flex justify-between items-center mt-2">
                        <span className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider">
                          {isTr ? "TL Karşılığı (Kur: " + parsedR.toFixed(4) + " ₺)" : "TRY Equiv (Rate: " + parsedR.toFixed(4) + ")"}
                        </span>
                        <span className="text-xs sm:text-sm font-bold text-white font-mono">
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
                className="hidden sm:flex w-full py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-medium text-xs sm:text-sm uppercase tracking-widest shadow-xl shadow-indigo-600/20 transition-all hover:scale-[1.01] active:scale-[0.98] disabled:opacity-50 items-center justify-center gap-2 group cursor-pointer"
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Save className="h-4 w-4 group-hover:rotate-12 transition-transform" />
                    {isTr ? "FATURAYI KAYDET" : "SAVE INVOICE"}
                  </>
                )}
              </button>
            </div>
          </div>
          </div>

          {/* Sticky Mobile & Desktop Bottom Action Bar */}
          <div className="px-3 py-2 sm:px-5 sm:py-2.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:pb-2.5 border-t border-slate-200 bg-white flex items-center justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider block leading-none">
                {isTr ? "GENEL TOPLAM" : "TOTAL"} ({items.length})
              </span>
              <span className="text-sm sm:text-base font-mono font-semibold text-slate-900 truncate block">
                {totals.grandTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {currency}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-2 sm:px-4 sm:py-2 bg-white border border-slate-300 text-slate-700 rounded-xl font-medium text-xs hover:bg-slate-50 transition-all uppercase tracking-wider cursor-pointer"
              >
                {isTr ? "Kapat" : "Close"}
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-3.5 py-2 sm:px-5 sm:py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold text-xs transition-all shadow-sm flex items-center gap-1.5 disabled:opacity-50 uppercase tracking-wider cursor-pointer"
              >
                {isSubmitting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                <span>{isTr ? "Kaydet" : "Save"}</span>
              </button>
            </div>
          </div>
        </form>
      </motion.div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
};
