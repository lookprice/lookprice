import { RealEstateProperty } from "../../types";
import { formatDateTR } from "../../utils/formatUtils";
import {
  ContractPlaceholderValues,
  ContractTemplate,
  resolvePropertyFeatureHighlight,
} from "../../utils/contractTemplates";

export interface LegalContractModalProps {
  isOpen: boolean;
  onClose: () => void;
  property: RealEstateProperty;
  branding?: any;
  onSaveContract?: (contractDoc: any, prePortfolioMeta?: any) => Promise<any>;
  initialTemplateId?: string;
  initialOfferPrice?: string;
  initialClientName?: string;
  initialClientPhone?: string;
  initialClientIdentity?: string;
  initialViewingDate?: string;
  initialContractDoc?: any;
}

export function numberToTrWords(num: number, currencyCode: string): string {
  const currencyNames: { [key: string]: { singular: string } } = {
    TRY: { singular: "Türk Lirası" },
    TL: { singular: "Türk Lirası" },
    USD: { singular: "Amerikan Doları" },
    EUR: { singular: "Euro" },
    GBP: { singular: "İngiliz Sterlini" },
  };

  const ones = ["", "Bir", "İki", "Üç", "Dört", "Beş", "Altı", "Yedi", "Sekiz", "Dokuz"];
  const tens = ["", "On", "Yirmi", "Otuz", "Kırk", "Elli", "Altmış", "Yetmiş", "Seksen", "Doksan"];
  const thousands = ["", "Bin", "Milyon", "Milyar", "Trilyon"];

  if (num === 0) return "Sıfır";

  let words = "";
  let temp = Math.abs(Math.floor(num));
  let step = 0;

  while (temp > 0) {
    const part = temp % 1000;
    if (part > 0) {
      let partWords = "";
      const hundred = Math.floor(part / 100);
      const ten = Math.floor((part % 100) / 10);
      const one = part % 10;

      if (hundred > 0) {
        if (hundred === 1) {
          partWords += "Yüz ";
        } else {
          partWords += ones[hundred] + " Yüz ";
        }
      }

      if (ten > 0) {
        partWords += tens[ten] + " ";
      }

      if (one > 0) {
        if (!(step === 1 && one === 1 && hundred === 0 && ten === 0)) {
          partWords += ones[one] + " ";
        }
      }

      partWords += thousands[step] + " ";
      words = partWords + words;
    }
    temp = Math.floor(temp / 1000);
    step++;
  }

  words = words.replace(/\s+/g, " ").trim();
  const curr = currencyNames[currencyCode.toUpperCase()] || { singular: currencyCode };
  return `${words} ${curr.singular}`;
}

export const formatTrDate = (isoDateStr: string) => {
  if (!isoDateStr) return "";
  return formatDateTR(isoDateStr);
};

export const getDisplayStoreName = (branding?: any): string => {
  const rawName = branding?.store_name || branding?.name || "Seçkin Emlak";
  if (!rawName || rawName.toLowerCase().includes("lookprice")) {
    return "Premium VIP Emlak";
  }
  return rawName;
};

const parseSectorData = (prop: RealEstateProperty) =>
  typeof prop?.sector_data === "string"
    ? (() => {
        try {
          return JSON.parse(prop.sector_data);
        } catch {
          return {};
        }
      })()
    : prop?.sector_data || {};

export const resolveOwnerName = (prop: RealEstateProperty): string => {
  const sec = parseSectorData(prop);
  return (
    prop?.owner_info?.fullName ||
    sec?.owner_info?.fullName ||
    (prop as any)?.owner_name ||
    sec?.owner_name ||
    ""
  )
    .toString()
    .trim();
};

export const resolveOwnerPhone = (prop: RealEstateProperty): string => {
  const sec = parseSectorData(prop);
  return (
    prop?.owner_info?.phone ||
    sec?.owner_info?.phone ||
    (prop as any)?.owner_phone ||
    sec?.owner_phone ||
    ""
  )
    .toString()
    .trim();
};

export const resolveOwnerIdentity = (prop: RealEstateProperty): string => {
  const sec = parseSectorData(prop);
  return (
    (prop?.owner_info as any)?.identityNo ||
    (sec?.owner_info as any)?.identityNo ||
    (prop as any)?.owner_identity ||
    sec?.owner_identity ||
    ""
  )
    .toString()
    .trim();
};

export const formatThousandsInput = (raw: string | number | undefined): string => {
  if (raw === undefined || raw === null || raw === "") return "";
  const digits = String(raw).replace(/[^\d]/g, "");
  if (!digits) return "";
  const num = parseInt(digits, 10);
  return isNaN(num) ? "" : num.toLocaleString("tr-TR");
};

export const getDefaultDeedTransferIso = (baseDateIso?: string): string => {
  const d = baseDateIso ? new Date(baseDateIso) : new Date();
  if (isNaN(d.getTime())) {
    const fallback = new Date();
    fallback.setMonth(fallback.getMonth() + 4);
    return fallback.toISOString().split("T")[0];
  }
  d.setMonth(d.getMonth() + 4);
  return d.toISOString().split("T")[0];
};

export const getDefaultRentEndIso = (baseDateIso?: string): string => {
  const d = baseDateIso ? new Date(baseDateIso) : new Date();
  if (isNaN(d.getTime())) {
    const fallback = new Date();
    fallback.setFullYear(fallback.getFullYear() + 1);
    fallback.setDate(fallback.getDate() - 1);
    return fallback.toISOString().split("T")[0];
  }
  d.setFullYear(d.getFullYear() + 1);
  d.setDate(d.getDate() - 1);
  return d.toISOString().split("T")[0];
};

export const getDefaultKaporaDueIso = (baseDateIso?: string): string => {
  const d = baseDateIso ? new Date(baseDateIso) : new Date();
  if (isNaN(d.getTime())) {
    const fallback = new Date();
    fallback.setDate(fallback.getDate() + 10);
    return fallback.toISOString().split("T")[0];
  }
  d.setDate(d.getDate() + 10);
  return d.toISOString().split("T")[0];
};

export const isRentalPortfolioProperty = (prop: any): boolean => {
  if (!prop) return false;
  const lType = String(prop.listing_type || "").trim();
  const titleStr = String(prop.title || "").trim();
  if (/\b(kiralık|kiralik|kira|for rent)\b/i.test(lType)) return true;
  if (/\b(satılık|satilik|satış|satis|for sale)\b/i.test(lType)) return false;
  if (
    prop.listing_intent === "rent" ||
    prop.intent === "kiralik" ||
    prop.sector_data?.listing_intent === "rent"
  ) {
    return true;
  }
  if (
    /\b(kiralık|kiralik|kira|for rent)\b/i.test(titleStr) &&
    !/\b(satılık|satilik|for sale)\b/i.test(titleStr)
  ) {
    return true;
  }
  return false;
};

export const getInitialExclusivityIntent = (prop: RealEstateProperty): "rent" | "sale" => {
  return isRentalPortfolioProperty(prop) ? "rent" : "sale";
};

export const getInitialDeposit = (prop: RealEstateProperty): string => {
  const sym =
    prop.currency === "GBP"
      ? "GBP"
      : prop.currency === "USD"
      ? "USD"
      : prop.currency === "EUR"
      ? "EUR"
      : "TL";
  const depNum =
    Number(prop.deposit) > 0
      ? Number(prop.deposit)
      : Number((prop as any).sector_data?.deposit) || 0;
  if (depNum > 0) {
    return prop.listing_intent === "rent"
      ? `${depNum.toLocaleString("tr-TR")} ${sym}`
      : depNum.toLocaleString("tr-TR");
  }
  return prop.listing_intent === "rent" ? "1 Aylık Kira Bedeli" : "35.000";
};

export const getTemplateBadge = (templateId: string) => {
  if (templateId === "rental_commission_receipt") {
    return { label: "Kiracı ➔ Aracı (Makbuz)", bg: "bg-emerald-400 text-slate-950" };
  }
  if (templateId === "sales_commission_receipt") {
    return { label: "Mal Sahibi ➔ Aracı (Makbuz)", bg: "bg-emerald-400 text-slate-950" };
  }
  if (["sales_brokerage", "property_reservation_deposit", "offer_letter"].includes(templateId)) {
    return { label: "Alıcı ➔ Satıcı İmzalı", bg: "bg-amber-400 text-slate-950" };
  }
  if (templateId === "rental_agreement") {
    return { label: "Kiracı ➔ Mülk Sahibi", bg: "bg-amber-400 text-slate-950" };
  }
  if (templateId === "rental_deposit_agreement") {
    return { label: "Kiracı ➔ Emlakçı İmzalı", bg: "bg-amber-400 text-slate-950" };
  }
  if (templateId === "sales_deposit_agreement") {
    return { label: "Alıcı ➔ Komisyoncu", bg: "bg-amber-400 text-slate-950" };
  }
  if (templateId === "escrow_deposit_agreement") {
    return { label: "Alıcı ➔ Emanetçi", bg: "bg-indigo-300 text-slate-950" };
  }
  if (["exclusivity_agreement", "rental_authorization", "sales_authorization"].includes(templateId)) {
    return { label: "Mülk Sahibi ➔ Yetkili İmzalı", bg: "bg-emerald-400 text-slate-950" };
  }
  if (templateId === "eviction_undertaking") {
    return { label: "Kiracı İmzalı", bg: "bg-slate-300 text-slate-900" };
  }
  return null;
};

export const cleanShowingDetails = (rawShowing1: string, property: RealEstateProperty, fallback: string) => {
  if (rawShowing1 && property?.title && rawShowing1.includes(property.title)) {
    return rawShowing1
      .replace(property.title, resolvePropertyFeatureHighlight(property))
      .replace(/\s+-\s+-\s+/g, " - ")
      .trim();
  }
  return rawShowing1 || fallback;
};

export const printContractHtml = (title: string, html: string) => {
  const iframe = document.createElement("iframe");
  iframe.style.position = "absolute";
  iframe.style.width = "0px";
  iframe.style.height = "0px";
  iframe.style.border = "none";
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (doc) {
    doc.write(`
      <html>
        <head>
          <title>${title}</title>
          <style>
            body { font-family: sans-serif; background: white; margin: 40px; color: #1e293b; }
            @media print {
              body { margin: 0; padding: 20px; }
            }
          </style>
        </head>
        <body>
          ${html}
        </body>
      </html>
    `);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        document.body.removeChild(iframe);
      }, 1000);
    }, 500);
  }
};

export interface BuildSignUrlArgs {
  role: "buyer" | "seller" | "final";
  targetPropId: string | number;
  resolvedDocId: string;
  selectedTemplateId: string;
  clientName: string;
  clientPhone: string;
  clientIdentity: string;
  buyerIdType: string;
  ownerPhone: string;
  sellerIdentity: string;
  sellerIdType: string;
  commissionRate: string;
  splitRatio: string;
  contractDuration: string;
  evictionDate: string;
  depositAmount: string;
  rentDuration: string;
  paymentDay: string;
  kocanNo: string;
  paftaNo: string;
  adaNo: string;
  parselNo: string;
  customClauses: string;
  placeholderValues: ContractPlaceholderValues;
}

export const buildContractSignUrlHelper = (args: BuildSignUrlArgs): string => {
  const { placeholderValues } = args;
  const base = `${window.location.origin}/contract/sign/${args.targetPropId}`;
  const params = new URLSearchParams({
    docId: args.resolvedDocId,
    role: args.role === "final" ? "buyer" : args.role,
    view: args.role === "final" ? "final" : "sign",
    client: args.clientName || "",
    phone: args.clientPhone || "",
    identity: args.clientIdentity || "",
    buyerIdType: args.buyerIdType || "KKTC KİMLİK",
    ownerName: placeholderValues.ownerName || "",
    ownerPhone: args.ownerPhone || "",
    sellerIdentity: args.sellerIdentity || "",
    sellerIdType: args.sellerIdType || "KKTC Kimlik Kartı",
    templateId: args.selectedTemplateId,
    commissionRate: args.commissionRate || "",
    contractDate: placeholderValues.contractDate || "",
    splitRatio: args.splitRatio || "",
    contractDuration: args.contractDuration || "",
    evictionDate: args.evictionDate || "",
    depositAmount: args.depositAmount || "",
    rentDuration: args.rentDuration || "",
    paymentDay: args.paymentDay || "",
    // Rental & Authorization contract params
    exclusivityIntent: placeholderValues.exclusivityIntent || "sale",
    authPropertyCategory: placeholderValues.authPropertyCategory || "",
    authPropertyCategoryOther: placeholderValues.authPropertyCategoryOther || "",
    authServiceFeePayer: placeholderValues.authServiceFeePayer || "",
    authServiceFeeReceiver: placeholderValues.authServiceFeeReceiver || "",
    authShowingDayType: placeholderValues.authShowingDayType || "TÜMÜ",
    authShowingHours: placeholderValues.authShowingHours || "",
    authDurationDays: placeholderValues.authDurationDays || "",
    rentalPropertyDef: placeholderValues.rentalPropertyDef || "",
    authPropertyTypeFeatures: placeholderValues.authPropertyTypeFeatures || "",
    authAdvancePayment: placeholderValues.authAdvancePayment || "",
    authAnnualIncreaseRate: placeholderValues.authAnnualIncreaseRate || "",
    authTenantCriteria: placeholderValues.authTenantCriteria || "",
    authCopiesCount: placeholderValues.authCopiesCount || "",
    rentalUsagePurpose: placeholderValues.rentalUsagePurpose || "",
    rentalAddress: placeholderValues.propertyAddress || "",
    rentalDistrict: placeholderValues.rentalDistrict || "",
    rentalTownVillage: placeholderValues.rentalTownVillage || "",
    kocanNo: args.kocanNo || "",
    paftaNo: args.paftaNo || "",
    adaNo: args.adaNo || "",
    parselNo: args.parselNo || "",
    rentPriceRaw: String(placeholderValues.rentPriceRaw || ""),
    rentCurrency: placeholderValues.rentCurrency || "TL",
    rentPaymentMethod: placeholderValues.rentPaymentMethod || "Aylık Ödemeli",
    rentStartDate: placeholderValues.rentStartDate || "",
    rentEndDate: placeholderValues.rentEndDate || "",
    kaporaTenant2Info: placeholderValues.kaporaTenant2Info || "",
    kaporaTenant3Info: placeholderValues.kaporaTenant3Info || "",
    kaporaTotalRentAmount: placeholderValues.kaporaTotalRentAmount || "",
    kaporaDuesAmount: placeholderValues.kaporaDuesAmount || "",
    kaporaCommissionAmount: placeholderValues.kaporaCommissionAmount || "",
    kaporaPaidAmount: placeholderValues.kaporaPaidAmount || "",
    kaporaRemainingBalance: placeholderValues.kaporaRemainingBalance || "",
    kaporaBalanceDueDate: placeholderValues.kaporaBalanceDueDate || "",
    // Sales contract params
    salePropertyDetails: placeholderValues.salePropertyDetails || "",
    salePriceRaw: String(placeholderValues.salePriceRaw || ""),
    saleCurrency: placeholderValues.saleCurrency || "GBP",
    depositDate: placeholderValues.depositDate || "",
    deedTransferDate: placeholderValues.deedTransferDate || "",
    paymentDeadlineMonths: placeholderValues.paymentDeadlineMonths || "",
    gracePeriodDays: placeholderValues.gracePeriodDays || "",
    taxClauseText: placeholderValues.taxClauseText || "",
    witness1Name: placeholderValues.witness1Name || "",
    witness1Identity: placeholderValues.witness1Identity || "",
    witness2Name: placeholderValues.witness2Name || "",
    witness2Identity: placeholderValues.witness2Identity || "",
    // Sales Deposit / Kapora & Escrow Agreements params
    salesDepositPaidAmount: placeholderValues.salesDepositPaidAmount || "",
    salesDepositRemainingAmount: placeholderValues.salesDepositRemainingAmount || "",
    salesPaymentTerms: placeholderValues.salesPaymentTerms || "",
    reservationDays: placeholderValues.reservationDays || "",
    escrowDeadlineDays: placeholderValues.escrowDeadlineDays || "",
    // Offer letter params
    offerPrice: placeholderValues.offerPrice || "",
    viewingDate: placeholderValues.viewingDate || "",
    offerValidityPeriod: placeholderValues.offerValidityPeriod || "",
    offerFreeNotes: placeholderValues.offerFreeNotes || "",
    offerPropertyNature: placeholderValues.offerPropertyNature || "",
    offerPropertyDetails: placeholderValues.offerPropertyDetails || "",
    agentAndCompany: placeholderValues.agentAndCompany || "",
    authorizedPersonIdentity: placeholderValues.authorizedPersonIdentity || "",
    brokerAddress: placeholderValues.brokerAddress || "",
    clientAddress: placeholderValues.clientAddress || "",
    showingItem1Details: placeholderValues.showingItem1Details || "",
    showingItem1Price: placeholderValues.showingItem1Price || "",
    showingItem2Details: placeholderValues.showingItem2Details || "",
    showingItem2Price: placeholderValues.showingItem2Price || "",
    // Commission Receipt params
    commissionReceiptNo: placeholderValues.commissionReceiptNo || "",
    commissionReceiptAmount: placeholderValues.commissionReceiptAmount || "",
    commissionReceiptCurrency: placeholderValues.commissionReceiptCurrency || "",
    commissionAmountWords: placeholderValues.commissionAmountWords || "",
    commissionPaymentMethod: placeholderValues.commissionPaymentMethod || "",
    commissionPayerName: placeholderValues.commissionPayerName || "",
    commissionPayerIdentity: placeholderValues.commissionPayerIdentity || "",
    commissionPayerPhone: placeholderValues.commissionPayerPhone || "",
    commissionPayerRole: placeholderValues.commissionPayerRole || "",
    commissionBrokerTitle: placeholderValues.commissionBrokerTitle || "",
    commissionInvoiceNote: placeholderValues.commissionInvoiceNote || "",
    customClauses: args.customClauses || "",
  });
  return `${base}?${params.toString()}`;
};

export interface BuildPersistPayloadArgs {
  activeDocId: string;
  selectedTemplateId: string;
  exclusivityIntent: "rent" | "sale";
  currentTemplate: ContractTemplate;
  firstSignerLabel: string;
  secondSignerLabel: string;
  isBilateralContract: boolean;
  contractDate: string;
  clientName: string;
  clientIdentity: string;
  buyerIdType: string;
  clientPhone: string;
  clientAddress: string;
  ownerPhone: string;
  sellerIdentity: string;
  sellerIdType: string;
  commissionRate: string;
  isBuyerSigned: boolean;
  bSigImg: string;
  signingName: string;
  isSellerSigned: boolean;
  sSigImg: string;
  sellerSigningName: string;
  splitRatio: string;
  contractDuration: string;
  evictionDate: string;
  depositAmount: string;
  rentDuration: string;
  paymentDay: string;
  kocanNo: string;
  paftaNo: string;
  adaNo: string;
  parselNo: string;
  rentalAddress: string;
  authPropertyTypeFeatures: string;
  rentalPropertyDef: string;
  rentPriceInput: string;
  salePriceInput: string;
  rentCurrency: string;
  saleCurrency: string;
  property: RealEstateProperty;
  placeholderValues: ContractPlaceholderValues;
}

export const buildContractPersistPayloads = (args: BuildPersistPayloadArgs) => {
  const { placeholderValues } = args;
  const stage =
    args.isBuyerSigned && args.isSellerSigned
      ? "finalized"
      : args.isBuyerSigned
      ? "buyer_signed"
      : "draft";

  const effectiveTplTitle =
    args.selectedTemplateId === "exclusivity_agreement"
      ? args.exclusivityIntent === "rent"
        ? "Kiralık Gayrimenkul Tek Yetkili Kiralama Sözleşmesi"
        : "Satılık Gayrimenkul Yetkili Satış Sözleşmesi (Hizmet Bedeli Eklenerek)"
      : args.selectedTemplateId === "sales_authorization"
      ? "Satılık Gayrimenkul Yetkili Satış Sözleşmesi (Hizmet Bedeli Eklenerek)"
      : args.currentTemplate.titleTr;

  const docName =
    stage === "finalized"
      ? `FİNAL İMZALI ${effectiveTplTitle} (${args.firstSignerLabel}: ${args.clientName || args.firstSignerLabel} + ${args.secondSignerLabel}: ${placeholderValues.ownerName}) - ${formatTrDate(args.contractDate)}`
      : stage === "buyer_signed"
      ? args.isBilateralContract
        ? `1. İmza (${args.firstSignerLabel} Onaylı) ${effectiveTplTitle} - ${args.clientName || args.firstSignerLabel} [${args.secondSignerLabel} İmzası Bekleniyor] (${formatTrDate(args.contractDate)})`
        : `İMZALI ${effectiveTplTitle} - ${args.clientName || args.firstSignerLabel} (${formatTrDate(args.contractDate)})`
      : `${effectiveTplTitle} - ${args.clientName || "Taslak"} (${formatTrDate(args.contractDate)})`;

  const docRecord = {
    id: args.activeDocId,
    name: docName,
    category: "contract",
    file_url: "is_virtual_contract",
    upload_date: formatTrDate(args.contractDate),
    details: {
      templateId: args.selectedTemplateId,
      exclusivityIntent: placeholderValues.exclusivityIntent,
      authPropertyCategory: placeholderValues.authPropertyCategory,
      authPropertyCategoryOther: placeholderValues.authPropertyCategoryOther,
      authServiceFeePayer: placeholderValues.authServiceFeePayer,
      authServiceFeeReceiver: placeholderValues.authServiceFeeReceiver,
      authShowingDayType: placeholderValues.authShowingDayType,
      authShowingHours: placeholderValues.authShowingHours,
      authDurationDays: placeholderValues.authDurationDays,
      clientName: args.clientName,
      clientIdentity: args.clientIdentity,
      buyerIdType: args.buyerIdType,
      clientPhone: args.clientPhone,
      clientAddress: placeholderValues.clientAddress,
      ownerName: placeholderValues.ownerName,
      ownerPhone: args.ownerPhone,
      sellerIdentity: args.sellerIdentity,
      sellerIdType: args.sellerIdType,
      commissionRate: args.commissionRate,
      contractDate: args.contractDate,
      signed: args.isBuyerSigned,
      buyerSigned: args.isBuyerSigned,
      signingName: args.signingName || args.clientName,
      signatureImage: args.bSigImg,
      sellerSigned: args.isSellerSigned,
      sellerSigningName: args.sellerSigningName || placeholderValues.ownerName,
      sellerSignatureImage: args.sSigImg,
      contractStage: stage,
      splitRatio: args.splitRatio,
      contractDuration: args.contractDuration,
      evictionDate: args.evictionDate,
      depositAmount: args.depositAmount,
      rentDuration: args.rentDuration,
      paymentDay: args.paymentDay,
      rentalPropertyDef: placeholderValues.rentalPropertyDef,
      authPropertyTypeFeatures: placeholderValues.authPropertyTypeFeatures,
      authAdvancePayment: placeholderValues.authAdvancePayment,
      authAnnualIncreaseRate: placeholderValues.authAnnualIncreaseRate,
      authTenantCriteria: placeholderValues.authTenantCriteria,
      authCopiesCount: placeholderValues.authCopiesCount,
      rentalUsagePurpose: placeholderValues.rentalUsagePurpose,
      rentalAddress: placeholderValues.propertyAddress,
      rentalDistrict: placeholderValues.rentalDistrict,
      rentalTownVillage: placeholderValues.rentalTownVillage,
      kocanNo: args.kocanNo,
      paftaNo: args.paftaNo,
      adaNo: args.adaNo,
      parselNo: args.parselNo,
      rentPriceRaw: placeholderValues.rentPriceRaw,
      rentCurrency: placeholderValues.rentCurrency,
      rentPaymentMethod: placeholderValues.rentPaymentMethod,
      rentStartDate: placeholderValues.rentStartDate,
      rentEndDate: placeholderValues.rentEndDate,
      kaporaTenant2Info: placeholderValues.kaporaTenant2Info,
      kaporaTenant3Info: placeholderValues.kaporaTenant3Info,
      kaporaTotalRentAmount: placeholderValues.kaporaTotalRentAmount,
      kaporaDuesAmount: placeholderValues.kaporaDuesAmount,
      kaporaCommissionAmount: placeholderValues.kaporaCommissionAmount,
      kaporaPaidAmount: placeholderValues.kaporaPaidAmount,
      kaporaRemainingBalance: placeholderValues.kaporaRemainingBalance,
      kaporaBalanceDueDate: placeholderValues.kaporaBalanceDueDate,
      salePropertyDetails: placeholderValues.salePropertyDetails,
      salePriceRaw: placeholderValues.salePriceRaw,
      saleCurrency: placeholderValues.saleCurrency,
      depositDate: placeholderValues.depositDate,
      remainingAmountRaw: placeholderValues.remainingAmountRaw,
      deedTransferDate: placeholderValues.deedTransferDate,
      paymentDeadlineMonths: placeholderValues.paymentDeadlineMonths,
      gracePeriodDays: placeholderValues.gracePeriodDays,
      taxClauseText: placeholderValues.taxClauseText,
      witness1Name: placeholderValues.witness1Name,
      witness1Identity: placeholderValues.witness1Identity,
      witness2Name: placeholderValues.witness2Name,
      witness2Identity: placeholderValues.witness2Identity,
      salesDepositPaidAmount: placeholderValues.salesDepositPaidAmount,
      salesDepositRemainingAmount: placeholderValues.salesDepositRemainingAmount,
      salesPaymentTerms: placeholderValues.salesPaymentTerms,
      reservationDays: placeholderValues.reservationDays,
      escrowDeadlineDays: placeholderValues.escrowDeadlineDays,
      offerPropertyNature: placeholderValues.offerPropertyNature,
      offerPropertyDetails: placeholderValues.offerPropertyDetails,
      viewingDate: placeholderValues.viewingDate,
      agentAndCompany: placeholderValues.agentAndCompany,
      authorizedPersonIdentity: placeholderValues.authorizedPersonIdentity,
      brokerAddress: placeholderValues.brokerAddress,
      showingItem1Details: placeholderValues.showingItem1Details,
      showingItem1Price: placeholderValues.showingItem1Price,
      showingItem2Details: placeholderValues.showingItem2Details,
      showingItem2Price: placeholderValues.showingItem2Price,
      offerPrice: placeholderValues.offerPrice,
      offerValidityPeriod: placeholderValues.offerValidityPeriod,
      offerFreeNotes: placeholderValues.offerFreeNotes,
      customClauses: placeholderValues.customClauses,
      propertyLocation: placeholderValues.propertyLocation,
      isFurnishedRental: placeholderValues.isFurnishedRental,
      fixturePhotosCount: placeholderValues.fixturePhotosCount,
      fixturePhotos: placeholderValues.fixturePhotos,
      // Commission receipt details
      commissionReceiptNo: placeholderValues.commissionReceiptNo,
      commissionReceiptAmount: placeholderValues.commissionReceiptAmount,
      commissionReceiptCurrency: placeholderValues.commissionReceiptCurrency,
      commissionAmountWords: placeholderValues.commissionAmountWords,
      commissionPaymentMethod: placeholderValues.commissionPaymentMethod,
      commissionPayerName: placeholderValues.commissionPayerName,
      commissionPayerIdentity: placeholderValues.commissionPayerIdentity,
      commissionPayerPhone: placeholderValues.commissionPayerPhone,
      commissionPayerRole: placeholderValues.commissionPayerRole,
      commissionBrokerTitle: placeholderValues.commissionBrokerTitle,
      commissionInvoiceNote: placeholderValues.commissionInvoiceNote,
    },
  };

  const isRentAuthFlow =
    args.selectedTemplateId === "rental_authorization" ||
    args.selectedTemplateId === "exclusivity_agreement";

  const prePortfolioMeta = {
    templateId: args.selectedTemplateId,
    listingIntent: isRentAuthFlow ? "rent" : "sale",
    address: placeholderValues.propertyAddress || args.rentalAddress || args.property.address || "",
    propertyTypeFeatures:
      args.selectedTemplateId === "exclusivity_agreement" ||
      args.selectedTemplateId === "sales_authorization"
        ? `${placeholderValues.authPropertyCategory || "APT.DAİRESİ"}${
            placeholderValues.authPropertyCategoryOther
              ? ` (${placeholderValues.authPropertyCategoryOther})`
              : ""
          }`
        : placeholderValues.authPropertyTypeFeatures ||
          args.authPropertyTypeFeatures ||
          args.rentalPropertyDef ||
          "Konut / Gayrimenkul",
    price: isRentAuthFlow
      ? parseInt(String(args.rentPriceInput || "0").replace(/[^\d]/g, ""), 10) ||
        Number(args.property.price || 0)
      : parseInt(String(args.salePriceInput || "0").replace(/[^\d]/g, ""), 10) ||
        Number(args.property.price || 0),
    currency: isRentAuthFlow
      ? args.rentCurrency === "TL"
        ? "TRY"
        : args.rentCurrency || "GBP"
      : args.saleCurrency || args.property.currency || "GBP",
    deposit: args.depositAmount,
    kocanNo: args.kocanNo,
    paftaNo: args.paftaNo,
    adaNo: args.adaNo,
    parselNo: args.parselNo,
    district: placeholderValues.rentalDistrict,
    townVillage: placeholderValues.rentalTownVillage,
    ownerName: args.clientName || resolveOwnerName(args.property),
    ownerPhone: args.clientPhone || resolveOwnerPhone(args.property),
    ownerIdentity: args.clientIdentity || resolveOwnerIdentity(args.property),
    ownerAddress: args.clientAddress || "",
  };

  return { docRecord, prePortfolioMeta };
};
