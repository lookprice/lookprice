import {
  contractTemplates,
  computeRemainingSaleAmount,
  buildDefaultSalePropertyDetails,
  buildDefaultRentalPropertyMeta,
  buildDefaultShowingPropertyDetails,
  resolvePropertyFeatureHighlight,
  resolveOfficialPropertyTitle,
} from "../../utils/contractTemplates";
import { formatPhoneForWhatsApp, formatDateTR } from "../../utils/formatUtils";

export const parseContractSignParams = (searchParams: URLSearchParams) => ({
  docIdParam: searchParams.get("docId") || "",
  roleParam: (searchParams.get("role") || "buyer") as "buyer" | "seller",
  viewParam: searchParams.get("view") || "sign",
  clientNameParam: searchParams.get("client") || "",
  clientPhoneParam: searchParams.get("phone") || "",
  clientIdentityParam: searchParams.get("identity") || "",
  buyerIdTypeParam: searchParams.get("buyerIdType") || "KKTC KİMLİK",
  ownerNameParam: searchParams.get("ownerName") || "",
  ownerPhoneParam: searchParams.get("ownerPhone") || "",
  sellerIdentityParam: searchParams.get("sellerIdentity") || "",
  sellerIdTypeParam: searchParams.get("sellerIdType") || "KKTC Kimlik Kartı",
  templateIdParam: searchParams.get("templateId") || "",
  contractTypeParam: searchParams.get("contractType") || "",
  commissionRateParam: searchParams.get("commissionRate") || "5",
  contractDateParam: formatDateTR(searchParams.get("contractDate") || new Date()),
  splitRatioParam: searchParams.get("splitRatio") || "",
  contractDurationParam: searchParams.get("contractDuration") || "",
  evictionDateParam: searchParams.get("evictionDate") || "",
  depositAmountParam: searchParams.get("depositAmount") || "",
  rentDurationParam: searchParams.get("rentDuration") || "",
  paymentDayParam: searchParams.get("paymentDay") || "",
  partnerIdParam: searchParams.get("partnerId") || "",
  exclusivityIntentParam: searchParams.get("exclusivityIntent") || "",
  authPropertyCategoryParam: searchParams.get("authPropertyCategory") || "",
  authPropertyCategoryOtherParam: searchParams.get("authPropertyCategoryOther") || "",
  authServiceFeePayerParam: searchParams.get("authServiceFeePayer") || "",
  authServiceFeeReceiverParam: searchParams.get("authServiceFeeReceiver") || "",
  authShowingDayTypeParam: searchParams.get("authShowingDayType") || "",
  authShowingHoursParam: searchParams.get("authShowingHours") || "",
  authDurationDaysParam: searchParams.get("authDurationDays") || "",
  rentalPropertyDefParam: searchParams.get("rentalPropertyDef") || "",
  authPropertyTypeFeaturesParam: searchParams.get("authPropertyTypeFeatures") || "",
  authAdvancePaymentParam: searchParams.get("authAdvancePayment") || "",
  authAnnualIncreaseRateParam: searchParams.get("authAnnualIncreaseRate") || "",
  authTenantCriteriaParam: searchParams.get("authTenantCriteria") || "",
  authCopiesCountParam: searchParams.get("authCopiesCount") || "",
  rentalUsagePurposeParam: searchParams.get("rentalUsagePurpose") || "",
  rentalAddressParam: searchParams.get("rentalAddress") || "",
  rentalDistrictParam: searchParams.get("rentalDistrict") || "",
  rentalTownVillageParam: searchParams.get("rentalTownVillage") || "",
  kocanNoParam: searchParams.get("kocanNo") || "",
  paftaNoParam: searchParams.get("paftaNo") || "",
  adaNoParam: searchParams.get("adaNo") || "",
  parselNoParam: searchParams.get("parselNo") || "",
  rentPriceRawParam: searchParams.get("rentPriceRaw") || "",
  rentCurrencyParam: searchParams.get("rentCurrency") || "",
  rentPaymentMethodParam: searchParams.get("rentPaymentMethod") || "",
  rentStartDateParam: searchParams.get("rentStartDate") || "",
  rentEndDateParam: searchParams.get("rentEndDate") || "",
  kaporaTenant2InfoParam: searchParams.get("kaporaTenant2Info") || "",
  kaporaTenant3InfoParam: searchParams.get("kaporaTenant3Info") || "",
  kaporaTotalRentAmountParam: searchParams.get("kaporaTotalRentAmount") || "",
  kaporaDuesAmountParam: searchParams.get("kaporaDuesAmount") || "",
  kaporaCommissionAmountParam: searchParams.get("kaporaCommissionAmount") || "",
  kaporaPaidAmountParam: searchParams.get("kaporaPaidAmount") || "",
  kaporaRemainingBalanceParam: searchParams.get("kaporaRemainingBalance") || "",
  kaporaBalanceDueDateParam: searchParams.get("kaporaBalanceDueDate") || "",
  salePropertyDetailsParam: searchParams.get("salePropertyDetails") || "",
  salePriceRawParam: searchParams.get("salePriceRaw") || "",
  saleCurrencyParam: searchParams.get("saleCurrency") || "",
  depositDateParam: searchParams.get("depositDate") || "",
  deedTransferDateParam: searchParams.get("deedTransferDate") || "",
  paymentDeadlineMonthsParam: searchParams.get("paymentDeadlineMonths") || "",
  gracePeriodDaysParam: searchParams.get("gracePeriodDays") || "",
  taxClauseTextParam: searchParams.get("taxClauseText") || "",
  witness1NameParam: searchParams.get("witness1Name") || "",
  witness1IdentityParam: searchParams.get("witness1Identity") || "",
  witness2NameParam: searchParams.get("witness2Name") || "",
  witness2IdentityParam: searchParams.get("witness2Identity") || "",
  salesDepositPaidAmountParam: searchParams.get("salesDepositPaidAmount") || "",
  salesDepositRemainingAmountParam: searchParams.get("salesDepositRemainingAmount") || "",
  salesPaymentTermsParam: searchParams.get("salesPaymentTerms") || "",
  reservationDaysParam: searchParams.get("reservationDays") || "",
  escrowDeadlineDaysParam: searchParams.get("escrowDeadlineDays") || "",
  offerPriceParam: searchParams.get("offerPrice") || "",
  viewingDateParam: searchParams.get("viewingDate") || "",
  offerValidityPeriodParam: searchParams.get("offerValidityPeriod") || "",
  offerFreeNotesParam: searchParams.get("offerFreeNotes") || "",
  offerPropertyNatureParam: searchParams.get("offerPropertyNature") || "",
  offerPropertyDetailsParam: searchParams.get("offerPropertyDetails") || "",
  agentAndCompanyParam: searchParams.get("agentAndCompany") || "",
  customClausesParam: searchParams.get("customClauses") || "",
  authorizedPersonNameParam: searchParams.get("authorizedPersonName") || "",
  authorizedPersonIdentityParam: searchParams.get("authorizedPersonIdentity") || "",
  authorizedPersonIdTypeParam: searchParams.get("authorizedPersonIdType") || "",
  consultantIdTypeParam: searchParams.get("consultantIdType") || "",
  officeSplitRateParam: searchParams.get("officeSplitRate") || "",
  consultantSplitRateParam: searchParams.get("consultantSplitRate") || "",
  externalOfficeSplitRateParam: searchParams.get("externalOfficeSplitRate") || "",
  externalInternalOfficeRateParam: searchParams.get("externalInternalOfficeRate") || "",
  externalInternalConsultantRateParam: searchParams.get("externalInternalConsultantRate") || "",
  noticePeriodDaysParam: searchParams.get("noticePeriodDays") || "",
  storeNameParam: searchParams.get("storeName") || "",
  storePhoneParam: searchParams.get("storePhone") || "",
  brokerAddressParam: searchParams.get("brokerAddress") || "",
  clientAddressParam: searchParams.get("clientAddress") || "",
  showingItem1DetailsParam: searchParams.get("showingItem1Details") || "",
  showingItem1PriceParam: searchParams.get("showingItem1Price") || "",
  showingItem2DetailsParam: searchParams.get("showingItem2Details") || "",
  showingItem2PriceParam: searchParams.get("showingItem2Price") || "",
  commissionAmountWordsParam: searchParams.get("commissionAmountWords") || "",
  commissionPaymentMethodParam: searchParams.get("commissionPaymentMethod") || "",
  commissionBrokerTitleParam: searchParams.get("commissionBrokerTitle") || "",
  commissionPayerNameParam: searchParams.get("commissionPayerName") || "",
  commissionPayerIdentityParam: searchParams.get("commissionPayerIdentity") || "",
  commissionPayerPhoneParam: searchParams.get("commissionPayerPhone") || "",
  commissionPayerRoleParam: searchParams.get("commissionPayerRole") || "",
  commissionReceiptNoParam: searchParams.get("commissionReceiptNo") || "",
});

export type ContractSignParams = ReturnType<typeof parseContractSignParams>;

export const buildApproveSignPayload = (args: {
  p: ContractSignParams;
  itemData: any;
  savedDocDetails: any;
  activeDocId: string;
  isSellerMode: boolean;
  isVehicle: boolean;
  isFurnishedRental: boolean;
  effectiveTemplateId: string;
  effectiveDepositAmount: string;
  resolvedRegionLabel: string;
  fixturePhotosList: any[];
  storeName: string;
  clientName: string;
  clientIdentity: string;
  buyerIdType: string;
  clientPhone: string;
  resolvedOwnerName: string;
  resolvedOwnerPhone: string;
  sellerIdentity: string;
  sellerIdType: string;
  sellerSigned: boolean;
  signatureImage: string;
  sellerSignatureImage: string;
  signatureImgData: string;
  finalOtp: string;
}) => {
  const {
    p,
    itemData,
    savedDocDetails,
    activeDocId,
    isSellerMode,
    isVehicle,
    isFurnishedRental,
    effectiveTemplateId,
    effectiveDepositAmount,
    resolvedRegionLabel,
    fixturePhotosList,
    storeName,
    clientName,
    clientIdentity,
    buyerIdType,
    clientPhone,
    resolvedOwnerName,
    resolvedOwnerPhone,
    sellerIdentity,
    sellerIdType,
    sellerSigned,
    signatureImage,
    sellerSignatureImage,
    signatureImgData,
    finalOtp,
  } = args;

  return {
    docId: activeDocId || p.docIdParam || undefined,
    signerRole: isSellerMode ? "seller" : "buyer",
    clientName,
    clientIdentity,
    buyerIdType,
    clientPhone,
    ownerName: resolvedOwnerName,
    ownerPhone: resolvedOwnerPhone,
    sellerIdentity,
    sellerIdType,
    sellerSigned: isSellerMode ? true : sellerSigned,
    sellerSigningName: isSellerMode ? resolvedOwnerName : undefined,
    sellerSignatureImage: isSellerMode ? signatureImgData : sellerSignatureImage,
    commissionRate: isVehicle ? undefined : p.commissionRateParam || savedDocDetails?.commissionRate || "5",
    templateId: isVehicle ? undefined : effectiveTemplateId,
    contractType: isVehicle ? p.contractTypeParam || "consignment" : undefined,
    displayName: storeName,
    signatureImage: isSellerMode ? signatureImage : signatureImgData,
    decision: "approved",
    fixtureApproved: isFurnishedRental,
    depositAmount: effectiveDepositAmount,
    rentDuration: p.rentDurationParam || savedDocDetails?.rentDuration || "1 (Bir) Yıl",
    paymentDay: p.paymentDayParam || savedDocDetails?.paymentDay || "Her Ayın En Geç 5 (Beş)’inde Ödenecektir.",
    splitRatio: p.splitRatioParam || savedDocDetails?.splitRatio,
    contractDuration: p.contractDurationParam || savedDocDetails?.contractDuration,
    evictionDate: p.evictionDateParam || savedDocDetails?.evictionDate,
    exclusivityIntent:
      p.exclusivityIntentParam ||
      savedDocDetails?.exclusivityIntent ||
      (itemData?.listing_intent === "rent" ? "rent" : "sale"),
    authPropertyCategory: p.authPropertyCategoryParam || savedDocDetails?.authPropertyCategory,
    authPropertyCategoryOther: p.authPropertyCategoryOtherParam || savedDocDetails?.authPropertyCategoryOther,
    authServiceFeePayer: p.authServiceFeePayerParam || savedDocDetails?.authServiceFeePayer || clientName,
    authServiceFeeReceiver: p.authServiceFeeReceiverParam || savedDocDetails?.authServiceFeeReceiver || resolvedOwnerName,
    authShowingDayType: p.authShowingDayTypeParam || savedDocDetails?.authShowingDayType || "TÜMÜ",
    authShowingHours: p.authShowingHoursParam || savedDocDetails?.authShowingHours || "09:00 - 18:00",
    authDurationDays: p.authDurationDaysParam || savedDocDetails?.authDurationDays || "90 (Doksan)",
    rentalPropertyDef: p.rentalPropertyDefParam || savedDocDetails?.rentalPropertyDef,
    authPropertyTypeFeatures:
      p.authPropertyTypeFeaturesParam ||
      savedDocDetails?.authPropertyTypeFeatures ||
      p.rentalPropertyDefParam ||
      savedDocDetails?.rentalPropertyDef,
    authAdvancePayment: p.authAdvancePaymentParam || savedDocDetails?.authAdvancePayment,
    authAnnualIncreaseRate: p.authAnnualIncreaseRateParam || savedDocDetails?.authAnnualIncreaseRate,
    authTenantCriteria: p.authTenantCriteriaParam || savedDocDetails?.authTenantCriteria,
    authCopiesCount: p.authCopiesCountParam || savedDocDetails?.authCopiesCount,
    rentalUsagePurpose: p.rentalUsagePurposeParam || savedDocDetails?.rentalUsagePurpose,
    rentalAddress: p.rentalAddressParam || savedDocDetails?.rentalAddress || itemData?.address,
    rentalDistrict: p.rentalDistrictParam || savedDocDetails?.rentalDistrict,
    rentalTownVillage: p.rentalTownVillageParam || savedDocDetails?.rentalTownVillage,
    kocanNo: p.kocanNoParam || savedDocDetails?.kocanNo,
    paftaNo: p.paftaNoParam || savedDocDetails?.paftaNo,
    adaNo: p.adaNoParam || savedDocDetails?.adaNo,
    parselNo: p.parselNoParam || savedDocDetails?.parselNo,
    rentPriceRaw: p.rentPriceRawParam || savedDocDetails?.rentPriceRaw || itemData?.price,
    rentCurrency:
      p.rentCurrencyParam ||
      savedDocDetails?.rentCurrency ||
      (itemData?.currency === "TRY" ? "TL" : itemData?.currency || "TL"),
    rentPaymentMethod: p.rentPaymentMethodParam || savedDocDetails?.rentPaymentMethod || "Aylık Ödemeli",
    rentStartDate: p.rentStartDateParam || savedDocDetails?.rentStartDate || p.contractDateParam,
    rentEndDate: p.rentEndDateParam || savedDocDetails?.rentEndDate,
    kaporaTenant2Info: p.kaporaTenant2InfoParam || savedDocDetails?.kaporaTenant2Info,
    kaporaTenant3Info: p.kaporaTenant3InfoParam || savedDocDetails?.kaporaTenant3Info,
    kaporaTotalRentAmount: p.kaporaTotalRentAmountParam || savedDocDetails?.kaporaTotalRentAmount,
    kaporaDuesAmount: p.kaporaDuesAmountParam || savedDocDetails?.kaporaDuesAmount,
    kaporaCommissionAmount: p.kaporaCommissionAmountParam || savedDocDetails?.kaporaCommissionAmount,
    kaporaPaidAmount: p.kaporaPaidAmountParam || savedDocDetails?.kaporaPaidAmount,
    kaporaRemainingBalance: p.kaporaRemainingBalanceParam || savedDocDetails?.kaporaRemainingBalance,
    kaporaBalanceDueDate: p.kaporaBalanceDueDateParam || savedDocDetails?.kaporaBalanceDueDate,
    salePropertyDetails:
      p.salePropertyDetailsParam ||
      savedDocDetails?.salePropertyDetails ||
      buildDefaultSalePropertyDetails(itemData),
    salePriceRaw: p.salePriceRawParam || savedDocDetails?.salePriceRaw || itemData?.price,
    saleCurrency: p.saleCurrencyParam || savedDocDetails?.saleCurrency || itemData?.currency || "GBP",
    depositDate: p.depositDateParam || savedDocDetails?.depositDate || p.contractDateParam,
    deedTransferDate: p.deedTransferDateParam || savedDocDetails?.deedTransferDate,
    paymentDeadlineMonths: p.paymentDeadlineMonthsParam || savedDocDetails?.paymentDeadlineMonths || "4 (dört) ay",
    gracePeriodDays: p.gracePeriodDaysParam || savedDocDetails?.gracePeriodDays || "14",
    taxClauseText: p.taxClauseTextParam || savedDocDetails?.taxClauseText,
    witness1Name: p.witness1NameParam || savedDocDetails?.witness1Name,
    witness1Identity: p.witness1IdentityParam || savedDocDetails?.witness1Identity,
    witness2Name: p.witness2NameParam || savedDocDetails?.witness2Name,
    witness2Identity: p.witness2IdentityParam || savedDocDetails?.witness2Identity,
    salesDepositPaidAmount: p.salesDepositPaidAmountParam || savedDocDetails?.salesDepositPaidAmount || effectiveDepositAmount,
    salesDepositRemainingAmount:
      p.salesDepositRemainingAmountParam ||
      savedDocDetails?.salesDepositRemainingAmount ||
      computeRemainingSaleAmount(
        p.salePriceRawParam || savedDocDetails?.salePriceRaw || itemData?.price,
        effectiveDepositAmount
      ),
    salesPaymentTerms: p.salesPaymentTermsParam || savedDocDetails?.salesPaymentTerms || "Tapu devrinde hepsi ödenecektir.",
    reservationDays: p.reservationDaysParam || savedDocDetails?.reservationDays || "15 (on beş)",
    escrowDeadlineDays: p.escrowDeadlineDaysParam || savedDocDetails?.escrowDeadlineDays || "15",
    offerPrice: p.offerPriceParam || savedDocDetails?.offerPrice,
    viewingDate: p.viewingDateParam || savedDocDetails?.viewingDate,
    offerValidityPeriod: p.offerValidityPeriodParam || savedDocDetails?.offerValidityPeriod,
    offerFreeNotes: p.offerFreeNotesParam || savedDocDetails?.offerFreeNotes,
    offerPropertyNature: p.offerPropertyNatureParam || savedDocDetails?.offerPropertyNature,
    offerPropertyDetails: p.offerPropertyDetailsParam || savedDocDetails?.offerPropertyDetails,
    agentAndCompany: p.agentAndCompanyParam || savedDocDetails?.agentAndCompany || storeName,
    authorizedPersonIdentity: p.authorizedPersonIdentityParam || savedDocDetails?.authorizedPersonIdentity,
    brokerAddress: p.brokerAddressParam || savedDocDetails?.brokerAddress || itemData?.store_address,
    clientAddress: p.clientAddressParam || savedDocDetails?.clientAddress,
    showingItem1Details:
      p.showingItem1DetailsParam ||
      (savedDocDetails?.showingItem1Details &&
      itemData.title &&
      savedDocDetails.showingItem1Details.includes(itemData.title)
        ? savedDocDetails.showingItem1Details
            .replace(itemData.title, resolvePropertyFeatureHighlight(itemData))
            .replace(/\s+-\s+-\s+/g, " - ")
            .trim()
        : savedDocDetails?.showingItem1Details) ||
      buildDefaultShowingPropertyDetails(itemData),
    showingItem1Price: p.showingItem1PriceParam || savedDocDetails?.showingItem1Price,
    showingItem2Details: p.showingItem2DetailsParam || savedDocDetails?.showingItem2Details,
    showingItem2Price: p.showingItem2PriceParam || savedDocDetails?.showingItem2Price,
    customClauses: p.customClausesParam || savedDocDetails?.customClauses,
    propertyLocation: resolvedRegionLabel,
    isFurnishedRental,
    fixturePhotosCount: fixturePhotosList.length,
    fixturePhotos: fixturePhotosList,
    otpCode: finalOtp,
    partnerId: p.partnerIdParam || undefined,
  };
};

export const buildRenderedContractContent = (args: {
  p: ContractSignParams;
  itemData: any;
  savedDocDetails: any;
  isVehicle: boolean;
  effectiveTemplateId: string;
  effectiveDepositAmount: string;
  isFurnishedRental: boolean;
  fixturePhotosList: any[];
  storeName: string;
  symbol: string;
  clientName: string;
  clientIdentity: string;
  buyerIdType: string;
  clientPhone: string;
  resolvedOwnerName: string;
  resolvedOwnerPhone: string;
  sellerIdentity: string;
  sellerIdType: string;
  signed: boolean;
  signatureImage: string;
  sellerSigned: boolean;
  sellerSignatureImage: string;
}) => {
  const {
    p,
    itemData,
    savedDocDetails,
    isVehicle,
    effectiveTemplateId,
    effectiveDepositAmount,
    isFurnishedRental,
    fixturePhotosList,
    storeName,
    symbol,
    clientName,
    clientIdentity,
    buyerIdType,
    clientPhone,
    resolvedOwnerName,
    resolvedOwnerPhone,
    sellerIdentity,
    sellerIdType,
    signed,
    signatureImage,
    sellerSigned,
    sellerSignatureImage,
  } = args;

  let dynamicContractTitle = "";
  if (isVehicle) {
    if (p.contractTypeParam === "consignment") {
      dynamicContractTitle = "Araç Emanet & Konsinye Sözleşmesi";
    } else if (p.contractTypeParam === "reservation") {
      dynamicContractTitle = "Araç Rezervasyon Protokolü";
    } else {
      dynamicContractTitle = "Araç Emanet & Satış Aracılık Protokolü";
    }
  } else {
    const matchedTemplate = contractTemplates.find((t) => t.id === effectiveTemplateId);
    const resolvedExclusivityIntent =
      p.exclusivityIntentParam ||
      savedDocDetails?.exclusivityIntent ||
      (itemData?.listing_intent === "rent" ? "rent" : "sale");
    dynamicContractTitle =
      effectiveTemplateId === "exclusivity_agreement" && resolvedExclusivityIntent === "rent"
        ? "Kiralık Gayrimenkul Tek Yetkili Kiralama Sözleşmesi"
        : matchedTemplate
        ? matchedTemplate.titleTr
        : "Satış Sözleşmesi";
  }

  let renderedContractHtml = "";
  if (!isVehicle && itemData) {
    const matchedTemplate = contractTemplates.find((t) => t.id === effectiveTemplateId);
    if (matchedTemplate) {
      const formattedPriceNum = itemData.price
        ? new Intl.NumberFormat("tr-TR").format(Math.round(itemData.price))
        : "0";
      const resolvedSalePriceRaw = p.salePriceRawParam || savedDocDetails?.salePriceRaw || formattedPriceNum;
      const resolvedSaleCurr = p.saleCurrencyParam || savedDocDetails?.saleCurrency || itemData.currency || "GBP";
      const rMeta = buildDefaultRentalPropertyMeta(itemData);

      const values = {
        clientName: clientName || savedDocDetails?.clientName || "..................................................",
        clientIdentity: clientIdentity || savedDocDetails?.clientIdentity || "..................................................",
        buyerIdType: buyerIdType || savedDocDetails?.buyerIdType || (effectiveTemplateId === "rental_agreement" ? "TC kimlik" : "KKTC KİMLİK"),
        clientPhone: clientPhone || savedDocDetails?.clientPhone || "..................................................",
        ownerName: resolvedOwnerName,
        ownerPhone: resolvedOwnerPhone,
        sellerIdentity: sellerIdentity || savedDocDetails?.sellerIdentity || "..................................................",
        sellerIdType: sellerIdType || savedDocDetails?.sellerIdType || (effectiveTemplateId === "rental_agreement" ? "KKTC kimlik" : "KKTC Kimlik Kartı"),
        storeName,
        propertyTitle: resolveOfficialPropertyTitle(itemData),
        propertyPrice: `${formattedPriceNum} ${symbol}`,
        propertyBlockPlot: itemData.block_plot,
        commissionRate:
          itemData.listing_intent === "rent"
            ? p.commissionRateParam || savedDocDetails?.commissionRate || "1 Aylık Kira"
            : (p.commissionRateParam || savedDocDetails?.commissionRate || "5").includes("%")
            ? p.commissionRateParam || savedDocDetails?.commissionRate || "%5"
            : `%${p.commissionRateParam || savedDocDetails?.commissionRate || "5"}`,
        contractDate: savedDocDetails?.contractDate || p.contractDateParam,
        propertyAddress:
          p.rentalAddressParam || savedDocDetails?.rentalAddress || itemData.address || rMeta.rentalAddress || "Belirtilmemiş adres",
        splitRatio: p.splitRatioParam || savedDocDetails?.splitRatio || "",
        contractDuration: p.contractDurationParam || savedDocDetails?.contractDuration || "",
        evictionDate: p.evictionDateParam || savedDocDetails?.evictionDate || "",
        depositAmount: effectiveDepositAmount,
        rentDuration: p.rentDurationParam || savedDocDetails?.rentDuration || "1 (Bir) Yıl",
        paymentDay: p.paymentDayParam || savedDocDetails?.paymentDay || "Her Ayın En Geç 5 (Beş)’inde Ödenecektir.",
        exclusivityIntent: (p.exclusivityIntentParam ||
          savedDocDetails?.exclusivityIntent ||
          (itemData.listing_intent === "rent" ? "rent" : "sale")) as "rent" | "sale",
        authPropertyCategory: p.authPropertyCategoryParam || savedDocDetails?.authPropertyCategory || "APT.DAİRESİ",
        authPropertyCategoryOther: p.authPropertyCategoryOtherParam || savedDocDetails?.authPropertyCategoryOther || "",
        authServiceFeePayer:
          p.authServiceFeePayerParam || savedDocDetails?.authServiceFeePayer || clientName || savedDocDetails?.clientName || "",
        authServiceFeeReceiver:
          p.authServiceFeeReceiverParam || savedDocDetails?.authServiceFeeReceiver || resolvedOwnerName || storeName,
        authShowingDayType: p.authShowingDayTypeParam || savedDocDetails?.authShowingDayType || "TÜMÜ",
        authShowingHours: p.authShowingHoursParam || savedDocDetails?.authShowingHours || "09:00 - 18:00",
        authDurationDays: p.authDurationDaysParam || savedDocDetails?.authDurationDays || "90 (Doksan)",
        rentalPropertyDef: p.rentalPropertyDefParam || savedDocDetails?.rentalPropertyDef || rMeta.rentalPropertyDef,
        authPropertyTypeFeatures:
          p.authPropertyTypeFeaturesParam ||
          savedDocDetails?.authPropertyTypeFeatures ||
          p.rentalPropertyDefParam ||
          savedDocDetails?.rentalPropertyDef ||
          rMeta.rentalPropertyDef,
        authAdvancePayment: p.authAdvancePaymentParam || savedDocDetails?.authAdvancePayment || "1 Aylık Kira Bedeli",
        authAnnualIncreaseRate: p.authAnnualIncreaseRateParam || savedDocDetails?.authAnnualIncreaseRate || "%10",
        authTenantCriteria:
          p.authTenantCriteriaParam ||
          savedDocDetails?.authTenantCriteria ||
          "Düzenli gelir sahibi, kurumsal çalışan veya aile",
        authCopiesCount: p.authCopiesCountParam || savedDocDetails?.authCopiesCount || "2 (İki)",
        rentalUsagePurpose: p.rentalUsagePurposeParam || savedDocDetails?.rentalUsagePurpose || rMeta.rentalUsagePurpose,
        rentalDistrict: p.rentalDistrictParam || savedDocDetails?.rentalDistrict || rMeta.rentalDistrict,
        rentalTownVillage: p.rentalTownVillageParam || savedDocDetails?.rentalTownVillage || rMeta.rentalTownVillage,
        kocanNo: p.kocanNoParam || savedDocDetails?.kocanNo || rMeta.kocanNo,
        paftaNo: p.paftaNoParam || savedDocDetails?.paftaNo || rMeta.paftaNo,
        adaNo: p.adaNoParam || savedDocDetails?.adaNo || rMeta.adaNo,
        parselNo: p.parselNoParam || savedDocDetails?.parselNo || rMeta.parselNo,
        rentPriceRaw: p.rentPriceRawParam || savedDocDetails?.rentPriceRaw || formattedPriceNum,
        rentCurrency:
          p.rentCurrencyParam ||
          savedDocDetails?.rentCurrency ||
          (itemData.currency === "TRY" ? "TL" : itemData.currency || "TL"),
        rentPaymentMethod: p.rentPaymentMethodParam || savedDocDetails?.rentPaymentMethod || "Aylık Ödemeli",
        rentStartDate:
          p.rentStartDateParam || savedDocDetails?.rentStartDate || savedDocDetails?.contractDate || p.contractDateParam,
        rentEndDate: p.rentEndDateParam || savedDocDetails?.rentEndDate || "",
        kaporaTenant2Info: p.kaporaTenant2InfoParam || savedDocDetails?.kaporaTenant2Info || "",
        kaporaTenant3Info: p.kaporaTenant3InfoParam || savedDocDetails?.kaporaTenant3Info || "",
        kaporaTotalRentAmount: p.kaporaTotalRentAmountParam || savedDocDetails?.kaporaTotalRentAmount || "",
        kaporaDuesAmount: p.kaporaDuesAmountParam || savedDocDetails?.kaporaDuesAmount || "Aylık 300 TL",
        kaporaCommissionAmount: p.kaporaCommissionAmountParam || savedDocDetails?.kaporaCommissionAmount || "1 Kira Bedeli",
        kaporaPaidAmount: p.kaporaPaidAmountParam || savedDocDetails?.kaporaPaidAmount || formattedPriceNum,
        kaporaRemainingBalance: p.kaporaRemainingBalanceParam || savedDocDetails?.kaporaRemainingBalance || "",
        kaporaBalanceDueDate: p.kaporaBalanceDueDateParam || savedDocDetails?.kaporaBalanceDueDate || p.contractDateParam,
        salePropertyDetails:
          p.salePropertyDetailsParam || savedDocDetails?.salePropertyDetails || buildDefaultSalePropertyDetails(itemData),
        salePriceRaw: resolvedSalePriceRaw,
        saleCurrency: resolvedSaleCurr,
        depositDate: p.depositDateParam || savedDocDetails?.depositDate || p.contractDateParam,
        remainingAmountRaw: computeRemainingSaleAmount(resolvedSalePriceRaw, effectiveDepositAmount),
        deedTransferDate: p.deedTransferDateParam || savedDocDetails?.deedTransferDate || "",
        paymentDeadlineMonths: p.paymentDeadlineMonthsParam || savedDocDetails?.paymentDeadlineMonths || "4 (dört) ay",
        gracePeriodDays: p.gracePeriodDaysParam || savedDocDetails?.gracePeriodDays || "14",
        taxClauseText:
          p.taxClauseTextParam ||
          savedDocDetails?.taxClauseText ||
          "Satıcı Belediye Emlak Vergisi (varsa KDV yi) ve Stopaj Ödeyecek, Alıcı ise Tapu Devir Harcı’nı ödeyecektir.",
        witness1Name: p.witness1NameParam || savedDocDetails?.witness1Name || "Emrah CEYHAN",
        witness1Identity: p.witness1IdentityParam || savedDocDetails?.witness1Identity || "1170237140",
        witness2Name: p.witness2NameParam || savedDocDetails?.witness2Name || "",
        witness2Identity: p.witness2IdentityParam || savedDocDetails?.witness2Identity || "",
        salesDepositPaidAmount:
          p.salesDepositPaidAmountParam || savedDocDetails?.salesDepositPaidAmount || effectiveDepositAmount || formattedPriceNum,
        salesDepositRemainingAmount:
          p.salesDepositRemainingAmountParam ||
          savedDocDetails?.salesDepositRemainingAmount ||
          computeRemainingSaleAmount(resolvedSalePriceRaw, effectiveDepositAmount),
        salesPaymentTerms: p.salesPaymentTermsParam || savedDocDetails?.salesPaymentTerms || "Tapu devrinde hepsi ödenecektir.",
        reservationDays: p.reservationDaysParam || savedDocDetails?.reservationDays || "15 (on beş)",
        escrowDeadlineDays: p.escrowDeadlineDaysParam || savedDocDetails?.escrowDeadlineDays || "15",
        commissionAmountWords: p.commissionAmountWordsParam || savedDocDetails?.commissionAmountWords,
        commissionPaymentMethod: p.commissionPaymentMethodParam || savedDocDetails?.commissionPaymentMethod || "Nakit",
        commissionBrokerTitle: p.commissionBrokerTitleParam || savedDocDetails?.commissionBrokerTitle || storeName,
        commissionPayerName: p.commissionPayerNameParam || savedDocDetails?.commissionPayerName || clientName || resolvedOwnerName,
        commissionPayerIdentity: p.commissionPayerIdentityParam || savedDocDetails?.commissionPayerIdentity || clientIdentity || sellerIdentity,
        commissionPayerPhone: p.commissionPayerPhoneParam || savedDocDetails?.commissionPayerPhone || clientPhone || resolvedOwnerPhone,
        commissionPayerRole:
          p.commissionPayerRoleParam ||
          savedDocDetails?.commissionPayerRole ||
          (effectiveTemplateId === "rental_commission_receipt" ? "KİRACI" : "MAL SAHİBİ"),
        commissionReceiptNo:
          p.commissionReceiptNoParam ||
          savedDocDetails?.commissionReceiptNo ||
          `MAK-${itemData?.reference_no || itemData?.id || "001"}`,
        offerPrice: p.offerPriceParam || savedDocDetails?.offerPrice || `${formattedPriceNum} ${symbol}`,
        viewingDate: p.viewingDateParam || savedDocDetails?.viewingDate || p.contractDateParam,
        offerValidityPeriod: p.offerValidityPeriodParam || savedDocDetails?.offerValidityPeriod || "7 (yedi) gün",
        offerFreeNotes: p.offerFreeNotesParam || savedDocDetails?.offerFreeNotes || "",
        offerPropertyNature: p.offerPropertyNatureParam || savedDocDetails?.offerPropertyNature || "",
        offerPropertyDetails: p.offerPropertyDetailsParam || savedDocDetails?.offerPropertyDetails || "",
        agentAndCompany: p.agentAndCompanyParam || savedDocDetails?.agentAndCompany || storeName,
        customClauses: p.customClausesParam || savedDocDetails?.customClauses || "",
        authorizedPersonName: p.authorizedPersonNameParam,
        authorizedPersonIdentity:
          p.authorizedPersonIdentityParam || savedDocDetails?.authorizedPersonIdentity || "1170237140",
        brokerAddress:
          p.brokerAddressParam ||
          savedDocDetails?.brokerAddress ||
          itemData.store_address ||
          "Atatürk Caddesi No: 81/A Küçük Kaymaklı / Lefkoşa",
        clientAddress: p.clientAddressParam || savedDocDetails?.clientAddress || "",
        showingItem1Details:
          p.showingItem1DetailsParam ||
          (savedDocDetails?.showingItem1Details &&
          itemData.title &&
          savedDocDetails.showingItem1Details.includes(itemData.title)
            ? savedDocDetails.showingItem1Details
                .replace(itemData.title, resolvePropertyFeatureHighlight(itemData))
                .replace(/\s+-\s+-\s+/g, " - ")
                .trim()
            : savedDocDetails?.showingItem1Details) ||
          buildDefaultShowingPropertyDetails(itemData),
        showingItem1Price:
          p.showingItem1PriceParam || savedDocDetails?.showingItem1Price || `${formattedPriceNum} ${symbol}`,
        showingItem2Details: p.showingItem2DetailsParam || savedDocDetails?.showingItem2Details || "",
        showingItem2Price: p.showingItem2PriceParam || savedDocDetails?.showingItem2Price || "",
        authorizedPersonIdType: p.authorizedPersonIdTypeParam,
        consultantIdType: p.consultantIdTypeParam,
        officeSplitRate: p.officeSplitRateParam,
        consultantSplitRate: p.consultantSplitRateParam,
        externalOfficeSplitRate: p.externalOfficeSplitRateParam,
        externalInternalOfficeRate: p.externalInternalOfficeRateParam,
        externalInternalConsultantRate: p.externalInternalConsultantRateParam,
        noticePeriodDays: p.noticePeriodDaysParam,
        isSigned: signed,
        signingName: clientName || savedDocDetails?.clientName,
        signatureImage,
        sellerSigned,
        sellerSigningName: resolvedOwnerName,
        sellerSignatureImage,
        isFurnishedRental,
        fixturePhotosCount: fixturePhotosList.length,
        fixturePhotos: fixturePhotosList,
      };
      const { html } = matchedTemplate.getTemplate(values);
      renderedContractHtml = html;
    }
  }

  return { dynamicContractTitle, renderedContractHtml };
};

export const printSignedContractHtml = (title: string, html: string) => {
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
            body { font-family: sans-serif; background: white; margin: 32px; color: #0f172a; }
            @media print { body { margin: 0; padding: 16px; } }
          </style>
        </head>
        <body>${html}</body>
      </html>
    `);
    doc.close();
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => document.body.removeChild(iframe), 1000);
    }, 400);
  }
};

export const buildSignRoleLink = (activeDocId: string, targetRole: "seller" | "final") => {
  const url = new URL(window.location.href);
  if (activeDocId) url.searchParams.set("docId", activeDocId);
  if (targetRole === "final") {
    url.searchParams.set("view", "final");
    url.searchParams.set("role", "buyer");
  } else {
    url.searchParams.set("role", "seller");
    url.searchParams.set("view", "sign");
  }
  return url.toString();
};

export const openForwardToSellerWhatsApp = (args: {
  activeDocId: string;
  id?: string;
  itemData: any;
  dynamicContractTitle: string;
  firstSignerLabel: string;
  secondSignerLabel: string;
  clientName: string;
  resolvedOwnerName: string;
  resolvedOwnerPhone: string;
}) => {
  const sellerSignLink = buildSignRoleLink(args.activeDocId, "seller");
  const targetPhone = formatPhoneForWhatsApp(args.resolvedOwnerPhone || args.itemData?.store_phone || "");
  const msg = `*2. İMZA (${args.secondSignerLabel.toUpperCase()} FİNAL ONAYI) - ${args.dynamicContractTitle.toUpperCase()}*\n\nSayın *${args.resolvedOwnerName}*,\n\n*Ref: ${args.itemData?.reference_no || `LP-${args.id}`}* taşınmazına ait *${args.dynamicContractTitle}*, ${args.firstSignerLabel} (*${args.clientName}*) tarafından dijital olarak imzalanmıştır (✔ 1. İmza Tamamlandı).\n\nSözleşmeyi incelemek ve **${args.secondSignerLabel} olarak aynı sözleşme üzerinde imzalayıp FİNALLEMEK** için aşağıdaki bağlantıya tıklayınız:\n\n${sellerSignLink}`;
  if (targetPhone) {
    window.open(`https://wa.me/${targetPhone}?text=${encodeURIComponent(msg)}`, "_blank");
  } else {
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  }
};

export const openShareFinalContractWhatsApp = (args: {
  recipient: "buyer" | "seller";
  activeDocId: string;
  id?: string;
  itemData: any;
  dynamicContractTitle: string;
  firstSignerLabel: string;
  secondSignerLabel: string;
  clientName: string;
  clientPhone: string;
  resolvedOwnerName: string;
  resolvedOwnerPhone: string;
  storeName: string;
}) => {
  const finalLink = buildSignRoleLink(args.activeDocId, "final");
  const rawPhone = args.recipient === "buyer" ? args.clientPhone : args.resolvedOwnerPhone;
  const formattedPhone = rawPhone ? formatPhoneForWhatsApp(rawPhone) : "";
  const recName = args.recipient === "buyer" ? args.clientName || args.firstSignerLabel : args.resolvedOwnerName;
  const msg = `*FİNAL İMZALI ${args.dynamicContractTitle.toUpperCase()} (${args.firstSignerLabel.toUpperCase()} + ${args.secondSignerLabel.toUpperCase()} ONAYLI)*\n\nSayın *${recName}*,\n\n*Ref: ${args.itemData?.reference_no || `LP-${args.id}`}* taşınmazına ait *${args.dynamicContractTitle}*, hem ${args.firstSignerLabel} (*${args.clientName}*) hem de ${args.secondSignerLabel} (*${args.resolvedOwnerName}*) tarafından dijital imzalarla tamamlanarak sistemde mühürlenmiştir.\n\nHer iki tarafın imzasını taşıyan **Sözleşmenin Son Halini** görüntülemek ve PDF olarak indirmek için:\n\n${finalLink}\n\nHayırlı olsun.\n*${args.storeName}*`;
  if (formattedPhone) {
    window.open(`https://wa.me/${formattedPhone}?text=${encodeURIComponent(msg)}`, "_blank");
  } else {
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  }
};

export const openAgentNotificationWhatsApp = (args: {
  activeDocId: string;
  id?: string;
  itemData: any;
  dynamicContractTitle: string;
  isSellerMode: boolean;
  firstSignerLabel: string;
  secondSignerLabel: string;
  clientName: string;
  resolvedOwnerName: string;
  signed: boolean;
  sellerSigned: boolean;
  decisionStatus: "approved" | "rejected";
  rejectionReason: string;
}) => {
  if (!args.itemData) return;
  const formattedPhone = formatPhoneForWhatsApp(args.itemData.store_phone || "");
  const targetRef = args.itemData.reference_no || `LP-${args.id}`;
  const sName = args.itemData.store_name?.replace(/lookprice/gi, "Seçkin") || "Seçkin VIP Portföy";
  const signerLabel = args.isSellerMode
    ? `${args.secondSignerLabel} (${args.resolvedOwnerName})`
    : `${args.firstSignerLabel} (${args.clientName})`;
  const finalLink = buildSignRoleLink(args.activeDocId, args.signed && args.sellerSigned ? "final" : "seller");

  const message =
    args.decisionStatus === "approved"
      ? `SAYIN ${sName.toUpperCase()},\n\n*${args.dynamicContractTitle}* belgesini *${signerLabel}* olarak inceledim ve mobil cihazım üzerinden *ONAYLAYARAK İMZALADIM*.\n\n• *Portföy Ref:* ${targetRef}\n• *İmza Durumu:* ${
          args.signed && args.sellerSigned
            ? `✔ FİNAL TAMAMLANDI (${args.firstSignerLabel} + ${args.secondSignerLabel} İmzalı)`
            : `1/2 ${args.firstSignerLabel} İmzası Tamamlandı (${args.secondSignerLabel} İmzası Bekleniyor)`
        }\n• *Tarih:* ${formatDateTR(new Date())}\n\nSözleşme Bağlantısı:\n${finalLink}`
      : `SAYIN ${sName.toUpperCase()},\n\n*Ref: ${targetRef}* portföyü için iletilen sözleşme hakkında *DÜZELTME / RET TALEBİM* bulunmaktadır:\n\n• *Taraf:* ${signerLabel}\n• *Not:* ${args.rejectionReason}`;

  window.open(`https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`, "_blank");
};
