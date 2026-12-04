export interface CarrierOption {
  id: string;
  name: string;
  buildTrackingUrl: (trackingNumber: string) => string | null;
}

export const CARGO_CARRIERS: CarrierOption[] = [
  {
    id: "Yurtiçi Kargo",
    name: "Yurtiçi Kargo",
    buildTrackingUrl: (code) =>
      code ? `https://www.yurticikargo.com/tr/online-servisler/gonderi-sorgula?code=${encodeURIComponent(code)}` : null,
  },
  {
    id: "Aras Kargo",
    name: "Aras Kargo",
    buildTrackingUrl: (code) =>
      code ? `https://www.araskargo.com.tr/trmobile/cargo_tracking_detail.aspx?query=1&querydetail=2&ref_no=&seri_no=&irs_no=&kargo_takip_no=${encodeURIComponent(code)}` : null,
  },
  {
    id: "MNG Kargo",
    name: "MNG Kargo (DHL eCommerce)",
    buildTrackingUrl: (code) =>
      code ? `https://www.mngkargo.com.tr/gonderitakip?gonderino=${encodeURIComponent(code)}` : null,
  },
  {
    id: "Sürat Kargo",
    name: "Sürat Kargo",
    buildTrackingUrl: (code) =>
      code ? `https://suratkargo.com.tr/KargoTakip/?kargotakipno=${encodeURIComponent(code)}` : null,
  },
  {
    id: "PTT Kargo",
    name: "PTT Kargo",
    buildTrackingUrl: (code) =>
      code ? `https://gonderitakip.ptt.gov.tr/Track/Verify?q=${encodeURIComponent(code)}` : null,
  },
  {
    id: "UPS",
    name: "UPS Türkiye",
    buildTrackingUrl: (code) =>
      code ? `https://www.ups.com/track?loc=tr_TR&tracknum=${encodeURIComponent(code)}` : null,
  },
  {
    id: "DHL",
    name: "DHL Express",
    buildTrackingUrl: (code) =>
      code ? `https://www.dhl.com/tr-tr/home/tracking.html?tracking-id=${encodeURIComponent(code)}` : null,
  },
  {
    id: "Kolay Gelsin",
    name: "Kolay Gelsin",
    buildTrackingUrl: (code) =>
      code ? `https://esube.kolaygelsin.com/shipments/track?code=${encodeURIComponent(code)}` : null,
  },
  {
    id: "HepsiJET",
    name: "HepsiJET",
    buildTrackingUrl: (code) =>
      code ? `https://www.hepsijet.com/gonderi-takibi/${encodeURIComponent(code)}` : null,
  },
  {
    id: "Sendeo",
    name: "Sendeo",
    buildTrackingUrl: (code) =>
      code ? `https://www.sendeo.com.tr/kargo-takip?trackingNo=${encodeURIComponent(code)}` : null,
  },
  {
    id: "Kargoist",
    name: "Kargoist",
    buildTrackingUrl: (code) =>
      code ? `https://kargoist.com/takip?kod=${encodeURIComponent(code)}` : null,
  },
  {
    id: "Mağazadan Teslim",
    name: "Mağazadan Teslim",
    buildTrackingUrl: () => null,
  },
  {
    id: "Diğer",
    name: "Diğer / Özel Kurye",
    buildTrackingUrl: () => null,
  },
];

export function getCarrierTrackingUrl(carrierName?: string | null, trackingNumber?: string | null): string | null {
  const cleanCode = String(trackingNumber || "").trim();
  if (!cleanCode) return null;
  const normalized = String(carrierName || "").trim().toLowerCase();
  const matched = CARGO_CARRIERS.find(
    (c) =>
      c.id.toLowerCase() === normalized ||
      c.name.toLowerCase().includes(normalized) ||
      (normalized && normalized.includes(c.id.toLowerCase().split(" ")[0]))
  );
  return matched ? matched.buildTrackingUrl(cleanCode) : null;
}

export interface NormalizedOrderStatusMeta {
  code: string;
  labelTr: string;
  labelEn: string;
  badgeClass: string;
  stepIndex: number; // -1 for cancelled/failed, 0..3 for active progression
  isCancelled: boolean;
  isPaymentFailed: boolean;
  isAwaitingPayment: boolean;
}

export function resolveOrderStatusMeta(
  rawStatus?: string | null,
  paymentMethod?: string | null,
  receiptStatus?: string | null
): NormalizedOrderStatusMeta {
  const s = String(rawStatus || "").trim().toLowerCase();
  const pm = String(paymentMethod || "").trim().toLowerCase();
  const rs = String(receiptStatus || "").trim().toLowerCase();

  if (s === "cancelled" || s === "iptal" || s === "canceled") {
    return {
      code: "cancelled",
      labelTr: "Sipariş İptal Edildi",
      labelEn: "Order Cancelled",
      badgeClass: "bg-rose-100 text-rose-800 border-rose-200",
      stepIndex: -1,
      isCancelled: true,
      isPaymentFailed: false,
      isAwaitingPayment: false,
    };
  }

  if (s === "payment_failed" || s === "checkout_initiated") {
    return {
      code: "payment_failed",
      labelTr: "Ödeme Tamamlanmadı",
      labelEn: "Payment Not Completed",
      badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
      stepIndex: -1,
      isCancelled: false,
      isPaymentFailed: true,
      isAwaitingPayment: true,
    };
  }

  if (s === "delivered") {
    return {
      code: "delivered",
      labelTr: "Teslim Edildi",
      labelEn: "Delivered",
      badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
      stepIndex: 3,
      isCancelled: false,
      isPaymentFailed: false,
      isAwaitingPayment: false,
    };
  }

  if (s === "shipped" || s.includes("kargo")) {
    return {
      code: "shipped",
      labelTr: "Kargoya Verildi",
      labelEn: "Shipped",
      badgeClass: "bg-indigo-100 text-indigo-800 border-indigo-200",
      stepIndex: 2,
      isCancelled: false,
      isPaymentFailed: false,
      isAwaitingPayment: false,
    };
  }

  if (s === "preparing" || s === "processing" || s === "hazirlaniyor") {
    return {
      code: "preparing",
      labelTr: "Hazırlanıyor",
      labelEn: "Preparing",
      badgeClass: "bg-blue-100 text-blue-800 border-blue-200",
      stepIndex: 1,
      isCancelled: false,
      isPaymentFailed: false,
      isAwaitingPayment: false,
    };
  }

  if (s === "completed") {
    return {
      code: "completed",
      labelTr: pm === "bank_transfer" ? "Ödeme Onaylandı" : "Tamamlandı",
      labelEn: pm === "bank_transfer" ? "Payment Confirmed" : "Completed",
      badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
      stepIndex: 3,
      isCancelled: false,
      isPaymentFailed: false,
      isAwaitingPayment: false,
    };
  }

  // Bank transfer receipt sub-states when status is pending / pending_payment
  if (pm === "bank_transfer") {
    if (rs === "rejected") {
      return {
        code: "pending_receipt_rejected",
        labelTr: "Dekont Reddedildi — Tekrar Gönderim Bekleniyor",
        labelEn: "Receipt Rejected — Re-upload Needed",
        badgeClass: "bg-rose-100 text-rose-800 border-rose-200",
        stepIndex: 0,
        isCancelled: false,
        isPaymentFailed: false,
        isAwaitingPayment: true,
      };
    }
    if (rs === "uploaded") {
      return {
        code: "pending_receipt_review",
        labelTr: "Dekont İnceleniyor",
        labelEn: "Receipt Under Review",
        badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
        stepIndex: 0,
        isCancelled: false,
        isPaymentFailed: false,
        isAwaitingPayment: true,
      };
    }
    if (rs === "waiting" || rs === "none" || !rs) {
      return {
        code: "pending_payment",
        labelTr: "Havale / Dekont Bekleniyor",
        labelEn: "Awaiting Bank Transfer",
        badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
        stepIndex: 0,
        isCancelled: false,
        isPaymentFailed: false,
        isAwaitingPayment: true,
      };
    }
  }

  if (s === "pending_payment" || s === "awaiting_payment") {
    return {
      code: "pending_payment",
      labelTr: "Ödeme Onayı Bekleniyor",
      labelEn: "Awaiting Payment",
      badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
      stepIndex: 0,
      isCancelled: false,
      isPaymentFailed: false,
      isAwaitingPayment: true,
    };
  }

  return {
    code: "pending",
    labelTr: "Sipariş Alındı",
    labelEn: "Order Received",
    badgeClass: "bg-sky-100 text-sky-800 border-sky-200",
    stepIndex: 0,
    isCancelled: false,
    isPaymentFailed: false,
    isAwaitingPayment: false,
  };
}

export function normalizeWhatsAppPhone(rawPhone?: string | null): string {
  const digits = String(rawPhone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.startsWith("90") && digits.length >= 12) return digits;
  if (digits.startsWith("0") && digits.length === 11) return `9${digits}`;
  if (digits.length === 10 && digits.startsWith("5")) return `90${digits}`;
  return digits;
}

export function buildOrderStatusWhatsAppMessage(params: {
  storeName: string;
  orderNumber: string | number;
  customerName?: string;
  status: string;
  paymentMethod?: string;
  receiptStatus?: string;
  carrier?: string;
  trackingNumber?: string;
  cancellationReason?: string;
  storeTrackingUrl?: string;
}): string {
  const meta = resolveOrderStatusMeta(params.status, params.paymentMethod, params.receiptStatus);
  const orderCode = String(params.orderNumber || "").startsWith("#")
    ? String(params.orderNumber)
    : `#${params.orderNumber}`;
  const greeting = params.customerName ? `Merhaba Sayın ${params.customerName},` : "Merhaba,";
  const lines: string[] = [
    greeting,
    `*${params.storeName}* üzerinden verdiğiniz *${orderCode}* numaralı siparişinizin durumu güncellenmiştir:`,
    "",
    `Durum: *${meta.labelTr}*`,
  ];

  if (meta.isCancelled && params.cancellationReason) {
    lines.push(`İptal Nedeni: ${params.cancellationReason}`);
  }

  if (params.carrier) {
    lines.push(`Kargo Firması: *${params.carrier}*`);
  }
  if (params.trackingNumber) {
    lines.push(`Kargo Takip No: *${params.trackingNumber}*`);
    const carrierUrl = getCarrierTrackingUrl(params.carrier, params.trackingNumber);
    if (carrierUrl) {
      lines.push(`Kargo Takip Linki: ${carrierUrl}`);
    }
  }

  if (params.storeTrackingUrl) {
    lines.push("");
    lines.push(`Siparişinizi web sitemizden takip etmek için: ${params.storeTrackingUrl}`);
  }

  lines.push("");
  lines.push(`İyi günler dileriz — ${params.storeName}`);
  return lines.join("\n");
}
