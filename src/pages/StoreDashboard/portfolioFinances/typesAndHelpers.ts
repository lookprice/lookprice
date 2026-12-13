import * as XLSX from "xlsx";
import { toast } from "sonner";
import { PortfolioTransaction } from "../../../hooks/usePortfolioFinances";
import { contractTemplates, resolveOfficialPropertyTitle } from "../../../utils/contractTemplates";
import { printHtmlContract } from "../../../utils/printContractHelper";
import { DomainId } from "../../../utils/sectorCapability";

export interface PortfolioFinancesTabProps {
  storeId: number;
  isAutomotive?: boolean;
  isRealEstate?: boolean;
  domainId?: DomainId;
  branding?: any;
  isViewer?: boolean;
}

export interface FinancialAccount {
  id: number;
  store_id: number;
  account_type: "bank" | "credit_card" | "check" | "cash" | "marketplace";
  account_name: string;
  bank_name?: string;
  account_number?: string;
  currency: string;
  initial_balance: number;
  show_on_website?: boolean;
  created_at?: string;
}

export type DatePreset = "all" | "today" | "this_week" | "this_month" | "last_month" | "this_year" | "custom";
export type ViewTabMode = "statement" | "checks_notes" | "portfolio_profit";

export const SUPPORTED_CURRENCIES = ["GBP", "EUR", "USD", "TRY"] as const;

export interface CurrencySummaryEntry {
  openingBalance: number;
  periodIncome: number;
  periodExpense: number;
  periodNet: number;
  closingBalance: number;
  allTimeIncome: number;
  allTimeExpense: number;
  allTimeNet: number;
  txCount: number;
}

export interface AccountSummaryEntry {
  account_id?: number | null;
  account_name: string;
  account_type: string;
  currency: string;
  openingBalance: number;
  periodIncome: number;
  periodExpense: number;
  closingBalance: number;
  txCount: number;
}

export interface StatementAnalysisResult {
  summaryByCurrency: Record<string, CurrencySummaryEntry>;
  summaryByAccount: Record<string, AccountSummaryEntry>;
  periodTransactionsDesc: Array<PortfolioTransaction & { runningBalance: number }>;
  periodTransactionsAsc: Array<PortfolioTransaction & { runningBalance: number }>;
}

export interface PortfolioAnalysisEntry {
  property: any;
  income: number;
  expense: number;
  net: number;
  txCount: number;
  transactions: any[];
  currency: string;
}

export interface PortfolioAnalysisResult {
  propertyMap: Record<string, PortfolioAnalysisEntry>;
  propertyList: PortfolioAnalysisEntry[];
  activeWithTxs: PortfolioAnalysisEntry[];
  totalIncome: number;
  totalExpense: number;
  totalNet: number;
  profitableCount: number;
  lossCount: number;
}

export interface ExpenseCenterItem {
  id?: number;
  key: string;
  name: string;
  keywords?: string | null;
  linked_category?: string | null;
}

export interface TransactionFormState {
  type: "income" | "expense";
  category: string;
  title: string;
  amount: string;
  currency: string;
  date: string;
  property_id: string | number;
  payment_method: string;
  account_id: string | number;
  account_name: string;
  reference_no: string;
  contact_name: string;
  description: string;
  employee_id: string | number;
  payroll_item_type: string;
  expense_center: string;
}

export interface AccountFormState {
  account_type: "bank" | "credit_card" | "check" | "cash" | "marketplace";
  account_name: string;
  bank_name: string;
  account_number: string;
  currency: string;
  initial_balance: string;
  show_on_website: boolean;
}

export interface CheckFormState {
  direction: "received" | "issued";
  instrument_type: "check" | "promissory_note";
  document_no: string;
  company_id: string;
  contact_name: string;
  bank_name: string;
  branch_name: string;
  drawer_name: string;
  issue_date: string;
  due_date: string;
  amount: string;
  currency: string;
  exchange_rate: string;
  status: string;
  collection_account_id: string;
  collection_account_name: string;
  notes: string;
}

export interface TransferFormState {
  from_key: string;
  to_key: string;
  amount: string;
  date: string;
  reference_no: string;
  title: string;
  description: string;
}

export const LEGACY_CATEGORY_LABELS: Record<string, { tr: string; en: string }> = {
  car_sales: { tr: "Araç Satış Geliri", en: "Vehicle Sales Income" },
  car_rental: { tr: "Araç Kiralama Geliri", en: "Car Rental Income" },
  car_purchase: { tr: "Stok Araç Alım Bedeli", en: "Vehicle Inventory Purchase" },
  vehicle_maintenance: { tr: "Araç Bakım & Ekspertiz", en: "Vehicle Maintenance" },
  commission: { tr: "Satış Komisyonu", en: "Sales Commission" },
  rental_placement: { tr: "Kiralama Hizmet Bedeli", en: "Rental Placement Fee" },
  property_management: { tr: "Mülk Yönetim & Aidat", en: "Property Management" },
  deposit_income: { tr: "Kapora / Ön Ödeme", en: "Deposit Received" },
  consulting: { tr: "Danışmanlık & Ekspertiz", en: "Consulting & Appraisal" },
  pos_sales: { tr: "Adisyon / Masa & Kasa Satışı", en: "POS & Table Sales" },
  takeaway_delivery: { tr: "Paket Servis & Gel-Al", en: "Takeaway & Delivery" },
  hotel_accommodation: { tr: "Oda Konaklama Geliri", en: "Room & Reservation Income" },
  catering_event: { tr: "Catering & Organizasyon", en: "Catering & Events" },
  kitchen_supplies: { tr: "Mutfak & İçecek Alımı", en: "Kitchen & Beverage Supplies" },
  delivery_commission: { tr: "Kurye & Platform Gideri", en: "Delivery & Courier Fees" },
  maintenance_cleaning: { tr: "Temizlik, Bakım & Ekipman", en: "Cleaning & Maintenance" },
  retail_sales: { tr: "Mağaza & Kasa Satış Geliri", en: "Store & POS Sales" },
  online_marketplace: { tr: "E-Ticaret & Pazaryeri Tahsilatı", en: "E-Commerce Payout" },
  invoice_collection: { tr: "Cari / Fatura Tahsilatı", en: "Account & Invoice Collection" },
  service_revenue: { tr: "Hizmet & Proje Tahsilatı", en: "Service & Project Revenue" },
  supplier_payment: { tr: "Tedarikçi Ödemesi", en: "Supplier Payment" },
  shipping_logistics: { tr: "Kargo & Lojistik", en: "Shipping & Packaging" },
  staff_payroll: { tr: "Personel Maaş & Prim", en: "Staff Payroll & Benefits" },
  rent_utilities: { tr: "Kira & Faturalar", en: "Rent & Utilities" },
  agent_commission: { tr: "Personel Primi & Maaş", en: "Payroll & Commission" },
  advertising: { tr: "İlan & Vitrin Ücretleri", en: "Listing Portal Fees" },
  marketing: { tr: "Reklam & Tanıtım", en: "Advertising & Marketing" },
  vehicle: { tr: "Ulaşım & Yakıt Gideri", en: "Transportation & Fuel" },
  tax_official: { tr: "Vergi & Resmi Harçlar", en: "Tax & Official Fees" },
  office_supplies: { tr: "Sarf & Kırtasiye Gideri", en: "Office & Store Supplies" },
  marketplace_commission: { tr: "Pazaryeri Komisyon & Masraf", en: "Marketplace Commission & Fees" },
  transfer: { tr: "Hesaplar Arası Virman / Hakediş", en: "Internal Transfer / Payout" },
  other: { tr: "Diğer", en: "Other" }
};

export function escapeHtmlStr(val?: string | null): string {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function getCurrencySymbol(cur: string): string {
  switch (cur) {
    case "GBP": return "£";
    case "EUR": return "€";
    case "USD": return "$";
    case "TRY": return "₺";
    default: return cur;
  }
}

export function formatMoney(amount: number, cur?: string): string {
  const formatted = Math.abs(Number(amount) || 0).toLocaleString("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  if (!cur) return formatted;
  return `${getCurrencySymbol(cur)}${formatted}`;
}

export function normalizePaymentMethodHelper(
  method?: string | null
): "cash" | "bank_transfer" | "credit_card" | "check_promissory" | "marketplace_vault" {
  const token = String(method || "cash").toLowerCase().trim();
  if (
    token === "marketplace_vault" ||
    token === "marketplace" ||
    token.includes("pazaryeri") ||
    token.includes("hepsiburada") ||
    token.includes("trendyol") ||
    token.includes("n11") ||
    token.includes("amazon") ||
    token.includes("pazarama")
  ) {
    return "marketplace_vault";
  }
  if (token === "bank" || token === "bank_transfer" || token === "havale" || token === "eft" || token === "fast" || token === "wire" || token === "transfer") {
    return "bank_transfer";
  }
  if (token === "credit_card" || token === "card" || token === "pos" || token === "kredi_karti" || token === "kredi kartı") {
    return "credit_card";
  }
  if (token === "check_promissory" || token === "check" || token === "promissory_note" || token === "cek" || token === "çek" || token === "senet" || token === "çek/senet") {
    return "check_promissory";
  }
  return "cash";
}

export function isIyzicoVaultAccountHelper(acc?: FinancialAccount | null): boolean {
  if (!acc) return false;
  const num = String(acc.account_number || "").toLowerCase().trim();
  if (["iyzico", "iyz"].includes(num)) return true;
  return /(iyzico|İyzico)\s*kasas/i.test(String(acc.account_name || ""));
}

export function isMarketplaceAccountHelper(acc?: FinancialAccount | null): boolean {
  if (!acc) return false;
  const t = String(acc.account_type || "").toLowerCase().trim();
  if (t === "marketplace") return true;
  const num = String(acc.account_number || "").toLowerCase().trim();
  if (["hepsiburada", "trendyol", "n11", "amazon", "pazarama", "iyzico", "hb", "ty", "amz", "pzr", "iyz"].includes(num)) {
    return true;
  }
  return /(hepsiburada|trendyol|n11|amazon|pazarama|iyzico|İyzico)\s*kasas/i.test(String(acc.account_name || ""));
}

export function buildPortfolioCategories(opts: {
  activeAutomotive: boolean;
  activeRealEstate: boolean;
  isHorecaSector: boolean;
  isHotelSector: boolean;
  isCorporateSector: boolean;
  isBookstoreSector: boolean;
  isShopLPSector: boolean;
  isTr: boolean;
}): { income: Array<{ id: string; label: string }>; expense: Array<{ id: string; label: string }> } {
  const {
    activeAutomotive,
    activeRealEstate,
    isHorecaSector,
    isHotelSector,
    isCorporateSector,
    isBookstoreSector,
    isShopLPSector,
    isTr
  } = opts;

  if (activeAutomotive) {
    return {
      income: [
        { id: "car_sales", label: isTr ? "Araç Satış Geliri" : "Vehicle Sales Income" },
        { id: "commission", label: isTr ? "Oto Satış Komisyonu" : "Vehicle Sales Commission" },
        { id: "car_rental", label: isTr ? "Araç Kiralama Geliri" : "Car Rental Income" },
        { id: "deposit_income", label: isTr ? "Kapora / Ön Ödeme" : "Deposit Received" },
        { id: "consulting", label: isTr ? "Ekspertiz & Danışmanlık" : "Appraisal & Consulting" },
        { id: "other", label: isTr ? "Diğer Gelirler" : "Other Income" }
      ],
      expense: [
        { id: "car_purchase", label: isTr ? "Stok Araç Alım Bedeli" : "Vehicle Inventory Purchase" },
        { id: "vehicle_maintenance", label: isTr ? "Araç Bakım, Onarım & Ekspertiz" : "Vehicle Maintenance & Appraisal" },
        { id: "advertising", label: isTr ? "Portal İlan Ücretleri" : "Listing Portal Fees" },
        { id: "rent_utilities", label: isTr ? "Ofis/Galeri Kirası & Faturalar" : "Gallery Rent & Utilities" },
        { id: "agent_commission", label: isTr ? "Satış Personeli Primi & Maaş" : "Agent Commission & Salary" },
        { id: "tax_official", label: isTr ? "Noter, Vergi & Resmi Harçlar" : "Notary, Tax & Official Fees" },
        { id: "marketing", label: isTr ? "Reklam & Tanıtım Giderleri" : "Marketing & Printing" },
        { id: "other", label: isTr ? "Diğer Giderler" : "Other Expenses" }
      ]
    };
  }

  if (activeRealEstate) {
    return {
      income: [
        { id: "commission", label: isTr ? "Emlak Satış Komisyonu" : "Real Estate Sales Commission" },
        { id: "rental_placement", label: isTr ? "Kiralama Hizmet Bedeli" : "Rental Placement Fee" },
        { id: "deposit_income", label: isTr ? "Kapora / Ön Ödeme Tahsilatı" : "Deposit Received" },
        { id: "property_management", label: isTr ? "Mülk Yönetim & Aidat Geliri" : "Property Management Fee" },
        { id: "consulting", label: isTr ? "Danışmanlık & Ekspertiz Bedeli" : "Consulting & Appraisal Fee" },
        { id: "other", label: isTr ? "Diğer Gelirler" : "Other Income" }
      ],
      expense: [
        { id: "advertising", label: isTr ? "Portal İlan & Vitrin Ücretleri" : "Listing Portal Fees" },
        { id: "rent_utilities", label: isTr ? "Ofis Kirası, Elektrik, Su & İnternet" : "Office Rent & Utilities" },
        { id: "agent_commission", label: isTr ? "Danışman Primi & Personel Ödemesi" : "Agent Commission & Payroll" },
        { id: "marketing", label: isTr ? "Dijital Reklam, Afiş & Tabela" : "Marketing, Banner & Printing" },
        { id: "vehicle", label: isTr ? "Ulaşım, Taşıt & Yakıt Gideri" : "Transportation & Fuel" },
        { id: "tax_official", label: isTr ? "Tapu, Vergi & Resmi Harçlar" : "Title Deed, Tax & Official Fees" },
        { id: "office_supplies", label: isTr ? "Ofis Mutfak & Kırtasiye Gideri" : "Office & Hospitality Expenses" },
        { id: "other", label: isTr ? "Diğer Giderler" : "Other Expenses" }
      ]
    };
  }

  if (isHorecaSector) {
    return {
      income: [
        { id: "pos_sales", label: isTr ? "Adisyon / Masa & Kasa Satışı" : "POS & Table Sales" },
        { id: "takeaway_delivery", label: isTr ? "Paket Servis & Gel-Al Geliri" : "Takeaway & Delivery Sales" },
        ...(isHotelSector ? [{ id: "hotel_accommodation", label: isTr ? "Oda Konaklama & Rezervasyon Geliri" : "Room & Reservation Income" }] : []),
        { id: "catering_event", label: isTr ? "Catering & Özel Organizasyon" : "Catering & Events" },
        { id: "deposit_income", label: isTr ? "Kapora / Ön Ödeme Tahsilatı" : "Deposit Received" },
        { id: "other", label: isTr ? "Diğer Gelirler" : "Other Income" }
      ],
      expense: [
        { id: "kitchen_supplies", label: isTr ? "Mutfak, Hammadde & İçecek Alımı" : "Kitchen & Beverage Supplies" },
        { id: "rent_utilities", label: isTr ? "İşletme Kirası, Elektrik, Su & Gaz" : "Rent & Utilities" },
        { id: "staff_payroll", label: isTr ? "Personel Maaş, Avans & Prim" : "Staff Payroll & Benefits" },
        { id: "delivery_commission", label: isTr ? "Kurye & Sipariş Platformu Gideri" : "Delivery & Courier Fees" },
        { id: "maintenance_cleaning", label: isTr ? "Temizlik, Bakım & Ekipman" : "Cleaning & Maintenance" },
        { id: "tax_official", label: isTr ? "Vergi, Stopaj & Resmi Harçlar" : "Tax & Official Fees" },
        { id: "marketing", label: isTr ? "Menü, Reklam & Tanıtım" : "Marketing & Menu" },
        { id: "other", label: isTr ? "Diğer Giderler" : "Other Expenses" }
      ]
    };
  }

  if (isCorporateSector) {
    return {
      income: [
        { id: "service_revenue", label: isTr ? "Hizmet & Proje Tahsilatı" : "Service & Project Revenue" },
        { id: "consulting", label: isTr ? "Danışmanlık & Sözleşme Geliri" : "Consulting & Retainer" },
        { id: "deposit_income", label: isTr ? "Ön Ödeme / Avans Tahsilatı" : "Advance / Deposit Received" },
        { id: "other", label: isTr ? "Diğer Gelirler" : "Other Income" }
      ],
      expense: [
        { id: "supplier_payment", label: isTr ? "Tedarikçi & Taşeron Ödemesi" : "Vendor & Contractor Payment" },
        { id: "rent_utilities", label: isTr ? "Ofis Kirası, Elektrik & İnternet" : "Office Rent & Utilities" },
        { id: "staff_payroll", label: isTr ? "Personel Maaş, SGK & Prim" : "Staff Payroll & Benefits" },
        { id: "marketing", label: isTr ? "Dijital Reklam, Web & Tanıtım" : "Digital Marketing & Web" },
        { id: "office_supplies", label: isTr ? "Ofis, Yazılım & Kırtasiye" : "Office, Software & Supplies" },
        { id: "tax_official", label: isTr ? "Vergi, Muhasebe & Resmi Harçlar" : "Tax, Accounting & Fees" },
        { id: "other", label: isTr ? "Diğer Giderler" : "Other Expenses" }
      ]
    };
  }

  return {
    income: [
      { id: "retail_sales", label: isBookstoreSector ? (isTr ? "Mağaza & Kitap Satış Geliri" : "Store & Book Sales") : (isTr ? "Mağaza & Kasa Satış Geliri" : "Store & POS Sales") },
      { id: "online_marketplace", label: isTr ? "E-Ticaret & Pazaryeri Tahsilatı" : "E-Commerce & Marketplace Payout" },
      { id: "invoice_collection", label: isTr ? "Cari / Fatura Tahsilatı" : "Account & Invoice Collection" },
      { id: "deposit_income", label: isTr ? "Kapora / Ön Ödeme Tahsilatı" : "Deposit Received" },
      { id: "other", label: isTr ? "Diğer Gelirler" : "Other Income" }
    ],
    expense: [
      { id: "supplier_payment", label: isBookstoreSector ? (isTr ? "Yayınevi & Tedarikçi Ödemesi" : "Publisher & Supplier Payment") : (isTr ? "Mal Alımı & Tedarikçi Ödemesi" : "Inventory & Supplier Payment") },
      ...(isShopLPSector ? [{ id: "marketplace_commission", label: isTr ? "Pazaryeri Komisyon & Hizmet Gideri" : "Marketplace Commission & Fees" }] : []),
      { id: "rent_utilities", label: isTr ? "Mağaza Kirası, Elektrik & İnternet" : "Store Rent & Utilities" },
      { id: "staff_payroll", label: isTr ? "Personel Maaş, SGK & Prim" : "Staff Payroll & Benefits" },
      { id: "shipping_logistics", label: isTr ? "Kargo, Lojistik & Paketleme" : "Shipping & Packaging" },
      { id: "marketing", label: isTr ? "Reklam, Kampanya & Vitrin" : "Advertising & Marketing" },
      { id: "tax_official", label: isTr ? "Vergi, Stopaj & Resmi Harçlar" : "Tax & Official Fees" },
      { id: "office_supplies", label: isTr ? "Mağaza Sarf & Kırtasiye" : "Store Supplies" },
      { id: "other", label: isTr ? "Diğer Giderler" : "Other Expenses" }
    ]
  };
}

function triggerHiddenIframePrint(html: string) {
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow?.document;
  if (doc) {
    doc.open();
    doc.write(html);
    doc.close();
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => document.body.removeChild(iframe), 2000);
    }, 250);
  }
}

export function printTransactionReceipt(opts: {
  tx: PortfolioTransaction;
  activeRealEstate: boolean;
  activeAutomotive: boolean;
  properties: any[];
  branding: any;
  isTr: boolean;
  getCategoryLabel: (type: "income" | "expense", id: string) => string;
  getPaymentMethodLabel: (method?: string) => string;
  getResolvedAccountName: (t: PortfolioTransaction) => string;
}) {
  const { tx: t, activeRealEstate, activeAutomotive, properties, branding, isTr, getCategoryLabel, getPaymentMethodLabel, getResolvedAccountName } = opts;

  if (activeRealEstate) {
    const prop = t.property_id ? properties.find(p => p.id === t.property_id) : null;
    const isRent = t.category === "rental_placement" || (prop && prop.listing_intent === "rent") || (t.title && t.title.toLowerCase().includes("kira"));
    const templateId = isRent ? "rental_commission_receipt" : "sales_commission_receipt";
    const tpl = contractTemplates.find(ct => ct.id === templateId);
    if (!tpl) {
      toast.error(isTr ? "Makbuz şablonu bulunamadı." : "Receipt template not found.");
      return;
    }

    const rawTitle = (branding?.store_name || branding?.name || "").trim();
    const storeTitle = rawTitle && !/^lookprice$/i.test(rawTitle) ? rawTitle : "Seçkin Emlak";
    const storeAddress = branding?.address || "-";
    const storePhone = branding?.phone || branding?.whatsapp_number || "";

    const propTitle = prop ? resolveOfficialPropertyTitle(prop) : (t.property_title || t.title);
    const propAddress = prop?.address || (prop ? `${prop.kktc_sub_region || ""} ${prop.kktc_region || ""}`.trim() : "-");

    const receiptNo = t.reference_no || `MAK-${isRent ? "KIR" : "SAT"}-${t.id || Date.now().toString().slice(-4)}`;
    const payerName = t.contact_name || (isRent ? "Kiracı" : (prop?.owner_info?.fullName || "Mülk Sahibi"));

    const { html } = tpl.getTemplate({
      storeName: storeTitle,
      storePhone,
      brokerAddress: storeAddress,
      clientName: payerName,
      clientIdentity: "-",
      clientPhone: isRent ? (branding?.phone || "") : (prop?.owner_info?.phone || ""),
      ownerName: isRent ? "" : payerName,
      sellerIdentity: isRent ? "" : (prop?.owner_info?.identityNo || "-"),
      ownerPhone: isRent ? "" : (prop?.owner_info?.phone || ""),
      propertyTitle: propTitle,
      propertyAddress: propAddress,
      propertyLocation: prop ? `${prop.kktc_region || ""} / ${prop.kktc_sub_region || ""}` : "",
      propertyPrice: `${t.amount} ${t.currency}`,
      commissionRate: `${t.amount} ${t.currency}`,
      commissionAmountWords: String(t.amount),
      rentCurrency: t.currency,
      saleCurrency: t.currency,
      commissionPaymentMethod: t.payment_method || (isTr ? "Banka Havalesi / EFT" : "Bank Transfer"),
      commissionReceiptNo: receiptNo,
      commissionPayerName: payerName,
      commissionPayerRole: isRent ? "KİRACI" : "MAL SAHİBİ",
      contractDate: t.date ? new Date(t.date).toLocaleDateString("tr-TR") : new Date().toLocaleDateString("tr-TR")
    });

    printHtmlContract(html, `${isRent ? "Kiralık" : "Satılık"} Komisyon Alım Belgesi - ${receiptNo}`);
    toast.success(isTr ? "Resmi Komisyon Alım Belgesi yazdırma penceresi açılıyor..." : "Opening receipt print preview...");
    return;
  }

  const rawStoreTitle = (branding?.store_name || branding?.name || "").trim();
  const storeTitle = rawStoreTitle && !/^lookprice$/i.test(rawStoreTitle)
    ? rawStoreTitle
    : (activeAutomotive ? "Seçkin Otomotiv" : "Seçkin Mağaza");
  const storeAddress = branding?.address || "";
  const storePhone = branding?.phone || branding?.whatsapp_number || "";
  const receiptNo = t.reference_no || `MKB-${t.id || Date.now().toString().slice(-4)}`;
  const dateStr = t.date ? new Date(t.date).toLocaleDateString("tr-TR") : new Date().toLocaleDateString("tr-TR");
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8" />
      <title>${escapeHtmlStr(isTr ? "Tahsilat Makbuzu" : "Collection Receipt")} - ${escapeHtmlStr(receiptNo)}</title>
      <style>
        @page { size: A5 landscape; margin: 12mm; }
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 0; padding: 16px; }
        .box { border: 2px solid #0f172a; border-radius: 10px; padding: 18px; }
        .head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid #cbd5e1; padding-bottom: 10px; margin-bottom: 14px; }
        .brand { font-size: 16px; font-weight: 700; }
        .sub { font-size: 11px; color: #475569; margin-top: 2px; }
        .badge { background: #0f172a; color: #ffffff; padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 700; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; }
        td { padding: 6px 4px; border-bottom: 1px solid #f1f5f9; }
        td.lbl { width: 34%; color: #475569; font-weight: 600; }
        .amt { font-size: 16px; font-weight: 700; color: #047857; }
        .foot { display: flex; justify-content: space-between; margin-top: 22px; font-size: 11px; color: #475569; }
        .sig { border-top: 1px solid #94a3b8; padding-top: 4px; width: 180px; text-align: center; }
      </style>
    </head>
    <body>
      <div class="box">
        <div class="head">
          <div>
            <div class="brand">${escapeHtmlStr(storeTitle)}</div>
            ${storeAddress ? `<div class="sub">${escapeHtmlStr(storeAddress)}</div>` : ""}
            ${storePhone ? `<div class="sub">${escapeHtmlStr(storePhone)}</div>` : ""}
          </div>
          <div style="text-align:right">
            <div class="badge">${escapeHtmlStr(isTr ? "TAHSİLAT MAKBUZU" : "COLLECTION RECEIPT")}</div>
            <div class="sub" style="margin-top:6px;">No: <strong>${escapeHtmlStr(receiptNo)}</strong> • ${escapeHtmlStr(dateStr)}</div>
          </div>
        </div>
        <table>
          <tr><td class="lbl">${escapeHtmlStr(isTr ? "İşlem Başlığı" : "Title")}</td><td>${escapeHtmlStr(t.title)}</td></tr>
          <tr><td class="lbl">${escapeHtmlStr(isTr ? "Kategori" : "Category")}</td><td>${escapeHtmlStr(getCategoryLabel(t.type, t.category))}</td></tr>
          <tr><td class="lbl">${escapeHtmlStr(isTr ? "Ödeme Yöntemi / Hesap" : "Method / Account")}</td><td>${escapeHtmlStr(getPaymentMethodLabel(t.payment_method))} • ${escapeHtmlStr(getResolvedAccountName(t))}</td></tr>
          ${t.contact_name ? `<tr><td class="lbl">${escapeHtmlStr(isTr ? "İlgili Kişi / Kurum" : "Contact")}</td><td>${escapeHtmlStr(t.contact_name)}</td></tr>` : ""}
          ${t.description ? `<tr><td class="lbl">${escapeHtmlStr(isTr ? "Açıklama" : "Notes")}</td><td>${escapeHtmlStr(t.description)}</td></tr>` : ""}
          <tr><td class="lbl">${escapeHtmlStr(isTr ? "Tahsil Edilen Tutar" : "Amount")}</td><td class="amt">+${escapeHtmlStr(formatMoney(t.amount, t.currency))} (${escapeHtmlStr(t.currency)})</td></tr>
        </table>
        <div class="foot">
          <div class="sig">${escapeHtmlStr(isTr ? "Ödeyen / İlgili İmza" : "Payer Signature")}</div>
          <div class="sig">${escapeHtmlStr(isTr ? "Tahsil Eden Yetkili" : "Authorized Signature")}</div>
        </div>
      </div>
    </body>
    </html>
  `;
  printHtmlContract(html, `${isTr ? "Tahsilat Makbuzu" : "Receipt"} - ${receiptNo}`);
  toast.success(isTr ? "Tahsilat makbuzu yazdırma penceresi açılıyor..." : "Opening receipt print preview...");
}

export function exportStatementToExcel(opts: {
  transactions: PortfolioTransaction[];
  filteredTransactions: Array<PortfolioTransaction & { runningBalance: number }>;
  statementAnalysis: StatementAnalysisResult;
  portfolioAnalysis: PortfolioAnalysisResult;
  startDate: string;
  endDate: string;
  isPortfolioSector: boolean;
  isTr: boolean;
  getCategoryLabel: (type: "income" | "expense", id: string) => string;
  getExpenseCenterLabel: (key?: string | null) => string;
  getResolvedAccountName: (t: PortfolioTransaction) => string;
  getPaymentMethodLabel: (method?: string) => string;
}) {
  const {
    transactions,
    filteredTransactions,
    statementAnalysis,
    portfolioAnalysis,
    startDate,
    endDate,
    isPortfolioSector,
    isTr,
    getCategoryLabel,
    getExpenseCenterLabel,
    getResolvedAccountName,
    getPaymentMethodLabel
  } = opts;

  if (transactions.length === 0) {
    toast.error(isTr ? "Dışa aktarılacak işlem kaydı bulunamadı." : "No transactions to export.");
    return;
  }

  try {
    const wb = XLSX.utils.book_new();
    const periodLabel = (startDate || endDate)
      ? `${startDate || "Başlangıç"} - ${endDate || "Bugün"}`
      : (isTr ? "Tüm Zamanlar" : "All Time");

    const summaryRows = SUPPORTED_CURRENCIES.map(cur => {
      const s = statementAnalysis.summaryByCurrency[cur];
      return {
        [isTr ? "Para Birimi" : "Currency"]: cur,
        [isTr ? "Dönem" : "Period"]: periodLabel,
        [isTr ? "Dönem Başı Devreden Bakiye" : "Opening Balance"]: Number(s.openingBalance.toFixed(2)),
        [isTr ? "Dönem Toplam Gelir (+)" : "Period Income (+)"]: Number(s.periodIncome.toFixed(2)),
        [isTr ? "Dönem Toplam Gider (-)" : "Period Expense (-)"]: Number(s.periodExpense.toFixed(2)),
        [isTr ? "Dönem Net Fark" : "Period Net"]: Number(s.periodNet.toFixed(2)),
        [isTr ? "Dönem Sonu Kasa Bakiyesi" : "Closing Balance"]: Number(s.closingBalance.toFixed(2)),
        [isTr ? "İşlem Adedi" : "Transaction Count"]: s.txCount
      };
    });
    const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
    XLSX.utils.book_append_sheet(wb, wsSummary, isTr ? "Kasa Özeti" : "Cash Summary");

    if (isPortfolioSector) {
      const portfolioRows = portfolioAnalysis.activeWithTxs.map(p => ({
        [isTr ? "Portföy No" : "Ref"]: p.property.reference_no || p.property.id,
        [isTr ? "İlan Başlığı" : "Title"]: p.property.title || "-",
        [isTr ? "İlan Fiyatı" : "Price"]: `${p.property.price || 0} ${p.currency}`,
        [isTr ? "Toplam Gelir (+)" : "Income"]: p.income,
        [isTr ? "Toplam Masraf / Gider (-)" : "Expense"]: p.expense,
        [isTr ? "Net Kâr / Zarar" : "Net P&L"]: p.net,
        [isTr ? "Durum" : "Status"]: p.net >= 0 ? (isTr ? "KÂRDA" : "PROFIT") : (isTr ? "ZARARDA" : "LOSS"),
        [isTr ? "İşlem Sayısı" : "Tx Count"]: p.txCount
      }));
      if (portfolioRows.length > 0) {
        const wsPort = XLSX.utils.json_to_sheet(portfolioRows);
        XLSX.utils.book_append_sheet(wb, wsPort, isTr ? "Portföy Kâr-Zarar" : "Portfolio P&L");
      }
    }

    const chronologicalFiltered = [...filteredTransactions].reverse();
    const allLedgerRows = chronologicalFiltered.map((t, idx) => ({
      "#": idx + 1,
      [isTr ? "Tarih" : "Date"]: t.date ? new Date(t.date).toLocaleDateString("tr-TR") : "",
      [isTr ? "Tür" : "Type"]: t.type === "income" ? (isTr ? "GELİR (+)" : "INCOME (+)") : (isTr ? "GİDER (-)" : "EXPENSE (-)"),
      [isTr ? "Kategori" : "Category"]: getCategoryLabel(t.type, t.category),
      [isTr ? "Gider Yeri" : "Expense Center"]: t.expense_center ? getExpenseCenterLabel(t.expense_center) : "-",
      [isTr ? "İşlem Başlığı" : "Title"]: t.title || "",
      ...(isPortfolioSector ? { [isTr ? "İlişkili Portföy" : "Linked Property"]: t.property_title || "-" } : {}),
      [isTr ? "Hesap / Kasa" : "Account"]: getResolvedAccountName(t),
      [isTr ? "Ödeme Yöntemi" : "Payment Method"]: getPaymentMethodLabel(t.payment_method),
      [isTr ? "İlgili Kişi / Kurum" : "Contact"]: t.contact_name || "-",
      [isTr ? "Belge No" : "Ref No"]: t.reference_no || "-",
      [isTr ? "Giriş (+)" : "Credit (+)"]: t.type === "income" ? Number(Number(t.amount).toFixed(2)) : 0,
      [isTr ? "Çıkış (-)" : "Debit (-)"]: t.type === "expense" ? Number(Number(t.amount).toFixed(2)) : 0,
      [isTr ? "Para Birimi" : "Currency"]: t.currency,
      [isTr ? "Kümülatif Kasa Bakiyesi" : "Running Balance"]: Number(t.runningBalance.toFixed(2)),
      [isTr ? "Açıklama / Not" : "Description"]: t.description || ""
    }));
    const wsAll = XLSX.utils.json_to_sheet(allLedgerRows);
    XLSX.utils.book_append_sheet(wb, wsAll, isTr ? "Ekstre" : "Statement");

    const exportPrefix = isPortfolioSector ? "Kasa_ve_Portfoy_Ekstresi" : "Gelir_Gider_ve_Kasa_Ekstresi";
    XLSX.writeFile(wb, `${exportPrefix}_${new Date().toISOString().split("T")[0]}.xlsx`);
    toast.success(isTr ? "Excel raporu indirildi." : "Excel report exported.");
  } catch {
    toast.error(isTr ? "Excel oluşturulurken hata oluştu." : "Failed to export Excel.");
  }
}

export function printStatementHtml(opts: {
  filteredTransactions: Array<PortfolioTransaction & { runningBalance: number }>;
  startDate: string;
  endDate: string;
  isPortfolioSector: boolean;
  isTr: boolean;
  getCategoryLabel: (type: "income" | "expense", id: string) => string;
  getExpenseCenterLabel: (key?: string | null) => string;
  getResolvedAccountName: (t: PortfolioTransaction) => string;
}) {
  const { filteredTransactions, startDate, endDate, isPortfolioSector, isTr, getCategoryLabel, getExpenseCenterLabel, getResolvedAccountName } = opts;

  if (filteredTransactions.length === 0) {
    toast.error(isTr ? "Yazdırılacak işlem kaydı bulunamadı." : "No transactions to print.");
    return;
  }

  const chronologicalRows = [...filteredTransactions].reverse();
  const periodStr = (startDate || endDate)
    ? `${startDate || "-"} - ${endDate || "-"}`
    : (isTr ? "Tüm Zamanlar" : "All Time");

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Gelir - Gider & Kasa Ekstresi</title>
      <meta charset="utf-8" />
      <style>
        @page { size: A4 portrait; margin: 10mm; }
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; font-size: 10px; color: #1e293b; margin: 0; padding: 0; }
        .header { border-bottom: 2px solid #0f172a; padding-bottom: 6px; margin-bottom: 10px; display: flex; justify-content: space-between; align-items: flex-end; }
        .title { font-size: 14px; font-weight: 600; color: #0f172a; }
        .meta { font-size: 9px; color: #64748b; }
        table { width: 100%; border-collapse: collapse; margin-top: 6px; }
        th { background: #f8fafc; border-bottom: 1px solid #cbd5e1; padding: 5px 6px; text-align: left; font-size: 9px; font-weight: 600; color: #475569; }
        td { border-bottom: 1px solid #f1f5f9; padding: 4px 6px; font-size: 9px; }
        .right { text-align: right; }
        .inc { color: #059669; }
        .exp { color: #dc2626; }
        .bal { font-weight: 600; }
      </style>
    </head>
    <body>
      <div class="header">
        <div>
          <div class="title">Gelir - Gider & Kasa Ekstresi</div>
          <div class="meta">Dönem: ${escapeHtmlStr(periodStr)}</div>
        </div>
        <div class="meta right">Yazdırma Tarihi: ${escapeHtmlStr(new Date().toLocaleDateString("tr-TR"))}</div>
      </div>
      <table>
        <thead>
          <tr>
            <th>Tarih</th>
            <th>İşlem Başlığı</th>
            ${isPortfolioSector ? "<th>İlişkili Portföy</th>" : ""}
            <th>Hesap / Yöntem</th>
            <th>Kategori</th>
            <th>Gider Yeri</th>
            <th class="right">Giriş (+)</th>
            <th class="right">Çıkış (-)</th>
            <th class="right">Bakiye</th>
          </tr>
        </thead>
        <tbody>
          ${chronologicalRows.map(t => `
            <tr>
              <td>${t.date ? escapeHtmlStr(new Date(t.date).toLocaleDateString("tr-TR")) : "-"}</td>
              <td>${escapeHtmlStr(t.title || "")}</td>
              ${isPortfolioSector ? `<td>${escapeHtmlStr(t.property_title || "-")}</td>` : ""}
              <td>${escapeHtmlStr(getResolvedAccountName(t))}</td>
              <td>${escapeHtmlStr(getCategoryLabel(t.type, t.category))}</td>
              <td>${escapeHtmlStr(t.expense_center ? getExpenseCenterLabel(t.expense_center) : "-")}</td>
              <td class="right inc">${t.type === "income" ? `+${escapeHtmlStr(formatMoney(t.amount, t.currency))}` : "-"}</td>
              <td class="right exp">${t.type === "expense" ? `-${escapeHtmlStr(formatMoney(t.amount, t.currency))}` : "-"}</td>
              <td class="right bal">${t.runningBalance < 0 ? "-" : ""}${escapeHtmlStr(formatMoney(t.runningBalance, t.currency))}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </body>
    </html>
  `;

  triggerHiddenIframePrint(html);
}

export function exportAccountStatementToExcel(opts: {
  statementData: any;
  statementTarget: { accountId?: number; cashCurrency?: string; label: string };
  statementStartDate: string;
  statementEndDate: string;
  isTr: boolean;
  getPaymentMethodLabel: (method?: string) => string;
}) {
  const { statementData, statementTarget, statementStartDate, statementEndDate, isTr, getPaymentMethodLabel } = opts;
  if (!statementData || !statementTarget) return;
  try {
    const wb = XLSX.utils.book_new();
    const cur = statementData.account?.currency || "TRY";
    const summaryRows = [{
      [isTr ? "Hesap / Kasa" : "Account"]: statementData.account?.account_name || statementTarget.label,
      [isTr ? "Para Birimi" : "Currency"]: cur,
      [isTr ? "Dönem" : "Period"]: (statementStartDate || statementEndDate) ? `${statementStartDate || "-"} / ${statementEndDate || "-"}` : (isTr ? "Tüm Zamanlar" : "All Time"),
      [isTr ? "Devir Bakiye" : "Opening"]: Number(statementData.openingBalance || 0),
      [isTr ? "Dönem Giriş (+)" : "Inflows (+)"]: Number(statementData.periodIncome || 0),
      [isTr ? "Dönem Çıkış (-)" : "Outflows (-)"]: Number(statementData.periodExpense || 0),
      [isTr ? "Kapanış Bakiye" : "Closing"]: Number(statementData.closingBalance || 0)
    }];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), isTr ? "Özet" : "Summary");

    const txRows = (statementData.transactions || []).map((tx: any, idx: number) => ({
      "#": idx + 1,
      [isTr ? "Tarih" : "Date"]: tx.date ? new Date(tx.date).toLocaleDateString("tr-TR") : "-",
      [isTr ? "İşlem" : "Title"]: tx.title || "",
      [isTr ? "İlgili Kişi / Cari" : "Contact"]: tx.contact_name || "-",
      [isTr ? "Belge No" : "Ref"]: tx.reference_no || "-",
      [isTr ? "Yöntem" : "Method"]: getPaymentMethodLabel(tx.payment_method),
      [isTr ? "Giriş (+)" : "Credit (+)"]: tx.type === "income" ? Number(tx.amount || 0) : 0,
      [isTr ? "Çıkış (-)" : "Debit (-)"]: tx.type === "expense" ? Number(tx.amount || 0) : 0,
      [isTr ? "Yürüyen Bakiye" : "Balance"]: Number(tx.running_balance || 0),
      [isTr ? "Açıklama" : "Notes"]: tx.description || ""
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(txRows), isTr ? "Hareketler" : "Movements");
    const safeName = (statementData.account?.account_name || statementTarget.label).replace(/[^a-zA-Z0-9_-]/g, "_");
    XLSX.writeFile(wb, `Ekstre_${safeName}_${new Date().toISOString().split("T")[0]}.xlsx`);
    toast.success(isTr ? "Hesap ekstresi Excel olarak indirildi." : "Statement exported.");
  } catch {
    toast.error(isTr ? "Excel oluşturulamadı." : "Excel export failed.");
  }
}

export function printAccountStatementHtml(opts: {
  statementData: any;
  statementTarget: { accountId?: number; cashCurrency?: string; label: string };
  statementStartDate: string;
  statementEndDate: string;
  isTr: boolean;
}) {
  const { statementData, statementTarget, statementStartDate, statementEndDate, isTr } = opts;
  if (!statementData || !statementTarget) return;
  const acc = statementData.account || {};
  const cur = acc.currency || "TRY";
  const periodStr = (statementStartDate || statementEndDate)
    ? `${statementStartDate || "-"} - ${statementEndDate || "-"}`
    : (isTr ? "Tüm Zamanlar" : "All Time");
  const rows = statementData.transactions || [];
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8" />
      <title>${escapeHtmlStr(acc.account_name || statementTarget.label)} - Ekstre</title>
      <style>
        @page { size: A4 portrait; margin: 10mm; }
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; font-size: 10px; color: #0f172a; margin: 0; }
        .head { border-bottom: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 10px; display: flex; justify-content: space-between; align-items: flex-end; }
        .title { font-size: 14px; font-weight: 700; }
        .meta { font-size: 9px; color: #475569; margin-top: 2px; }
        .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 10px; }
        .kpi { border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 8px; background: #f8fafc; }
        .kpi-lbl { font-size: 8px; text-transform: uppercase; color: #64748b; }
        .kpi-val { font-size: 12px; font-weight: 700; margin-top: 2px; }
        table { width: 100%; border-collapse: collapse; }
        th { background: #f1f5f9; border-bottom: 1px solid #cbd5e1; padding: 5px 6px; text-align: left; font-size: 9px; }
        td { border-bottom: 1px solid #f1f5f9; padding: 4px 6px; font-size: 9px; }
        .right { text-align: right; }
        .inc { color: #059669; font-weight: 600; }
        .exp { color: #dc2626; font-weight: 600; }
        .bal { font-weight: 700; }
      </style>
    </head>
    <body>
      <div class="head">
        <div>
          <div class="title">${escapeHtmlStr(acc.account_name || statementTarget.label)} (${escapeHtmlStr(cur)})</div>
          <div class="meta">${acc.bank_name ? `${escapeHtmlStr(acc.bank_name)} • ` : ""}${acc.account_number ? `${escapeHtmlStr(acc.account_number)} • ` : ""}Dönem: ${escapeHtmlStr(periodStr)}</div>
        </div>
        <div class="meta right">Tarih: ${escapeHtmlStr(new Date().toLocaleDateString("tr-TR"))}</div>
      </div>
      <div class="kpis">
        <div class="kpi"><div class="kpi-lbl">Devir Bakiye</div><div class="kpi-val">${statementData.openingBalance < 0 ? "-" : ""}${escapeHtmlStr(formatMoney(statementData.openingBalance, cur))}</div></div>
        <div class="kpi"><div class="kpi-lbl">Dönem Giriş (+)</div><div class="kpi-val inc">+${escapeHtmlStr(formatMoney(statementData.periodIncome, cur))}</div></div>
        <div class="kpi"><div class="kpi-lbl">Dönem Çıkış (-)</div><div class="kpi-val exp">-${escapeHtmlStr(formatMoney(statementData.periodExpense, cur))}</div></div>
        <div class="kpi"><div class="kpi-lbl">Kapanış Bakiye</div><div class="kpi-val">${statementData.closingBalance < 0 ? "-" : ""}${escapeHtmlStr(formatMoney(statementData.closingBalance, cur))}</div></div>
      </div>
      <table>
        <thead>
          <tr>
            <th>Tarih</th>
            <th>İşlem / Açıklama</th>
            <th>İlgili / Belge</th>
            <th class="right">Giriş (+)</th>
            <th class="right">Çıkış (-)</th>
            <th class="right">Bakiye</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map((tx: any) => `
            <tr>
              <td>${tx.date ? escapeHtmlStr(new Date(tx.date).toLocaleDateString("tr-TR")) : "-"}</td>
              <td>${escapeHtmlStr(tx.title || "")}${tx.description ? `<br/><span style="color:#64748b;font-size:8px;">${escapeHtmlStr(tx.description)}</span>` : ""}</td>
              <td>${escapeHtmlStr(tx.contact_name || "-")} ${tx.reference_no ? `(${escapeHtmlStr(tx.reference_no)})` : ""}</td>
              <td class="right inc">${tx.type === "income" ? `+${escapeHtmlStr(formatMoney(tx.amount, cur))}` : "-"}</td>
              <td class="right exp">${tx.type === "expense" ? `-${escapeHtmlStr(formatMoney(tx.amount, cur))}` : "-"}</td>
              <td class="right bal">${tx.running_balance < 0 ? "-" : ""}${escapeHtmlStr(formatMoney(tx.running_balance, cur))}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </body>
    </html>
  `;
  triggerHiddenIframePrint(html);
}

export function exportChecksToExcel(filteredChecksNotes: any[], isTr: boolean) {
  if (filteredChecksNotes.length === 0) {
    toast.error(isTr ? "Dışa aktarılacak çek/senet bulunamadı." : "No records to export.");
    return;
  }
  try {
    const wb = XLSX.utils.book_new();
    const rows = filteredChecksNotes.map((cn: any, idx: number) => ({
      "#": idx + 1,
      [isTr ? "Vade Tarihi" : "Due Date"]: cn.due_date ? new Date(cn.due_date).toLocaleDateString("tr-TR") : "-",
      [isTr ? "Düzenleme Tarihi" : "Issue Date"]: cn.issue_date ? new Date(cn.issue_date).toLocaleDateString("tr-TR") : "-",
      [isTr ? "Evrak Türü" : "Type"]: cn.instrument_type === "promissory_note" ? (isTr ? "Senet" : "Note") : (isTr ? "Çek" : "Check"),
      [isTr ? "Yön" : "Direction"]: cn.direction === "received" ? (isTr ? "Alınan (Müşteri)" : "Received") : (isTr ? "Verilen (Borç)" : "Issued"),
      [isTr ? "Evrak No" : "Doc No"]: cn.document_no || "",
      [isTr ? "Cari / İlgili" : "Party"]: cn.company_title || cn.contact_name || "-",
      [isTr ? "Banka / Keşideci" : "Bank / Drawer"]: [cn.bank_name, cn.drawer_name].filter(Boolean).join(" / ") || "-",
      [isTr ? "Tutar" : "Amount"]: Number(cn.amount || 0),
      [isTr ? "Para Birimi" : "Currency"]: cn.currency || "TRY",
      [isTr ? "Durum" : "Status"]: cn.status,
      [isTr ? "Tahsil/Ödeme Hesabı" : "Settlement Account"]: cn.collection_account_name || "-"
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), isTr ? "Çek & Senet Ekstresi" : "Checks & Notes");
    XLSX.writeFile(wb, `Cek_Senet_Portfoyu_${new Date().toISOString().split("T")[0]}.xlsx`);
    toast.success(isTr ? "Çek / Senet Excel raporu indirildi." : "Excel exported.");
  } catch {
    toast.error(isTr ? "Excel oluşturulamadı." : "Export failed.");
  }
}

export function printChecksHtml(filteredChecksNotes: any[], isTr: boolean) {
  if (filteredChecksNotes.length === 0) {
    toast.error(isTr ? "Yazdırılacak çek/senet kaydı yok." : "No records to print.");
    return;
  }
  const statusMap: Record<string, string> = {
    portfolio: isTr ? "Portföyde" : "Portfolio",
    collected: isTr ? "Tahsil Edildi" : "Collected",
    paid: isTr ? "Ödendi" : "Paid",
    endorsed: isTr ? "Ciro Edildi" : "Endorsed",
    bounced: isTr ? "Karşılıksız" : "Bounced",
    cancelled: isTr ? "İptal" : "Cancelled"
  };
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8" />
      <title>Kambiyo Senetleri ve Çek Portföyü</title>
      <style>
        @page { size: A4 landscape; margin: 10mm; }
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; font-size: 10px; color: #0f172a; margin: 0; }
        .head { border-bottom: 2px solid #0f172a; padding-bottom: 6px; margin-bottom: 10px; display: flex; justify-content: space-between; align-items: flex-end; }
        .title { font-size: 14px; font-weight: 700; }
        .meta { font-size: 9px; color: #64748b; }
        table { width: 100%; border-collapse: collapse; }
        th { background: #f1f5f9; border-bottom: 1px solid #cbd5e1; padding: 5px 6px; text-align: left; font-size: 9px; }
        td { border-bottom: 1px solid #f1f5f9; padding: 4px 6px; font-size: 9px; }
        .right { text-align: right; }
      </style>
    </head>
    <body>
      <div class="head">
        <div>
          <div class="title">Kambiyo Senetleri & Çek Portföyü Ekstresi</div>
          <div class="meta">Toplam Kayıt: ${filteredChecksNotes.length}</div>
        </div>
        <div class="meta right">Tarih: ${escapeHtmlStr(new Date().toLocaleDateString("tr-TR"))}</div>
      </div>
      <table>
        <thead>
          <tr>
            <th>Vade Tarihi</th>
            <th>Tür / Yön</th>
            <th>Evrak No</th>
            <th>İlgili Cari / Kişi</th>
            <th>Banka / Keşideci</th>
            <th class="right">Tutar</th>
            <th>Durum</th>
            <th>Hesap</th>
          </tr>
        </thead>
        <tbody>
          ${filteredChecksNotes.map((cn: any) => `
            <tr>
              <td>${cn.due_date ? escapeHtmlStr(new Date(cn.due_date).toLocaleDateString("tr-TR")) : "-"}</td>
              <td>${cn.instrument_type === "promissory_note" ? "Senet" : "Çek"} • ${cn.direction === "received" ? "Alınan" : "Verilen"}</td>
              <td>${escapeHtmlStr(cn.document_no || "-")}</td>
              <td>${escapeHtmlStr(cn.company_title || cn.contact_name || "-")}</td>
              <td>${escapeHtmlStr([cn.bank_name, cn.drawer_name].filter(Boolean).join(" / ") || "-")}</td>
              <td class="right"><strong>${escapeHtmlStr(formatMoney(cn.amount, cn.currency))}</strong></td>
              <td>${escapeHtmlStr(statusMap[cn.status] || cn.status)}</td>
              <td>${escapeHtmlStr(cn.collection_account_name || "-")}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </body>
    </html>
  `;
  triggerHiddenIframePrint(html);
}
