import { formatDateTR, formatDateTimeTR, formatFileDateTR } from "../../../utils/formatUtils";

export async function exportDailySalesReportExcel(params: {
  dailyReportData: { summary: any[]; details: any[] };
  reportStartDate: string;
  reportEndDate: string;
  t: any;
}) {
  const { dailyReportData, reportStartDate, reportEndDate, t } = params;
  const XLSX = await import('xlsx');
  if (!dailyReportData.details || dailyReportData.details.length === 0) {
    alert(t.noDataToDownload || "İndirilecek veri bulunamadı");
    return;
  }

  const data = dailyReportData.details.map(d => ({
    [t.statements.date]: formatDateTimeTR(d.created_at),
    [t.customer]: d.customer_name || '-',
    [t.amount]: d.amount,
    [t.paymentMethod || 'Payment Method']: t[d.payment_method] || d.payment_method,
    [t.statements.source]: t.sources[d.source] || d.source,
    [t.saleId || 'Sale ID']: d.sale_id ? `#${d.sale_id}` : '-',
  }));

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, t.cashReport || "Kasa Raporu");
  XLSX.writeFile(wb, `${t.cashReport || 'Kasa_Raporu'}_${formatFileDateTR(reportStartDate)}_${formatFileDateTR(reportEndDate)}.xlsx`);
}

export async function exportQuotationsExcel(params: {
  quotationList: any[];
  lang: string;
  t: any;
}) {
  const { quotationList, lang, t } = params;
  const XLSX = await import('xlsx');
  const data = quotationList.map(q => ({
    [t.quotationNo || 'Quotation No']: q.id,
    [t.statements.date]: formatDateTR(q.created_at),
    [t.customer]: q.customer_name,
    [t.amount]: `${Number(q.total_amount).toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US')} ${q.currency?.slice(0, 3)}`,
    [t.status]: q.status === 'approved' || q.status === 'sold' ? t.completed : q.status === 'cancelled' ? t.cancelled : t.pending,
  }));

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, t.quotations);
  XLSX.writeFile(wb, `${t.quotations}_${formatFileDateTR()}.xlsx`);
}

export function resolveSalesInvoiceProductForModal(item: any, products: any[]): any {
  const normItemName = (item.product_name || item.name || '').trim().toLowerCase();
  const normItemBarcode = (item.barcode || '').trim();

  const found = products.find((p: any) => {
    if (item.product_id && Number(p.id) === Number(item.product_id)) return true;
    if (normItemName && p.name && p.name.trim().toLowerCase() === normItemName) return true;
    if (normItemBarcode && normItemName && p.barcode && p.name && p.barcode.trim() === normItemBarcode && p.name.trim().toLowerCase() === normItemName) return true;
    return false;
  });

  if (found) return found;

  return {
    id: item.product_id ? Number(item.product_id) : undefined,
    name: item.product_name || item.name || '',
    barcode: item.barcode || '',
    price: Number(item.unit_price) || 0,
    cost_price: Number(item.unit_price) * 0.8 || 0,
    tax_rate: Number(item.tax_rate) || 20,
    stock_quantity: Number(item.quantity) || 0,
  };
}

export function resolvePurchaseInvoiceProductForModal(
  item: any,
  products: any[],
  defaultCurrency?: string
): any {
  const invoiceItemId = item._purchaseInvoiceItemId ?? (item.purchase_invoice_id ? item.id : undefined);
  const invoiceId = item._purchaseInvoiceId ?? item.purchase_invoice_id;
  const normItemName = (item.product_name || item.name || '').trim().toLowerCase();
  const normItemBarcode = (item.barcode || '').trim();
  const normItemCode = (item.product_code || '').trim().toLowerCase();
  const explicitProdId = item.product_id ?? (item._purchaseInvoiceItemId ? item.id : undefined);

  const found = products.find((p: any) => {
    if (explicitProdId && Number(p.id) === Number(explicitProdId)) return true;
    if (!item._purchaseInvoiceItemId && item.id && !item.purchase_invoice_id && Number(p.id) === Number(item.id)) return true;
    if (normItemBarcode && p.barcode && p.barcode.trim() === normItemBarcode) return true;
    if (normItemCode && p.product_code && p.product_code.trim().toLowerCase() === normItemCode) return true;
    if (normItemName && p.name && p.name.trim().toLowerCase() === normItemName) return true;
    return false;
  });

  if (found) {
    return {
      ...found,
      _purchaseInvoiceItemId: invoiceItemId,
      _purchaseInvoiceId: invoiceId,
    };
  }

  const resolvedCost = Number(item.cost_price ?? item.unit_price ?? 0) || 0;
  const resolvedPrice = Number(item.price ?? (resolvedCost * 1.25)) || 0;
  const resolvedStock = Number(item.stock_quantity ?? item.system_quantity ?? item.quantity ?? 1) || 1;
  const resolvedCostCurrency = item.cost_currency || item.inv_currency || item.currency || defaultCurrency || 'TRY';

  return {
    id: explicitProdId ? Number(explicitProdId) : undefined,
    _purchaseInvoiceItemId: invoiceItemId,
    _purchaseInvoiceId: invoiceId,
    name: item.product_name || item.name || '',
    barcode: item.barcode || '',
    product_code: item.product_code || '',
    cost_price: resolvedCost,
    cost_currency: resolvedCostCurrency,
    price: resolvedPrice,
    tax_rate: Number(item.tax_rate ?? 20) || 20,
    stock_quantity: resolvedStock,
    currency: item.currency || defaultCurrency || 'TRY',
  };
}
