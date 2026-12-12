import React from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  PlusCircle,
  X,
  TrendingUp,
  TrendingDown,
  ChevronDown,
  Tag,
  Settings2,
  Building2
} from "lucide-react";
import { PortfolioTransaction } from "../../../hooks/usePortfolioFinances";
import {
  ExpenseCenterItem,
  FinancialAccount,
  PortfolioAnalysisResult,
  TransactionFormState,
  getCurrencySymbol
} from "./typesAndHelpers";

export interface TransactionFormModalProps {
  isTr: boolean;
  isHorecaSector: boolean;
  isCorporateSector: boolean;
  isShopLPSector: boolean;
  isPortfolioSector: boolean;
  activeAutomotive: boolean;
  activeRealEstate: boolean;
  storeDefaultCurrency: string;
  showAddModal: boolean;
  setShowAddModal: React.Dispatch<React.SetStateAction<boolean>>;
  editingTx: PortfolioTransaction | null;
  setEditingTx: React.Dispatch<React.SetStateAction<PortfolioTransaction | null>>;
  formData: TransactionFormState;
  setFormData: React.Dispatch<React.SetStateAction<TransactionFormState>>;
  handleSubmit: (e: React.FormEvent) => void;
  categories: { income: Array<{ id: string; label: string }>; expense: Array<{ id: string; label: string }> };
  paymentMethods: Array<{ id: string; label: string }>;
  openDropdown: string | null;
  setOpenDropdown: React.Dispatch<React.SetStateAction<string | null>>;
  expenseCenters: ExpenseCenterItem[];
  addingExpenseCenterInModal: boolean;
  setAddingExpenseCenterInModal: React.Dispatch<React.SetStateAction<boolean>>;
  editingExpenseCenterInModal: boolean;
  setEditingExpenseCenterInModal: React.Dispatch<React.SetStateAction<boolean>>;
  modalCenterName: string;
  setModalCenterName: React.Dispatch<React.SetStateAction<string>>;
  modalCenterKeywords: string;
  setModalCenterKeywords: React.Dispatch<React.SetStateAction<string>>;
  modalCenterLinkedCat: string;
  setModalCenterLinkedCat: React.Dispatch<React.SetStateAction<string>>;
  savingModalCenter: boolean;
  handleSaveModalExpenseCenter: () => void;
  hrEmployees: Array<{ id: number; full_name: string; role_title?: string; salary_currency?: string }>;
  accounts: FinancialAccount[];
  setShowAccountsModal: React.Dispatch<React.SetStateAction<boolean>>;
  filteredPortfolioItems: any[];
  properties: any[];
  portfolioAnalysis: PortfolioAnalysisResult;
  convertPortfolioCurrency: (amount: number, fromCurr: string, toCurr: string) => number;
}

export function TransactionFormModal(props: TransactionFormModalProps) {
  const {
    isTr,
    isHorecaSector,
    isCorporateSector,
    isShopLPSector,
    isPortfolioSector,
    activeAutomotive,
    activeRealEstate,
    storeDefaultCurrency,
    showAddModal,
    setShowAddModal,
    editingTx,
    setEditingTx,
    formData,
    setFormData,
    handleSubmit,
    categories,
    paymentMethods,
    openDropdown,
    setOpenDropdown,
    expenseCenters,
    addingExpenseCenterInModal,
    setAddingExpenseCenterInModal,
    editingExpenseCenterInModal,
    setEditingExpenseCenterInModal,
    modalCenterName,
    setModalCenterName,
    modalCenterKeywords,
    setModalCenterKeywords,
    modalCenterLinkedCat,
    setModalCenterLinkedCat,
    savingModalCenter,
    handleSaveModalExpenseCenter,
    hrEmployees,
    accounts,
    setShowAccountsModal,
    filteredPortfolioItems,
    properties,
    portfolioAnalysis,
    convertPortfolioCurrency
  } = props;

  return (
    <AnimatePresence>
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            className="bg-white rounded-xl w-full max-w-lg p-4 shadow-xl border border-slate-200 max-h-[92vh] overflow-y-auto space-y-3 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                <PlusCircle className="w-4 h-4 text-indigo-600" />
                {editingTx
                  ? (isTr ? "Finansal Kaydı Düzenle" : "Edit Record")
                  : (isTr ? "Yeni Gelir / Gider Kaydı" : "New Financial Record")}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowAddModal(false);
                  setEditingTx(null);
                }}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {/* Type Selection */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const defaultCat = categories.income[0]?.id || "other";
                    setFormData(prev => ({ ...prev, type: "income", category: defaultCat }));
                  }}
                  className={`py-2 px-3 rounded-lg font-medium text-xs flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                    formData.type === "income"
                      ? "bg-emerald-600 text-white border-emerald-600 shadow-2xs font-semibold"
                      : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>{isTr ? "GELİR GİRİŞİ (+)" : "INCOME (+)"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const defaultCat = categories.expense[0]?.id || "other";
                    setFormData(prev => ({ ...prev, type: "expense", category: defaultCat }));
                  }}
                  className={`py-2 px-3 rounded-lg font-medium text-xs flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                    formData.type === "expense"
                      ? "bg-rose-600 text-white border-rose-600 shadow-2xs font-semibold"
                      : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <TrendingDown className="w-3.5 h-3.5" />
                  <span>{isTr ? "GİDER ÇIKIŞI (-)" : "EXPENSE (-)"}</span>
                </button>
              </div>

              {/* Title & Date */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="sm:col-span-8">
                  <label className="text-[10px] font-medium text-slate-500 uppercase block mb-0.5">
                    {isTr ? "İşlem Başlığı *" : "Title *"}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={
                      formData.type === "income"
                        ? (isHorecaSector ? (isTr ? "Örn: Günlük Adisyon / Kasa Satışı" : "Daily POS Sales")
                          : isCorporateSector ? (isTr ? "Örn: Proje / Hizmet Tahsilatı" : "Service Revenue")
                          : activeAutomotive ? (isTr ? "Örn: Araç Satış Bedeli" : "Vehicle Sale")
                          : activeRealEstate ? (isTr ? "Örn: Satış Komisyonu" : "Commission")
                          : (isTr ? "Örn: Günlük Mağaza Satış Tahsilatı" : "Daily Store Sales"))
                        : (isHorecaSector ? (isTr ? "Örn: Mutfak & İçecek Alımı / Kira" : "Kitchen Supplies / Rent")
                          : isCorporateSector ? (isTr ? "Örn: Ofis Kirası / Tedarikçi Ödemesi" : "Office Rent / Vendor")
                          : activeAutomotive ? (isTr ? "Örn: Araç Bakım / Ekspertiz" : "Vehicle Maintenance")
                          : activeRealEstate ? (isTr ? "Örn: Ofis Kirası / İlan Bedeli" : "Listing Fee")
                          : (isTr ? "Örn: Tedarikçi Ödemesi / Kargo" : "Supplier Payment / Shipping"))
                    }
                    value={formData.title}
                    onChange={(e) => setFormData(p => ({ ...p, title: e.target.value }))}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-medium text-xs text-slate-800 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-4">
                  <label className="text-[10px] font-medium text-slate-500 uppercase block mb-0.5">
                    {isTr ? "Tarih *" : "Date *"}
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData(p => ({ ...p, date: e.target.value }))}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-medium text-xs text-slate-800 focus:outline-none"
                  />
                </div>
              </div>

              {/* Amount + Currency + Payment Method */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="sm:col-span-5">
                  <label className="text-[10px] font-medium text-slate-500 uppercase block mb-0.5">
                    {isTr ? "Tutar *" : "Amount *"}
                  </label>
                  <div className="flex items-center">
                    <input
                      type="number"
                      step="any"
                      required
                      placeholder="0.00"
                      value={formData.amount}
                      onChange={(e) => setFormData(p => ({ ...p, amount: e.target.value }))}
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-l-lg font-semibold text-xs text-slate-900 focus:outline-none"
                    />
                    <select
                      value={formData.currency}
                      onChange={(e) => {
                        const newCur = e.target.value;
                        setFormData(p => ({
                          ...p,
                          currency: newCur,
                          account_name: p.payment_method === "cash" && !p.account_id
                            ? `${newCur} Nakit Kasa`
                            : p.account_name
                        }));
                      }}
                      className="w-20 shrink-0 px-2 py-1.5 bg-slate-900 text-white border border-slate-900 rounded-r-lg font-medium text-xs focus:outline-none cursor-pointer"
                    >
                      <option value="GBP">GBP (£)</option>
                      <option value="EUR">EUR (€)</option>
                      <option value="USD">USD ($)</option>
                      <option value="TRY">TRY (₺)</option>
                    </select>
                  </div>
                </div>

                <div className="sm:col-span-4 relative" data-dropdown-root>
                  <label className="text-[10px] font-medium text-slate-500 uppercase block mb-0.5">
                    {isTr ? "Kategori" : "Category"}
                  </label>
                  <button
                    type="button"
                    onClick={() => setOpenDropdown(prev => prev === "modal_category" ? null : "modal_category")}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-medium text-xs text-slate-800 flex items-center justify-between gap-1 cursor-pointer"
                  >
                    <span className="truncate text-[11px]">
                      {categories[formData.type].find(c => c.id === formData.category)?.label || formData.category}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </button>
                  {openDropdown === "modal_category" && (
                    <div className="absolute left-0 right-0 top-full mt-1 z-50 bg-white border border-slate-200 rounded-xl shadow-xl p-1 max-h-56 overflow-y-auto">
                      {categories[formData.type].map(cat => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            setFormData(p => ({ ...p, category: cat.id }));
                            setOpenDropdown(null);
                          }}
                          className={`w-full text-left px-2 py-1.5 rounded-lg text-[10.5px] sm:text-[11px] leading-tight font-medium whitespace-nowrap truncate transition-colors cursor-pointer ${
                            formData.category === cat.id
                              ? "bg-indigo-600 text-white font-semibold"
                              : "text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="sm:col-span-3">
                  <label className="text-[10px] font-medium text-slate-500 uppercase block mb-0.5">
                    {isTr ? "Ödeme Tipi" : "Method"}
                  </label>
                  <select
                    value={formData.payment_method}
                    onChange={(e) => {
                      const m = e.target.value;
                      setFormData(p => ({
                        ...p,
                        payment_method: m,
                        account_id: "",
                        account_name: m === "cash" ? `${p.currency} Nakit Kasa` : ""
                      }));
                    }}
                    className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-medium text-xs text-slate-800 focus:outline-none cursor-pointer"
                  >
                    {paymentMethods.map(pm => (
                      <option key={pm.id} value={pm.id}>{pm.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Shared Expense Center Selection & Rule Definition (Only Expense) */}
              {formData.type === "expense" && (
                <div className="bg-amber-50/60 border border-amber-200 rounded-lg p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[10px] font-semibold text-amber-900 uppercase tracking-wider flex items-center gap-1">
                      <Tag className="w-3 h-3 text-amber-700" />
                      {isTr ? "Gider Yeri (Alış Faturalarıyla Ortak)" : "Expense Center"}
                    </label>
                    <div className="flex items-center gap-2">
                      {formData.expense_center && expenseCenters.some((c) => c.key === formData.expense_center) && (
                        <button
                          type="button"
                          onClick={() => {
                            const cur = expenseCenters.find((c) => c.key === formData.expense_center);
                            if (!cur) return;
                            setModalCenterName(cur.name || "");
                            setModalCenterKeywords(cur.keywords || "");
                            setModalCenterLinkedCat(cur.linked_category || "");
                            setAddingExpenseCenterInModal(false);
                            setEditingExpenseCenterInModal((v) => !v);
                          }}
                          className="text-[10px] font-semibold text-slate-700 hover:text-indigo-700 inline-flex items-center gap-0.5 cursor-pointer"
                        >
                          <Settings2 className="w-3 h-3" />
                          {isTr ? "Düzenle" : "Edit"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingExpenseCenterInModal(false);
                          setModalCenterName("");
                          setModalCenterKeywords("");
                          setModalCenterLinkedCat(formData.category || "");
                          setAddingExpenseCenterInModal((v) => !v);
                        }}
                        className="text-[10px] font-semibold text-indigo-700 hover:text-indigo-900 cursor-pointer"
                      >
                        + {isTr ? "Yeni Gider Yeri" : "Add Center"}
                      </button>
                    </div>
                  </div>

                  <select
                    value={formData.expense_center}
                    onChange={(e) => {
                      const key = e.target.value;
                      const found = expenseCenters.find((c) => c.key === key);
                      setFormData((p) => {
                        const linkedOk = found?.linked_category && categories.expense.some((c) => c.id === found.linked_category);
                        return {
                          ...p,
                          expense_center: key,
                          category: linkedOk ? (found!.linked_category as string) : p.category
                        };
                      });
                    }}
                    className="w-full px-2.5 py-1.5 bg-white border border-amber-200 rounded-lg font-medium text-xs text-slate-800 focus:outline-none cursor-pointer"
                  >
                    <option value="">{isTr ? "— Gider Yeri Seçin (Otomatik Eşleştirme İçin Boş Bırakabilirsiniz) —" : "— Select Expense Center —"}</option>
                    {formData.expense_center && !expenseCenters.some((c) => c.key === formData.expense_center) && (
                      <option value={formData.expense_center}>{formData.expense_center}</option>
                    )}
                    {expenseCenters.map((ec) => (
                      <option key={ec.key} value={ec.key}>
                        {ec.name}{ec.keywords ? ` (${ec.keywords})` : ""}
                      </option>
                    ))}
                  </select>

                  {(addingExpenseCenterInModal || editingExpenseCenterInModal) && (
                    <div className="p-2 bg-white border border-indigo-200 rounded-lg space-y-1.5">
                      <div className="text-[10px] font-bold uppercase text-indigo-700">
                        {editingExpenseCenterInModal ? (isTr ? "Gider Yeri Kuralını Güncelle" : "Update Expense Center Rule") : (isTr ? "Yeni Gider Yeri Tanımla" : "Define Expense Center")}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        <input
                          type="text"
                          value={modalCenterName}
                          onChange={(e) => setModalCenterName(e.target.value)}
                          placeholder={isTr ? "Gider yeri adı (Örn: Araç Muayene)" : "Center name..."}
                          className="px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 outline-none focus:border-indigo-500"
                        />
                        <select
                          value={modalCenterLinkedCat}
                          onChange={(e) => setModalCenterLinkedCat(e.target.value)}
                          className="px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs text-slate-800 outline-none focus:border-indigo-500"
                        >
                          <option value="">{isTr ? "Otomatik Kasa Kategorisi" : "Auto Category"}</option>
                          {categories.expense.map((cat) => (
                            <option key={cat.id} value={cat.id}>{cat.label}</option>
                          ))}
                        </select>
                      </div>
                      <input
                        type="text"
                        value={modalCenterKeywords}
                        onChange={(e) => setModalCenterKeywords(e.target.value)}
                        placeholder={isTr ? "Anahtar kelimeler (virgülle ayırın: tüvtürk, muayene, egzoz)" : "Comma-separated keywords..."}
                        className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 outline-none focus:border-indigo-500"
                      />
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => { setAddingExpenseCenterInModal(false); setEditingExpenseCenterInModal(false); }}
                          className="px-2 py-1 text-[11px] text-slate-600 hover:bg-slate-100 rounded cursor-pointer"
                        >
                          {isTr ? "İptal" : "Cancel"}
                        </button>
                        <button
                          type="button"
                          disabled={savingModalCenter || !modalCenterName.trim()}
                          onClick={handleSaveModalExpenseCenter}
                          className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded text-[11px] font-semibold cursor-pointer"
                        >
                          {savingModalCenter ? "..." : (isTr ? "Kaydet" : "Save")}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Bidirectional HR Payroll Linkage when category is staff_payroll */}
              {formData.type === "expense" && formData.category === "staff_payroll" && (
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold text-emerald-900 uppercase">
                      {isTr ? "Personel & Bordro Bağlantısı (Çift Yönlü Senkron)" : "Employee & Payroll Link"}
                    </span>
                    <span className="text-[10px] text-emerald-700">
                      {isTr ? "Seçilen personelin İK bordrosuna otomatik işlenir" : "Syncs to HR payroll"}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <div className="sm:col-span-7">
                      <select
                        value={formData.employee_id}
                        onChange={(e) => {
                          const empId = e.target.value;
                          const emp = hrEmployees.find((x) => String(x.id) === empId);
                          const typeLabelMap: Record<string, string> = {
                            salary: "Maaş",
                            advance: "Avans",
                            bonus: "Prim",
                            sgk: "SGK & Vergi",
                            meal_transport: "Yol & Yemek",
                            overtime: "Fazla Mesai",
                          };
                          setFormData((p) => ({
                            ...p,
                            employee_id: empId,
                            contact_name: emp ? emp.full_name : p.contact_name,
                            title: emp && !p.title.trim() ? `${emp.full_name} — ${typeLabelMap[p.payroll_item_type] || "Ödeme"}` : p.title,
                          }));
                        }}
                        className="w-full px-2.5 py-1.5 bg-white border border-emerald-200 rounded-lg font-medium text-xs text-slate-800 cursor-pointer"
                      >
                        <option value="">{isTr ? "— Personel Seçin (İsteğe Bağlı) —" : "— Select Employee —"}</option>
                        {hrEmployees.map((emp) => (
                          <option key={emp.id} value={emp.id}>
                            {emp.full_name}{emp.role_title ? ` (${emp.role_title})` : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-5">
                      <select
                        value={formData.payroll_item_type}
                        onChange={(e) => setFormData((p) => ({ ...p, payroll_item_type: e.target.value }))}
                        className="w-full px-2 py-1.5 bg-white border border-emerald-200 rounded-lg font-medium text-xs text-slate-800 cursor-pointer"
                      >
                        <option value="salary">{isTr ? "Maaş Ödemesi" : "Salary"}</option>
                        <option value="advance">{isTr ? "Avans Ödemesi" : "Advance"}</option>
                        <option value="bonus">{isTr ? "Prim / İkramiye" : "Bonus"}</option>
                        <option value="sgk">{isTr ? "SGK & Vergi" : "SGK / Tax"}</option>
                        <option value="meal_transport">{isTr ? "Yol & Yemek" : "Meal & Transport"}</option>
                        <option value="overtime">{isTr ? "Fazla Mesai" : "Overtime"}</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Specific Bank Account or Card Selection */}
              {formData.payment_method === "bank_transfer" && (
                <div className="bg-indigo-50/50 border border-indigo-100 rounded-lg p-2 space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-medium text-indigo-800 uppercase block">
                      {isTr ? "Banka Hesabı Seçin" : "Select Bank Account"}
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddModal(false);
                        setShowAccountsModal(true);
                      }}
                      className="text-[10px] text-indigo-600 hover:underline cursor-pointer"
                    >
                      + {isTr ? "Yeni Banka Hesabı Tanımla" : "Add Bank Account"}
                    </button>
                  </div>
                  <select
                    value={formData.account_id}
                    onChange={(e) => {
                      const id = e.target.value;
                      const acc = accounts.find(a => String(a.id) === id);
                      setFormData(p => ({
                        ...p,
                        account_id: id,
                        account_name: acc ? acc.account_name : "",
                        currency: acc ? acc.currency : p.currency
                      }));
                    }}
                    className="w-full px-2.5 py-1.5 bg-white border border-indigo-200 rounded-lg font-medium text-xs text-slate-800 cursor-pointer"
                  >
                    <option value="">{isTr ? "— Genel Banka Hesabı —" : "— General Bank —"}</option>
                    {accounts.filter(a => a.account_type === "bank").map(acc => (
                      <option key={acc.id} value={acc.id}>
                        {acc.account_name} ({acc.bank_name || ""} - {acc.currency})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {formData.payment_method === "credit_card" && (
                <div className="bg-indigo-50/50 border border-indigo-100 rounded-lg p-2 space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-medium text-indigo-800 uppercase block">
                      {isTr ? "Kredi Kartı Seçin" : "Select Credit Card"}
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddModal(false);
                        setShowAccountsModal(true);
                      }}
                      className="text-[10px] text-indigo-600 hover:underline cursor-pointer"
                    >
                      + {isTr ? "Yeni Kredi Kartı Tanımla" : "Add Card"}
                    </button>
                  </div>
                  <select
                    value={formData.account_id}
                    onChange={(e) => {
                      const id = e.target.value;
                      const acc = accounts.find(a => String(a.id) === id);
                      setFormData(p => ({
                        ...p,
                        account_id: id,
                        account_name: acc ? acc.account_name : "",
                        currency: acc ? acc.currency : p.currency
                      }));
                    }}
                    className="w-full px-2.5 py-1.5 bg-white border border-indigo-200 rounded-lg font-medium text-xs text-slate-800 cursor-pointer"
                  >
                    <option value="">{isTr ? "— Şirket Kredi Kartı —" : "— Company Card —"}</option>
                    {accounts.filter(a => a.account_type === "credit_card").map(acc => (
                      <option key={acc.id} value={acc.id}>
                        {acc.account_name} ({acc.bank_name || ""} {acc.account_number ? `****${acc.account_number}` : ""} - {acc.currency})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {isShopLPSector && formData.payment_method === "marketplace_vault" && (
                <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-2 space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-medium text-amber-900 uppercase block">
                      {isTr ? "Pazaryeri Kasası Seçin" : "Select Marketplace Vault"}
                    </label>
                  </div>
                  <select
                    value={formData.account_id}
                    onChange={(e) => {
                      const id = e.target.value;
                      const acc = accounts.find(a => String(a.id) === id);
                      setFormData(p => ({
                        ...p,
                        account_id: id,
                        account_name: acc ? acc.account_name : "",
                        currency: acc ? acc.currency : p.currency
                      }));
                    }}
                    className="w-full px-2.5 py-1.5 bg-white border border-amber-200 rounded-lg font-medium text-xs text-slate-800 cursor-pointer"
                  >
                    <option value="">{isTr ? "— Pazaryeri Kasası Seçin —" : "— Select Marketplace Vault —"}</option>
                    {accounts.filter(a => a.account_type === "marketplace").map(acc => (
                      <option key={acc.id} value={acc.id}>
                        {acc.account_name} ({acc.currency})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Contact Name & Ref No */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="sm:col-span-8">
                  <label className="text-[10px] font-medium text-slate-500 uppercase block mb-0.5">
                    {isTr ? "İlgili Kişi / Kurum (İsteğe Bağlı)" : "Contact / Client"}
                  </label>
                  <input
                    type="text"
                    placeholder={isTr ? "Örn: Ahmet Yılmaz" : "John Doe"}
                    value={formData.contact_name}
                    onChange={(e) => setFormData(p => ({ ...p, contact_name: e.target.value }))}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-medium text-xs text-slate-800 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-4">
                  <label className="text-[10px] font-medium text-slate-500 uppercase block mb-0.5">
                    {isTr ? "Belge / Makbuz No" : "Ref / Receipt No"}
                  </label>
                  <input
                    type="text"
                    placeholder={isTr ? "Örn: MKB-01" : "REC-01"}
                    value={formData.reference_no}
                    onChange={(e) => setFormData(p => ({ ...p, reference_no: e.target.value }))}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-medium text-xs text-slate-800 focus:outline-none"
                  />
                </div>
              </div>

              {/* Linked Portfolio Property with Real-Time P&L Status Indicator (Only Portfolio Sectors) */}
              {isPortfolioSector && (
                <div className="space-y-1 relative" data-dropdown-root>
                  <label className="text-[10px] font-medium text-slate-500 uppercase block">
                    {isTr ? `İlişkili ${activeAutomotive ? "Araç" : "Emlak İlanı"} (Kâr / Zarar Bağlantısı)` : "Linked Listing (P&L Tracking)"}
                  </label>
                  <button
                    type="button"
                    onClick={() => setOpenDropdown(prev => prev === "modal_property" ? null : "modal_property")}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-medium text-xs text-slate-700 flex items-center justify-between gap-2 text-left cursor-pointer"
                  >
                    <span className="line-clamp-2 text-[11px] leading-snug">
                      {!formData.property_id
                        ? (isTr ? "— İlişkili Portföy Yok (Genel Kasa Kaydı) —" : "— None (General Cash) —")
                        : (() => {
                            const found = filteredPortfolioItems.find(item => String(item.id) === String(formData.property_id)) || properties.find(item => String(item.id) === String(formData.property_id));
                            if (!found) return isTr ? "Seçili Portföy" : "Selected Listing";
                            return activeAutomotive
                              ? `${found.plate || ""} - ${found.brand || ""} ${found.model || ""}`
                              : `${found.reference_no ? `#${found.reference_no} • ` : ""}${found.title}`;
                          })()}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </button>

                  {openDropdown === "modal_property" && (
                    <div className="absolute left-0 right-0 top-full mt-1 z-50 bg-white border border-slate-200 rounded-xl shadow-xl p-1 max-h-56 overflow-y-auto">
                      <button
                        type="button"
                        onClick={() => {
                          setFormData(p => ({ ...p, property_id: "" }));
                          setOpenDropdown(null);
                        }}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                          !formData.property_id ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {isTr ? "— İlişkili Portföy Yok (Genel Kasa Kaydı) —" : "— None (General Cash) —"}
                      </button>
                      {filteredPortfolioItems.map(item => {
                        const isSel = String(formData.property_id) === String(item.id);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              const propId = String(item.id);
                              setFormData(p => ({
                                ...p,
                                property_id: propId
                              }));
                              setOpenDropdown(null);
                            }}
                            className={`w-full text-left px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer border-t border-slate-50 ${
                              isSel ? "bg-indigo-600 text-white" : "text-slate-700 hover:bg-slate-50"
                            }`}
                          >
                            <div className="line-clamp-2 text-[11px] leading-snug font-medium break-words">
                              {activeAutomotive ? (
                                `${item.plate || ""} - ${item.brand || ""} ${item.model || ""}`
                              ) : (
                                <>
                                  {item.reference_no ? (
                                    <span className={`font-mono font-semibold mr-1 ${isSel ? "text-indigo-200" : "text-indigo-600"}`}>
                                      #{item.reference_no}
                                    </span>
                                  ) : null}
                                  {item.title}
                                </>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Real-Time Live Portfolio Profit/Loss Status Preview (With Cross-Currency Conversion) */}
                  {formData.property_id && (() => {
                    const currentPropData = portfolioAnalysis.propertyMap[String(formData.property_id)];
                    if (!currentPropData) return null;
                    const propCurr = (currentPropData.currency || storeDefaultCurrency || "GBP").toUpperCase();
                    const sym = getCurrencySymbol(propCurr);
                    const enteredRawAmt = Number(String(formData.amount).replace(/,/g, ".")) || 0;
                    const enteredConvertedAmt = convertPortfolioCurrency(enteredRawAmt, formData.currency, propCurr);

                    let baseNetWithoutCurrentEdit = currentPropData.net;
                    if (editingTx && String(editingTx.property_id) === String(formData.property_id)) {
                      const oldConverted = convertPortfolioCurrency(Number(editingTx.amount) || 0, editingTx.currency || propCurr, propCurr);
                      baseNetWithoutCurrentEdit = editingTx.type === "income"
                        ? Number((currentPropData.net - oldConverted).toFixed(2))
                        : Number((currentPropData.net + oldConverted).toFixed(2));
                    }

                    const projectedNet = formData.type === "income"
                      ? Number((baseNetWithoutCurrentEdit + enteredConvertedAmt).toFixed(2))
                      : Number((baseNetWithoutCurrentEdit - enteredConvertedAmt).toFixed(2));
                    const isProfit = currentPropData.net >= 0;

                    return (
                      <div className="bg-indigo-50/50 border border-indigo-200/80 rounded-lg p-2 text-xs space-y-1 mt-1">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700">
                          <span className="flex items-center gap-1">
                            <Building2 className="w-3.5 h-3.5 text-indigo-600" />
                            {isTr ? `Portföyün Canlı Finansal Durumu (${propCurr})` : `Portfolio Financial Status (${propCurr})`}
                          </span>
                          <span className={`px-1.5 py-0.2 rounded text-[10px] font-semibold ${
                            isProfit ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                          }`}>
                            {isProfit ? (isTr ? "🟢 Kârda" : "Profit") : (isTr ? "🔴 Masraf Ağırlıklı" : "Loss")}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2 pt-1 border-t border-indigo-100 text-[11px]">
                          <div>
                            <span className="text-[10px] text-slate-400 block">{isTr ? "Mevcut Gelir:" : "Income:"}</span>
                            <span className="font-semibold text-emerald-600">+{sym}{currentPropData.income.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">{isTr ? "Mevcut Masraf:" : "Expenses:"}</span>
                            <span className="font-semibold text-rose-600">-{sym}{currentPropData.expense.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">{isTr ? "Net Kâr/Zarar:" : "Net P&L:"}</span>
                            <span className={`font-semibold ${currentPropData.net >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                              {currentPropData.net < 0 ? "-" : "+"}{sym}{Math.abs(currentPropData.net).toLocaleString("tr-TR", { minimumFractionDigits: 2 })}
                            </span>
                          </div>
                        </div>

                        {enteredRawAmt > 0 && (
                          <div className="text-[10px] text-indigo-700 bg-white/80 rounded p-1.5 space-y-0.5 mt-0.5 border border-indigo-100">
                            {formData.currency !== propCurr && (
                              <div className="flex items-center justify-between text-slate-600">
                                <span>{isTr ? `Çapraz Kur Dönüşümü (${formData.currency} ➔ ${propCurr}):` : `Cross Rate (${formData.currency} ➔ ${propCurr}):`}</span>
                                <span className="font-mono font-semibold text-indigo-600">
                                  {getCurrencySymbol(formData.currency)}{enteredRawAmt.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ≈ {sym}{enteredConvertedAmt.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}
                                </span>
                              </div>
                            )}
                            <div className="flex items-center justify-between">
                              <span>{isTr ? "Bu işlem sonrası yeni net kâr/zarar:" : "Projected P&L:"}</span>
                              <span className="font-semibold">
                                {projectedNet < 0 ? "-" : "+"}{sym}{Math.abs(projectedNet).toLocaleString("tr-TR", { minimumFractionDigits: 2 })}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Description */}
              <div>
                <label className="text-[10px] font-medium text-slate-500 uppercase block mb-0.5">
                  {isTr ? "Açıklama / Notlar" : "Notes"}
                </label>
                <textarea
                  rows={2}
                  placeholder={isTr ? "Ek açıklama..." : "Notes..."}
                  value={formData.description}
                  onChange={(e) => setFormData(p => ({ ...p, description: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-medium text-xs text-slate-800 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    setEditingTx(null);
                  }}
                  className="px-3 py-1.5 rounded-lg hover:bg-slate-100 text-slate-600 font-medium text-xs transition-colors cursor-pointer"
                >
                  {isTr ? "Vazgeç" : "Cancel"}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs rounded-lg transition-colors shadow-2xs cursor-pointer"
                >
                  {editingTx ? (isTr ? "Kaydet" : "Update") : (isTr ? "Kasaya Kaydet" : "Save Record")}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
