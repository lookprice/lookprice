import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  FileText, 
  Save, 
  Search, 
  Package, 
  Plus, 
  Trash2, 
  Loader2,
  Building2,
  User
} from 'lucide-react';
import { AutocompleteSelect } from '../../../AutocompleteSelect';
import { numberToTurkishWords } from '../../../../lib/invoiceUtils';

const KDV_EXEMPTION_CODES = [
  // --- İade Hakkı Doğuran İşlemler (Tam İstisna - 300'lü Kodlar) ---
  { code: "301", label: "11/1-a Mal İhracatı" },
  { code: "302", label: "11/1-b Hizmet İhracatı" },
  { code: "303", label: "11/1-c Roaming Hizmetleri" },
  { code: "311", label: "13/a Deniz, Hava ve Demiryolu Araçlarına İlişkin İstisna" },
  { code: "312", label: "13/b Liman ve Hava Meydanlarında Yapılan Hizmetler" },
  { code: "313", label: "13/c Altın, Gümüş, Platin vb. Arama İşletme ve Zenginleştirme" },
  { code: "314", label: "13/d Makine ve Teçhizat Teslimleri (Yatırım Teşvik)" },
  { code: "315", label: "13/e Limanlara Bağlantı Yapan Demiryolu Hatları İstisnası" },
  { code: "316", label: "13/f Ulusal Güvenlik Amaçlı Teslim ve Hizmetler" },
  { code: "317", label: "13/g Külçe Altın ve Gümüş Teslimleri" },
  { code: "318", label: "13/h Engellilerin Kullanımına Mahsus Araç ve Gereçler" },
  { code: "323", label: "13/k Teknoloji Geliştirme Bölgesinde Yapılan Teslimler" },
  { code: "324", label: "13/m Hastanelere Yapılan Teslim ve Hizmetler" },
  { code: "325", label: "13/i Ar-Ge Makineleri İstisnası" },
  { code: "350", label: "Diğerleri (Tam İstisna)" },
  
  // --- İade Hakkı Doğurmayan İşlemler (Kısmi İstisna - 200'lü Kodlar) ---
  { code: "201", label: "17/1 Kültür ve Eğitim Amacı Taşıyan İşlemler" },
  { code: "202", label: "17/2-a Sağlık, Çevre ve Sosyal Yardım Amaçlı İşlemler" },
  { code: "204", label: "17/2-c Yabancı Diplomatik Misyonlara Yapılan Teslimler" },
  { code: "207", label: "17/4-c Gümrük Antrepoları ve Geçici Depolama Yerleri" },
  { code: "208", label: "17/4-d Banka ve Sigorta Muameleleri" },
  { code: "211", label: "17/4-g Külçe Altın, Külçe Gümüş, Kıymetli Taş Teslimleri" },
  { code: "213", label: "17/4-i Serbest Bölgelerde Yapılan Fason İşler" },
  { code: "214", label: "17/4-ı Serbest Bölgelerde Verilen Hizmetler" },
  { code: "215", label: "17/4-j Boru Hattı ile Taşımacılık Hizmetleri" },
  { code: "221", label: "17/4-r Kurumların Aktifindeki Taşınmaz ve İştirak Hissesi" },
  { code: "223", label: "17/4-t Serbest Bölgelere İhraç Amaçlı Yük Taşıma" },
  { code: "225", label: "17/4-y Taşınmaz Satışları İstisnası" },
  { code: "226", label: "17/4-z Zirai Amaçlı Su Teslimleri" },
  { code: "235", label: "16/1-c Transit ve Gümrük Antrepo Rejimi" },
  { code: "250", label: "Diğerleri (Kısmi İstisna)" },

  // --- İhraç Kayıtlı İşlemler (700'lü Kodlar) ---
  { code: "701", label: "11/1-c İhraç Kayıtlı Teslimler" },
  { code: "702", label: "11/1-c İhraç Kayıtlı Hizmet Teslimleri" },
];

const WITHHOLDING_TAX_CODES = [
  { code: "601", label: "Yapım İşleri ve Etüt-Proje Hizmetleri [2/10]" },
  { code: "602", label: "Etüt, Plan-Proje, Danışmanlık ve Benzeri [9/10]" },
  { code: "603", label: "Makine, Teçhizat, Demirbaş Bakım Onarım [5/10]" },
  { code: "604", label: "Yemek Servis ve Organizasyon [5/10]" },
  { code: "605", label: "İşgücü Temin Hizmetleri [9/10]" },
  { code: "606", label: "Özel Güvenlik Hizmetleri [9/10]" },
  { code: "607", label: "Yapı Denetim Hizmetleri [9/10]" },
  { code: "608", label: "Fason Tekstil ve Konfeksiyon İşleri [5/10]" },
  { code: "609", label: "Turistik Mağazalara Müşteri Bulma [9/10]" },
  { code: "610", label: "Spor Kulüplerinin Reklam Gelirleri [9/10]" },
  { code: "611", label: "Temizlik Hizmetleri [7/10]" },
  { code: "612", label: "Servis Taşımacılığı Hizmeti [5/10]" },
  { code: "613", label: "Baskı ve Basım Hizmetleri [5/10]" },
  { code: "614", label: "Hurda Metal ve Atık Teslimleri [5/10]" },
  { code: "615", label: "Orman Kesim ve Toplama İşleri [5/10]" },
];

interface SalesInvoiceFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  isTr: boolean;
  editingInvoiceId: number | null;
  handleSubmit: (e: React.FormEvent) => void;
  isSubmitting: boolean;
  
  // Selection
  customers: any[];
  companies: any[];
  customerId: string;
  setCustomerId: (id: string) => void;
  companyId: string;
  setCompanyId: (id: string) => void;
  customerSearch: string;
  setCustomerSearch: (val: string) => void;
  
  // Basic Info
  invoiceNumber: string;
  setInvoiceNumber: (val: string) => void;
  waybillNumber: string;
  setWaybillNumber: (val: string) => void;
  invoiceDate: string;
  setInvoiceDate: (val: string) => void;
  invoiceTime: string;
  setInvoiceTime: (val: string) => void;
  invoiceProfile: string;
  setInvoiceProfile: (val: string) => void;
  eDocumentType: string | null;
  setEDocumentType: (val: string | null) => void;
  giInvoiceType: string;
  setGiInvoiceType: (val: string) => void;
  exemptionReasonCode: string;
  setExemptionReasonCode: (val: string) => void;
  exemptionReasonText?: string;
  setExemptionReasonText?: (val: string) => void;
  withholdingTaxCode: string;
  setWithholdingTaxCode: (val: string) => void;
  isReturn: boolean;
  setIsReturn: (val: boolean) => void;
  returnInvoiceNumber: string;
  setReturnInvoiceNumber: (val: string) => void;
  returnInvoiceDate: string;
  setReturnInvoiceDate: (val: string) => void;
  isTaxInclusive: boolean;
  setIsTaxInclusive: (val: boolean) => void;
  
  // Customer Details
  editTaxOffice: string;
  setEditTaxOffice: (val: string) => void;
  editTaxNumber: string;
  setEditTaxNumber: (val: string) => void;
  handleCheckTaxpayer: () => void;
  isCheckingTaxpayer: boolean;
  customerEmail: string;
  setCustomerEmail: (val: string) => void;
  editAddress: string;
  setEditAddress: (val: string) => void;
  customerDistrict?: string;
  setCustomerDistrict?: (val: string) => void;
  customerCity?: string;
  setCustomerCity?: (val: string) => void;
  customerCountry?: string;
  setCustomerCountry?: (val: string) => void;
  paymentCurrency?: string;
  paymentAmount?: string;
  paymentExchangeRate?: string;
  selectedCompany: any;
  selectedCustomer: any;
  isNewCustomer: boolean;
  
  // Products
  productSearch: string;
  setProductSearch: (val: string) => void;
  showProductDropdown: boolean;
  setShowProductDropdown: (val: boolean) => void;
  filteredProducts: any[];
  handleAddProduct: (p: any) => void;
  setShowQuickProductModal: (val: boolean) => void;
  setQuickProductForm: (form: any) => void;
  
  // Payment & Currency
  paymentMethod: string;
  setPaymentMethod: (val: string) => void;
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
  dueDate?: string;
  setDueDate: (val: string) => void;
  dueDays?: number;
  setDueDays: (val: number) => void;
  lateInterestRate?: number;
  setLateInterestRate: (val: number) => void;
  onUpdateTerms?: (days: number, rate: number, targetDueDate?: string) => void;
  currency: string;
  setCurrency: (val: string) => void;
  exchangeRate: string;
  setExchangeRate: (val: string) => void;
  branding: any;
  
  // Items
  items: any[];
  updateItem: (idx: number, field: string, val: any) => void;
  removeItem: (idx: number) => void;
  
  // Totals & Notes
  notes: string;
  setNotes: (val: string) => void;
  totals: {
    subtotal: number;
    taxTotal: number;
    grandTotal: number;
  };
  onQuickCariAdd?: (searchStr: string) => void;
  status: 'draft' | 'approved' | 'cancelled';
  setStatus: (val: 'draft' | 'approved' | 'cancelled') => void;
  onEditProduct?: (item: any) => void;
}

export const SalesInvoiceFormModal: React.FC<SalesInvoiceFormModalProps> = ({
  isOpen,
  onClose,
  isTr,
  editingInvoiceId,
  handleSubmit,
  isSubmitting,
  customers,
  companies,
  customerId,
  setCustomerId,
  companyId,
  setCompanyId,
  customerSearch,
  setCustomerSearch,
  invoiceNumber,
  setInvoiceNumber,
  waybillNumber,
  setWaybillNumber,
  invoiceDate,
  setInvoiceDate,
  invoiceTime,
  setInvoiceTime,
  invoiceProfile,
  setInvoiceProfile,
  eDocumentType,
  setEDocumentType,
  giInvoiceType,
  setGiInvoiceType,
  exemptionReasonCode,
  setExemptionReasonCode,
  exemptionReasonText = "",
  setExemptionReasonText,
  withholdingTaxCode,
  setWithholdingTaxCode,
  isReturn,
  setIsReturn,
  returnInvoiceNumber,
  setReturnInvoiceNumber,
  returnInvoiceDate,
  setReturnInvoiceDate,
  isTaxInclusive,
  setIsTaxInclusive,
  editTaxOffice,
  setEditTaxOffice,
  editTaxNumber,
  setEditTaxNumber,
  handleCheckTaxpayer,
  isCheckingTaxpayer,
  customerEmail,
  setCustomerEmail,
  editAddress,
  setEditAddress,
  customerDistrict = "",
  setCustomerDistrict,
  customerCity = "",
  setCustomerCity,
  customerCountry = "",
  setCustomerCountry,
  paymentCurrency = "",
  paymentAmount = "",
  paymentExchangeRate = "",
  selectedCompany,
  selectedCustomer,
  isNewCustomer,
  productSearch,
  setProductSearch,
  showProductDropdown,
  setShowProductDropdown,
  filteredProducts,
  handleAddProduct,
  setShowQuickProductModal,
  setQuickProductForm,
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
  dueDate,
  setDueDate,
  dueDays,
  setDueDays,
  lateInterestRate,
  setLateInterestRate,
  onUpdateTerms,
  currency,
  setCurrency,
  exchangeRate,
  setExchangeRate,
  branding,
  items,
  updateItem,
  removeItem,
  notes,
  setNotes,
  totals,
  onQuickCariAdd,
  status,
  setStatus,
  onEditProduct
}) => {
  if (!isOpen) return null;

  const defaultCurrency = String(branding?.default_currency || 'TRY').toUpperCase();
  const activeCurrency = String(currency || defaultCurrency).toUpperCase();
  const isForeignCurrency = activeCurrency !== defaultCurrency;

  const getCurrencySymbol = (curr: string) =>
    curr === 'TRY' ? '₺' : curr === 'USD' ? '$' : curr === 'EUR' ? '€' : curr === 'GBP' ? '£' : curr;

  const defaultSymbol = getCurrencySymbol(defaultCurrency);
  const defaultUnitLabel = defaultCurrency === 'TRY' ? 'TL' : defaultCurrency;
  const numericExchangeRate = Number(String(exchangeRate || '').replace(',', '.')) || 0;
  const hasValidExchangeRate =
    numericExchangeRate > 0 && Math.abs(numericExchangeRate - 1) > 0.0001;

  const getSuggestedTcmbRate = (targetCurr: string): number | null => {
    const cleanTarget = String(targetCurr || defaultCurrency).toUpperCase();
    if (cleanTarget === defaultCurrency) return 1;
    const rates = branding?.currency_rates || {};
    if (defaultCurrency === 'TRY') {
      const r = Number(rates[cleanTarget]);
      return r > 0 ? r : null;
    }
    const targetTry = cleanTarget === 'TRY' ? 1 : Number(rates[cleanTarget]);
    const defTry = Number(rates[defaultCurrency]);
    if (targetTry > 0 && defTry > 0) {
      return Number((targetTry / defTry).toFixed(4));
    }
    return null;
  };

  const suggestedRate = getSuggestedTcmbRate(activeCurrency);
  const paidCurr = String(paymentCurrency || '').toUpperCase().trim();
  const paidAmtNum = Number(String(paymentAmount || '').replace(',', '.')) || 0;
  const hasAltPaymentCurrency = Boolean(paidCurr && paidCurr !== activeCurrency && paidAmtNum > 0);
  const paidRateRaw = Number(String(paymentExchangeRate || '').replace(',', '.')) || 0;
  const effectivePaidRate = paidRateRaw > 0
    ? paidRateRaw
    : (totals.grandTotal > 0 && paidAmtNum > 0 ? Number((paidAmtNum / totals.grandTotal).toFixed(4)) : 0);

  const equivalentCurrency = hasAltPaymentCurrency ? paidCurr : defaultCurrency;
  const equivalentSymbol = getCurrencySymbol(equivalentCurrency);
  const equivalentUnitLabel = equivalentCurrency === 'TRY' ? 'TL' : equivalentCurrency;
  const showEquivalentBox = isForeignCurrency || hasAltPaymentCurrency;
  const effectiveEqRate = hasAltPaymentCurrency ? effectivePaidRate : numericExchangeRate;
  const hasValidEqRate = hasAltPaymentCurrency ? effectivePaidRate > 0 : hasValidExchangeRate;

  const convertedGrandTotalNum = showEquivalentBox && effectiveEqRate > 0
    ? (hasAltPaymentCurrency && totals.grandTotal > 0 && Math.abs(totals.grandTotal * effectiveEqRate - paidAmtNum) < 0.05
        ? paidAmtNum
        : totals.grandTotal * effectiveEqRate)
    : 0;
  const convertedSubtotalNum = showEquivalentBox && effectiveEqRate > 0
    ? (totals.grandTotal > 0
        ? totals.subtotal * (convertedGrandTotalNum / totals.grandTotal)
        : totals.subtotal * effectiveEqRate)
    : 0;
  const convertedTaxNum = showEquivalentBox && effectiveEqRate > 0
    ? Math.max(0, convertedGrandTotalNum - convertedSubtotalNum)
    : 0;

  const modalNode = (
    <AnimatePresence>
      <div className="fixed inset-0 z-[999] operator-compact-layout operator-modal-portal flex items-end sm:items-center justify-center p-0 sm:p-3 md:p-4 bg-slate-950/70 backdrop-blur-xs overflow-hidden">
        <motion.div 
          initial={{ opacity: 0, scale: 0.97, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: 10 }}
          className="bg-white rounded-none sm:rounded-2xl shadow-2xl w-full max-w-[96rem] h-[100dvh] max-h-[100dvh] sm:h-auto sm:max-h-[94dvh] flex flex-col overflow-hidden border-0 sm:border border-slate-300"
        >
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
            {/* Header */}
            <div className="px-3 py-2 sm:px-5 sm:py-3 pt-[max(0.5rem,env(safe-area-inset-top))] sm:pt-3 border-b border-slate-800 flex justify-between items-center gap-2 bg-slate-900 text-white shrink-0">
              <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                <div className="p-1.5 sm:p-2 bg-indigo-500/20 border border-indigo-400/30 rounded-lg sm:rounded-xl text-indigo-300 shrink-0">
                  <FileText className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                    <h3 className="text-sm sm:text-base font-semibold text-white tracking-tight truncate">
                      {editingInvoiceId ? (isTr ? "Satış Faturasını Düzenle" : "Edit Invoice") : (isTr ? "Yeni Satış Faturası" : "New Sales Invoice")}
                    </h3>
                    <span className={`text-[9px] sm:text-[10px] font-medium px-1.5 sm:px-2 py-0.5 rounded tracking-wider shrink-0 ${
                      (invoiceProfile === 'TICARIFATURA' || invoiceProfile === 'TEMELFATURA' || eDocumentType === 'E-FATURA')
                        ? 'bg-indigo-500/30 text-indigo-200 border border-indigo-400/40'
                        : 'bg-amber-500/30 text-amber-200 border border-amber-400/40'
                    }`}>
                      {invoiceProfile || (eDocumentType === 'E-FATURA' ? 'TICARIFATURA' : 'EARSIVFATURA')}
                    </span>
                  </div>
                  <p className="hidden sm:block text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                    {isTr ? "RESMİ SATIŞ VE E-FATURA YÖNETİM PANELİ" : "OFFICIAL SALES & E-INVOICE MANAGEMENT"}
                  </p>
                </div>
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

            {/* Scrollable Content Body */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2.5 sm:p-5 space-y-3 sm:space-y-4 bg-slate-50/60">
              {/* Upper Section: Customer Details & Invoice Parameters Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-3.5 items-start">
                
                {/* Left Card: Customer / Cari Selection & Contact Info */}
                <div className="lg:col-span-5 bg-white p-2.5 sm:p-3.5 rounded-xl border border-slate-200 shadow-2xs space-y-2.5 sm:space-y-3">
                  <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
                    <span className="text-[11px] font-medium text-indigo-700 uppercase tracking-wider flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-indigo-600 inline-block"></span>
                      {isTr ? '1. Müşteri / Cari Bilgileri' : '1. Customer / Account Info'}
                    </span>
                    {(selectedCompany || selectedCustomer) && (
                      <span className="text-[10px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                        {selectedCompany ? (isTr ? 'Kurumsal Cari' : 'Company') : (isTr ? 'Bireysel Müşteri' : 'Individual')}
                      </span>
                    )}
                  </div>

                  <AutocompleteSelect
                    label={isTr ? 'Müşteri / Cari Arama (Ünvan, İsim, VKN/TC)' : 'Search Customer / Account'}
                    items={[
                      ...companies.map(c => ({
                        ...c,
                        display: c.title || c.company_title || c.name || c.company_name || '',
                        type: 'company',
                        secondary_info: [
                          c.tax_number ? `VKN: ${c.tax_number}` : '',
                          c.phone ? `Tel: ${c.phone}` : ''
                        ].filter(Boolean).join(' | ') || (isTr ? 'Kurumsal Cari' : 'Company')
                      })),
                      ...customers.map(c => {
                        const fullName = (c.full_name && c.full_name.trim()) || [c.name, c.surname].filter(Boolean).join(' ').trim() || c.customer_name || c.name || c.email || '';
                        return {
                          ...c,
                          display: fullName,
                          type: 'customer',
                          secondary_info: [
                            c.tax_number || c.tc_id ? `TC/VKN: ${c.tax_number || c.tc_id}` : '',
                            c.phone ? `Tel: ${c.phone}` : ''
                          ].filter(Boolean).join(' | ') || (isTr ? 'Bireysel Müşteri' : 'Individual')
                        };
                      })
                    ]}
                    displayField="display"
                    secondaryField="secondary_info"
                    value={customerSearch}
                    onSearchChange={(val) => {
                      setCustomerSearch(val);
                    }}
                    onSelect={(item) => {
                      if (!item) {
                        setCustomerId('');
                        setCompanyId('');
                        setCustomerSearch('');
                        setEditTaxNumber('');
                        setEditTaxOffice('');
                        setEditAddress('');
                        setCustomerDistrict?.('');
                        setCustomerCity?.('');
                        setCustomerCountry?.('');
                        setCustomerEmail('');
                        return;
                      }
                      if (item.type === 'customer') {
                        setCustomerId(String(item.id));
                        setCompanyId('');
                        setEditTaxNumber(item.tax_number || item.tc_id || '');
                        setEditTaxOffice(item.tax_office || '');
                        setEditAddress(item.address || '');
                        setCustomerDistrict?.(item.district || '');
                        setCustomerCity?.(item.city || '');
                        setCustomerCountry?.(item.country || '');
                        setCustomerEmail(item.email || '');
                      } else {
                        setCompanyId(String(item.id));
                        setCustomerId('');
                        setEditTaxNumber(item.tax_number || '');
                        setEditTaxOffice(item.tax_office || '');
                        setEditAddress(item.address || '');
                        setCustomerDistrict?.(item.district || '');
                        setCustomerCity?.(item.city || '');
                        setCustomerCountry?.(item.country || '');
                        setCustomerEmail(item.email || '');
                      }
                      setCustomerSearch(item.display);
                    }}
                    type="all-accounts"
                    lang={isTr ? 'tr' : 'en'}
                    placeholder={isTr ? 'Ünvan, Ad Soyad, VKN veya telefon yazın...' : 'Search title, full name, VKN or phone...'}
                    onQuickAdd={onQuickCariAdd}
                  />

                  {/* Highly visible selected Cari / Company display banner for operator clarity */}
                  {selectedCompany ? (
                    <div className="p-2.5 bg-indigo-50/90 border border-indigo-200 rounded-xl flex items-center justify-between gap-3 shadow-2xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="p-1.5 bg-indigo-600 text-white rounded-lg shrink-0">
                          <Building2 className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-medium uppercase text-indigo-700 tracking-wider">
                              {isTr ? 'Seçili Kurumsal Cari:' : 'Selected Company:'}
                            </span>
                            <span className="text-[9px] font-medium bg-indigo-200 text-indigo-800 px-1.5 py-0.2 rounded">VKN: {editTaxNumber || selectedCompany.tax_number || 'Belirtilmedi'}</span>
                          </div>
                          <div className="text-xs font-medium text-slate-900 truncate">
                            {selectedCompany.title || selectedCompany.company_title || customerSearch}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] font-medium text-indigo-600 bg-white px-2 py-1 rounded-lg border border-indigo-100 shrink-0">
                        {isTr ? 'Kurumsal' : 'Corporate'}
                      </span>
                    </div>
                  ) : selectedCustomer ? (
                    <div className="p-2.5 bg-emerald-50/90 border border-emerald-200 rounded-xl flex items-center justify-between gap-3 shadow-2xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="p-1.5 bg-emerald-600 text-white rounded-lg shrink-0">
                          <User className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-medium uppercase text-emerald-700 tracking-wider">
                              {isTr ? 'Seçili Bireysel Cari:' : 'Selected Individual:'}
                            </span>
                            <span className="text-[9px] font-medium bg-emerald-200 text-emerald-800 px-1.5 py-0.2 rounded">TC/VKN: {editTaxNumber || selectedCustomer.tc_id || selectedCustomer.tax_number || 'Belirtilmedi'}</span>
                          </div>
                          <div className="text-xs font-medium text-slate-900 truncate">
                            {(selectedCustomer.full_name && selectedCustomer.full_name.trim()) || [selectedCustomer.name, selectedCustomer.surname].filter(Boolean).join(' ') || selectedCustomer.customer_name || customerSearch}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] font-medium text-emerald-600 bg-white px-2 py-1 rounded-lg border border-emerald-100 shrink-0">
                        {isTr ? 'Bireysel' : 'Individual'}
                      </span>
                    </div>
                  ) : customerSearch.trim() ? (
                    <div className="p-2.5 bg-amber-50/90 border border-amber-200 rounded-xl flex items-center justify-between gap-3 shadow-2xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="p-1.5 bg-amber-600 text-white rounded-lg shrink-0">
                          <Building2 className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-[10px] font-medium uppercase text-amber-700 tracking-wider block">
                            {isTr ? 'Aranan / Manuel Cari Ünvanı:' : 'Searched / Manual Title:'}
                          </span>
                          <div className="text-xs font-medium text-slate-900 truncate">
                            {customerSearch}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] font-medium text-amber-700 bg-white px-2 py-1 rounded-lg border border-amber-100 shrink-0">
                        {isTr ? 'Serbest Cari' : 'Custom Title'}
                      </span>
                    </div>
                  ) : null}

                  {/* Compact Customer Tax & Contact Details Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 border-t border-slate-100">
                    <div className="space-y-1">
                      <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">{isTr ? 'Vergi / TC No' : 'Tax / ID No'}</label>
                      <div className="flex gap-1">
                        <input 
                          type="text"
                          className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 transition-all"
                          value={editTaxNumber}
                          onChange={(e) => setEditTaxNumber(e.target.value)}
                          placeholder={isTr ? "Vergi / TC" : "Tax/ID"}
                        />
                        <button
                          type="button"
                          onClick={handleCheckTaxpayer}
                          disabled={isCheckingTaxpayer || !editTaxNumber}
                          className="px-2 py-1 bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-[9px] font-medium uppercase hover:bg-indigo-600 hover:text-white transition-all disabled:opacity-40 shrink-0"
                          title={isTr ? "GİB Mükellef Kontrolü" : "Check GIB Taxpayer"}
                        >
                          {isCheckingTaxpayer ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : (isTr ? "GİB" : "GIB")}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">{isTr ? 'Vergi Dairesi' : 'Tax Office'}</label>
                      <input 
                        type="text"
                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 transition-all"
                        value={editTaxOffice}
                        onChange={(e) => setEditTaxOffice(e.target.value)}
                        placeholder={isTr ? "Vergi dairesi" : "Tax office"}
                      />
                    </div>

                    <div className="space-y-1 col-span-2 sm:col-span-1">
                      <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider flex items-center justify-between">
                        <span>{isTr ? 'E-Posta' : 'Email'}</span>
                        {(invoiceProfile === 'EARSIVFATURA' || eDocumentType === 'E-ARSIV' || eDocumentType === 'E-ARŞİV') && (
                          <span className="text-[9px] text-amber-600 font-medium">({isTr ? 'E-Arşivde Zorunlu' : 'Required'})</span>
                        )}
                      </label>
                      <input 
                        type="email"
                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 transition-all"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        placeholder={isTr ? "ornek@firma.com (E-Arşiv için zorunlu)" : "example@company.com"}
                      />
                    </div>

                    <div className="col-span-2 sm:col-span-3 space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">{isTr ? 'Fatura Adresi' : 'Billing Address'}</label>
                        {selectedCompany?.delivery_address && (
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() => setEditAddress(selectedCompany.address || "")}
                              className={`px-1.5 py-0.5 text-[9px] font-medium rounded transition-all ${
                                editAddress === selectedCompany.address
                                  ? "bg-indigo-600 text-white"
                                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                              }`}
                            >
                              {isTr ? "Fatura Adresi" : "Billing"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditAddress(selectedCompany.delivery_address || "")}
                              className={`px-1.5 py-0.5 text-[9px] font-medium rounded transition-all ${
                                editAddress === selectedCompany.delivery_address
                                  ? "bg-rose-600 text-white"
                                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                              }`}
                            >
                              {isTr ? "Sevk Adresi" : "Delivery"}
                            </button>
                          </div>
                        )}
                      </div>
                      <input 
                        type="text"
                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:bg-white focus:border-indigo-500 transition-all"
                        value={editAddress}
                        onChange={(e) => setEditAddress(e.target.value)}
                        placeholder={isTr ? "Cadde, Mahalle, Bina / Daire No..." : "Street, Neighborhood, Building..."}
                      />
                    </div>

                    <div className="col-span-2 sm:col-span-3 grid grid-cols-3 gap-2">
                      <div className="space-y-1">
                        <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">{isTr ? 'İlçe' : 'District'}</label>
                        <input
                          type="text"
                          className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:bg-white focus:border-indigo-500 transition-all"
                          value={customerDistrict}
                          onChange={(e) => setCustomerDistrict?.(e.target.value)}
                          placeholder={isTr ? "İlçe" : "District"}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">{isTr ? 'İl / Şehir' : 'City'}</label>
                        <input
                          type="text"
                          className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:bg-white focus:border-indigo-500 transition-all"
                          value={customerCity}
                          onChange={(e) => setCustomerCity?.(e.target.value)}
                          placeholder={isTr ? "İl / Şehir" : "City"}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">{isTr ? 'Ülke' : 'Country'}</label>
                        <input
                          type="text"
                          className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:bg-white focus:border-indigo-500 transition-all"
                          value={customerCountry}
                          onChange={(e) => setCustomerCountry?.(e.target.value)}
                          placeholder={isTr ? "Ülke" : "Country"}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Card: Invoice Details, Dates & Scenario Matrix */}
                <div className="lg:col-span-7 bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
                    <span className="text-[11px] font-medium text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-slate-700 inline-block"></span>
                      {isTr ? '2. Belge, Tarih ve Senaryo Ayarları' : '2. Document & Scenario Settings'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-medium text-slate-500">{isTr ? 'KDV:' : 'VAT:'}</span>
                      <button
                        type="button"
                        onClick={() => setIsTaxInclusive(!isTaxInclusive)}
                        className={`px-2 py-0.5 text-[10px] font-medium rounded border transition-all ${
                          isTaxInclusive 
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-300' 
                            : 'bg-amber-50 text-amber-700 border-amber-300'
                        }`}
                      >
                        {isTaxInclusive ? (isTr ? "KDV DAHİL" : "INCL.") : (isTr ? "KDV HARİÇ" : "EXCL.")}
                      </button>
                      <button
                        type="button"
                        onClick={() => { 
                          const nextReturn = !isReturn;
                          setIsReturn(nextReturn);
                          if (nextReturn) setGiInvoiceType('IADE');
                          else if (giInvoiceType === 'IADE') setGiInvoiceType('SATIS');
                        }}
                        className={`px-2 py-0.5 text-[10px] font-medium rounded border transition-all ${
                          isReturn 
                            ? 'bg-rose-600 text-white border-rose-600' 
                            : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        {isReturn ? (isTr ? "İADE FATURASI" : "RETURN") : (isTr ? "SATIŞ" : "SALE")}
                      </button>
                    </div>
                  </div>

                  {/* Primary 4-Field Top Row */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="space-y-1">
                      <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">{isTr ? 'Fatura No' : 'Invoice No'}</label>
                      <input 
                        type="text"
                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 transition-all"
                        value={invoiceNumber}
                        onChange={(e) => setInvoiceNumber(e.target.value)}
                        placeholder="SATIŞ-0001"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">{isTr ? 'İrsaliye No' : 'Waybill No'}</label>
                      <input 
                        type="text"
                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 transition-all"
                        value={waybillNumber}
                        onChange={(e) => setWaybillNumber(e.target.value)}
                        placeholder="İRS-0001"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">{isTr ? 'Tarih' : 'Date'}</label>
                      <input 
                        type="date"
                        className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 transition-all"
                        value={invoiceDate}
                        onChange={(e) => setInvoiceDate(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">{isTr ? 'Saat' : 'Time'}</label>
                      <input 
                        type="time"
                        step="1"
                        className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 transition-all"
                        value={invoiceTime}
                        onChange={(e) => setInvoiceTime(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Secondary 3-Field Row: Scenario, GIB Type, Status */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 border-t border-slate-100">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">
                          {isTr ? 'Fatura Senaryosu' : 'Scenario'}
                        </label>
                        {eDocumentType && (
                          <span className={`text-[8px] font-medium px-1 rounded ${
                            eDocumentType === 'E-FATURA' 
                              ? 'bg-indigo-100 text-indigo-700' 
                              : 'bg-amber-100 text-amber-700'
                          }`}>
                            {eDocumentType}
                          </span>
                        )}
                      </div>
                      <select 
                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 transition-all"
                        value={invoiceProfile || (eDocumentType === 'E-FATURA' ? 'TICARIFATURA' : 'EARSIVFATURA')}
                        onChange={(e: any) => {
                          const val = e.target.value;
                          setInvoiceProfile(val);
                          if (val === 'TICARIFATURA' || val === 'TEMELFATURA') {
                            setEDocumentType('E-FATURA');
                          } else if (val === 'EARSIVFATURA') {
                            setEDocumentType('E-ARŞİV');
                          }
                        }}
                      >
                        <option value="TICARIFATURA">{isTr ? "Ticari Fatura (E-Fatura)" : "Commercial (E-Invoice)"}</option>
                        <option value="TEMELFATURA">{isTr ? "Temel Fatura (E-Fatura)" : "Basic (E-Invoice)"}</option>
                        <option value="EARSIVFATURA">{isTr ? "E-Arşiv Fatura" : "E-Archive"}</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">{isTr ? 'GİB Tipi' : 'GİB Type'}</label>
                      <select 
                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 transition-all"
                        value={giInvoiceType}
                        onChange={(e: any) => setGiInvoiceType(e.target.value)}
                      >
                        <option value="SATIS">{isTr ? "Satış" : "Sales"}</option>
                        <option value="IADE">{isTr ? "İade" : "Return"}</option>
                        <option value="TEVKIFAT">{isTr ? "Tevkifat" : "Withholding"}</option>
                        <option value="ISTISNA">{isTr ? "İstisna" : "Exemption"}</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">{isTr ? 'Kayıt Durumu' : 'Status'}</label>
                      <select 
                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 transition-all"
                        value={status}
                        onChange={(e: any) => setStatus(e.target.value)}
                      >
                        <option value="draft">{isTr ? "Taslak (Kayıtlı)" : "Draft"}</option>
                        <option value="approved">{isTr ? "Onaylandı" : "Approved"}</option>
                        <option value="cancelled">{isTr ? "İptal Edildi" : "Cancelled"}</option>
                      </select>
                    </div>
                  </div>

                  {/* Return or Exception Special Fields */}
                  {giInvoiceType === 'IADE' && (
                    <div className="grid grid-cols-2 gap-2 p-2 bg-rose-50 border border-rose-200 rounded-lg">
                      <div className="space-y-1">
                        <label className="text-[10px] font-medium text-rose-700 uppercase tracking-wider">{isTr ? 'İade Edilen Fatura No' : 'Return Inv No'}</label>
                        <input 
                          type="text"
                          required
                          maxLength={16}
                          className="w-full px-2.5 py-1.5 bg-white border border-rose-300 rounded text-xs font-medium text-slate-800 focus:border-rose-500"
                          value={returnInvoiceNumber}
                          onChange={(e) => setReturnInvoiceNumber(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                          placeholder="ABC2026000001234"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-medium text-rose-700 uppercase tracking-wider">{isTr ? 'İade Edilen Fatura Tarihi' : 'Return Date'}</label>
                        <input 
                          type="date"
                          required
                          className="w-full px-2.5 py-1.5 bg-white border border-rose-300 rounded text-xs font-medium text-slate-800 focus:border-rose-500"
                          value={returnInvoiceDate}
                          onChange={(e) => setReturnInvoiceDate(e.target.value)}
                        />
                      </div>
                    </div>
                  )}

                  {giInvoiceType === 'ISTISNA' && (
                    <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg space-y-2">
                      <div className="space-y-1">
                        <label className="text-[10px] font-medium text-rose-700 uppercase tracking-wider">{isTr ? 'İstisna Muafiyet Kodu' : 'Exemption Code'}</label>
                        <select
                          className="w-full px-2.5 py-1.5 bg-white border border-rose-300 rounded text-xs font-medium text-slate-800 focus:border-rose-500"
                          value={exemptionReasonCode}
                          onChange={(e) => {
                            const code = e.target.value;
                            setExemptionReasonCode(code);
                            if (setExemptionReasonText && (!exemptionReasonText || exemptionReasonText.trim() === '')) {
                              const match = KDV_EXEMPTION_CODES.find(c => c.code === code);
                              if (match) setExemptionReasonText(match.label);
                            }
                          }}
                          required
                        >
                          <option value="">{isTr ? "Seçiniz..." : "Select..."}</option>
                          {KDV_EXEMPTION_CODES.map(c => (
                            <option key={c.code} value={c.code}>{c.code} - {c.label}</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] font-medium text-rose-700 uppercase tracking-wider">{isTr ? 'İstisna Muafiyet Açıklaması' : 'Exemption Reason'}</label>
                          <span className="text-[9px] text-rose-600 font-medium">{isTr ? 'GİB UBL Zorunlu' : 'GİB UBL Mandatory'}</span>
                        </div>
                        <input
                          type="text"
                          className="w-full px-2.5 py-1.5 bg-white border border-rose-300 rounded text-xs font-medium text-slate-800 focus:border-rose-500"
                          value={exemptionReasonText}
                          onChange={(e) => setExemptionReasonText && setExemptionReasonText(e.target.value)}
                          placeholder={isTr ? "Örn: 350 - Diğerleri (KDV Kanunu 17/4-g)" : "e.g. Exemption Reason Text"}
                        />
                      </div>
                    </div>
                  )}

                  {giInvoiceType === 'TEVKIFAT' && (
                    <div className="p-2 bg-amber-50 border border-amber-200 rounded-lg space-y-1">
                      <label className="text-[10px] font-medium text-amber-700 uppercase tracking-wider">{isTr ? 'Tevkifat Kodu' : 'Withholding Code'}</label>
                      <select
                        className="w-full px-2.5 py-1.5 bg-white border border-amber-300 rounded text-xs font-medium text-slate-800 focus:border-amber-500"
                        value={withholdingTaxCode}
                        onChange={(e) => setWithholdingTaxCode(e.target.value)}
                        required
                      >
                        <option value="">{isTr ? "Seçiniz..." : "Select..."}</option>
                        {WITHHOLDING_TAX_CODES.map(c => (
                          <option key={c.code} value={c.code}>{c.code} - {c.label}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>

                            {/* 3. PRODUCT ADDITION BAR - Compact & Minimalist */}
              <div className="bg-slate-900 border border-indigo-500/60 rounded-xl p-2.5 shadow-md text-white space-y-1.5">
                <div className="flex items-center justify-between pb-1 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className="p-1 bg-indigo-500 rounded text-white">
                      <Package className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-[11px] font-medium uppercase tracking-wider text-indigo-200">
                      {isTr ? '3. Ürün / Hizmet Kalemi Ekle' : '3. Add Product / Service Item'}
                    </span>
                  </div>
                  <div className="text-[10px] font-semibold text-slate-400">
                    {isTr ? 'Seçili Kalem:' : 'Items:'} <strong className="text-white">{items.length}</strong>
                  </div>
                </div>

                <div className="flex flex-wrap lg:flex-nowrap items-center gap-2">
                  {/* Search input with live dropdown */}
                  <div className="w-full lg:w-[420px] relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-indigo-400" />
                    <input 
                      type="text" 
                      placeholder={isTr ? "Ürün adı, barkod veya stok kodu yazarak arayın..." : "Search by product name, barcode or SKU..."}
                      className="w-full pl-9 pr-3 py-2 bg-white text-slate-900 placeholder:text-slate-400 rounded-lg text-xs font-medium border border-transparent focus:border-amber-400 focus:outline-none shadow-inner"
                      value={productSearch}
                      onChange={(e) => {
                        setProductSearch(e.target.value);
                        setShowProductDropdown(true);
                      }}
                      onFocus={() => setShowProductDropdown(true)}
                    />
                    
                    {showProductDropdown && productSearch && (
                      <div className="absolute z-[120] left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-2xl max-h-56 overflow-y-auto p-1.5 text-slate-800">
                        <div className="p-1 border-b border-slate-100 mb-1">
                          <button
                            type="button"
                            onClick={() => {
                              const trimmed = String(productSearch || "").trim();
                              const isBarcode = /^\d{8,14}$/.test(trimmed);
                              const rawDefaultTax = branding?.default_tax_rate ?? branding?.branding?.default_tax_rate;
                              const resolvedTax =
                                rawDefaultTax !== undefined && rawDefaultTax !== null && String(rawDefaultTax).trim() !== "" && !isNaN(Number(rawDefaultTax))
                                  ? String(Number(rawDefaultTax))
                                  : "20";
                              setQuickProductForm({
                                name: trimmed,
                                price: "",
                                barcode: isBarcode ? trimmed : "",
                                tax_rate: resolvedTax,
                                category: "",
                                sub_category: "",
                                currency: currency || branding?.default_currency || "TRY"
                              });
                              setShowQuickProductModal(true);
                              setShowProductDropdown(false);
                            }}
                            className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 bg-indigo-50 border border-indigo-200 rounded-lg text-xs font-medium text-indigo-700 hover:bg-indigo-100 transition-all"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            {isTr ? `Hızlı Ürün Tanımla: "${productSearch}"` : `Quick Add Product: "${productSearch}"`}
                          </button>
                        </div>
                        {filteredProducts.map((p: any) => (
                          <button
                            key={p.id}
                            type="button"
                            className="w-full text-left px-3 py-1.5 hover:bg-indigo-50 rounded-lg transition-colors flex items-center justify-between group"
                            onClick={() => handleAddProduct(p)}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="p-1 bg-slate-100 rounded group-hover:bg-indigo-100 transition-colors shrink-0">
                                <Package className="h-3 w-3 text-slate-600 group-hover:text-indigo-600" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-medium text-slate-800 truncate">{p.name}</div>
                                <div className="text-[9px] text-slate-400 font-mono truncate">
                                  {p.barcode || p.sku || '-'}
                                  {(p.author || p.sector_data?.author) ? ` • ${isTr ? 'Yazar' : 'Author'}: ${p.author || p.sector_data?.author}` : ''}
                                </div>
                              </div>
                            </div>
                            <div className="text-right shrink-0 ml-2">
                              <div className="text-xs font-medium text-indigo-600">
                                {Number(p.price).toLocaleString('tr-TR')} {p.currency || branding?.default_currency || 'TRY'}
                              </div>
                              <div className="text-[9px] font-semibold text-slate-400">{isTr ? 'Stok' : 'Stock'}: {p.stock ?? '-'}</div>
                            </div>
                          </button>
                        ))}
                        {filteredProducts.length === 0 && (
                          <div className="p-2.5 text-center text-xs text-slate-500">
                            {isTr ? "Eşleşen başka ürün bulunamadı." : "No matching products found."}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Inline Payment & Term controls */}
                  <div className="flex-1 flex flex-wrap items-center gap-1.5">
                    <select 
                      className="w-32 px-2 py-2 bg-slate-800 border border-slate-700 text-white rounded-lg text-xs font-medium focus:border-indigo-400 focus:outline-none"
                      value={paymentMethod}
                      onChange={(e: any) => setPaymentMethod(e.target.value)}
                    >
                      <option value="cash">{isTr ? 'Nakit' : 'Cash'}</option>
                      <option value="credit_card">{isTr ? 'Kredi Kartı' : 'Credit Card'}</option>
                      <option value="bank">{isTr ? 'Banka' : 'Bank Transfer'}</option>
                      <option value="check_promissory">{isTr ? 'Çek / Senet' : 'Check / Note'}</option>
                      <option value="term">{isTr ? 'Vadeli' : 'Term'}</option>
                    </select>

                    {(paymentMethod === 'cash' || paymentMethod === 'bank' || paymentMethod === 'credit_card') && (
                      <select
                        value={financialAccountId}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFinancialAccountId?.(val);
                          if (!val) {
                            setFinancialAccountName?.(paymentMethod === 'cash' ? `${currency} Nakit Kasa` : "");
                          } else {
                            const acc = financialAccounts.find((a: any) => String(a.id) === val);
                            if (acc) setFinancialAccountName?.(acc.account_name);
                          }
                        }}
                        className="max-w-[200px] px-2 py-2 bg-slate-800 border border-slate-700 text-white rounded-lg text-xs font-medium focus:border-indigo-400 focus:outline-none"
                        title={isTr ? "Kasa / Banka Hesabı Seçimi" : "Vault / Account"}
                      >
                        {paymentMethod === 'cash' ? (
                          <option value="">{currency} Nakit Kasa</option>
                        ) : (
                          <option value="">{isTr ? '— Hesap Seçin —' : '— Select Account —'}</option>
                        )}
                        {financialAccounts
                          .filter((a: any) =>
                            paymentMethod === 'cash'
                              ? a.account_type === 'cash'
                              : paymentMethod === 'bank'
                                ? a.account_type === 'bank'
                                : a.account_type === 'credit_card'
                          )
                          .map((acc: any) => (
                            <option key={acc.id} value={acc.id}>
                              {acc.account_name} ({acc.currency})
                            </option>
                          ))}
                      </select>
                    )}

                    {paymentMethod === 'check_promissory' && (
                      <div className="flex flex-wrap items-center gap-1 bg-indigo-950/80 border border-indigo-800/80 px-2 py-1 rounded-lg">
                        <select
                          value={checkInstrumentType}
                          onChange={(e) => setCheckInstrumentType?.(e.target.value as 'check' | 'promissory_note')}
                          className="px-1.5 py-0.5 bg-slate-900 border border-indigo-700 text-white rounded text-[11px] font-medium focus:outline-none"
                        >
                          <option value="check">{isTr ? 'Alınan Çek' : 'Check'}</option>
                          <option value="promissory_note">{isTr ? 'Alacak Senedi' : 'Note'}</option>
                        </select>
                        <input
                          type="text"
                          value={checkNoteNo}
                          onChange={(e) => setCheckNoteNo?.(e.target.value)}
                          placeholder={isTr ? 'Evrak No' : 'Doc No'}
                          className="w-24 px-1.5 py-0.5 bg-slate-900 border border-indigo-700 text-white rounded text-[11px] font-medium focus:outline-none"
                        />
                        <input
                          type="date"
                          value={checkDueDate}
                          onChange={(e) => setCheckDueDate?.(e.target.value)}
                          className="w-28 px-1.5 py-0.5 bg-slate-900 border border-indigo-700 text-white rounded text-[11px] font-medium focus:outline-none"
                          title={isTr ? 'Vade Tarihi' : 'Due Date'}
                        />
                        <input
                          type="text"
                          value={checkBankName}
                          onChange={(e) => setCheckBankName?.(e.target.value)}
                          placeholder={isTr ? 'Banka' : 'Bank'}
                          className="w-24 px-1.5 py-0.5 bg-slate-900 border border-indigo-700 text-white rounded text-[11px] font-medium focus:outline-none"
                        />
                      </div>
                    )}

                    {paymentMethod === 'term' && (
                      <div className="flex items-center gap-1.5 bg-indigo-950/80 border border-indigo-800/80 px-2 py-1 rounded-lg">
                        <div className="flex items-center gap-1" title={isTr ? "Vadesi (Gün)" : "Due Term (Days)"}>
                          <span className="text-[9px] font-medium text-indigo-300 uppercase">{isTr ? 'Vadesi (Gün)' : 'Term'}</span>
                          <input
                            type="number"
                            min="0"
                            max="365"
                            value={dueDays ?? 0}
                            onChange={(e) => {
                              const val = e.target.value;
                              const days = val === "" ? 0 : (parseInt(val, 10) || 0);
                              let newDueDate = "";
                              let newRate = days > 0 ? (lateInterestRate ?? 0) : 0;
                              if (days > 0 && invoiceDate) {
                                try {
                                  const base = new Date(invoiceDate);
                                  base.setDate(base.getDate() + days);
                                  newDueDate = base.toISOString().split('T')[0];
                                } catch {}
                              }
                              if (setDueDate) setDueDate(newDueDate);
                              if (onUpdateTerms) onUpdateTerms(days, newRate, newDueDate);
                            }}
                            className="w-14 px-1 py-0.5 bg-slate-900 border border-indigo-700 text-white rounded text-xs font-medium text-center focus:outline-none"
                            placeholder="30"
                          />
                        </div>

                        <div className="flex items-center gap-1" title={isTr ? "Vadesi" : "Due Date"}>
                          <span className="text-[9px] font-medium text-indigo-300 uppercase">{isTr ? 'Vadesi' : 'Date'}</span>
                          <input
                            type="date"
                            value={dueDate || ''}
                            onChange={(e) => {
                              const newDate = e.target.value;
                              if (setDueDate) setDueDate(newDate);
                              if (!newDate) {
                                if (onUpdateTerms) onUpdateTerms(0, 0, "");
                                return;
                              }
                              if (newDate && invoiceDate) {
                                try {
                                  const d1 = new Date(invoiceDate);
                                  const d2 = new Date(newDate);
                                  const diffTime = d2.getTime() - d1.getTime();
                                  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
                                  if (diffDays >= 0 && onUpdateTerms) {
                                    onUpdateTerms(diffDays, lateInterestRate ?? 0, newDate);
                                  } else if (onUpdateTerms) {
                                    onUpdateTerms(0, 0, "");
                                  }
                                } catch {
                                  if (onUpdateTerms) onUpdateTerms(0, 0, "");
                                }
                              }
                            }}
                            className="w-26 px-1 py-0.5 bg-slate-900 border border-indigo-700 text-white rounded text-xs font-medium text-center focus:outline-none"
                          />
                        </div>

                        <div className="flex items-center gap-1" title={isTr ? "Aylık Vade Farkı (%)" : "Monthly Late Fee (%)"}>
                          <span className="text-[9px] font-medium text-indigo-300 uppercase">%</span>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            max="100"
                            value={lateInterestRate ?? 0}
                            onChange={(e) => {
                              const rate = parseFloat(e.target.value) || 0;
                              if (onUpdateTerms) onUpdateTerms(dueDays ?? 0, rate, dueDate);
                            }}
                            className="w-12 px-1 py-0.5 bg-slate-900 border border-indigo-700 text-amber-300 rounded text-xs font-medium text-center focus:outline-none"
                            placeholder="0"
                          />
                        </div>
                      </div>
                    )}

                    <div className="flex items-center gap-1.5 ml-auto flex-wrap">
                      <select 
                        className="px-2 py-2 bg-slate-800 border border-slate-700 text-white rounded-lg text-xs font-medium focus:border-indigo-400 focus:outline-none"
                        value={currency}
                        onChange={(e) => {
                          const newCurrency = e.target.value;
                          setCurrency(newCurrency);
                          const autoRate = getSuggestedTcmbRate(newCurrency);
                          setExchangeRate(autoRate ? String(autoRate) : "");
                        }}
                      >
                        <option value="TRY">TRY (₺)</option>
                        <option value="USD">USD ($)</option>
                        <option value="EUR">EUR (€)</option>
                        <option value="GBP">GBP (£)</option>
                      </select>

                      {isForeignCurrency && (
                        <div className="flex items-center gap-1 bg-slate-800 border border-slate-700 rounded-lg px-2 py-1">
                          <span className="text-[10px] font-medium text-slate-300 whitespace-nowrap">
                            1 {activeCurrency} =
                          </span>
                          <input
                            type="text"
                            inputMode="decimal"
                            placeholder={suggestedRate ? String(suggestedRate) : (isTr ? "Kur" : "Rate")}
                            value={exchangeRate}
                            onChange={(e) => setExchangeRate(e.target.value.replace(',', '.'))}
                            className="w-16 px-1 py-1 bg-slate-900 border border-slate-700 text-amber-300 rounded text-xs font-mono font-medium text-center focus:border-indigo-400 focus:outline-none"
                            title={isTr ? `1 ${activeCurrency} karşılığı ${defaultCurrency} kuru` : `Rate to ${defaultCurrency}`}
                          />
                          <span className="text-[10px] font-semibold text-slate-300">{defaultCurrency}</span>
                          {suggestedRate && Number(String(exchangeRate || '').replace(',', '.')) !== suggestedRate && (
                            <button
                              type="button"
                              onClick={() => setExchangeRate(String(suggestedRate))}
                              className="ml-0.5 px-1.5 py-0.5 bg-indigo-500/25 hover:bg-indigo-500/40 text-indigo-200 border border-indigo-400/30 rounded text-[9px] font-semibold whitespace-nowrap transition-colors cursor-pointer"
                              title={isTr ? "TCMB Döviz Alış kurunu uygula" : "Apply TCMB ForexBuying rate"}
                            >
                              TCMB: {suggestedRate.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* 4. ITEMS TABLE - Compact Grid */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                <div className="overflow-x-auto max-h-48 overflow-y-auto">
                  <table className="w-full text-left border-collapse min-w-[650px]">
                    <thead className="sticky top-0 z-10">
                      <tr className="bg-slate-100 text-slate-600 text-[10px] font-medium uppercase tracking-wider border-b border-slate-200">
                        <th className="py-2 px-3">{isTr ? 'Ürün / Hizmet Açıklaması' : 'Product / Description'}</th>
                        <th className="py-2 px-2 text-center w-20">{isTr ? 'Miktar' : 'Qty'}</th>
                        <th className="py-2 px-2 text-right w-28">{isTr ? 'Birim Fiyat' : 'Unit Price'}</th>
                        <th className="py-2 px-2 text-center w-16">{isTr ? 'KDV %' : 'VAT %'}</th>
                        <th className="py-2 px-3 text-right w-32">{isTr ? 'Tutar' : 'Total'}</th>
                        <th className="py-2 px-2 text-center w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
                      {items.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-6 text-center text-slate-400 text-xs font-semibold">
                            {isTr ? "Henüz ürün eklenmedi. Yukarıdaki arama çubuğundan ürün ekleyebilirsiniz." : "No items added yet. Search products above."}
                          </td>
                        </tr>
                      ) : (
                        items.map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-1.5 px-3">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.preventDefault();
                                  if (onEditProduct) onEditProduct(item);
                                }}
                                title={item.product_name || item.name || '-'}
                                className={`text-left font-medium text-slate-800 hover:text-indigo-600 transition-colors line-clamp-1 break-words leading-tight max-w-[240px] sm:max-w-[320px] ${onEditProduct ? 'cursor-pointer underline decoration-indigo-200 decoration-dashed underline-offset-4' : ''}`}
                              >
                                {item.product_name || item.name || '-'}
                              </button>
                              <div className="text-[9px] text-slate-400 font-mono">{item.barcode || item.sku || ''}</div>
                            </td>
                            <td className="py-1.5 px-2">
                              <input 
                                type="text"
                                inputMode="numeric"
                                className="w-full px-1.5 py-0.5 bg-slate-50 border border-slate-200 rounded text-center font-medium text-slate-800 focus:bg-white focus:border-indigo-500 font-mono tabular-nums text-xs"
                                value={item.quantity}
                                onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                              />
                            </td>
                            <td className="py-1.5 px-2">
                              <div className="relative">
                                <input 
                                  type="text"
                                  className="w-full pl-1.5 pr-5 py-0.5 bg-slate-50 border border-slate-200 rounded text-right font-medium text-slate-800 focus:bg-white focus:border-indigo-500 font-mono tabular-nums text-xs"
                                  value={item.unit_price}
                                  onChange={(e) => updateItem(idx, 'unit_price', e.target.value)}
                                />
                                <span className="absolute right-1 top-1/2 -translate-y-1/2 text-[8px] font-medium text-slate-400 font-sans">{currency}</span>
                              </div>
                            </td>
                            <td className="py-1.5 px-2">
                              <input 
                                type="text"
                                className="w-full px-1 py-0.5 bg-slate-50 border border-slate-200 rounded text-center font-medium text-slate-800 focus:bg-white focus:border-indigo-500 font-mono tabular-nums text-xs"
                                value={Math.floor(Number(item.tax_rate) || 0)}
                                onChange={(e) => updateItem(idx, 'tax_rate', e.target.value)}
                              />
                            </td>
                            <td className="py-1.5 px-3 text-right font-mono tabular-nums font-medium text-slate-900">
                              {(() => {
                                const qtyNum = Number(String(item.quantity).replace(',', '.')) || 0;
                                const priceNum = Number(String(item.unit_price).replace(',', '.')) || 0;
                                const rateNum = Number(item.tax_rate) || 0;
                                const lineGross = isTaxInclusive ? qtyNum * priceNum : qtyNum * priceNum * (1 + rateNum / 100);
                                return (
                                  <>
                                    <div>
                                      {lineGross.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{' '}
                                      <span className="text-[9px] text-slate-400 font-sans font-normal">{currency}</span>
                                    </div>
                                    {showEquivalentBox && effectiveEqRate > 0 && (
                                      <div className="text-[9px] text-slate-500 font-normal leading-tight">
                                        ({(lineGross * effectiveEqRate).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {equivalentSymbol})
                                      </div>
                                    )}
                                  </>
                                );
                              })()}
                            </td>
                            <td className="py-1.5 px-2 text-center">
                              <button 
                                type="button"
                                onClick={() => removeItem(idx)}
                                className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-all"
                                title={isTr ? "Kalemi Sil" : "Delete Item"}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

               {/* 5. FINANCIAL SUMMARY, FOREIGN CURRENCY EQUIVALENT & NOTES */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-1">
                {/* Financial Summary */}
                <div className={`${showEquivalentBox ? 'lg:col-span-4' : 'lg:col-span-5'} bg-slate-900 rounded-xl p-3 text-white shadow-md border border-slate-800 flex flex-col justify-between space-y-2`}>
                  <div className="grid grid-cols-2 gap-2 text-xs opacity-80 pb-1.5 border-b border-slate-800">
                    <div className="flex justify-between gap-1">
                      <span className="font-semibold text-slate-400">{isTr ? 'Ara Toplam:' : 'Subtotal:'}</span>
                      <span className="font-mono font-medium">{totals.subtotal.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {currency}</span>
                    </div>
                    <div className="flex justify-between gap-1">
                      <span className="font-semibold text-slate-400">{isTr ? 'KDV:' : 'VAT:'}</span>
                      <span className="font-mono font-medium">{totals.taxTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {currency}</span>
                    </div>
                  </div>

                  <div className="flex items-baseline justify-between pt-0.5 gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] font-medium uppercase tracking-wider text-indigo-300 block">{isTr ? 'GENEL TOPLAM' : 'GRAND TOTAL'}</span>
                      <span className="text-[9px] text-slate-400 italic line-clamp-1">
                        {isTr ? 'Yalnız: ' : 'Only: '} {numberToTurkishWords(totals.grandTotal, currency)}
                      </span>
                    </div>
                    <div className="text-right flex items-baseline gap-1 shrink-0">
                      <span className="text-xl sm:text-2xl font-medium font-mono tracking-tight text-white">
                        {totals.grandTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                      <span className="text-[10px] font-medium text-indigo-400 font-sans">{currency}</span>
                    </div>
                  </div>
                </div>

                {/* Live Default / Paid Currency Equivalent Box (mirrors HTML E-Invoice "Döviz Karşılıkları" table) */}
                {showEquivalentBox && (
                  <div className="lg:col-span-4 rounded-xl border border-slate-900 overflow-hidden bg-white shadow-sm flex flex-col justify-between">
                    <div className="bg-slate-900 text-white px-3 py-1.5 flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wider">
                        {isTr ? `DÖVİZ KARŞILIKLARI (${equivalentCurrency})` : `EQUIVALENT (${equivalentCurrency})`}
                      </span>
                      {hasValidEqRate ? (
                        <span className="text-[10px] font-bold bg-emerald-400 text-slate-950 px-1.5 py-0.5 rounded font-mono whitespace-nowrap">
                          1 {activeCurrency} = {effectiveEqRate.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })} {equivalentCurrency}
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold bg-amber-400 text-slate-950 px-1.5 py-0.5 rounded whitespace-nowrap">
                          {isTr ? 'Kur Giriniz' : 'Enter Rate'}
                        </span>
                      )}
                    </div>

                    <div className="divide-y divide-slate-200 text-[11px] flex-1">
                      <div className="px-3 py-1.5 flex items-center justify-between">
                        <span className="text-slate-600 font-medium">
                          {isTr ? `Mal Hizmet Toplam Tutarı (${equivalentUnitLabel})` : `Subtotal (${equivalentUnitLabel})`}
                        </span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900">
                          {convertedSubtotalNum.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {equivalentUnitLabel}
                        </span>
                      </div>
                      <div className="px-3 py-1.5 flex items-center justify-between">
                        <span className="text-slate-600 font-medium">
                          {isTr ? `Hesaplanan KDV (${equivalentUnitLabel})` : `Calculated VAT (${equivalentUnitLabel})`}
                        </span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900">
                          {convertedTaxNum.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {equivalentUnitLabel}
                        </span>
                      </div>
                      <div className="px-3 py-1.5 bg-slate-50 flex items-center justify-between">
                        <span className="text-slate-900 font-semibold">
                          {isTr ? `Vergiler Dahil Toplam Tutar (${equivalentUnitLabel})` : `Grand Total (${equivalentUnitLabel})`}
                        </span>
                        <span className="font-mono tabular-nums font-bold text-indigo-700 text-xs">
                          {convertedGrandTotalNum.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {equivalentUnitLabel}
                        </span>
                      </div>
                    </div>

                    {hasValidEqRate && convertedGrandTotalNum > 0 && (
                      <div className="px-3 py-1 bg-slate-50 border-t border-slate-200 text-[9px] text-slate-500 italic truncate">
                        {isTr ? 'Yalnız: ' : 'Only: '}
                        {numberToTurkishWords(Number(convertedGrandTotalNum.toFixed(2)), equivalentCurrency)}
                      </div>
                    )}
                  </div>
                )}

                {/* Notes Section */}
                <div className={`${showEquivalentBox ? 'lg:col-span-4' : 'lg:col-span-7'} bg-white p-3 rounded-xl border border-slate-200 shadow-2xs space-y-1 flex flex-col`}>
                  <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">{isTr ? 'Fatura Açıklaması / Notlar' : 'Invoice Notes'}</label>
                  <textarea 
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:bg-white focus:border-indigo-500 transition-all min-h-[65px] max-h-[110px] resize-y"
                    placeholder={isTr ? "Fatura üzerinde yer alacak ek not veya banka IBAN bilgileri..." : "Additional notes or bank info..."}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Compact Bottom Action Bar */}
            <div className="px-3 py-2 sm:px-5 sm:py-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:pb-3 border-t border-slate-200 bg-white flex justify-between items-center gap-2 shrink-0">
              <div className="min-w-0">
                <div className="sm:hidden">
                  <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider block leading-none">
                    {isTr ? 'TOPLAM' : 'TOTAL'} ({items.length})
                  </span>
                  <span className="text-sm font-mono font-semibold text-slate-900 truncate block">
                    {totals.grandTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {currency}
                  </span>
                </div>
                <div className="text-xs text-slate-500 hidden sm:block">
                  {items.length > 0 ? (
                    <span>{items.length} {isTr ? 'kalem ürün hazırlandı.' : 'items prepared.'}</span>
                  ) : (
                    <span>{isTr ? 'Faturayı kaydetmek için ürün ekleyin.' : 'Add items to save.'}</span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 sm:gap-2.5 ml-auto shrink-0">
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
                  className="px-3.5 py-2 sm:px-6 sm:py-2 bg-indigo-600 text-white rounded-xl font-semibold text-xs hover:bg-indigo-700 transition-all shadow-sm flex items-center gap-1.5 sm:gap-2 disabled:opacity-50 uppercase tracking-wider cursor-pointer"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  )}
                  <span className="sm:hidden">{isTr ? "Kaydet" : "Save"}</span>
                  <span className="hidden sm:inline">{isTr ? "Faturayı Kaydet" : "Save Invoice"}</span>
                </button>
              </div>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
};

