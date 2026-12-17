import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { api } from "../../../services/api";
import { formatDateTR, formatFileDateTR } from "../../../utils/formatUtils";

export interface ServiceItem {
  id?: number;
  product_id?: number | null;
  item_name: string;
  quantity: number | string;
  unit_price: number | string;
  tax_rate: number | string;
  total_price: number;
  type: "part" | "labor";
}

export interface ServiceRecord {
  id: number;
  customer_name: string;
  customer_phone: string;
  device_model: string;
  device_serial: string;
  issue_description: string;
  status:
    | "received"
    | "diagnosing"
    | "waiting_approval"
    | "repairing"
    | "ready"
    | "delivered"
    | "cancelled"
    | "converted_to_sale";
  notes: string;
  total_amount: number;
  currency: string;
  quotation_id?: number;
  is_converted_to_sale?: boolean;
  created_at: string;
  updated_at: string;
  items?: ServiceItem[];
  photos?: string[];
}

export function getServiceStatusColor(status: ServiceRecord["status"]): string {
  switch (status) {
    case "received":
      return "bg-slate-100 text-slate-700 border-slate-200";
    case "diagnosing":
      return "bg-indigo-100 text-indigo-700 border-indigo-200";
    case "waiting_approval":
      return "bg-amber-100 text-amber-700 border-amber-200";
    case "repairing":
      return "bg-blue-100 text-blue-700 border-blue-200";
    case "ready":
      return "bg-emerald-100 text-emerald-700 border-emerald-200";
    case "delivered":
      return "bg-gray-100 text-gray-500 border-gray-200";
    case "cancelled":
      return "bg-rose-100 text-rose-700 border-rose-200";
    case "converted_to_sale":
      return "bg-slate-900 text-white border-slate-900";
    default:
      return "bg-gray-100 text-gray-700 border-gray-200";
  }
}

export function exportServiceRecordsToExcel(
  records: ServiceRecord[],
  statusFilter: string,
  t: any
): void {
  const data = records
    .filter((r) => statusFilter === "all" || r.status === statusFilter)
    .map((r) => ({
      [t.service_tab.serviceNo]: r.id,
      [t.service_tab.customerName]: r.customer_name,
      [t.service_tab.deviceModel]: r.device_model,
      [t.service_tab.status]: t.service_tab.statuses[r.status],
      [t.service_tab.date]: formatDateTR(r.created_at),
      [t.service_tab.totalAmount]: r.total_amount,
    }));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, t.service_tab.serviceRecords);
  XLSX.writeFile(wb, `servis_kayitlari_${formatFileDateTR()}.xlsx`);
}

export async function downloadServiceRecordPdf(
  record: ServiceRecord,
  storeId: number | undefined,
  storeInfo: any,
  isTr: boolean
): Promise<void> {
  const fullRecord = await api.getServiceRecord(record.id, storeId);
  const doc = new jsPDF();

  const fixTr = (text: string) => {
    if (!text) return "";
    return text
      .replace(/ğ/g, "g")
      .replace(/Ğ/g, "G")
      .replace(/ü/g, "u")
      .replace(/Ü/g, "U")
      .replace(/ş/g, "s")
      .replace(/Ş/g, "S")
      .replace(/ı/g, "i")
      .replace(/İ/g, "I")
      .replace(/ö/g, "o")
      .replace(/Ö/g, "O")
      .replace(/ç/g, "c")
      .replace(/Ç/g, "C");
  };

  const getBase64Image = (url: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.setAttribute("crossOrigin", "anonymous");
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0);
        resolve(canvas.toDataURL("image/png"));
      };
      img.onerror = (e) => reject(e);
      img.src = url;
    });
  };

  let logoBase64 = "";
  if (storeInfo?.logo_url) {
    try {
      logoBase64 = await getBase64Image(storeInfo.logo_url);
    } catch (e) {
      console.error("Logo loading error for PDF:", e);
    }
  }

  const addHeader = (pdfDoc: jsPDF) => {
    if (logoBase64) {
      try {
        pdfDoc.addImage(logoBase64, "PNG", 14, 8, 15, 15);
      } catch (e) {
        console.error("Logo addImage error:", e);
      }
    }

    pdfDoc.setTextColor(0, 0, 0);

    // Title - Top Center
    pdfDoc.setFontSize(14);
    pdfDoc.setFont("helvetica", "bold");
    pdfDoc.text(fixTr(isTr ? "TEKNİK SERVİS FORMU" : "SERVICE FORM"), 105, 12, {
      align: "center",
    });

    // Store Name - Below Title
    pdfDoc.setFontSize(10);
    const rawName = (storeInfo?.store_name || storeInfo?.name || "").trim();
    const safeStoreName =
      rawName && !rawName.toLowerCase().includes("lookprice") ? rawName : "Seçkin Mağaza";
    const splitStoreName = pdfDoc.splitTextToSize(fixTr(safeStoreName), 100);
    pdfDoc.text(splitStoreName, 105, 18, { align: "center" });

    // Record Info - Top Right
    pdfDoc.setFontSize(8);
    pdfDoc.setFont("helvetica", "normal");
    pdfDoc.setTextColor(100);
    pdfDoc.text(fixTr(`${isTr ? "Kayıt No" : "Record No"}: #${fullRecord.id}`), 196, 12, {
      align: "right",
    });
    pdfDoc.text(
      fixTr(`${isTr ? "Tarih" : "Date"}: ${formatDateTR(fullRecord.created_at)}`),
      196,
      17,
      { align: "right" }
    );

    // Contact Info - Small below store name
    pdfDoc.setFontSize(7);
    const contactInfo = [storeInfo?.address, storeInfo?.phone, storeInfo?.email]
      .filter(Boolean)
      .map(fixTr)
      .join(" | ");
    if (contactInfo) {
      pdfDoc.text(contactInfo, 105, 25, { align: "center" });
    }

    // Separator Line
    pdfDoc.setDrawColor(230);
    pdfDoc.line(14, 28, 196, 28);
  };

  addHeader(doc);
  let yPos = 35;

  // Customer Info Box
  doc.setFillColor(249, 250, 251);
  doc.roundedRect(14, yPos, 90, 25, 1, 1, "F");
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(79, 70, 229);
  doc.text(fixTr(isTr ? "Müşteri Bilgileri" : "Customer Information"), 18, yPos + 6);

  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(50);
  doc.text(fixTr(fullRecord.customer_name || "-"), 18, yPos + 12);
  doc.text(fixTr(`Tel: ${fullRecord.customer_phone || "-"}`), 18, yPos + 17);

  // Device/Vehicle Info Box
  doc.setFillColor(249, 250, 251);
  doc.roundedRect(106, yPos, 90, 25, 1, 1, "F");
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(79, 70, 229);
  doc.text(fixTr(isTr ? "Cihaz / Araç Bilgileri" : "Device / Vehicle Information"), 110, yPos + 6);

  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(50);
  doc.text(fixTr(`Model: ${fullRecord.device_model}`), 110, yPos + 12);
  doc.text(
    fixTr(`${isTr ? "Seri / Şasi / Plaka" : "Serial / Chassis / Plate"}: ${fullRecord.device_serial || "-"}`),
    110,
    yPos + 17
  );

  yPos += 32;

  // Issue Description
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(79, 70, 229);
  doc.text(fixTr(isTr ? "Açıklama / Arıza / Talep" : "Issue / Request Description"), 14, yPos);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(50);
  doc.setFontSize(8);
  const splitIssue = doc.splitTextToSize(fixTr(fullRecord.issue_description || "-"), 182);
  doc.text(splitIssue, 14, yPos + 6);

  yPos += 10 + splitIssue.length * 4;

  const tableData = (fullRecord.items || []).map((item: any, idx: number) => [
    idx + 1,
    fixTr(item.item_name),
    item.type === "part" ? (isTr ? "Parça" : "Part") : isTr ? "İşçilik" : "Labor",
    item.quantity,
    `${Number(item.unit_price).toLocaleString("tr-TR")} ${fullRecord.currency}`,
    `${Number(item.total_price).toLocaleString("tr-TR")} ${fullRecord.currency}`,
  ]);

  autoTable(doc, {
    startY: yPos,
    head: [
      [
        fixTr("No"),
        fixTr(isTr ? "Açıklama" : "Description"),
        fixTr(isTr ? "Tip" : "Type"),
        fixTr(isTr ? "Miktar" : "Qty"),
        fixTr(isTr ? "Birim Fiyat" : "Unit Price"),
        fixTr(isTr ? "Toplam" : "Total"),
      ],
    ],
    body: tableData,
    theme: "grid",
    headStyles: {
      fillColor: [79, 70, 229],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 7,
    },
    styles: { fontSize: 6, cellPadding: 1.5, font: "helvetica" },
    columnStyles: {
      0: { halign: "center", cellWidth: 10 },
      3: { halign: "center", cellWidth: 12 },
      4: { halign: "right", cellWidth: 25 },
      5: { halign: "right", cellWidth: 25 },
    },
    margin: { left: 14, right: 14 },
  });

  const finalY = (doc as any).lastAutoTable.finalY + 10;

  // Totals
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(79, 70, 229);
  doc.text(fixTr(isTr ? "GENEL TOPLAM" : "GRAND TOTAL"), 130, finalY);
  doc.text(
    `${Number(fullRecord.total_amount).toLocaleString("tr-TR")} ${fullRecord.currency}`,
    196,
    finalY,
    { align: "right" }
  );

  doc.save(`Servis_Kaydi_${fullRecord.id}.pdf`);
}
