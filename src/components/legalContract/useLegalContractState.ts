import React, { useState } from "react";
import {
  contractTemplates,
  ContractTemplate,
  ContractPlaceholderValues,
  detectDefaultPropertyNature,
  buildDefaultOfferPropertyDetails,
  formatOfferPriceWithWords,
  computeRemainingSaleAmount,
  buildDefaultSalePropertyDetails,
  buildDefaultRentalPropertyMeta,
  buildDefaultShowingPropertyDetails,
  detectDefaultAuthPropertyCategory,
  resolveOfficialPropertyTitle,
} from "../../utils/contractTemplates";
import {
  LegalContractModalProps,
  numberToTrWords,
  formatTrDate,
  getDisplayStoreName,
  resolveOwnerName,
  resolveOwnerPhone,
  resolveOwnerIdentity,
  formatThousandsInput,
  getDefaultDeedTransferIso,
  getDefaultRentEndIso,
  getDefaultKaporaDueIso,
  isRentalPortfolioProperty,
  getInitialExclusivityIntent,
  getInitialDeposit,
  cleanShowingDetails,
} from "./helpers";

export type UseLegalContractStateParams = Pick<
  LegalContractModalProps,
  | "property"
  | "branding"
  | "initialTemplateId"
  | "initialOfferPrice"
  | "initialClientName"
  | "initialClientPhone"
  | "initialClientIdentity"
  | "initialViewingDate"
  | "initialContractDoc"
>;

export const useLegalContractState = ({
  property,
  branding,
  initialTemplateId,
  initialOfferPrice,
  initialClientName,
  initialClientPhone,
  initialClientIdentity,
  initialViewingDate,
  initialContractDoc,
}: UseLegalContractStateParams) => {
  const defaultRentalMeta = buildDefaultRentalPropertyMeta(property);
  const isRentProperty = isRentalPortfolioProperty(property);
  const isPrePortfolioProperty =
    !property?.id ||
    String(property.id).startsWith("pre_portfolio_") ||
    String(property.id).startsWith("temp_");

  const [activeMobileTab, setActiveMobileTab] = useState<"params" | "preview">("params");
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(() => {
    if (
      (initialTemplateId === "rental_authorization" ||
        initialTemplateId === "exclusivity_agreement") &&
      !isRentProperty &&
      !isPrePortfolioProperty
    ) {
      return "sales_authorization";
    }
    return initialTemplateId || (isRentProperty ? "rental_agreement" : "sales_brokerage");
  });
  const [isTemplateSelectorOpen, setIsTemplateSelectorOpen] = useState<boolean>(false);
  const [activeDocId, setActiveDocId] = useState<string>(
    () => initialContractDoc?.id || `virtual-contract-${Date.now()}`
  );
  const [resolvedPropertyId, setResolvedPropertyId] = useState<string | number>(
    () => property?.id || `pre_portfolio_${Date.now()}`
  );

  // Buyer / Tenant states
  const [clientName, setClientName] = useState<string>(initialClientName || "");
  const [clientIdentity, setClientIdentity] = useState<string>("");
  const [buyerIdType, setBuyerIdType] = useState<string>(
    isRentProperty ? "TC kimlik" : "KKTC KİMLİK"
  );
  const [clientPhone, setClientPhone] = useState<string>(initialClientPhone || "");

  // Seller / Property Owner states
  const [ownerName, setOwnerName] = useState<string>(() => resolveOwnerName(property));
  const [ownerPhone, setOwnerPhone] = useState<string>(() => resolveOwnerPhone(property));
  const [sellerIdentity, setSellerIdentity] = useState<string>(() =>
    resolveOwnerIdentity(property)
  );
  const [sellerIdType, setSellerIdType] = useState<string>(
    isRentProperty ? "KKTC kimlik" : "KKTC Kimlik Kartı"
  );

  const [commissionRate, setCommissionRate] = useState<string>(
    isRentProperty ? "1 Aylık Kira Bedeli" : "5"
  );
  const [contractDate, setContractDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [splitRatio, setSplitRatio] = useState<string>("50 / 50");
  const [contractDuration, setContractDuration] = useState<string>("12 Ay / 12 Months");
  const [evictionDate, setEvictionDate] = useState<string>(
    new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split("T")[0]
  );
  const [depositAmount, setDepositAmount] = useState<string>(() => getInitialDeposit(property));
  const [rentDuration, setRentDuration] = useState<string>("1 (Bir) Yıl");
  const [paymentDay, setPaymentDay] = useState<string>(
    "Her Ayın En Geç 5 (Beş)’inde Ödenecektir."
  );

  // Rental Agreement states
  const [rentalPropertyDef, setRentalPropertyDef] = useState<string>(
    () => defaultRentalMeta.rentalPropertyDef
  );
  const [rentalUsagePurpose, setRentalUsagePurpose] = useState<string>(
    () => defaultRentalMeta.rentalUsagePurpose
  );
  const [rentalAddress, setRentalAddress] = useState<string>(
    () => defaultRentalMeta.rentalAddress
  );
  const [rentalDistrict, setRentalDistrict] = useState<string>(
    () => defaultRentalMeta.rentalDistrict
  );
  const [rentalTownVillage, setRentalTownVillage] = useState<string>(
    () => defaultRentalMeta.rentalTownVillage
  );
  const [kocanNo, setKocanNo] = useState<string>(() => defaultRentalMeta.kocanNo);
  const [paftaNo, setPaftaNo] = useState<string>(() => defaultRentalMeta.paftaNo);
  const [adaNo, setAdaNo] = useState<string>(() => defaultRentalMeta.adaNo);
  const [parselNo, setParselNo] = useState<string>(() => defaultRentalMeta.parselNo);
  const [rentPriceInput, setRentPriceInput] = useState<string>(() =>
    formatThousandsInput(property?.price)
  );
  const [rentCurrency, setRentCurrency] = useState<string>(() => {
    const c = (property?.currency || "TRY").toUpperCase();
    return c === "TRY" ? "TL" : c;
  });
  const [rentPaymentMethod, setRentPaymentMethod] = useState<string>("Aylık Ödemeli");
  const [rentStartDate, setRentStartDate] = useState<string>(
    () => new Date().toISOString().split("T")[0]
  );
  const [rentEndDate, setRentEndDate] = useState<string>(() => getDefaultRentEndIso());

  // Sales Contract states
  const [salePropertyDetails, setSalePropertyDetails] = useState<string>(() =>
    buildDefaultSalePropertyDetails(property)
  );
  const [salePriceInput, setSalePriceInput] = useState<string>(() =>
    formatThousandsInput(property?.price)
  );
  const [saleCurrency, setSaleCurrency] = useState<string>(() =>
    (property?.currency || "GBP").toUpperCase()
  );
  const [depositDate, setDepositDate] = useState<string>(
    () => new Date().toISOString().split("T")[0]
  );
  const [deedTransferDate, setDeedTransferDate] = useState<string>(() =>
    getDefaultDeedTransferIso()
  );
  const [paymentDeadlineMonths, setPaymentDeadlineMonths] = useState<string>("4 (dört) ay");
  const [gracePeriodDays, setGracePeriodDays] = useState<string>("14");
  const [taxClauseText, setTaxClauseText] = useState<string>(
    "Satıcı Belediye Emlak Vergisi (varsa KDV yi) ve Stopaj Ödeyecek, Alıcı ise Tapu Devir Harcı’nı ödeyecektir."
  );
  const [witness1Name, setWitness1Name] = useState<string>(
    () => branding?.owner_name || "Emrah CEYHAN"
  );
  const [witness1Identity, setWitness1Identity] = useState<string>(
    () => branding?.owner_identity || "1170237140"
  );
  const [witness2Name, setWitness2Name] = useState<string>("");
  const [witness2Identity, setWitness2Identity] = useState<string>("");

  // Offer Letter states
  const [offerPropertyNature, setOfferPropertyNature] = useState<string>(() =>
    detectDefaultPropertyNature(property)
  );
  const [offerPropertyDetails, setOfferPropertyDetails] = useState<string>(() =>
    buildDefaultOfferPropertyDetails(property)
  );
  const [viewingDate, setViewingDate] = useState<string>(
    () => initialViewingDate || new Date().toISOString().split("T")[0]
  );
  const [agentAndCompany, setAgentAndCompany] = useState<string>(() => {
    const sName = getDisplayStoreName(branding);
    const agent = (
      property?.responsible_agent ||
      (property as any)?.sector_data?.responsible_agent ||
      branding?.owner_name ||
      ""
    )
      .toString()
      .trim();
    return agent ? `${sName} ${agent}` : sName;
  });
  const [offerPriceInput, setOfferPriceInput] = useState<string>(() =>
    formatThousandsInput(initialOfferPrice || property?.price)
  );
  const [offerCurrency, setOfferCurrency] = useState<string>(() =>
    (property?.currency || "GBP").toUpperCase()
  );
  const [offerValidityPeriod, setOfferValidityPeriod] = useState<string>("7 (yedi) gün");
  const [offerFreeNotes, setOfferFreeNotes] = useState<string>("");
  const [customClauses, setCustomClauses] = useState<string>("");

  // Property Showing Agreement states
  const [authorizedPersonIdentity, setAuthorizedPersonIdentity] = useState<string>(
    () => branding?.owner_identity || "1170237140"
  );
  const [brokerAddress, setBrokerAddress] = useState<string>(
    () => branding?.address || "Atatürk Caddesi No: 81/A Küçük Kaymaklı / Lefkoşa"
  );
  const [clientAddress, setClientAddress] = useState<string>("");
  const [showingItem1Details, setShowingItem1Details] = useState<string>(() =>
    buildDefaultShowingPropertyDetails(property)
  );
  const [showingItem1Price, setShowingItem1Price] = useState<string>(() => {
    const sym =
      property?.currency === "GBP"
        ? "£"
        : property?.currency === "USD"
        ? "$"
        : property?.currency === "EUR"
        ? "€"
        : "TL";
    const numStr = formatThousandsInput(property?.price);
    return numStr ? `${numStr} ${sym}` : "";
  });
  const [showingItem2Details, setShowingItem2Details] = useState<string>("");
  const [showingItem2Price, setShowingItem2Price] = useState<string>("");

  // Authorization Contracts states
  const [exclusivityIntent, setExclusivityIntent] = useState<"rent" | "sale">(() =>
    getInitialExclusivityIntent(property)
  );
  const [authPropertyCategory, setAuthPropertyCategory] = useState<string>(() =>
    detectDefaultAuthPropertyCategory(property)
  );
  const [authPropertyCategoryOther, setAuthPropertyCategoryOther] = useState<string>("");
  const [authServiceFeePayer, setAuthServiceFeePayer] = useState<string>(
    () => resolveOwnerName(property) || ""
  );
  const [authServiceFeeReceiver, setAuthServiceFeeReceiver] = useState<string>(() =>
    getDisplayStoreName(branding)
  );
  const [authShowingDayType, setAuthShowingDayType] = useState<string>("TÜMÜ");
  const [authShowingHours, setAuthShowingHours] = useState<string>("09:00 - 18:00");
  const [authDurationDays, setAuthDurationDays] = useState<string>("90 (Doksan)");
  const [authPropertyTypeFeatures, setAuthPropertyTypeFeatures] = useState<string>(
    () => defaultRentalMeta.rentalPropertyDef || "3+1 Daire"
  );
  const [authAdvancePayment, setAuthAdvancePayment] = useState<string>("1 Aylık Kira Bedeli");
  const [authAnnualIncreaseRate, setAuthAnnualIncreaseRate] = useState<string>("%10");
  const [authTenantCriteria, setAuthTenantCriteria] = useState<string>(
    "Düzenli gelir sahibi, kurumsal çalışan veya aile"
  );
  const [authCopiesCount, setAuthCopiesCount] = useState<string>("2 (İki)");

  // Rental Deposit / Kapora states
  const [kaporaTenant2Info, setKaporaTenant2Info] = useState<string>("");
  const [kaporaTenant3Info, setKaporaTenant3Info] = useState<string>("");
  const [kaporaTotalRentAmount, setKaporaTotalRentAmount] = useState<string>("");
  const [kaporaDuesAmount, setKaporaDuesAmount] = useState<string>("Aylık 300 TL");
  const [kaporaCommissionAmount, setKaporaCommissionAmount] = useState<string>("1 Kira Bedeli");
  const [kaporaPaidAmount, setKaporaPaidAmount] = useState<string>(() =>
    formatThousandsInput(property?.price)
  );
  const [kaporaRemainingBalance, setKaporaRemainingBalance] = useState<string>("");
  const [kaporaBalanceDueDate, setKaporaBalanceDueDate] = useState<string>(() =>
    getDefaultKaporaDueIso()
  );

  // Sales Deposit & Escrow states
  const [salesPaymentTerms, setSalesPaymentTerms] = useState<string>(
    "Tapu devrinde hepsi ödenecektir."
  );
  const [reservationDays, setReservationDays] = useState<string>("15 (on beş)");
  const [escrowDeadlineDays, setEscrowDeadlineDays] = useState<string>("15");

  // Commission Receipts states
  const [commissionReceiptAmount, setCommissionReceiptAmount] = useState<string>(() => {
    const rawPrice = property?.price;
    const num =
      typeof rawPrice === "number"
        ? rawPrice
        : parseFloat(String(rawPrice || "").replace(/[^\d.]/g, ""));
    if (isNaN(num) || num <= 0) return "";
    if (isRentProperty) {
      return formatThousandsInput(num);
    }
    const commVal = Math.round((num * 5) / 100);
    return formatThousandsInput(commVal);
  });
  const [commissionReceiptCurrency, setCommissionReceiptCurrency] = useState<string>(() =>
    (property?.currency || "GBP").toUpperCase()
  );
  const [commissionReceiptPaymentMethod, setCommissionReceiptPaymentMethod] =
    useState<string>("Banka Havalesi / EFT");
  const [commissionReceiptPayerName] = useState<string>(() =>
    isRentProperty ? initialClientName || "" : resolveOwnerName(property) || ""
  );
  const [commissionReceiptPayerIdentity] = useState<string>(() =>
    isRentProperty ? "" : resolveOwnerIdentity(property) || ""
  );
  const [commissionReceiptPayerPhone] = useState<string>(() =>
    isRentProperty ? initialClientPhone || "" : resolveOwnerPhone(property) || ""
  );
  const [commissionReceiptPayerRole, setCommissionReceiptPayerRole] = useState<string>(() =>
    isRentProperty ? "KİRACI" : "MAL SAHİBİ"
  );
  const [commissionReceiptNo, setCommissionReceiptNo] = useState<string>(() => {
    const prefix = isRentProperty ? "MAK-KIR" : "MAK-SAT";
    const refPart = property?.reference_no
      ? property.reference_no.replace(/[^\w-]/g, "")
      : `LP-${property?.id || "001"}`;
    return `${prefix}-${refPart}`;
  });
  const [recordToCashRegister, setRecordToCashRegister] = useState<boolean>(true);

  // 1st & 2nd Signatures
  const [signed, setSigned] = useState<boolean>(false);
  const [signingName, setSigningName] = useState<string>(initialClientName || "");
  const [signatureImage, setSignatureImage] = useState<string>("");

  const [sellerSigned, setSellerSigned] = useState<boolean>(false);
  const [sellerSigningName, setSellerSigningName] = useState<string>(() =>
    resolveOwnerName(property)
  );
  const [sellerSignatureImage, setSellerSignatureImage] = useState<string>("");
  const [saving, setSaving] = useState<boolean>(false);

  // Sync form state when property or initialContractDoc changes
  React.useEffect(() => {
    if (!property) return;
    const rMeta = buildDefaultRentalPropertyMeta(property);
    const det = initialContractDoc?.details;
    const defaultSym =
      property?.currency === "GBP"
        ? "£"
        : property?.currency === "USD"
        ? "$"
        : property?.currency === "EUR"
        ? "€"
        : "TL";
    const defaultNum = formatThousandsInput(property?.price);

    if (det) {
      setActiveDocId(initialContractDoc.id || `virtual-contract-${Date.now()}`);
      setSelectedTemplateId(
        det.templateId ||
          initialTemplateId ||
          (property.listing_intent === "rent" ? "rental_agreement" : "sales_brokerage")
      );
      setClientName(det.clientName || initialClientName || "");
      setClientIdentity(det.clientIdentity || "");
      setBuyerIdType(
        det.buyerIdType || (property.listing_intent === "rent" ? "TC kimlik" : "KKTC KİMLİK")
      );
      setClientPhone(det.clientPhone || initialClientPhone || "");
      setOwnerName(det.ownerName || resolveOwnerName(property));
      setOwnerPhone(det.ownerPhone || resolveOwnerPhone(property));
      setSellerIdentity(det.sellerIdentity || resolveOwnerIdentity(property));
      setSellerIdType(
        det.sellerIdType ||
          (property.listing_intent === "rent" ? "KKTC kimlik" : "KKTC Kimlik Kartı")
      );
      setCommissionRate(
        det.commissionRate || (property.listing_intent === "rent" ? "1 Aylık Kira Bedeli" : "5")
      );
      setDepositAmount(det.depositAmount || getInitialDeposit(property));
      setRentDuration(det.rentDuration || "1 (Bir) Yıl");
      setPaymentDay(det.paymentDay || "Her Ayın En Geç 5 (Beş)’inde Ödenecektir.");
      setRentalPropertyDef(det.rentalPropertyDef || rMeta.rentalPropertyDef);
      setRentalUsagePurpose(det.rentalUsagePurpose || rMeta.rentalUsagePurpose);
      setRentalAddress(det.rentalAddress || rMeta.rentalAddress);
      setRentalDistrict(det.rentalDistrict || rMeta.rentalDistrict);
      setRentalTownVillage(det.rentalTownVillage || rMeta.rentalTownVillage);
      setKocanNo(det.kocanNo ?? rMeta.kocanNo);
      setPaftaNo(det.paftaNo ?? rMeta.paftaNo);
      setAdaNo(det.adaNo ?? rMeta.adaNo);
      setParselNo(det.parselNo ?? rMeta.parselNo);
      setRentPriceInput(formatThousandsInput(det.rentPriceRaw || property?.price));
      setRentCurrency(
        (
          det.rentCurrency ||
          (property?.currency === "TRY" ? "TL" : property?.currency) ||
          "TL"
        ).toUpperCase()
      );
      setRentPaymentMethod(det.rentPaymentMethod || "Aylık Ödemeli");
      if (det.rentStartDate) setRentStartDate(det.rentStartDate);
      if (det.rentEndDate) setRentEndDate(det.rentEndDate);
      setSalePropertyDetails(
        det.salePropertyDetails || buildDefaultSalePropertyDetails(property)
      );
      setSalePriceInput(formatThousandsInput(det.salePriceRaw || property?.price));
      setSaleCurrency((det.saleCurrency || property?.currency || "GBP").toUpperCase());
      if (det.depositDate) setDepositDate(det.depositDate);
      if (det.deedTransferDate) setDeedTransferDate(det.deedTransferDate);
      setPaymentDeadlineMonths(det.paymentDeadlineMonths || "4 (dört) ay");
      setGracePeriodDays(det.gracePeriodDays || "14");
      if (det.taxClauseText) setTaxClauseText(det.taxClauseText);
      setWitness1Name(det.witness1Name || branding?.owner_name || "Emrah CEYHAN");
      setWitness1Identity(det.witness1Identity || branding?.owner_identity || "1170237140");
      setWitness2Name(det.witness2Name || "");
      setWitness2Identity(det.witness2Identity || "");
      setAuthorizedPersonIdentity(
        det.authorizedPersonIdentity || branding?.owner_identity || "1170237140"
      );
      setBrokerAddress(
        det.brokerAddress ||
          branding?.address ||
          "Atatürk Caddesi No: 81/A Küçük Kaymaklı / Lefkoşa"
      );
      setClientAddress(det.clientAddress || "");
      setShowingItem1Details(
        cleanShowingDetails(
          det.showingItem1Details || "",
          property,
          buildDefaultShowingPropertyDetails(property)
        )
      );
      setShowingItem1Price(
        det.showingItem1Price || (defaultNum ? `${defaultNum} ${defaultSym}` : "")
      );
      setShowingItem2Details(det.showingItem2Details || "");
      setShowingItem2Price(det.showingItem2Price || "");
      setExclusivityIntent(
        det.exclusivityIntent === "rent" || det.exclusivityIntent === "sale"
          ? det.exclusivityIntent
          : getInitialExclusivityIntent(property)
      );
      setAuthPropertyCategory(
        det.authPropertyCategory || detectDefaultAuthPropertyCategory(property)
      );
      setAuthPropertyCategoryOther(det.authPropertyCategoryOther || "");
      setAuthServiceFeePayer(
        det.authServiceFeePayer || det.clientName || resolveOwnerName(property) || ""
      );
      setAuthServiceFeeReceiver(
        det.authServiceFeeReceiver || det.ownerName || getDisplayStoreName(branding)
      );
      setAuthShowingDayType(det.authShowingDayType || "TÜMÜ");
      setAuthShowingHours(det.authShowingHours || "09:00 - 18:00");
      setAuthDurationDays(det.authDurationDays || "90 (Doksan)");
      setAuthPropertyTypeFeatures(
        det.authPropertyTypeFeatures ||
          det.rentalPropertyDef ||
          rMeta.rentalPropertyDef ||
          "3+1 Daire"
      );
      setAuthAdvancePayment(det.authAdvancePayment || "1 Aylık Kira Bedeli");
      setAuthAnnualIncreaseRate(det.authAnnualIncreaseRate || "%10");
      setAuthTenantCriteria(
        det.authTenantCriteria || "Düzenli gelir sahibi, kurumsal çalışan veya aile"
      );
      setAuthCopiesCount(det.authCopiesCount || "2 (İki)");
      setKaporaTenant2Info(det.kaporaTenant2Info || "");
      setKaporaTenant3Info(det.kaporaTenant3Info || "");
      setKaporaTotalRentAmount(det.kaporaTotalRentAmount || "");
      setKaporaDuesAmount(det.kaporaDuesAmount || "Aylık 300 TL");
      setKaporaCommissionAmount(det.kaporaCommissionAmount || "1 Kira Bedeli");
      setKaporaPaidAmount(formatThousandsInput(det.kaporaPaidAmount || property?.price));
      setKaporaRemainingBalance(formatThousandsInput(det.kaporaRemainingBalance || ""));
      if (det.kaporaBalanceDueDate) setKaporaBalanceDueDate(det.kaporaBalanceDueDate);
      if (det.salesPaymentTerms) setSalesPaymentTerms(det.salesPaymentTerms);
      if (det.reservationDays) setReservationDays(det.reservationDays);
      if (det.escrowDeadlineDays) setEscrowDeadlineDays(det.escrowDeadlineDays);
      setCustomClauses(det.customClauses || "");
      setSigned(Boolean(det.signed));
      setSigningName(det.signingName || det.clientName || "");
      setSignatureImage(det.signatureImage || "");
      setSellerSigned(Boolean(det.sellerSigned));
      setSellerSigningName(det.sellerSigningName || det.ownerName || resolveOwnerName(property));
      setSellerSignatureImage(det.sellerSignatureImage || "");
    } else {
      setActiveDocId(`virtual-contract-${Date.now()}`);
      setResolvedPropertyId(property.id || `pre_portfolio_${Date.now()}`);
      const propIsRent = isRentalPortfolioProperty(property);
      const propIsPre =
        !property?.id ||
        String(property.id).startsWith("pre_portfolio_") ||
        String(property.id).startsWith("temp_");
      const sanitizedInitialTpl =
        initialTemplateId === "rental_authorization" && !propIsRent && !propIsPre
          ? "exclusivity_agreement"
          : initialTemplateId;
      const targetTplId =
        sanitizedInitialTpl || (propIsRent ? "rental_agreement" : "sales_brokerage");
      setSelectedTemplateId(targetTplId);
      const isTargetOwnerAuth = [
        "exclusivity_agreement",
        "rental_authorization",
        "sales_authorization",
      ].includes(targetTplId);
      setDepositAmount(getInitialDeposit(property));
      setRentDuration("1 (Bir) Yıl");
      setContractDuration(
        targetTplId === "exclusivity_agreement" || targetTplId === "sales_authorization"
          ? "90 (Doksan)"
          : targetTplId === "rental_authorization"
          ? "6 (Altı)"
          : "12 Ay / 12 Months"
      );
      setPaymentDay("Her Ayın En Geç 5 (Beş)’inde Ödenecektir.");
      setRentalPropertyDef(rMeta.rentalPropertyDef);
      const resolvedOwner = resolveOwnerName(property);
      const resolvedOwnerTel = resolveOwnerPhone(property);
      const resolvedOwnerId = resolveOwnerIdentity(property);
      const sName = getDisplayStoreName(branding);
      const agent = (
        property?.responsible_agent ||
        (property as any)?.sector_data?.responsible_agent ||
        branding?.owner_name ||
        ""
      )
        .toString()
        .trim();
      const agencyRepLabel = agent ? `${sName} - ${agent}` : sName;
      const agencyTel = branding?.phone || branding?.whatsapp_number || "";
      const agencyIdNo = branding?.owner_identity || "1170237140";

      setExclusivityIntent(getInitialExclusivityIntent(property));
      setAuthPropertyCategory(detectDefaultAuthPropertyCategory(property));
      setAuthPropertyCategoryOther(rMeta.rentalPropertyDef || "");
      setAuthServiceFeePayer(initialClientName || resolvedOwner || "");
      setAuthServiceFeeReceiver(agencyRepLabel);
      setAuthShowingDayType("TÜMÜ");
      setAuthShowingHours("09:00 - 18:00");
      setAuthDurationDays("90 (Doksan)");
      setAuthPropertyTypeFeatures(rMeta.rentalPropertyDef || "3+1 Daire");
      setAuthAdvancePayment("1 Aylık Kira Bedeli");
      setAuthAnnualIncreaseRate("%10");
      setAuthTenantCriteria("Düzenli gelir sahibi, kurumsal çalışan veya aile");
      setAuthCopiesCount("2 (İki)");
      setRentalUsagePurpose(rMeta.rentalUsagePurpose);
      setRentalAddress(rMeta.rentalAddress);
      setRentalDistrict(rMeta.rentalDistrict);
      setRentalTownVillage(rMeta.rentalTownVillage);
      setKocanNo(rMeta.kocanNo);
      setPaftaNo(rMeta.paftaNo);
      setAdaNo(rMeta.adaNo);
      setParselNo(rMeta.parselNo);
      setRentPriceInput(formatThousandsInput(property?.price));
      const initCurr = (property?.currency || "TRY").toUpperCase();
      setRentCurrency(initCurr === "TRY" ? "TL" : initCurr);
      setRentPaymentMethod("Aylık Ödemeli");
      const todayIso = new Date().toISOString().split("T")[0];
      setRentStartDate(todayIso);
      setRentEndDate(getDefaultRentEndIso(todayIso));
      setKaporaTenant2Info("");
      setKaporaTenant3Info("");
      setKaporaTotalRentAmount("");
      setKaporaDuesAmount("Aylık 300 TL");
      setKaporaCommissionAmount("1 Kira Bedeli");
      setKaporaPaidAmount(formatThousandsInput(property?.price));
      setKaporaRemainingBalance("");
      setKaporaBalanceDueDate(getDefaultKaporaDueIso(todayIso));

      if (isTargetOwnerAuth) {
        const oName = initialClientName || resolvedOwner;
        setClientName(oName);
        setSigningName(oName);
        setClientPhone(initialClientPhone || resolvedOwnerTel);
        setClientIdentity(initialClientIdentity || resolvedOwnerId);
        setOwnerName(agencyRepLabel);
        setOwnerPhone(agencyTel);
        setSellerIdentity(agencyIdNo);
        setSellerSigningName(agencyRepLabel);
      } else {
        setOwnerName(resolvedOwner);
        setOwnerPhone(resolvedOwnerTel);
        setSellerIdentity(resolvedOwnerId);
        setSellerSigningName(resolvedOwner);
        setClientName(initialClientName || "");
        setSigningName(initialClientName || "");
        setClientPhone(initialClientPhone || "");
        setClientIdentity(initialClientIdentity || "");
      }

      setSalePropertyDetails(buildDefaultSalePropertyDetails(property));
      setSalePriceInput(formatThousandsInput(property?.price));
      setSaleCurrency((property?.currency || "GBP").toUpperCase());
      setDepositDate(todayIso);
      setDeedTransferDate(getDefaultDeedTransferIso());
      setOfferPropertyNature(detectDefaultPropertyNature(property));
      setOfferPropertyDetails(buildDefaultOfferPropertyDetails(property));
      setViewingDate(initialViewingDate || todayIso);
      setAgentAndCompany(agent ? `${sName} ${agent}` : sName);
      setAuthorizedPersonIdentity(agencyIdNo);
      setBrokerAddress(
        branding?.address || "Atatürk Caddesi No: 81/A Küçük Kaymaklı / Lefkoşa"
      );
      setClientAddress("");
      setShowingItem1Details(buildDefaultShowingPropertyDetails(property));
      setShowingItem1Price(defaultNum ? `${defaultNum} ${defaultSym}` : "");
      setShowingItem2Details("");
      setShowingItem2Price("");
      setOfferPriceInput(formatThousandsInput(initialOfferPrice || property?.price));
      setOfferCurrency((property?.currency || "GBP").toUpperCase());
      setCustomClauses("");
      setSigned(false);
      setSignatureImage("");
      setSellerSigned(false);
      setSellerSignatureImage("");
    }
  }, [
    property,
    initialTemplateId,
    initialOfferPrice,
    initialClientName,
    initialClientPhone,
    initialClientIdentity,
    initialViewingDate,
    initialContractDoc,
  ]);

  const handleSelectTemplate = (nextTemplateId: string) => {
    const wasOwnerAuth = [
      "exclusivity_agreement",
      "rental_authorization",
      "sales_authorization",
    ].includes(selectedTemplateId);
    const willBeOwnerAuth = [
      "exclusivity_agreement",
      "rental_authorization",
      "sales_authorization",
    ].includes(nextTemplateId);
    const isAgencySecondSignerNext = [
      "rental_deposit_agreement",
      "sales_deposit_agreement",
      "escrow_deposit_agreement",
    ].includes(nextTemplateId);
    const wasAgencySecondSigner = [
      "rental_deposit_agreement",
      "sales_deposit_agreement",
      "escrow_deposit_agreement",
    ].includes(selectedTemplateId);
    setSelectedTemplateId(nextTemplateId);
    if (nextTemplateId === "sales_authorization") {
      setExclusivityIntent("sale");
    }

    const resolvedOwner = resolveOwnerName(property);
    const resolvedOwnerTel = resolveOwnerPhone(property);
    const resolvedOwnerId = resolveOwnerIdentity(property);
    const sName = getDisplayStoreName(branding);
    const agent = (
      property?.responsible_agent ||
      (property as any)?.sector_data?.responsible_agent ||
      branding?.owner_name ||
      ""
    )
      .toString()
      .trim();
    const agencyRepLabel = agent ? `${sName} - ${agent}` : sName;
    const agencyTel = branding?.phone || branding?.whatsapp_number || "";
    const agencyIdNo = branding?.owner_identity || "1170237140";

    if (willBeOwnerAuth && !wasOwnerAuth) {
      const mName = resolvedOwner || initialClientName || "";
      setClientName(mName);
      setSigningName(mName);
      setClientPhone(resolvedOwnerTel || initialClientPhone || "");
      setClientIdentity(resolvedOwnerId || initialClientIdentity || "");
      setOwnerName(agencyRepLabel);
      setOwnerPhone(agencyTel);
      setSellerIdentity(agencyIdNo);
      setSellerSigningName(agencyRepLabel);
      if (!authServiceFeePayer) setAuthServiceFeePayer(mName);
      if (!authServiceFeeReceiver) setAuthServiceFeeReceiver(agencyRepLabel);
      setContractDuration(
        nextTemplateId === "exclusivity_agreement" || nextTemplateId === "sales_authorization"
          ? "90 (Doksan)"
          : nextTemplateId === "rental_authorization"
          ? "6 (Altı)"
          : "12 Ay / 12 Months"
      );
    } else if (isAgencySecondSignerNext) {
      if (wasOwnerAuth) {
        setClientName("");
        setSigningName("");
        setClientPhone("");
        setClientIdentity("");
      }
      setOwnerName(agencyRepLabel);
      setOwnerPhone(agencyTel);
      setSellerIdentity(agencyIdNo);
      setSellerSigningName(agencyRepLabel);
      if (nextTemplateId === "rental_deposit_agreement") {
        if (rentPaymentMethod === "Aylık Ödemeli") {
          setRentPaymentMethod("1 Yıl Peşin Ödemeli");
        }
        if (depositAmount === "1 Aylık Kira Bedeli") {
          setDepositAmount("2 Kira Bedeli");
        }
      }
    } else if (
      !willBeOwnerAuth &&
      !isAgencySecondSignerNext &&
      (wasOwnerAuth || wasAgencySecondSigner)
    ) {
      setOwnerName(resolvedOwner);
      setOwnerPhone(resolvedOwnerTel);
      setSellerIdentity(resolvedOwnerId);
      setSellerSigningName(resolvedOwner);
      if (wasOwnerAuth) {
        setClientName("");
        setSigningName("");
        setClientPhone("");
        setClientIdentity("");
      }
    } else if (willBeOwnerAuth) {
      setContractDuration(
        nextTemplateId === "exclusivity_agreement" || nextTemplateId === "sales_authorization"
          ? "90 (Doksan)"
          : nextTemplateId === "rental_authorization"
          ? "6 (Altı)"
          : "12 Ay / 12 Months"
      );
    }
  };

  return {
    defaultRentalMeta,
    isRentProperty,
    isPrePortfolioProperty,
    activeMobileTab,
    setActiveMobileTab,
    selectedTemplateId,
    setSelectedTemplateId,
    isTemplateSelectorOpen,
    setIsTemplateSelectorOpen,
    activeDocId,
    setActiveDocId,
    resolvedPropertyId,
    setResolvedPropertyId,
    clientName,
    setClientName,
    clientIdentity,
    setClientIdentity,
    buyerIdType,
    setBuyerIdType,
    clientPhone,
    setClientPhone,
    ownerName,
    setOwnerName,
    ownerPhone,
    setOwnerPhone,
    sellerIdentity,
    setSellerIdentity,
    sellerIdType,
    setSellerIdType,
    commissionRate,
    setCommissionRate,
    contractDate,
    setContractDate,
    splitRatio,
    setSplitRatio,
    contractDuration,
    setContractDuration,
    evictionDate,
    setEvictionDate,
    depositAmount,
    setDepositAmount,
    rentDuration,
    setRentDuration,
    paymentDay,
    setPaymentDay,
    rentalPropertyDef,
    setRentalPropertyDef,
    rentalUsagePurpose,
    setRentalUsagePurpose,
    rentalAddress,
    setRentalAddress,
    rentalDistrict,
    setRentalDistrict,
    rentalTownVillage,
    setRentalTownVillage,
    kocanNo,
    setKocanNo,
    paftaNo,
    setPaftaNo,
    adaNo,
    setAdaNo,
    parselNo,
    setParselNo,
    rentPriceInput,
    setRentPriceInput,
    rentCurrency,
    setRentCurrency,
    rentPaymentMethod,
    setRentPaymentMethod,
    rentStartDate,
    setRentStartDate,
    rentEndDate,
    setRentEndDate,
    salePropertyDetails,
    setSalePropertyDetails,
    salePriceInput,
    setSalePriceInput,
    saleCurrency,
    setSaleCurrency,
    depositDate,
    setDepositDate,
    deedTransferDate,
    setDeedTransferDate,
    paymentDeadlineMonths,
    setPaymentDeadlineMonths,
    gracePeriodDays,
    setGracePeriodDays,
    taxClauseText,
    setTaxClauseText,
    witness1Name,
    setWitness1Name,
    witness1Identity,
    setWitness1Identity,
    witness2Name,
    setWitness2Name,
    witness2Identity,
    setWitness2Identity,
    offerPropertyNature,
    setOfferPropertyNature,
    offerPropertyDetails,
    setOfferPropertyDetails,
    viewingDate,
    setViewingDate,
    agentAndCompany,
    setAgentAndCompany,
    offerPriceInput,
    setOfferPriceInput,
    offerCurrency,
    setOfferCurrency,
    offerValidityPeriod,
    setOfferValidityPeriod,
    offerFreeNotes,
    setOfferFreeNotes,
    customClauses,
    setCustomClauses,
    authorizedPersonIdentity,
    setAuthorizedPersonIdentity,
    brokerAddress,
    setBrokerAddress,
    clientAddress,
    setClientAddress,
    showingItem1Details,
    setShowingItem1Details,
    showingItem1Price,
    setShowingItem1Price,
    showingItem2Details,
    setShowingItem2Details,
    showingItem2Price,
    setShowingItem2Price,
    exclusivityIntent,
    setExclusivityIntent,
    authPropertyCategory,
    setAuthPropertyCategory,
    authPropertyCategoryOther,
    setAuthPropertyCategoryOther,
    authServiceFeePayer,
    setAuthServiceFeePayer,
    authServiceFeeReceiver,
    setAuthServiceFeeReceiver,
    authShowingDayType,
    setAuthShowingDayType,
    authShowingHours,
    setAuthShowingHours,
    authDurationDays,
    setAuthDurationDays,
    authPropertyTypeFeatures,
    setAuthPropertyTypeFeatures,
    authAdvancePayment,
    setAuthAdvancePayment,
    authAnnualIncreaseRate,
    setAuthAnnualIncreaseRate,
    authTenantCriteria,
    setAuthTenantCriteria,
    authCopiesCount,
    setAuthCopiesCount,
    kaporaTenant2Info,
    setKaporaTenant2Info,
    kaporaTenant3Info,
    setKaporaTenant3Info,
    kaporaTotalRentAmount,
    setKaporaTotalRentAmount,
    kaporaDuesAmount,
    setKaporaDuesAmount,
    kaporaCommissionAmount,
    setKaporaCommissionAmount,
    kaporaPaidAmount,
    setKaporaPaidAmount,
    kaporaRemainingBalance,
    setKaporaRemainingBalance,
    kaporaBalanceDueDate,
    setKaporaBalanceDueDate,
    salesPaymentTerms,
    setSalesPaymentTerms,
    reservationDays,
    setReservationDays,
    escrowDeadlineDays,
    setEscrowDeadlineDays,
    commissionReceiptAmount,
    setCommissionReceiptAmount,
    commissionReceiptCurrency,
    setCommissionReceiptCurrency,
    commissionReceiptPaymentMethod,
    setCommissionReceiptPaymentMethod,
    commissionReceiptPayerName,
    commissionReceiptPayerIdentity,
    commissionReceiptPayerPhone,
    commissionReceiptPayerRole,
    setCommissionReceiptPayerRole,
    commissionReceiptNo,
    setCommissionReceiptNo,
    recordToCashRegister,
    setRecordToCashRegister,
    signed,
    setSigned,
    signingName,
    setSigningName,
    signatureImage,
    setSignatureImage,
    sellerSigned,
    setSellerSigned,
    sellerSigningName,
    setSellerSigningName,
    sellerSignatureImage,
    setSellerSignatureImage,
    saving,
    setSaving,
    handleSelectTemplate,
  };
};

export type LegalContractState = ReturnType<typeof useLegalContractState>;

export const computeContractDerivedState = (
  s: LegalContractState,
  property: LegalContractModalProps["property"],
  branding: LegalContractModalProps["branding"]
) => {
  const baseOrderedTemplateIds = s.isRentProperty
    ? [
        "rental_agreement",
        "rental_deposit_agreement",
        "rental_commission_receipt",
        "showing_agreement",
        "rental_authorization",
        "exclusivity_agreement",
        "eviction_undertaking",
      ]
    : [
        "sales_brokerage",
        "sales_deposit_agreement",
        "sales_commission_receipt",
        "escrow_deposit_agreement",
        "property_reservation_deposit",
        "showing_agreement",
        "offer_letter",
        "sales_authorization",
        "inter_branch_split",
      ];

  const orderedTemplateIds =
    baseOrderedTemplateIds.includes(s.selectedTemplateId) ||
    ((s.selectedTemplateId === "rental_authorization" ||
      s.selectedTemplateId === "exclusivity_agreement") &&
      !s.isRentProperty &&
      !s.isPrePortfolioProperty)
      ? baseOrderedTemplateIds
      : [s.selectedTemplateId, ...baseOrderedTemplateIds];

  const filteredTemplates = orderedTemplateIds
    .map((tid) => contractTemplates.find((t) => t.id === tid))
    .filter((t): t is ContractTemplate => Boolean(t));

  const currentTemplate =
    filteredTemplates.find((t) => t.id === s.selectedTemplateId) ||
    filteredTemplates[0] ||
    contractTemplates[0];
  const isOwnerAuthContract = [
    "exclusivity_agreement",
    "rental_authorization",
    "sales_authorization",
  ].includes(s.selectedTemplateId);
  const isBilateralContract = [
    "sales_brokerage",
    "sales_deposit_agreement",
    "sales_commission_receipt",
    "escrow_deposit_agreement",
    "property_reservation_deposit",
    "rental_agreement",
    "rental_deposit_agreement",
    "rental_commission_receipt",
    "offer_letter",
    "exclusivity_agreement",
    "rental_authorization",
    "sales_authorization",
  ].includes(s.selectedTemplateId);

  const firstSignerLabel =
    isOwnerAuthContract || s.selectedTemplateId === "sales_commission_receipt"
      ? "Mülk Sahibi"
      : s.selectedTemplateId === "rental_agreement" ||
        s.selectedTemplateId === "rental_deposit_agreement" ||
        s.selectedTemplateId === "rental_commission_receipt" ||
        s.selectedTemplateId === "eviction_undertaking"
      ? "Kiracı"
      : "Alıcı";
  const secondSignerLabel = isOwnerAuthContract
    ? "İşletme Yetkilisi"
    : s.selectedTemplateId === "rental_deposit_agreement" ||
      s.selectedTemplateId === "sales_deposit_agreement" ||
      s.selectedTemplateId === "rental_commission_receipt" ||
      s.selectedTemplateId === "sales_commission_receipt"
    ? "Emlak Komisyoncusu"
    : s.selectedTemplateId === "escrow_deposit_agreement"
    ? "Emanetçi (Komisyoncu)"
    : s.selectedTemplateId === "rental_agreement"
    ? "Kiraya Veren"
    : "Satıcı";

  const storeNameVal = getDisplayStoreName(branding);
  const storePhoneVal = branding?.phone || branding?.whatsapp_number || "+90 (5XX) 000 00 00";
  const storeEmailVal = branding?.email || `bilgi@${branding?.slug || "premium"}.com`;

  const rawAuthSalePriceNum = parseInt(String(s.salePriceInput || "").replace(/[^\d]/g, ""), 10);
  const effectivePropPrice =
    (s.selectedTemplateId === "sales_authorization" ||
      s.selectedTemplateId === "exclusivity_agreement") &&
    !isNaN(rawAuthSalePriceNum) &&
    rawAuthSalePriceNum > 0
      ? rawAuthSalePriceNum
      : Number(property.price || 0);
  const effectivePropCurrency =
    s.selectedTemplateId === "sales_authorization" || s.selectedTemplateId === "exclusivity_agreement"
      ? s.saleCurrency || property.currency || "GBP"
      : property.currency || "GBP";
  const formattedPriceNum = effectivePropPrice.toLocaleString("tr-TR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
  const symbol =
    effectivePropCurrency === "GBP"
      ? "£"
      : effectivePropCurrency === "USD"
      ? "$"
      : effectivePropCurrency === "EUR"
      ? "€"
      : "₺";
  const priceWords = numberToTrWords(effectivePropPrice, effectivePropCurrency);
  const propertyPriceFormatted = `${formattedPriceNum} ${symbol} (${priceWords})`;

  const computedRemainingSaleRaw = computeRemainingSaleAmount(
    s.salePriceInput || formattedPriceNum,
    s.depositAmount
  );

  const placeholderValues: ContractPlaceholderValues = {
    storeName: storeNameVal,
    storePhone: storePhoneVal,
    storeEmail: storeEmailVal,
    clientName:
      s.clientName ||
      (isOwnerAuthContract
        ? resolveOwnerName(property) || "[Mülk Sahibi Adı]"
        : "[Alıcı / Kiracı Adı]"),
    clientIdentity:
      s.clientIdentity ||
      (isOwnerAuthContract
        ? resolveOwnerIdentity(property) || "[Mülk Sahibi Kimlik No]"
        : "[Kimlik / Pasaport No]"),
    buyerIdType: s.buyerIdType || "KKTC KİMLİK",
    clientPhone:
      s.clientPhone ||
      (isOwnerAuthContract
        ? resolveOwnerPhone(property) || "[Telefon Numarası]"
        : "[Telefon Numarası]"),
    ownerName:
      s.ownerName ||
      (isOwnerAuthContract ? storeNameVal : resolveOwnerName(property) || "Mülk Sahibi"),
    ownerPhone: s.ownerPhone || (isOwnerAuthContract ? storePhoneVal : resolveOwnerPhone(property) || ""),
    sellerIdentity: s.sellerIdentity || "[Kimlik No]",
    propertyTitle: resolveOfficialPropertyTitle(property),
    propertyPrice: propertyPriceFormatted,
    propertyBlockPlot:
      property.block_plot ||
      (s.adaNo || s.parselNo ? `Ada: ${s.adaNo || "-"} / Parsel: ${s.parselNo || "-"}` : undefined),
    commissionRate:
      property.listing_intent === "rent" || s.selectedTemplateId === "rental_authorization"
        ? s.commissionRate
        : s.commissionRate.includes("%")
        ? s.commissionRate
        : `%${s.commissionRate}`,
    contractDate: formatTrDate(s.contractDate),
    propertyAddress: s.rentalAddress || property.address,
    splitRatio: s.splitRatio,
    contractDuration: s.contractDuration,
    evictionDate: formatTrDate(s.evictionDate),
    depositAmount: s.depositAmount,
    rentDuration: s.rentDuration,
    paymentDay: s.paymentDay,
    exclusivityIntent: s.exclusivityIntent,
    authPropertyCategory: s.authPropertyCategory || detectDefaultAuthPropertyCategory(property),
    authPropertyCategoryOther: s.authPropertyCategoryOther,
    authServiceFeePayer: s.authServiceFeePayer || s.clientName || resolveOwnerName(property) || "",
    authServiceFeeReceiver: s.authServiceFeeReceiver || s.ownerName || storeNameVal,
    authShowingDayType: s.authShowingDayType || "TÜMÜ",
    authShowingHours: s.authShowingHours || "09:00 - 18:00",
    authDurationDays: s.authDurationDays || "90 (Doksan)",
    rentalPropertyDef: s.rentalPropertyDef || s.defaultRentalMeta.rentalPropertyDef,
    authPropertyTypeFeatures:
      s.authPropertyTypeFeatures || s.rentalPropertyDef || s.defaultRentalMeta.rentalPropertyDef,
    authAdvancePayment: s.authAdvancePayment || "1 Aylık Kira Bedeli",
    authAnnualIncreaseRate: s.authAnnualIncreaseRate || "%10",
    authTenantCriteria:
      s.authTenantCriteria || "Düzenli gelir sahibi, kurumsal çalışan veya aile",
    authCopiesCount: s.authCopiesCount || "2 (İki)",
    rentalUsagePurpose: s.rentalUsagePurpose || s.defaultRentalMeta.rentalUsagePurpose,
    rentalDistrict: s.rentalDistrict || s.defaultRentalMeta.rentalDistrict,
    rentalTownVillage: s.rentalTownVillage || s.defaultRentalMeta.rentalTownVillage,
    kocanNo: s.kocanNo,
    paftaNo: s.paftaNo,
    adaNo: s.adaNo,
    parselNo: s.parselNo,
    rentPriceRaw: s.rentPriceInput || formattedPriceNum,
    rentCurrency: s.rentCurrency || "TL",
    rentPaymentMethod:
      s.rentPaymentMethod ||
      (s.selectedTemplateId === "rental_deposit_agreement"
        ? "1 Yıl Peşin Ödemeli"
        : "Aylık Ödemeli"),
    rentStartDate: formatTrDate(s.rentStartDate) || formatTrDate(s.contractDate),
    rentEndDate: formatTrDate(s.rentEndDate),
    kaporaTenant2Info: s.kaporaTenant2Info,
    kaporaTenant3Info: s.kaporaTenant3Info,
    kaporaTotalRentAmount: s.kaporaTotalRentAmount,
    kaporaDuesAmount: s.kaporaDuesAmount,
    kaporaCommissionAmount: s.kaporaCommissionAmount || s.commissionRate || "1 Kira Bedeli",
    kaporaPaidAmount: s.kaporaPaidAmount || s.rentPriceInput || formattedPriceNum,
    kaporaRemainingBalance: s.kaporaRemainingBalance,
    kaporaBalanceDueDate: formatTrDate(s.kaporaBalanceDueDate) || formatTrDate(s.contractDate),
    salePropertyDetails: s.salePropertyDetails || buildDefaultSalePropertyDetails(property),
    salePriceRaw: s.salePriceInput || formattedPriceNum,
    saleCurrency: s.saleCurrency || property.currency || "GBP",
    depositDate: formatTrDate(s.depositDate) || formatTrDate(s.contractDate),
    remainingAmountRaw: computedRemainingSaleRaw,
    deedTransferDate: formatTrDate(s.deedTransferDate),
    paymentDeadlineMonths: s.paymentDeadlineMonths || "4 (dört) ay",
    gracePeriodDays: s.gracePeriodDays || "14",
    taxClauseText: s.taxClauseText,
    witness1Name: s.witness1Name,
    witness1Identity: s.witness1Identity,
    witness2Name: s.witness2Name,
    witness2Identity: s.witness2Identity,
    salesDepositPaidAmount: formatThousandsInput(s.depositAmount || "5000"),
    salesDepositRemainingAmount: computedRemainingSaleRaw,
    salesPaymentTerms: s.salesPaymentTerms || "Tapu devrinde hepsi ödenecektir.",
    reservationDays: s.reservationDays || "15 (on beş)",
    escrowDeadlineDays: s.escrowDeadlineDays || "15",
    commissionAmountWords: s.commissionReceiptAmount,
    commissionPaymentMethod: s.commissionReceiptPaymentMethod,
    commissionBrokerTitle: storeNameVal,
    commissionPayerName:
      s.commissionReceiptPayerName ||
      (s.selectedTemplateId === "rental_commission_receipt"
        ? s.clientName
        : s.ownerName || s.clientName),
    commissionPayerIdentity:
      s.commissionReceiptPayerIdentity ||
      (s.selectedTemplateId === "rental_commission_receipt"
        ? s.clientIdentity
        : s.sellerIdentity || s.clientIdentity),
    commissionPayerPhone:
      s.commissionReceiptPayerPhone ||
      (s.selectedTemplateId === "rental_commission_receipt"
        ? s.clientPhone
        : s.ownerPhone || s.clientPhone),
    commissionPayerRole: s.commissionReceiptPayerRole,
    commissionReceiptNo: s.commissionReceiptNo,
    offerPropertyNature: s.offerPropertyNature || detectDefaultPropertyNature(property),
    offerPropertyDetails: s.offerPropertyDetails || buildDefaultOfferPropertyDetails(property),
    viewingDate: formatTrDate(s.viewingDate) || formatTrDate(s.contractDate),
    agentAndCompany: s.agentAndCompany || storeNameVal,
    offerPrice: formatOfferPriceWithWords(
      `${s.offerPriceInput || formattedPriceNum} ${s.offerCurrency}`,
      s.offerCurrency
    ),
    offerValidityPeriod: s.offerValidityPeriod || "7 (yedi) gün",
    offerFreeNotes: s.offerFreeNotes,
    customClauses: s.customClauses,
    authorizedPersonIdentity: s.authorizedPersonIdentity || "1170237140",
    brokerAddress: s.brokerAddress || "Atatürk Caddesi No: 81/A Küçük Kaymaklı / Lefkoşa",
    clientAddress: s.clientAddress,
    showingItem1Details: s.showingItem1Details || buildDefaultShowingPropertyDetails(property),
    showingItem1Price: s.showingItem1Price || `${formattedPriceNum} ${symbol}`,
    showingItem2Details: s.showingItem2Details,
    showingItem2Price: s.showingItem2Price,
    isSigned: s.signed,
    signingName: s.signingName || s.clientName,
    signatureImage: s.signatureImage,
    sellerSigned: s.sellerSigned,
    sellerSigningName: s.sellerSigningName || s.ownerName || resolveOwnerName(property),
    sellerSignatureImage: s.sellerSignatureImage,
    contractStage: s.signed && s.sellerSigned ? "finalized" : s.signed ? "buyer_signed" : "draft",
    isFurnishedRental:
      property.listing_intent === "rent" &&
      (property.furnished === true ||
        (property as any).furnished === "true" ||
        (property as any).furnished === "esyali" ||
        (property as any).furnished === "furnished" ||
        property.sector_data?.furnished === true ||
        property.sector_data?.furnished === "esyali" ||
        property.sector_data?.furnished === "furnished"),
    fixturePhotosCount: Array.isArray(property.fixture_photos)
      ? property.fixture_photos.length
      : typeof (property as any).fixture_photos === "string"
      ? JSON.parse((property as any).fixture_photos || "[]").length
      : 0,
    fixturePhotos: Array.isArray(property.fixture_photos)
      ? property.fixture_photos
      : typeof (property as any).fixture_photos === "string"
      ? (() => {
          try {
            return JSON.parse((property as any).fixture_photos || "[]");
          } catch {
            return [];
          }
        })()
      : Array.isArray(property.sector_data?.fixture_photos)
      ? property.sector_data.fixture_photos
      : [],
  };

  const isFurnishedRental = placeholderValues.isFurnishedRental;
  const fixturePhotosCount = placeholderValues.fixturePhotosCount || 0;
  const { html } = currentTemplate.getTemplate(placeholderValues);

  return {
    filteredTemplates,
    currentTemplate,
    isOwnerAuthContract,
    isBilateralContract,
    firstSignerLabel,
    secondSignerLabel,
    storeNameVal,
    storePhoneVal,
    storeEmailVal,
    computedRemainingSaleRaw,
    placeholderValues,
    isFurnishedRental,
    fixturePhotosCount,
    html,
  };
};

export type ContractDerivedState = ReturnType<typeof computeContractDerivedState>;
