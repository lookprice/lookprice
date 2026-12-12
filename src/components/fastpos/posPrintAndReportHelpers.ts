import { toast } from "sonner";
import { api } from "../../services/api";
import { formatDateTR, formatDateTimeTR } from "../../utils/formatUtils";
import {
  extractReceiptBrandingOptions,
  getCurrencySymbol,
  printThermalReceipt,
  printThermalStationTickets,
  printThermalZReport,
} from "../../utils/thermalPrinter";

export const aggregateReportProducts = (rawProducts: any[]) => {
  const aggregatedMap = new Map<string, { product_name: string; total_quantity: number; total_revenue: number }>();
  (rawProducts || []).forEach((p: any) => {
    let cleanName = (p.product_name || "").trim();
    // Strip leading numeric indexing if present (e.g. "1. ", "3. ", "14. ")
    cleanName = cleanName.replace(/^[0-9]+[.)\s-]+/, "").trim();
    // Strip trailing parenthetical notes repeatedly (e.g. "(Özgür)", "(Selçuk 1 ...)", "(İkram)")
    while (/\s*\([^)]*\)\s*$/.test(cleanName)) {
      cleanName = cleanName.replace(/\s*\([^)]*\)\s*$/, "").trim();
    }
    if (!cleanName) cleanName = (p.product_name || "").trim();

    const key = cleanName.toLowerCase();
    const qty = Number(p.total_quantity) || 0;
    const rev = Number(p.total_revenue) || 0;
    if (aggregatedMap.has(key)) {
      const existing = aggregatedMap.get(key)!;
      existing.total_quantity += qty;
      existing.total_revenue += rev;
    } else {
      aggregatedMap.set(key, {
        product_name: cleanName,
        total_quantity: qty,
        total_revenue: rev,
      });
    }
  });
  return Array.from(aggregatedMap.values()).sort((a, b) => b.total_quantity - a.total_quantity);
};

export const computeReportDatePreset = (preset: "today" | "yesterday" | "week" | "month") => {
  const today = new Date();
  const formatDate = (d: Date) => d.toISOString().split("T")[0];

  if (preset === "today") {
    const d = formatDate(today);
    return { start: d, end: d };
  }
  if (preset === "yesterday") {
    const y = new Date(today);
    y.setDate(y.getDate() - 1);
    const d = formatDate(y);
    return { start: d, end: d };
  }
  if (preset === "week") {
    const w = new Date(today);
    w.setDate(w.getDate() - 6);
    return { start: formatDate(w), end: formatDate(today) };
  }
  const m = new Date(today.getFullYear(), today.getMonth(), 1);
  return { start: formatDate(m), end: formatDate(today) };
};

export const playPendingOrderBellSound = () => {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const audioCtx = new AudioContextClass();
    const gainNode = audioCtx.createGain();
    gainNode.connect(audioCtx.destination);

    gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.2, audioCtx.currentTime + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 2.5);

    const baseFreq = 440;
    const harmonics = [1, 2, 3, 4.1, 5.2];

    harmonics.forEach((ratio) => {
      const osc = audioCtx.createOscillator();
      osc.connect(gainNode);
      osc.type = "sine";
      osc.frequency.setValueAtTime(baseFreq * ratio, audioCtx.currentTime);
      osc.start();
      osc.stop(audioCtx.currentTime + 2.5);
    });
  } catch (soundErr) {
    console.log("Audio play blocked by browser policies:", soundErr);
  }
};

export const autoPrintQrOrderFallback = async ({
  sale,
  isAddition,
  tableName,
  storeId,
  branding,
}: {
  sale: any;
  isAddition: boolean;
  tableName: string;
  storeId?: number;
  branding?: any;
}) => {
  try {
    let saleJobs: any[] = [];
    if (storeId) {
      const qRes = await api.getHorecaPrintQueue(storeId).catch(() => null);
      if (Array.isArray(qRes?.jobs)) {
        saleJobs = qRes.jobs.filter((j: any) => Number(j.sale_id) === Number(sale.id));
      }
    }
    const bridgeHandled = saleJobs.some((j: any) => j.status === "sent" || j.status === "completed");
    if (!bridgeHandled) {
      const baseBrandingOpts = extractReceiptBrandingOptions(branding);
      if (saleJobs.length > 0) {
        const pages = saleJobs.map((j: any) => {
          const parsedItems = Array.isArray(j.items_json)
            ? j.items_json
            : typeof j.items_json === "string"
            ? (() => {
                try {
                  return JSON.parse(j.items_json);
                } catch {
                  return [];
                }
              })()
            : [];
          return {
            stationLabel: j.printer_label || (j.station === "bar" ? "BAR" : "MUTFAK"),
            ticketTitle: isAddition ? "QR İLAVE SİPARİŞ" : "QR DİJİTAL MENÜ SİPARİŞİ",
            storeName: baseBrandingOpts.storeName,
            tableNo: j.table_label || tableName,
            saleId: sale.id,
            paperWidthMm: baseBrandingOpts.paperWidthMm,
            items: parsedItems.map((it: any) => ({
              name: it.name || it.product_name || "Ürün",
              quantity: Number(it.quantity) || 1,
              note: it.note || "",
            })),
          };
        });
        printThermalStationTickets(pages);
      } else {
        const itemsToPrint = (sale.items || []).map((it: any) => ({
          name: it.product_name || it.name || "Ürün",
          quantity: Math.floor(Number(it.quantity)) || 1,
          price: it.unit_price || it.price || 0,
          note: it.note || "",
        }));
        printThermalReceipt({
          ...baseBrandingOpts,
          title: isAddition ? "DİJİTAL MENÜ İLAVE SİPARİŞ" : "DİJİTAL MENÜ SİPARİŞ FİŞİ",
          tableNo: tableName,
          saleId: sale.id,
          items: itemsToPrint,
          totalAmount: parseFloat(sale.total_amount) || 0,
          paymentMethod: "QR DİJİTAL MENÜ / AÇIK MASA",
          notes: sale.notes || undefined,
        });
      }
    }
  } catch {}
};

export const processHorecaStationPrintJobsUtil = async ({
  horecaPrint,
  fallbackTableLabel,
  saleIdNum,
  forceBrowserFallback = false,
  branding,
  autoPrintOnOrder,
  lang,
}: {
  horecaPrint: any;
  fallbackTableLabel: string;
  saleIdNum?: number | null;
  forceBrowserFallback?: boolean;
  branding?: any;
  autoPrintOnOrder: boolean;
  lang: string;
}) => {
  const jobs: any[] = Array.isArray(horecaPrint?.jobs) ? horecaPrint.jobs : [];
  if (jobs.length === 0) return;

  const localBridgePort = Number(
    branding?.pos_bridge_settings?.bridge_port || branding?.pos_bridge_port || 1616
  );
  const deliveredJobs: any[] = [];
  const undeliveredJobs: any[] = [];

  for (const job of jobs) {
    if (job.delivered) {
      deliveredJobs.push(job);
      continue;
    }
    let localDelivered = false;
    if (job.dispatchPayload) {
      try {
        const localRes = await fetch(`http://127.0.0.1:${localBridgePort}/printer/raw`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(job.dispatchPayload),
          signal: AbortSignal.timeout ? AbortSignal.timeout(3500) : undefined,
        });
        if (localRes.ok) {
          localDelivered = true;
        }
      } catch {}
    }
    if (localDelivered) {
      deliveredJobs.push({ ...job, delivered: true });
    } else {
      undeliveredJobs.push(job);
    }
  }

  if (deliveredJobs.length > 0) {
    const labels = deliveredJobs
      .map((j) => j.stationLabel || (j.station === "bar" ? "BAR" : "MUTFAK"))
      .join(" + ");
    toast.success(
      lang === "tr"
        ? `Sipariş fişleri ayrıştırılarak yazdırıldı (${labels})`
        : `Order tickets printed separately (${labels})`
    );
  }

  if (undeliveredJobs.length > 0 && (autoPrintOnOrder || forceBrowserFallback)) {
    const baseBrandingOpts = extractReceiptBrandingOptions(branding);
    const pages = undeliveredJobs.map((j) => ({
      stationLabel: j.stationLabel || (j.station === "bar" ? "BAR" : "MUTFAK"),
      ticketTitle:
        j.ticketType === "ADDITION"
          ? "İLAVE SİPARİŞ"
          : j.ticketType === "CANCELLATION"
          ? "İPTAL FİŞİ"
          : "YENİ SİPARİŞ",
      storeName: baseBrandingOpts.storeName,
      tableNo: j.tableLabel || fallbackTableLabel,
      saleId: saleIdNum || undefined,
      paperWidthMm: baseBrandingOpts.paperWidthMm,
      items: (Array.isArray(j.items) ? j.items : []).map((it: any) => ({
        name: it.name || "Ürün",
        quantity: Number(it.quantity) || 1,
        note: it.note || "",
      })),
    }));
    printThermalStationTickets(pages);
  }
};

export const printPosThermalZReport = ({
  reportData,
  branding,
  isHotelActive,
  reportStartDate,
  reportEndDate,
}: {
  reportData: any;
  branding?: any;
  isHotelActive: boolean;
  reportStartDate: string;
  reportEndDate: string;
}) => {
  if (!reportData) return;
  const baseBrandingOpts = extractReceiptBrandingOptions(branding);

  const paymentsToUse =
    !isHotelActive && reportData.restaurant_payments && reportData.restaurant_payments.length > 0
      ? reportData.restaurant_payments
      : reportData.payments || [];

  const getBaseVal = (p: any) => Number(p.base_total_amount ?? p.total_amount) || 0;
  const cashAmount =
    paymentsToUse
      .filter((p: any) => ["cash", "nakit"].includes(p.payment_method?.toLowerCase()))
      ?.reduce((sum: number, p: any) => sum + getBaseVal(p), 0) || 0;
  const cardAmount =
    paymentsToUse
      .filter((p: any) => ["credit_card", "card", "kredi_karti", "pos"].includes(p.payment_method?.toLowerCase()))
      ?.reduce((sum: number, p: any) => sum + getBaseVal(p), 0) || 0;
  const otherAmount =
    paymentsToUse
      .filter((p: any) => !["cash", "nakit", "credit_card", "card", "kredi_karti", "pos"].includes(p.payment_method?.toLowerCase()))
      ?.reduce((sum: number, p: any) => sum + getBaseVal(p), 0) || 0;
  const totalAmount =
    !isHotelActive && reportData.restaurant_payments && reportData.restaurant_payments.length > 0
      ? paymentsToUse.reduce((s: number, p: any) => s + getBaseVal(p), 0)
      : reportData.grand_total || paymentsToUse.reduce((s: number, p: any) => s + getBaseVal(p), 0) || 0;
  const isRange = reportStartDate !== reportEndDate;
  const dateLabel = isRange
    ? `${formatDateTR(reportStartDate)} - ${formatDateTR(reportEndDate)}`
    : formatDateTR(reportStartDate);
  const totalItems =
    reportData.products?.reduce((sum: number, p: any) => sum + (Number(p.total_quantity) || 0), 0) || 0;

  printThermalZReport({
    ...baseBrandingOpts,
    title: isRange ? "SATIŞ & CİRO DÖNEM RAPORU" : "GÜN SONU Z RAPORU",
    reportDate: dateLabel,
    isRange,
    cashTotal: cashAmount,
    cardTotal: cardAmount,
    otherTotal: otherAmount,
    grandTotal: totalAmount,
    saleCount: reportData.total_sales || 0,
    totalItemsSold: totalItems,
    products: reportData.products || [],
    currencyBreakdown: Array.isArray(reportData.cash_vault_breakdown) ? reportData.cash_vault_breakdown : [],
  });
};

export const printPosA4Report = ({
  reportData,
  branding,
  isHotelActive,
  reportStartDate,
  reportEndDate,
}: {
  reportData: any;
  branding?: any;
  isHotelActive: boolean;
  reportStartDate: string;
  reportEndDate: string;
}) => {
  if (!reportData) return;
  const baseBrandingOpts = extractReceiptBrandingOptions(branding);
  const currSym = getCurrencySymbol(baseBrandingOpts.currency);
  const isRange = reportStartDate !== reportEndDate;
  const dateLabel = isRange
    ? `${formatDateTR(reportStartDate)} — ${formatDateTR(reportEndDate)}`
    : formatDateTR(reportStartDate);
  const storeTitle = baseBrandingOpts.storeName;

  const paymentsToUse =
    !isHotelActive && reportData.restaurant_payments && reportData.restaurant_payments.length > 0
      ? reportData.restaurant_payments
      : reportData.payments || [];

  const getBaseVal = (p: any) => Number(p.base_total_amount ?? p.total_amount) || 0;
  const cashAmount =
    paymentsToUse
      .filter((p: any) => ["cash", "nakit"].includes(p.payment_method?.toLowerCase()))
      ?.reduce((sum: number, p: any) => sum + getBaseVal(p), 0) || 0;
  const cardAmount =
    paymentsToUse
      .filter((p: any) => ["credit_card", "card", "kredi_karti", "pos"].includes(p.payment_method?.toLowerCase()))
      ?.reduce((sum: number, p: any) => sum + getBaseVal(p), 0) || 0;
  const grandTotal =
    !isHotelActive && reportData.restaurant_payments && reportData.restaurant_payments.length > 0
      ? paymentsToUse.reduce((sum: number, p: any) => sum + getBaseVal(p), 0)
      : reportData.grand_total || paymentsToUse.reduce((sum: number, p: any) => sum + getBaseVal(p), 0) || 0;
  const totalItems =
    reportData.products?.reduce((sum: number, p: any) => sum + (Number(p.total_quantity) || 0), 0) || 0;

  const vaultRowsHtml =
    Array.isArray(reportData.cash_vault_breakdown) && reportData.cash_vault_breakdown.length > 0
      ? reportData.cash_vault_breakdown
          .map((v: any, idx: number) => {
            const vCurr = String(v.currency || baseBrandingOpts.currency || "TRY").toUpperCase();
            const vSym = getCurrencySymbol(vCurr);
            return `
            <tr style="border-bottom: 1px solid #e2e8f0; ${idx % 2 === 1 ? "background-color: #f8fafc;" : ""}">
              <td style="padding: 7px 12px; font-weight: 700; color: #0f172a;">${v.account_name || `${vCurr} Kasa`}</td>
              <td style="padding: 7px 12px; text-align: center; font-weight: 700; color: #475569;">${vCurr}</td>
              <td style="padding: 7px 12px; text-align: center; color: #475569;">${v.tx_count || 0} İşlem</td>
              <td style="padding: 7px 12px; text-align: right; font-weight: 800; color: #059669;">${Number(v.total_amount || 0).toFixed(2)} ${vSym}</td>
              <td style="padding: 7px 12px; text-align: right; font-weight: 700; color: #334155;">${Number(v.base_total_amount ?? v.total_amount ?? 0).toFixed(2)} ${currSym}</td>
            </tr>
          `;
          })
          .join("")
      : "";

  // Strictly obey sectoral isolation: hotel room sales rows ONLY when hotel_module_enabled is active
  const hotelRows = isHotelActive
    ? (reportData.hotel_sales || [])
        .map(
          (s: any, idx: number) => `
      <tr style="border-bottom: 1px solid #e2e8f0; ${idx % 2 === 1 ? "background-color: #f8fafc;" : ""}">
        <td style="padding: 8px 12px; font-weight: bold; color: #1e293b; text-align: left;">${idx + 1}. Oda ${s.customer_name?.replace(/Oda\s*/i, "") || s.customer_name}</td>
        <td style="padding: 8px 12px; text-align: left; color: #1e293b; font-size: 13px;">${s.notes || ""}</td>
        <td style="padding: 8px 12px; text-align: center; text-transform: uppercase; font-size: 13px;">${s.payment_method === "cash" ? "Nakit" : s.payment_method === "credit_card" ? "Kredi Kartı" : s.payment_method || "Kredi Kartı"}</td>
        <td style="padding: 8px 12px; text-align: right; font-weight: 800; color: #0f172a;">${s.total_amount?.toFixed(2)} ${s.currency === "TRY" ? "₺" : s.currency}</td>
      </tr>
    `
        )
        .join("")
    : "";

  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "100px";
  iframe.style.height = "100px";
  iframe.style.border = "none";
  iframe.style.opacity = "0.01";
  iframe.style.zIndex = "-999";
  document.body.appendChild(iframe);

  const productRows = (reportData.products || [])
    .map(
      (p: any, idx: number) => `
      <tr style="border-bottom: 1px solid #e2e8f0; ${idx % 2 === 1 ? "background-color: #f8fafc;" : ""}">
        <td style="padding: 8px 12px; font-weight: bold; color: #1e293b; text-align: left;">${idx + 1}. ${p.product_name}</td>
        <td style="padding: 8px 12px; text-align: center; font-weight: 700; color: #4f46e5;">${p.total_quantity} Adet</td>
        <td style="padding: 8px 12px; text-align: right; color: #64748b;">${(p.total_revenue / p.total_quantity).toFixed(2)} ${currSym}</td>
        <td style="padding: 8px 12px; text-align: right; font-weight: 800; color: #0f172a;">${(p.total_revenue || 0).toFixed(2)} ${currSym}</td>
      </tr>
    `
    )
    .join("");

  const legalMetaParts = [
    baseBrandingOpts.legalName && baseBrandingOpts.legalName.toLowerCase() !== storeTitle.toLowerCase()
      ? `Resmi Ünvan: ${baseBrandingOpts.legalName}`
      : "",
    baseBrandingOpts.branchName ? `Şube: ${baseBrandingOpts.branchName}` : "",
    baseBrandingOpts.taxOffice || baseBrandingOpts.taxNumber
      ? `V.D. ${baseBrandingOpts.taxOffice || "-"} / VKN: ${baseBrandingOpts.taxNumber || "-"}`
      : "",
    baseBrandingOpts.mersis ? `Mersis: ${baseBrandingOpts.mersis}` : "",
    baseBrandingOpts.storeAddress ? `Adres: ${baseBrandingOpts.storeAddress}` : "",
    baseBrandingOpts.storePhone ? `Tel: ${baseBrandingOpts.storePhone}` : "",
  ].filter(Boolean);

  const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>${storeTitle} - ${isRange ? "Dönem Satış Raporu" : "Gün Sonu Raporu"}</title>
          <style>
            @media print {
              @page { size: A4 portrait; margin: 12mm; }
              body { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
            }
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b; line-height: 1.4; margin: 0; padding: 20px; }
            table { width: 100%; border-collapse: collapse; margin-top: 15px; }
            th { background-color: #f1f5f9; padding: 10px 12px; text-align: left; font-size: 12px; font-weight: 800; color: #475569; text-transform: uppercase; border-bottom: 2px solid #cbd5e1; }
          </style>
        </head>
        <body>
          <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #6366f1; padding-bottom: 15px; margin-bottom: 20px;">
            <div>
              <h1 style="font-size: 22px; margin: 0; color: #1e1b4b; font-weight: 900; text-transform: uppercase;">${storeTitle}</h1>
              ${legalMetaParts.length > 0 ? `<p style="margin: 4px 0 0 0; font-size: 11px; font-weight: 600; color: #475569; max-width: 480px;">${legalMetaParts.join(" • ")}</p>` : ""}
              <p style="margin: 6px 0 0 0; font-size: 14px; font-weight: 700; color: #6366f1;">${isRange ? "DÖNEMLİK SATIŞ & CİRO RAPORU" : "GÜN SONU Z RAPORU"}</p>
            </div>
            <div style="text-align: right; font-size: 12px; color: #64748b;">
              <p style="margin: 0; font-weight: 800; color: #0f172a; font-size: 13px;">Tarih: ${dateLabel}</p>
              <p style="margin: 3px 0 0 0;">Yazdırma: ${formatDateTimeTR(new Date())}</p>
            </div>
          </div>

          <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 20px;">
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px;">
              <span style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase;">Toplam Ciro</span>
              <p style="font-size: 18px; font-weight: 900; color: #4f46e5; margin: 4px 0 0 0;">${grandTotal.toFixed(2)} ₺</p>
            </div>
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px;">
              <span style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase;">Nakit Tahsilat</span>
              <p style="font-size: 18px; font-weight: 900; color: #059669; margin: 4px 0 0 0;">${cashAmount.toFixed(2)} ₺</p>
            </div>
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px;">
              <span style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase;">Kredi Kartı / POS</span>
              <p style="font-size: 18px; font-weight: 900; color: #2563eb; margin: 4px 0 0 0;">${cardAmount.toFixed(2)} ₺</p>
            </div>
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px;">
              <span style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase;">Toplam Satılan Adet</span>
              <p style="font-size: 18px; font-weight: 900; color: #0f172a; margin: 4px 0 0 0;">${totalItems} Adet</p>
            </div>
          </div>

          ${
            vaultRowsHtml
              ? `
          <h3 style="font-size: 14px; font-weight: 800; color: #334155; margin: 18px 0 5px 0; text-transform: uppercase;">Kasa & Döviz Bazlı Tahsilat Dökümü</h3>
          <table style="margin-bottom: 18px;">
            <thead>
              <tr>
                <th style="width: 34%;">Kasa / Ödeme Kanalı</th>
                <th style="width: 12%; text-align: center;">Para Birimi</th>
                <th style="width: 14%; text-align: center;">İşlem Adedi</th>
                <th style="width: 20%; text-align: right;">Tahsil Edilen</th>
                <th style="width: 20%; text-align: right;">Ana Para Karşılığı</th>
              </tr>
            </thead>
            <tbody>
              ${vaultRowsHtml}
            </tbody>
          </table>
          `
              : ""
          }

          <h3 style="font-size: 14px; font-weight: 800; color: #334155; margin: 25px 0 5px 0; text-transform: uppercase;">Satılan Ürün Dağılımı ve Gelir Tablosu</h3>
          <table>
            <thead>
              <tr>
                <th style="width: 45%;">Ürün Adı</th>
                <th style="width: 15%; text-align: center;">Satılan Adet</th>
                <th style="width: 20%; text-align: right;">Birim Fiyat (Ort.)</th>
                <th style="width: 20%; text-align: right;">Toplam Tutar</th>
              </tr>
            </thead>
            <tbody>
              ${productRows || '<tr><td colspan="4" style="text-align:center; padding: 20px; color: #94a3b8;">Kayıt bulunamadı.</td></tr>'}
            </tbody>
            <tfoot>
              <tr style="background: #f1f5f9; font-weight: 900; border-top: 2px solid #94a3b8;">
                <td style="padding: 10px 12px;">GENEL TOPLAM</td>
                <td style="padding: 10px 12px; text-align: center; color: #4f46e5;">${totalItems} Adet</td>
                <td style="padding: 10px 12px; text-align: right;">—</td>
                <td style="padding: 10px 12px; text-align: right; color: #4f46e5; font-size: 15px;">${grandTotal.toFixed(2)} ₺</td>
              </tr>
            </tfoot>
          </table>

          ${
            isHotelActive && reportData.hotel_sales && reportData.hotel_sales.length > 0
              ? `
            <h3 style="font-size: 14px; font-weight: 800; color: #334155; margin: 30px 0 5px 0; text-transform: uppercase;">Otel Oda Satış Detayları</h3>
            <table>
              <thead>
                <tr>
                  <th style="width: 25%;">Oda / Misafir</th>
                  <th style="width: 35%;">Açıklama / Detay</th>
                  <th style="width: 20%; text-align: center;">Ödeme Türü</th>
                  <th style="width: 20%; text-align: right;">Tahsil Edilen Tutar</th>
                </tr>
              </thead>
              <tbody>
                ${hotelRows}
              </tbody>
            </table>
          `
              : ""
          }

          <div style="margin-top: 50px; display: flex; justify-content: space-between; font-size: 12px; color: #64748b; padding-top: 20px; border-top: 1px dashed #cbd5e1;">
            <div>
              <p style="font-weight: 700; margin: 0 0 40px 0;">Kasiyer / Yetkili</p>
              <p style="margin: 0;">İmza: _______________________</p>
            </div>
            <div style="text-align: right;">
              <p style="font-weight: 700; margin: 0 0 40px 0;">Mağaza / İşletme Onayı</p>
              <p style="margin: 0;">İmza: _______________________</p>
            </div>
          </div>
        </body>
      </html>
    `;

  const doc = iframe.contentWindow?.document;
  if (doc) {
    doc.open();
    doc.write(html);
    doc.close();

    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch (e) {
        console.error("A4 print error:", e);
      }
      setTimeout(() => {
        try {
          iframe.remove();
        } catch (e) {}
      }, 1000);
    }, 400);
  }
};

export const printSingleTableQr = ({
  tableNum,
  storeId,
  branding,
  lang,
}: {
  tableNum: string;
  storeId?: number;
  branding?: any;
  lang: string;
}) => {
  const cleanNum = tableNum.replace(/Masa/gi, "").trim();
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(
    window.location.origin + "/digital-menu/" + storeId + "/" + cleanNum
  )}`;
  const storeTitle = branding?.store_name || branding?.name || "Seçkin Restoran";

  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "100px";
  iframe.style.height = "100px";
  iframe.style.border = "none";
  iframe.style.opacity = "0.01";
  iframe.style.zIndex = "-999";
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (doc) {
    doc.open();
    doc.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Masa ${cleanNum} QR Kodu</title>
            <style>
              @media print {
                @page { margin: 0; size: auto; }
                html, body { background: white !important; color: black !important; margin: 0 !important; width: 100% !important; visibility: visible !important; }
              }
              body { 
                font-family: system-ui, -apple-system, sans-serif; 
                display: flex; 
                flex-direction: column; 
                align-items: center; 
                justify-content: center; 
                text-align: center; 
                padding: 40px; 
                color: #0f172a; 
                background: white;
              }
              .card { 
                border: 3px solid #e2e8f0; 
                border-radius: 24px; 
                padding: 40px; 
                max-width: 320px; 
                box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.05); 
                display: flex;
                flex-direction: column;
                align-items: center;
              }
              .logo { 
                font-size: 18px;
                font-weight: 800;
                color: #0f172a;
                text-transform: uppercase;
                margin-bottom: 4px;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                max-width: 280px;
              }
              h2 { 
                font-size: 32px; 
                font-weight: 900; 
                color: #e11d48;
                margin: 6px 0; 
                text-transform: uppercase; 
                letter-spacing: -0.5px; 
              }
              p.menu-sub { 
                font-size: 12px; 
                color: #64748b; 
                margin: 0 0 20px 0; 
                font-weight: 700; 
                letter-spacing: 1.5px;
              }
              .qr-container {
                background: #f8fafc;
                padding: 16px;
                border-radius: 20px;
                border: 1px solid #e2e8f0;
                margin-bottom: 20px;
              }
              .qr-container img { 
                width: 200px; 
                height: 200px; 
                display: block;
              }
              p.instructions {
                font-size: 12px;
                color: #475569;
                font-weight: 600;
                line-height: 1.4;
                margin: 0 0 16px 0;
                max-width: 240px;
              }
              .footer { 
                font-size: 9px; 
                color: #94a3b8; 
                text-transform: uppercase; 
                font-weight: 800; 
                letter-spacing: 1px; 
              }
            </style>
          </head>
          <body>
            <div class="card">
              <div class="logo">${storeTitle}</div>
              <h2>MASA ${cleanNum}</h2>
              <p class="menu-sub">DİJİTAL MENÜ</p>
              <div class="qr-container">
                <img src="${qrUrl}" alt="Masa ${cleanNum}" />
              </div>
              <p class="instructions">
                ${lang === "tr" ? "Menüyü incelemek ve sipariş vermek için QR kodu cep telefonunuzla taratın." : "Scan the QR code with your phone to view menu and order."}
              </p>
              <div class="footer">POWERED BY LOOKPRICE</div>
            </div>
          </body>
        </html>
      `);
    doc.close();

    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch (e) {
        console.error("Print error:", e);
      }
      setTimeout(() => {
        try {
          iframe.remove();
        } catch (e) {}
      }, 1000);
    }, 500);
  }
};

export const printAllTablesQrs = ({
  allTables,
  storeId,
  branding,
  lang,
}: {
  allTables: any[];
  storeId?: number;
  branding?: any;
  lang: string;
}) => {
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "100px";
  iframe.style.height = "100px";
  iframe.style.border = "none";
  iframe.style.opacity = "0.01";
  iframe.style.zIndex = "-999";
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (doc) {
    doc.open();

    const tablesHtml = allTables
      .map((table) => {
        const cleanNum = table.table_number.replace(/Masa/gi, "").trim();
        const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(
          window.location.origin + "/digital-menu/" + storeId + "/" + cleanNum
        )}`;
        return `
          <div class="qr-card">
            <div class="logo-text">${branding?.store_name || branding?.name || "Seçkin Restoran"}</div>
            <div class="table-title">MASA ${cleanNum}</div>
            <div class="subtitle">DİJİTAL MENÜ</div>
            <div class="qr-container">
              <img src="${qrUrl}" alt="Masa ${cleanNum}" />
            </div>
            <div class="instructions">
              ${lang === "tr" ? "Menüyü incelemek ve sipariş vermek için QR kodu cep telefonunuzla taratın." : "Scan the QR code with your phone to view menu and order."}
            </div>
            <div class="footer-powered">POWERED BY LOOKPRICE</div>
          </div>
        `;
      })
      .join("");

    doc.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Tüm Masalar QR Kodları</title>
            <style>
              @media print {
                @page { margin: 0; size: auto; }
                html, body {
                  margin: 0;
                  padding: 0;
                  background: white;
                  visibility: visible !important;
                }
                .page {
                  page-break-after: always;
                }
              }
              body { 
                font-family: system-ui, -apple-system, sans-serif; 
                background-color: #f8fafc;
                margin: 0;
                padding: 20px;
                display: flex;
                flex-wrap: wrap;
                gap: 24px;
                justify-content: center;
              }
              .qr-card { 
                background: white;
                border: 3px solid #e2e8f0; 
                border-radius: 20px; 
                padding: 30px; 
                width: 280px; 
                box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
                text-align: center;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: space-between;
                box-sizing: border-box;
                page-break-inside: avoid;
              }
              .logo-text { 
                font-size: 16px;
                font-weight: 800;
                color: #0f172a;
                text-transform: uppercase;
                margin-bottom: 4px;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                max-width: 240px;
              }
              .table-title { 
                font-size: 26px; 
                font-weight: 900; 
                color: #e11d48;
                margin: 4px 0;
                letter-spacing: -0.5px; 
              }
              .subtitle {
                font-size: 11px;
                font-weight: 700;
                color: #64748b;
                letter-spacing: 1.5px;
                text-transform: uppercase;
                margin-bottom: 12px;
              }
              .qr-container { 
                background-color: #f8fafc;
                padding: 12px;
                border-radius: 16px;
                border: 1px solid #f1f5f9;
                margin-bottom: 12px;
                display: flex;
                align-items: center;
                justify-content: center;
              }
              .qr-container img {
                width: 180px; 
                height: 180px; 
                display: block;
              }
              .instructions { 
                font-size: 11px; 
                color: #475569; 
                margin: 0 0 12px 0; 
                font-weight: 600; 
                line-height: 1.4;
                max-width: 220px;
              }
              .footer-powered { 
                font-size: 8px; 
                color: #94a3b8; 
                text-transform: uppercase; 
                font-weight: 800; 
                letter-spacing: 1px; 
              }
            </style>
          </head>
          <body>
            ${tablesHtml}
          </body>
        </html>
      `);
    doc.close();

    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch (e) {
        console.error("Print error:", e);
      }
      setTimeout(() => {
        try {
          iframe.remove();
        } catch (e) {}
      }, 1000);
    }, 600);
  }
};
