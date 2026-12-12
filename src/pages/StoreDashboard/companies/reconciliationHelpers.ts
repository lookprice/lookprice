import { formatDateTR } from "../../../utils/formatUtils";

export interface RecentlyCreatedRecon {
  id: number | string;
  link: string;
  companyTitle: string;
  periodMonthName: string;
  balance: number;
  currency: string;
}

export interface ReconCompanySummary {
  title: string;
  count: number;
  archivedCount: number;
  confirmedCount: number;
  disputedCount: number;
  pendingCount: number;
}

export interface ReconStats {
  total: number;
  confirmed: number;
  disputed: number;
  pending: number;
  totalArchived: number;
  totalActive: number;
}

export function readLocalReconciliations(storeId: number | string): any[] {
  try {
    const mergedMap = new Map<string, any>();
    const storeList = JSON.parse(localStorage.getItem(`storeReconciliations_${storeId}`) || "[]");
    if (Array.isArray(storeList)) {
      storeList.forEach((item: any) => {
        if (item && item.id) mergedMap.set(String(item.id), item);
      });
    }
    // Also scan any standalone recon_* keys so no legacy record is ever lost
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith("recon_")) {
        try {
          const item = JSON.parse(localStorage.getItem(key) || "null");
          if (item && item.id && (!item.storeId || Number(item.storeId) === Number(storeId))) {
            const existing = mergedMap.get(String(item.id));
            if (!existing || (item.status !== "pending" && existing.status === "pending")) {
              mergedMap.set(String(item.id), item);
            }
          }
        } catch {
          // ignore malformed
        }
      }
    }
    return Array.from(mergedMap.values()).sort((a, b) => Number(b.id) - Number(a.id));
  } catch {
    return [];
  }
}

export function buildCompanyReconciliationObject(params: {
  company: any;
  allTransactions: any[];
  curr: string;
  currentStoreId: number | string;
  branding?: any;
  isTr: boolean;
  reconId?: number;
}) {
  const { company: c, allTransactions, curr, currentStoreId, branding, isTr } = params;
  const reconId = params.reconId ?? Date.now();

  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth();

  let targetMonth = currentMonth - 1;
  let targetYear = currentYear;
  if (targetMonth < 0) {
    targetMonth = 11;
    targetYear = currentYear - 1;
  }

  const targetStart = new Date(targetYear, targetMonth, 1);
  const targetEnd = new Date(targetYear, targetMonth + 1, 0, 23, 59, 59, 999);

  const formatDate = (d: Date) => formatDateTR(d);

  const monthNamesTr = [
    "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
    "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
  ];
  const monthNamesEn = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const periodMonthName = isTr
    ? `${monthNamesTr[targetMonth]} ${targetYear}`
    : `${monthNamesEn[targetMonth]} ${targetYear}`;

  const currencyTxs = allTransactions.filter((tx: any) => (tx.currency || "TRY") === curr);
  currencyTxs.sort(
    (a: any, b: any) =>
      new Date(a.transaction_date || a.date).getTime() -
      new Date(b.transaction_date || b.date).getTime()
  );

  const carryTxs = currencyTxs.filter((tx: any) => {
    const d = new Date(tx.transaction_date || tx.date);
    return d < targetStart;
  });

  const carryOverBalance = carryTxs.reduce((sum: number, tx: any) => {
    const amt = Number(tx.amount || 0);
    return sum + (tx.type === "debt" ? amt : -amt);
  }, 0);

  const periodTxs = currencyTxs.filter((tx: any) => {
    const d = new Date(tx.transaction_date || tx.date);
    return d >= targetStart && d <= targetEnd;
  });

  let runningBalance = carryOverBalance;
  const formattedPeriodTxs = periodTxs.map((tx: any) => {
    const amt = Number(tx.amount || 0);
    const isDebt = tx.type === "debt";
    runningBalance += isDebt ? amt : -amt;
    return {
      date: formatDate(new Date(tx.transaction_date || tx.date)),
      description:
        tx.description ||
        (tx.type === "debt"
          ? isTr
            ? "Satış Faturası"
            : "Sales Invoice"
          : isTr
            ? "Ödeme / Tahsilat"
            : "Payment / Collection"),
      debt: isDebt ? amt : 0,
      credit: !isDebt ? amt : 0,
      balance: runningBalance,
    };
  });

  const babsInvoices = periodTxs.filter((tx: any) => {
    const desc = (tx.description || "").toLowerCase();
    const isInvoice = desc.includes("fatura") || desc.includes("invoice");
    if (!isInvoice) return false;
    const amt = Number(tx.amount || 0);
    const rate = tx.exchange_rate
      ? Number(tx.exchange_rate)
      : tx.currency === "USD"
        ? 33
        : tx.currency === "EUR"
          ? 36
          : 1;
    const amtTry = amt * rate;
    const exclVatTry = amtTry / 1.2;
    return exclVatTry >= 5000;
  });

  const babsInvoiceCount = babsInvoices.length;
  const babsTotalSum = babsInvoices.reduce((sum: number, tx: any) => sum + Number(tx.amount || 0), 0);

  const rawStoreName = (
    branding?.legal_name ||
    branding?.einvoice_settings?.title ||
    branding?.store_name ||
    branding?.name ||
    branding?.title ||
    ""
  ).trim();
  const finalStoreName =
    rawStoreName && !rawStoreName.toLowerCase().includes("lookprice")
      ? rawStoreName
      : branding?.store_type === "motor_vehicle" || branding?.store_type === "automotive"
        ? "Seçkin Otomotiv"
        : branding?.store_type === "real_estate"
          ? "Seçkin Emlak"
          : "Seçkin Mağaza";

  const finalStoreAddress = (
    branding?.legal_address ||
    branding?.einvoice_settings?.address ||
    branding?.address ||
    branding?.location ||
    (branding?.city ? `${branding.city}, Türkiye` : "")
  ).trim();

  const finalStoreTaxOffice = (
    branding?.legal_tax_office ||
    branding?.einvoice_settings?.tax_office ||
    branding?.tax_office ||
    ""
  ).trim();

  const finalStoreTaxNumber = (
    branding?.legal_tax_number ||
    branding?.einvoice_settings?.vkn ||
    branding?.tax_id ||
    branding?.tax_number ||
    branding?.vkn ||
    ""
  ).trim();

  return {
    reconId,
    periodMonthName,
    runningBalance,
    reconObj: {
      id: reconId,
      storeId: currentStoreId || 1,
      companyId: c.id,
      storeName: finalStoreName,
      storeAddress: finalStoreAddress,
      storeTaxOffice: finalStoreTaxOffice,
      storeTaxNumber: finalStoreTaxNumber,
      companyTitle: c.title,
      companyAddress: c.address || "Firma Adresi Belirtilmemiş",
      taxOffice: c.tax_office,
      taxNumber: c.tax_number,
      currency: curr,
      balance: runningBalance,
      carryOverBalance: carryOverBalance,
      startDate: formatDate(targetStart),
      periodMonthName: periodMonthName,
      transactions: formattedPeriodTxs,
      babsInvoiceCount: babsInvoiceCount,
      babsTotalSum: babsTotalSum,
      date: formatDate(today),
      status: "pending",
      isArchived: false,
      notes: `${curr} Cari Hesap Mutabakatı`,
    },
  };
}
