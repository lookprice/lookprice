import express from "express";
import { pool } from "../../models/db";
import { publicApiCache } from "./shared";

const router = express.Router();

// Public Quotation View
router.get("/quotations/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query("SELECT q.*, s.name as store_name, s.slug as store_slug, s.logo_url, s.address as store_address, s.phone as store_phone, s.email as store_email FROM quotations q JOIN stores s ON q.store_id = s.id WHERE q.id = $1", [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Quotation not found" });
    }
    
    const quotation = result.rows[0];
    const itemsResult = await pool.query("SELECT * FROM quotation_items WHERE quotation_id = $1 ORDER BY id ASC", [id]);
    quotation.items = itemsResult.rows;
    
    res.json(quotation);
  } catch (e: any) {
    console.error('API Error:', e);
    res.status(500).json({ error: e.message, stack: e.stack });
  }
});

// Public Vehicle View for Signing/Reviewing
router.get("/vehicles/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`
      SELECT v.*, s.name as store_name, s.logo_url as store_logo, s.phone as store_phone, s.email as store_email, s.address as store_address, s.slug as store_slug
      FROM vehicles v
      JOIN stores s ON v.store_id = s.id
      WHERE v.id = $1
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Vehicle not found" });
    }
    res.json(result.rows[0]);
  } catch (e: any) {
    console.error('API Error:', e);
    res.status(500).json({ error: e.message, stack: e.stack });
  }
});

// Public Real Estate Property View for Signing/Reviewing
router.get("/real-estate/:id", async (req, res) => {
  try {
    const { id } = req.params;
    let result = { rows: [] as any[] };
    try {
      result = await pool.query(`
        SELECT r.*, s.name as store_name, s.logo_url as store_logo, s.phone as store_phone, s.email as store_email, s.address as store_address, s.slug as store_slug
        FROM real_estate_properties r
        JOIN stores s ON r.store_id = s.id
        WHERE r.id = $1
      `, [id]);
    } catch (err) {
      result = await pool.query(`
        SELECT r.*, s.name as store_name, s.logo_url as store_logo, s.phone as store_phone, s.email as store_email, s.address as store_address, s.slug as store_slug
        FROM real_estate r
        JOIN stores s ON r.store_id = s.id
        WHERE r.id = $1
      `, [id]);
    }
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Property not found" });
    }
    const row = result.rows[0];
    let secData = row.sector_data;
    if (typeof secData === "string") {
      try { secData = JSON.parse(secData); } catch (e) { secData = {}; }
    }
    if (!secData || typeof secData !== "object") secData = {};

    let fixturePhotos = [];
    if (row.fixture_photos) {
      if (Array.isArray(row.fixture_photos)) fixturePhotos = row.fixture_photos;
      else if (typeof row.fixture_photos === "string") {
        try { fixturePhotos = JSON.parse(row.fixture_photos); } catch (e) { fixturePhotos = []; }
      }
    }
    if ((!fixturePhotos || fixturePhotos.length === 0) && Array.isArray(secData.fixture_photos)) {
      fixturePhotos = secData.fixture_photos;
    }

    const { b2b_source: _omitB2bSource, ...publicSecData } = secData;

    res.json({
      ...publicSecData,
      ...row,
      kktc_region: row.kktc_region || publicSecData.kktc_region || "",
      kktc_sub_region: row.kktc_sub_region || publicSecData.kktc_sub_region || "",
      deposit: Number(row.deposit) > 0 ? Number(row.deposit) : (Number(publicSecData.deposit) || 0),
      fixture_photos: fixturePhotos,
      sector_data: publicSecData
    });
  } catch (e: any) {
    console.error('API Error:', e);
    res.status(500).json({ error: e.message, stack: e.stack });
  }
});

// Public Real Estate Property Signature / Fixture Approval & Rejection Save
router.post("/real-estate/:id/sign", async (req, res) => {
  try {
    const { id } = req.params;
    const {
      docId,
      signerRole = "buyer",
      clientName,
      clientIdentity,
      clientPhone,
      buyerIdType,
      ownerName,
      ownerPhone,
      sellerIdentity,
      sellerIdType,
      sellerSigned: reqSellerSigned,
      sellerSigningName,
      sellerSignatureImage,
      commissionRate,
      templateId,
      signatureImage,
      decision = "approved",
      rejectionReason = "",
      fixtureApproved = false,
      depositAmount,
      rentDuration,
      paymentDay,
      splitRatio,
      contractDuration,
      evictionDate,
      propertyLocation,
      isFurnishedRental,
      fixturePhotos,
      // Rental contract extra fields
      rentalPropertyDef,
      rentalUsagePurpose,
      rentalAddress,
      rentalDistrict,
      rentalTownVillage,
      rentPriceRaw,
      rentCurrency,
      rentPaymentMethod,
      rentStartDate,
      rentEndDate,
      kaporaTenant2Info,
      kaporaTenant3Info,
      kaporaTotalRentAmount,
      kaporaDuesAmount,
      kaporaCommissionAmount,
      kaporaPaidAmount,
      kaporaRemainingBalance,
      kaporaBalanceDueDate,
      // Sales contract & offer letter extra fields
      salePropertyDetails,
      kocanNo,
      paftaNo,
      adaNo,
      parselNo,
      apartmentUnitInfo,
      salePriceRaw,
      saleCurrency,
      depositDate,
      remainingAmountRaw,
      deedTransferDate,
      paymentDeadlineMonths,
      gracePeriodDays,
      taxClauseText,
      witness1Name,
      witness1Identity,
      witness2Name,
      witness2Identity,
      customClauses,
      viewingDate,
      offerPropertyDetails,
      offerPropertyNature,
      offerPrice,
      offerValidityPeriod,
      offerFreeNotes,
      salesDepositPaidAmount,
      salesDepositRemainingAmount,
      salesPaymentTerms,
      reservationDays,
      escrowDeadlineDays,
      agentAndCompany,
      authorizedPersonIdentity,
      brokerAddress,
      clientAddress,
      showingItem1Details,
      showingItem1Price,
      showingItem2Details,
      showingItem2Price,
      exclusivityIntent,
      authPropertyCategory,
      authPropertyCategoryOther,
      authServiceFeePayer,
      authServiceFeeReceiver,
      authShowingDayType,
      authShowingHours,
      authDurationDays,
      authPropertyTypeFeatures,
      authAdvancePayment,
      authAnnualIncreaseRate,
      authTenantCriteria,
      authCopiesCount
    } = req.body;

    const isSellerRole = signerRole === "seller";
    const isOwnerAuthReq = ["exclusivity_agreement", "rental_authorization", "sales_authorization"].includes(String(templateId || ""));

    if (!isSellerRole && (!clientName || (!isOwnerAuthReq && !clientIdentity) || !clientPhone)) {
      return res.status(400).json({ error: "Lütfen ad soyad ve telefon alanlarını doldurunuz." });
    }
    if (isSellerRole && !(ownerName || sellerSigningName || clientName)) {
      return res.status(400).json({ error: "Lütfen yetkili / satıcı ad soyad bilgilerini doldurunuz." });
    }

    if (!/^\d+$/.test(String(id))) {
      const nowTemp = new Date();
      const trDateTemp = `${String(nowTemp.getDate()).padStart(2, "0")}.${String(nowTemp.getMonth() + 1).padStart(
        2,
        "0"
      )}.${nowTemp.getFullYear()} ${String(nowTemp.getHours()).padStart(2, "0")}:${String(
        nowTemp.getMinutes()
      ).padStart(2, "0")}`;
      const resolvedIpTemp = String(req.headers["x-forwarded-for"] || req.ip || "127.0.0.1")
        .split(",")[0]
        .trim();
      const otpTemp = req.body.otpCode || String(Math.floor(100000 + Math.random() * 900000));
      return res.json({
        success: true,
        docId: docId || `virtual-contract-${Date.now()}`,
        contractStage: isSellerRole ? "finalized" : "buyer_signed",
        ipAddress: resolvedIpTemp,
        timestamp: trDateTemp,
        otpCode: otpTemp,
        legalSeal: `Bu sözleşme [${resolvedIpTemp}] IP adresi üzerinden [${trDateTemp}] anında [OTP Doğrulama Kodu: #${otpTemp}] ile hukuki ve değiştirilemez olarak dijital mühürlenmiştir.`
      });
    }

    let propRes = await pool.query("SELECT * FROM real_estate_properties WHERE id = $1", [id]);
    let tableName = "real_estate_properties";
    if (propRes.rows.length === 0) {
      propRes = await pool.query("SELECT * FROM real_estate WHERE id = $1", [id]);
      tableName = "real_estate";
    }

    if (propRes.rows.length === 0) {
      return res.status(404).json({ error: "Gayrimenkul bulunamadı." });
    }

    const property = propRes.rows[0];
    const existingDocs: any[] = property.documents
      ? typeof property.documents === "string"
        ? JSON.parse(property.documents)
        : property.documents
      : [];
    let existingSecData = property.sector_data;
    if (typeof existingSecData === "string") {
      try {
        existingSecData = JSON.parse(existingSecData);
      } catch (e) {
        existingSecData = {};
      }
    }
    if (!existingSecData || typeof existingSecData !== "object") existingSecData = {};

    let dbFixturePhotos: any[] = [];
    if (property.fixture_photos) {
      if (Array.isArray(property.fixture_photos)) dbFixturePhotos = property.fixture_photos;
      else if (typeof property.fixture_photos === "string") {
        try {
          dbFixturePhotos = JSON.parse(property.fixture_photos);
        } catch (e) {
          dbFixturePhotos = [];
        }
      }
    }
    if ((!dbFixturePhotos || dbFixturePhotos.length === 0) && Array.isArray(existingSecData.fixture_photos)) {
      dbFixturePhotos = existingSecData.fixture_photos;
    }
    const resolvedFixturePhotos =
      Array.isArray(fixturePhotos) && fixturePhotos.length > 0 ? fixturePhotos : dbFixturePhotos;

    const propSymbol =
      property.currency === "GBP"
        ? "£"
        : property.currency === "USD"
        ? "$"
        : property.currency === "EUR"
        ? "€"
        : "₺";
    const propDepositNum =
      Number(property.deposit) > 0 ? Number(property.deposit) : Number(existingSecData.deposit) || 0;
    const resolvedDepositAmount =
      depositAmount && depositAmount !== "1 Aylık Kira Bedeli"
        ? depositAmount
        : propDepositNum > 0
        ? `${propDepositNum} ${propSymbol}`
        : depositAmount || "1 Aylık Kira Bedeli";

    const resolvedIsFurnishedRental = Boolean(
      isFurnishedRental ||
        fixtureApproved ||
        resolvedFixturePhotos.length > 0 ||
        property.furnished === true ||
        property.furnished === "true" ||
        property.furnished === "esyali" ||
        property.furnished === "furnished" ||
        existingSecData.furnished === true ||
        existingSecData.furnished === "true" ||
        existingSecData.furnished === "esyali" ||
        existingSecData.furnished === "furnished"
    );

    const nowD = new Date();
    const trDateStr = `${String(nowD.getDate()).padStart(2, "0")}.${String(nowD.getMonth() + 1).padStart(
      2,
      "0"
    )}.${nowD.getFullYear()} ${String(nowD.getHours()).padStart(2, "0")}:${String(nowD.getMinutes()).padStart(
      2,
      "0"
    )}:${String(nowD.getSeconds()).padStart(2, "0")}`;
    const isRejected = decision === "rejected";
    const resolvedIp = String(req.headers["x-forwarded-for"] || req.ip || "127.0.0.1")
      .split(",")[0]
      .trim();
    const otpCode = req.body.otpCode || String(Math.floor(100000 + Math.random() * 900000));
    const partnerId = req.body.partnerId || "";
    const legalSealText = `Bu sözleşme [${resolvedIp}] IP adresi üzerinden [${trDateStr}] anında [OTP Doğrulama Kodu: #${otpCode}] ile hukuki ve değiştirilemez olarak dijital mühürlenmiştir.`;

    const resolvedTemplateId =
      templateId || (property.listing_intent === "rent" ? "rental_agreement" : "sales_brokerage");

    const templateTitleMap: Record<string, string> = {
      sales_brokerage: "Satış Sözleşmesi",
      sales_deposit_agreement: "Kapora Sözleşmesi (Emlakçı Kasa Muhafazalı)",
      escrow_deposit_agreement: "Emanet Sözleşmesi",
      property_reservation_deposit: "Gayrimenkul Kapora Anlaşması",
      rental_agreement: "Kira Sözleşmesi",
      rental_deposit_agreement: "Kapora (Kaparo) Sözleşmesi",
      offer_letter: "Fiyat Teklif Mektubu",
      showing_agreement: "Yer Gösterme Sözleşmesi",
      exclusivity_agreement:
        exclusivityIntent === "rent" || property.listing_intent === "rent"
          ? "Kiralık Gayrimenkul Tek Yetkili Kiralama Sözleşmesi"
          : "Satılık Gayrimenkul Yetkili Satış Sözleşmesi (Hizmet Bedeli Eklenerek)",
      sales_authorization: "Satılık Gayrimenkul Yetkili Satış Sözleşmesi (Hizmet Bedeli Eklenerek)",
      rental_authorization: "Kiralama Yetki Belgesi",
      eviction_undertaking: "Tahliye Taahhütnamesi",
      external_partner_revenue_share: "Dış Paydaş Gelir Paylaşım Protokolü",
      consultant_partnership: "Danışman İş Ortaklığı Sözleşmesi"
    };
    const contractTitleLabel = templateTitleMap[resolvedTemplateId] || "Sözleşme";

    const isOwnerAuthContract = ["exclusivity_agreement", "rental_authorization", "sales_authorization"].includes(resolvedTemplateId);
    const firstSignerRoleLabel = isOwnerAuthContract
      ? "Mülk Sahibi"
      : resolvedTemplateId === "rental_agreement" || resolvedTemplateId === "rental_deposit_agreement"
      ? "Kiracı"
      : "Alıcı";
    const secondSignerRoleLabel = isOwnerAuthContract
      ? "İşletme Yetkilisi"
      : resolvedTemplateId === "rental_deposit_agreement" || resolvedTemplateId === "sales_deposit_agreement"
      ? "Emlak Komisyoncusu"
      : resolvedTemplateId === "escrow_deposit_agreement"
      ? "Emanetçi (Komisyoncu)"
      : resolvedTemplateId === "rental_agreement"
      ? "Kiraya Veren"
      : "Satıcı";

    // Locate target document if docId provided or if seller is signing an existing buyer-signed contract
    let targetDocIndex = -1;
    if (docId) {
      targetDocIndex = existingDocs.findIndex((d: any) => d && d.id === docId);
    }
    if (targetDocIndex === -1 && isSellerRole) {
      for (let i = existingDocs.length - 1; i >= 0; i--) {
        const d = existingDocs[i];
        if (
          d &&
          d.category === "contract" &&
          d.details?.templateId === resolvedTemplateId &&
          d.details?.signed
        ) {
          targetDocIndex = i;
          break;
        }
      }
    }

    const existingDocObj = targetDocIndex >= 0 ? existingDocs[targetDocIndex] : null;
    const prevDetails = existingDocObj?.details || {};

    // Enforce 1st-signer priority when 2nd signer signs
    const hasBuyerSignature = Boolean(prevDetails.signed || (!isSellerRole && !isRejected && signatureImage));
    if (isSellerRole && !hasBuyerSignature && !signatureImage) {
      return res.status(400).json({
        error: `İmza önceliği ${firstSignerRoleLabel.toUpperCase()} tarafına aittir. ${secondSignerRoleLabel} tarafından imzalanabilmesi için önce ${firstSignerRoleLabel} imzasının tamamlanmış olması gerekmektedir.`
      });
    }

    const resolvedBuyerSigned = isSellerRole ? Boolean(prevDetails.signed || true) : !isRejected;
    const resolvedBuyerSigImg = isSellerRole
      ? prevDetails.signatureImage || signatureImage || ""
      : isRejected
      ? ""
      : signatureImage || prevDetails.signatureImage || "";

    const resolvedSellerSigned = isSellerRole
      ? !isRejected
      : Boolean(reqSellerSigned || prevDetails.sellerSigned);
    const resolvedSellerSigImg = isSellerRole
      ? isRejected
        ? ""
        : sellerSignatureImage || signatureImage || prevDetails.sellerSignatureImage || ""
      : sellerSignatureImage || prevDetails.sellerSignatureImage || "";

    const resolvedSellerName =
      sellerSigningName ||
      ownerName ||
      prevDetails.sellerSigningName ||
      prevDetails.ownerName ||
      (isOwnerAuthContract ? (req.body.displayName || "Emlak Ofisi Yetkilisi") : (existingSecData.owner_name || property.owner_name || "Mülk Sahibi"));

    const resolvedStage = isRejected
      ? "rejected"
      : resolvedBuyerSigned && resolvedSellerSigned
      ? "finalized"
      : resolvedBuyerSigned
      ? "buyer_signed"
      : "draft";

    const finalDocId = existingDocObj?.id || docId || `virtual-contract-${Date.now()}`;
    const buyerDisplayName = clientName || prevDetails.clientName || firstSignerRoleLabel;

    const docDisplayName = isRejected
      ? `RET / Düzeltme Talebi (${contractTitleLabel}) - ${ isSellerRole ? resolvedSellerName : buyerDisplayName } (${trDateStr})`
      : resolvedStage === "finalized"
      ? `FİNAL İMZALI ${contractTitleLabel} (${firstSignerRoleLabel}: ${buyerDisplayName} + ${secondSignerRoleLabel}: ${resolvedSellerName}) - ${trDateStr}`
      : resolvedTemplateId === "external_partner_revenue_share"
      ? `Dış Paydaş Gelir Paylaşım Protokolü [IP/OTP Mühürlü] - ${buyerDisplayName} (${trDateStr})`
      : `1. İmza (${firstSignerRoleLabel} Onaylı) ${contractTitleLabel} - ${buyerDisplayName} [${secondSignerRoleLabel} İmzası Bekleniyor] (${trDateStr})`;

    const mergedDetails = {
      ...prevDetails,
      templateId: resolvedTemplateId,
      clientName: buyerDisplayName,
      clientIdentity: clientIdentity || prevDetails.clientIdentity || "",
      clientPhone: clientPhone || prevDetails.clientPhone || "",
      buyerIdType: buyerIdType || prevDetails.buyerIdType || "KKTC KİMLİK",
      ownerName:
        ownerName ||
        prevDetails.ownerName ||
        existingSecData.owner_name ||
        property.owner_name ||
        resolvedSellerName,
      ownerPhone:
        ownerPhone ||
        prevDetails.ownerPhone ||
        existingSecData.owner_phone ||
        property.owner_phone ||
        "",
      sellerIdentity: sellerIdentity || prevDetails.sellerIdentity || "",
      sellerIdType: sellerIdType || prevDetails.sellerIdType || "KKTC Kimlik Kartı",
      commissionRate: commissionRate || prevDetails.commissionRate || "5",
      contractDate: prevDetails.contractDate || trDateStr,
      signed: resolvedBuyerSigned,
      buyerSigned: resolvedBuyerSigned,
      signingName: prevDetails.signingName || buyerDisplayName,
      signatureImage: resolvedBuyerSigImg,
      sellerSigned: resolvedSellerSigned,
      sellerSigningName: resolvedSellerName,
      sellerSignatureImage: resolvedSellerSigImg,
      sellerSignedAt: resolvedSellerSigned ? trDateStr : prevDetails.sellerSignedAt || "",
      sellerIpAddress: isSellerRole ? resolvedIp : prevDetails.sellerIpAddress || "",
      sellerOtpCode: isSellerRole ? otpCode : prevDetails.sellerOtpCode || "",
      sellerLegalSeal: isSellerRole ? legalSealText : prevDetails.sellerLegalSeal || "",
      contractStage: resolvedStage,
      decision: isRejected ? "rejected" : "approved",
      rejectionReason: rejectionReason || "",
      fixtureApproved: !isRejected && Boolean(fixtureApproved || resolvedIsFurnishedRental),
      ipAddress: isSellerRole ? prevDetails.ipAddress || resolvedIp : resolvedIp,
      otpCode: isSellerRole ? prevDetails.otpCode || otpCode : otpCode,
      legalSeal:
        resolvedStage === "finalized"
          ? `${prevDetails.legalSeal ? prevDetails.legalSeal + " | " : ""}SATICI FİNAL ONAYI: ${legalSealText}`
          : legalSealText,
      userAgent: req.headers["user-agent"] || "Mobil Tarayıcı",
      depositAmount: resolvedDepositAmount,
      rentDuration: rentDuration || prevDetails.rentDuration || "1 Yıl",
      paymentDay: paymentDay || prevDetails.paymentDay || "Her ayın en geç 5. günü",
      splitRatio: splitRatio || prevDetails.splitRatio || "",
      contractDuration: contractDuration || prevDetails.contractDuration || "",
      evictionDate: evictionDate || prevDetails.evictionDate || "",
      propertyLocation:
        propertyLocation ||
        prevDetails.propertyLocation ||
        property.kktc_region ||
        existingSecData.kktc_region ||
        property.location ||
        "KKTC",
      isFurnishedRental: resolvedIsFurnishedRental,
      fixturePhotosCount: resolvedFixturePhotos.length,
      fixturePhotos: resolvedFixturePhotos,
      // Rental contract fields
      rentalPropertyDef: rentalPropertyDef ?? prevDetails.rentalPropertyDef ?? "",
      rentalUsagePurpose: rentalUsagePurpose ?? prevDetails.rentalUsagePurpose ?? "Aile Yaşam Alanı",
      rentalAddress: rentalAddress ?? prevDetails.rentalAddress ?? (property.address || ""),
      rentalDistrict: rentalDistrict ?? prevDetails.rentalDistrict ?? "",
      rentalTownVillage: rentalTownVillage ?? prevDetails.rentalTownVillage ?? "",
      rentPriceRaw: rentPriceRaw ?? prevDetails.rentPriceRaw ?? (property.price || ""),
      rentCurrency: rentCurrency ?? prevDetails.rentCurrency ?? (property.currency === "TRY" ? "TL" : property.currency || "TL"),
      rentPaymentMethod: rentPaymentMethod ?? prevDetails.rentPaymentMethod ?? "Aylık Ödemeli",
      rentStartDate: rentStartDate ?? prevDetails.rentStartDate ?? "",
      rentEndDate: rentEndDate ?? prevDetails.rentEndDate ?? "",
      kaporaTenant2Info: kaporaTenant2Info ?? prevDetails.kaporaTenant2Info ?? "",
      kaporaTenant3Info: kaporaTenant3Info ?? prevDetails.kaporaTenant3Info ?? "",
      kaporaTotalRentAmount: kaporaTotalRentAmount ?? prevDetails.kaporaTotalRentAmount ?? "",
      kaporaDuesAmount: kaporaDuesAmount ?? prevDetails.kaporaDuesAmount ?? "",
      kaporaCommissionAmount: kaporaCommissionAmount ?? prevDetails.kaporaCommissionAmount ?? "",
      kaporaPaidAmount: kaporaPaidAmount ?? prevDetails.kaporaPaidAmount ?? "",
      kaporaRemainingBalance: kaporaRemainingBalance ?? prevDetails.kaporaRemainingBalance ?? "",
      kaporaBalanceDueDate: kaporaBalanceDueDate ?? prevDetails.kaporaBalanceDueDate ?? "",
      // Sales contract & offer letter fields
      salePropertyDetails: salePropertyDetails ?? prevDetails.salePropertyDetails ?? "",
      kocanNo: kocanNo ?? prevDetails.kocanNo ?? "",
      paftaNo: paftaNo ?? prevDetails.paftaNo ?? "",
      adaNo: adaNo ?? prevDetails.adaNo ?? "",
      parselNo: parselNo ?? prevDetails.parselNo ?? "",
      apartmentUnitInfo: apartmentUnitInfo ?? prevDetails.apartmentUnitInfo ?? "",
      salePriceRaw: salePriceRaw ?? prevDetails.salePriceRaw ?? "",
      saleCurrency: saleCurrency ?? prevDetails.saleCurrency ?? (property.currency || "GBP"),
      depositDate: depositDate ?? prevDetails.depositDate ?? "",
      remainingAmountRaw: remainingAmountRaw ?? prevDetails.remainingAmountRaw ?? "",
      deedTransferDate: deedTransferDate ?? prevDetails.deedTransferDate ?? "",
      paymentDeadlineMonths: paymentDeadlineMonths ?? prevDetails.paymentDeadlineMonths ?? "4 (dört) ay",
      gracePeriodDays: gracePeriodDays ?? prevDetails.gracePeriodDays ?? "14",
      taxClauseText:
        taxClauseText ??
        prevDetails.taxClauseText ??
        "Satıcı Belediye Emlak Vergisi (varsa KDV yi) ve Stopaj Ödeyecek, Alıcı ise Tapu Devir Harcı’nı ödeyecektir.",
      witness1Name: witness1Name ?? prevDetails.witness1Name ?? "",
      witness1Identity: witness1Identity ?? prevDetails.witness1Identity ?? "",
      witness2Name: witness2Name ?? prevDetails.witness2Name ?? "",
      witness2Identity: witness2Identity ?? prevDetails.witness2Identity ?? "",
      salesDepositPaidAmount: salesDepositPaidAmount ?? prevDetails.salesDepositPaidAmount ?? "",
      salesDepositRemainingAmount: salesDepositRemainingAmount ?? prevDetails.salesDepositRemainingAmount ?? "",
      salesPaymentTerms: salesPaymentTerms ?? prevDetails.salesPaymentTerms ?? "",
      reservationDays: reservationDays ?? prevDetails.reservationDays ?? "",
      escrowDeadlineDays: escrowDeadlineDays ?? prevDetails.escrowDeadlineDays ?? "",
      customClauses: customClauses ?? prevDetails.customClauses ?? "",
      viewingDate: viewingDate ?? prevDetails.viewingDate ?? "",
      offerPropertyDetails: offerPropertyDetails ?? prevDetails.offerPropertyDetails ?? "",
      offerPropertyNature: offerPropertyNature ?? prevDetails.offerPropertyNature ?? "",
      offerPrice: offerPrice ?? prevDetails.offerPrice ?? "",
      offerValidityPeriod: offerValidityPeriod ?? prevDetails.offerValidityPeriod ?? "",
      offerFreeNotes: offerFreeNotes ?? prevDetails.offerFreeNotes ?? "",
      agentAndCompany: agentAndCompany ?? prevDetails.agentAndCompany ?? "",
      authorizedPersonIdentity: authorizedPersonIdentity ?? prevDetails.authorizedPersonIdentity ?? "",
      brokerAddress: brokerAddress ?? prevDetails.brokerAddress ?? "",
      clientAddress: clientAddress ?? prevDetails.clientAddress ?? "",
      showingItem1Details: showingItem1Details ?? prevDetails.showingItem1Details ?? "",
      showingItem1Price: showingItem1Price ?? prevDetails.showingItem1Price ?? "",
      showingItem2Details: showingItem2Details ?? prevDetails.showingItem2Details ?? "",
      showingItem2Price: showingItem2Price ?? prevDetails.showingItem2Price ?? "",
      exclusivityIntent:
        exclusivityIntent ??
        prevDetails.exclusivityIntent ??
        (property.listing_intent === "rent" ? "rent" : "sale"),
      authPropertyCategory: authPropertyCategory ?? prevDetails.authPropertyCategory ?? "",
      authPropertyCategoryOther: authPropertyCategoryOther ?? prevDetails.authPropertyCategoryOther ?? "",
      authServiceFeePayer: authServiceFeePayer ?? prevDetails.authServiceFeePayer ?? "",
      authServiceFeeReceiver: authServiceFeeReceiver ?? prevDetails.authServiceFeeReceiver ?? "",
      authShowingDayType: authShowingDayType ?? prevDetails.authShowingDayType ?? "TÜMÜ",
      authShowingHours: authShowingHours ?? prevDetails.authShowingHours ?? "09:00 - 18:00",
      authDurationDays: authDurationDays ?? prevDetails.authDurationDays ?? "90 (Doksan)",
      authPropertyTypeFeatures: authPropertyTypeFeatures ?? prevDetails.authPropertyTypeFeatures ?? "",
      authAdvancePayment: authAdvancePayment ?? prevDetails.authAdvancePayment ?? "",
      authAnnualIncreaseRate: authAnnualIncreaseRate ?? prevDetails.authAnnualIncreaseRate ?? "",
      authTenantCriteria: authTenantCriteria ?? prevDetails.authTenantCriteria ?? "",
      authCopiesCount: authCopiesCount ?? prevDetails.authCopiesCount ?? ""
    };

    const savedDoc = {
      id: finalDocId,
      name: docDisplayName,
      category: "contract",
      file_url: "is_virtual_contract",
      upload_date: trDateStr,
      details: mergedDetails
    };

    let updatedDocs: any[];
    if (targetDocIndex >= 0) {
      updatedDocs = existingDocs.map((d: any, idx: number) => (idx === targetDocIndex ? savedDoc : d));
    } else {
      updatedDocs = [...existingDocs, savedDoc];
    }

    // If an external partner signed the revenue share agreement, lock their stakeholder row in commission_pool!
    let updatedCommissionPool = existingSecData.commission_pool;
    if (!isRejected && updatedCommissionPool && Array.isArray(updatedCommissionPool.stakeholders)) {
      const updatedStks = updatedCommissionPool.stakeholders.map((stk: any) => {
        if (
          (partnerId && stk.id === partnerId) ||
          (!partnerId &&
            stk.is_external &&
            stk.name?.toLowerCase().includes((clientName || "").toLowerCase()))
        ) {
          return {
            ...stk,
            payout_status: "agreement_signed",
            is_locked: true,
            signed_at: nowD.toISOString(),
            signed_ip: resolvedIp,
            otp_code: otpCode,
            legal_seal: legalSealText,
            signed_signature: signatureImage || "DİJİTAL OTP & IP MÜHRÜ"
          };
        }
        return stk;
      });
      const pendingCount = updatedStks.filter(
        (s: any) => s.is_external && s.payout_status === "pending_agreement"
      ).length;
      updatedCommissionPool = {
        ...updatedCommissionPool,
        stakeholders: updatedStks,
        all_external_signed: pendingCount === 0,
        pending_signatures_count: pendingCount
      };
    }

    const updatedSecData = {
      ...existingSecData,
      commission_pool: updatedCommissionPool,
      fixture_approval_status: isRejected ? "rejected" : "approved",
      fixture_approval_note: isRejected
        ? rejectionReason || "Müşteri eşya/sözleşme listesinde düzeltme talep etti."
        : `${legalSealText}`,
      fixture_approval_date: trDateStr,
      fixture_approved_by: `${isSellerRole ? resolvedSellerName : buyerDisplayName} (${
        isSellerRole ? ownerPhone || "" : clientPhone || ""
      }) • IP: ${resolvedIp} • OTP: #${otpCode}`
    };

    if (tableName === "real_estate_properties") {
      await pool.query(
        `UPDATE real_estate_properties SET documents = $1, sector_data = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3`,
        [JSON.stringify(updatedDocs), JSON.stringify(updatedSecData), id]
      );
    } else {
      await pool.query(`UPDATE ${tableName} SET documents = $1 WHERE id = $2`, [
        JSON.stringify(updatedDocs),
        id
      ]);
    }

    res.json({
      success: true,
      decision: isRejected ? "rejected" : "approved",
      contractStage: resolvedStage,
      docId: finalDocId,
      ipAddress: resolvedIp,
      timestamp: trDateStr,
      otpCode,
      legalSeal: mergedDetails.legalSeal,
      document: savedDoc,
      sector_data: updatedSecData
    });
  } catch (error: any) {
    console.error("Error signing real estate contract:", error);
    res.status(500).json({ error: error.message });
  }
});

// Public Vehicle Signature Save
router.post("/vehicles/:id/sign", async (req, res) => {
  try {
    const { id } = req.params;
    const realVehicleId = id.replace("vehicle-", "");
    const { clientName, clientIdentity, clientPhone, commissionAmount, contractType, displayName, signatureImage } = req.body;

    if (!clientName || !clientIdentity || !clientPhone) {
      return res.status(400).json({ error: "Lütfen tüm imza alanlarını doldurunuz." });
    }

    const vehRes = await pool.query("SELECT * FROM vehicles WHERE id = $1", [realVehicleId]);
    if (vehRes.rows.length === 0) {
      return res.status(404).json({ error: "Araç bulunamadı." });
    }

    const nowVehD = new Date();
    const trVehDateStr = `${String(nowVehD.getDate()).padStart(2, '0')}/${String(nowVehD.getMonth() + 1).padStart(2, '0')}/${String(nowVehD.getFullYear()).slice(-2)}`;
    const details = {
      clientName,
      clientIdentity,
      clientPhone,
      commissionAmount: commissionAmount || "2.5",
      contractDate: trVehDateStr,
      contractType: contractType || "consignment",
      signed: true,
      signingName: clientName,
      displayName: displayName || "Seçkin Otomotiv",
      ipAddress: req.ip || req.headers["x-forwarded-for"] || "127.0.0.1",
      signatureImage
    };

    const docType = contractType === 'consignment' ? "Konsinye Satış Sözleşmesi (İmzalı)" : "Rezervasyon Protokolü (İmzalı)";

    await pool.query(
      `INSERT INTO vehicle_documents (vehicle_id, type, document_url, expiry_date, is_recurring, notes)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        Number(realVehicleId),
        docType,
        "is_virtual_contract",
        new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        false,
        JSON.stringify(details)
      ]
    );

    res.json({ success: true });
  } catch (error: any) {
    console.error("Error signing vehicle contract:", error);
    res.status(500).json({ error: error.message });
  }
});

// Public Quotation Action (Approve/Reject)
router.post("/quotations/:id/action", async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const quotationId = parseInt(id);
    const { action, notes: customerNotes, paymentMethod: bodyPaymentMethod, dueDate: bodyDueDate } = req.body; // action: 'approve' or 'reject'
    
    console.log(`[PublicQuotationAction] ID: ${id}, Action: ${action}, Notes: ${customerNotes}`);

    if (isNaN(quotationId)) {
      return res.status(400).json({ error: "Invalid quotation ID" });
    }

    if (action !== 'approve') {
      console.log(`[PublicQuotationAction] Rejecting quotation ${quotationId}`);
      const result = await pool.query(
        "UPDATE quotations SET status = 'cancelled', customer_response_status = 'rejected', customer_response_at = CURRENT_TIMESTAMP, customer_response_note = $1, is_response_read = FALSE, notes = COALESCE(notes, '') || '\nCustomer Note (Reject): ' || $1 WHERE id = $2 AND status = 'pending' RETURNING id",
        [customerNotes || '', quotationId]
      );
      
      console.log(`[PublicQuotationAction] Reject result:`, result.rows);
      
      if (result.rows.length === 0) {
        return res.status(404).json({ error: "Quotation not found or already processed" });
      }
      return res.json({ success: true });
    }

    // Approval logic (similar to store admin approval)
    console.log(`[PublicQuotationAction] Approving quotation ${quotationId}`);
    await client.query("BEGIN");
    
    const qResult = await client.query(
      "SELECT * FROM quotations WHERE id = $1 FOR UPDATE",
      [quotationId]
    );
    
    if (qResult.rows.length === 0) {
      console.error(`[PublicQuotationAction] Quotation ${quotationId} not found`);
      throw new Error("Quotation not found");
    }
    
    const quotation = qResult.rows[0];
    const storeId = quotation.store_id;
    
    const storeRes = await client.query("SELECT branding FROM stores WHERE id = $1", [storeId]);
    const branding = storeRes.rows[0]?.branding || {};
    
    console.log(`[PublicQuotationAction] Quotation found:`, { id: quotation.id, status: quotation.status, is_sale: quotation.is_sale });

    if (quotation.status === 'approved' || quotation.is_sale) {
      console.warn(`[PublicQuotationAction] Quotation ${quotationId} already processed`);
      throw new Error("Quotation already approved or converted to sale");
    }
    
    const paymentMethod = bodyPaymentMethod || quotation.payment_method || 'cash';
    const dueDate = (bodyDueDate || quotation.due_date) || null;

    if (!quotation.company_id && paymentMethod === 'term') {
      throw new Error("Quotation must be linked to a company for 'Term' payment");
    }

    // Create Sale
    console.log(`[PublicQuotationAction] Creating sale for quotation ${quotationId}`);
    const saleRes = await client.query(
      "INSERT INTO sales (store_id, total_amount, currency, status, customer_name, payment_method, due_date, quotation_id, notes, company_id) VALUES ($1, $2, $3, 'completed', $4, $5, $6, $7, $8, $9) RETURNING id",
      [storeId, quotation.total_amount, quotation.currency, quotation.customer_name, paymentMethod, dueDate, quotation.id, (quotation.notes || '') + (customerNotes ? `\nCustomer Note: ${customerNotes}` : ''), quotation.company_id]
    );
    const saleId = saleRes.rows[0].id;
    console.log(`[PublicQuotationAction] Sale created: ${saleId}`);

    // Items and Stock
    const itemsRes = await client.query("SELECT * FROM quotation_items WHERE quotation_id = $1", [quotation.id]);
    for (const item of itemsRes.rows) {
      const taxRate = (item.tax_rate !== undefined && item.tax_rate !== null) ? Number(item.tax_rate) : (branding?.default_tax_rate !== undefined ? Number(branding.default_tax_rate) : 20);
      const kdvHariçPrice = Number(item.unit_price) / (1 + taxRate / 100);
      const kdvHariçTotal = Number(item.quantity) * kdvHariçPrice;
      const taxAmount = (Number(item.quantity) * Number(item.unit_price)) - kdvHariçTotal;

      await client.query(
        "INSERT INTO sale_items (sale_id, product_id, product_name, barcode, quantity, unit_price, tax_rate, tax_amount, total_price) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)",
        [saleId, item.product_id, item.product_name, item.barcode, item.quantity, kdvHariçPrice, taxRate, taxAmount, kdvHariçTotal]
      );
      
      if (item.product_id) {
        const qProdRes = await client.query("SELECT product_type FROM products WHERE id = $1", [item.product_id]);
        const qProdType = String(qProdRes.rows[0]?.product_type || 'product').toLowerCase();
        if (qProdType !== 'service' && qProdType !== 'menu_item') {
          await client.query(
            "UPDATE products SET stock_quantity = stock_quantity - $1 WHERE id = $2",
            [item.quantity, item.product_id]
          );

          await client.query(
            "INSERT INTO stock_movements (store_id, product_id, type, quantity, source, description, unit_price, customer_info) VALUES ($1, $2, 'out', $3, 'quotation', $4, $5, $6)",
            [storeId, item.product_id, item.quantity, `Müşteri Onaylı Satış #${saleId} (Teklif #${quotation.id})`, kdvHariçPrice, quotation.customer_name]
          );
        }
      }
    }

    // Current Account Transactions
    if (quotation.company_id) {
      await client.query(
        "INSERT INTO current_account_transactions (store_id, company_id, quotation_id, sale_id, type, amount, description, payment_method, currency, exchange_rate) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)",
        [storeId, quotation.company_id, quotation.id, saleId, 'debt', quotation.total_amount, `Müşteri Onaylı Satış #${quotation.id} (${paymentMethod})`, paymentMethod, quotation.currency || 'TRY', quotation.exchange_rate || 1]
      );

      if (paymentMethod !== 'term') {
        await client.query(
          "INSERT INTO current_account_transactions (store_id, company_id, quotation_id, sale_id, type, amount, description, payment_method, currency, exchange_rate) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)",
          [storeId, quotation.company_id, quotation.id, saleId, 'credit', quotation.total_amount, `Teklif #${quotation.id} Ödemesi (${paymentMethod})`, paymentMethod, quotation.currency || 'TRY', quotation.exchange_rate || 1]
        );
      }
    }

    if (paymentMethod !== 'term') {
      await client.query(
        "INSERT INTO sale_payments (sale_id, payment_method, amount) VALUES ($1, $2, $3)",
        [saleId, paymentMethod, quotation.total_amount]
      );
    }

    // Update Quotation Status
    console.log(`[PublicQuotationAction] Updating quotation ${quotationId} status to approved`);
    await client.query(
      "UPDATE quotations SET status = 'approved', customer_response_status = 'approved', customer_response_at = CURRENT_TIMESTAMP, customer_response_note = $1, is_response_read = FALSE, is_sale = TRUE, payment_method = $2, due_date = $3, notes = COALESCE(notes, '') || $4 WHERE id = $5",
      [customerNotes || '', paymentMethod, dueDate, customerNotes ? `\nCustomer Note: ${customerNotes}` : '', quotation.id]
    );

    await client.query("COMMIT");
    console.log(`[PublicQuotationAction] Successfully processed quotation ${quotationId}`);
    res.json({ success: true, saleId });
  } catch (e: any) {
    console.error(`[PublicQuotationAction] Error processing quotation:`, e);
    await client.query("ROLLBACK");
    console.error('API Error:', e);
    res.status(500).json({ error: e.message, stack: e.stack });
  } finally {
    client.release();
  }
});


// Property submission endpoint for real estate leads
router.post("/property-submission", async (req, res) => {
  try {
    const { storeSlug, ownerName, ownerPhone, ownerEmail, propertyType, location, expectedPrice, notes } = req.body;
    
    // Find store
    let storeId = null;
    let storeType = null;
    if (storeSlug) {
      const storeRes = await pool.query("SELECT id, store_type FROM stores WHERE LOWER(slug) = LOWER($1)", [storeSlug]);
      if (storeRes.rows.length > 0) {
        storeId = storeRes.rows[0].id;
        storeType = storeRes.rows[0].store_type;
      }
    }

    console.log(`[Property Lead] Store ID: ${storeId || 'N/A'}, Store Type: ${storeType || 'N/A'}, Name: ${ownerName}, Phone: ${ownerPhone}, Type: ${propertyType}, Location: ${location}, Price: ${expectedPrice}`);

    // Try inserting into customers and real_estate_contacts
    try {
      if (storeId) {
        // 1. Insert into customers table safely (columns: store_id, name, phone, email, address, password)
        try {
          await pool.query(
            "INSERT INTO customers (store_id, name, phone, email, address, password, created_at) VALUES ($1, $2, $3, $4, $5, $6, NOW()) ON CONFLICT DO NOTHING",
            [
              storeId, 
              ownerName, 
              ownerPhone, 
              ownerEmail || null, 
              location || '',
              'no_password_guest'
            ]
          );
        } catch (cErr) {
          console.warn("Customers insert warning:", cErr);
        }

        // 2. Insert into real_estate_contacts table so it appears directly in the portfolio / CRM panel
        const leadNote = `[MÜLK SAHİBİ BAŞVURUSU] Tip: ${propertyType || ''} | Konum: ${location || ''} | Beklenen Fiyat: ${expectedPrice || ''} | Not: ${notes || ''}`;
        await pool.query(
          `INSERT INTO real_estate_contacts (store_id, name, phone, email, type, notes, address, id_number, created_at) 
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())`,
          [
            storeId,
            ownerName,
            ownerPhone,
            ownerEmail || '',
            'owner', // It's a property owner submitting a property valuation request!
            leadNote,
            location || '',
            ''
          ]
        );
        console.log(`[Property Lead Success] Saved contact for store ${storeId}: ${ownerName} (${ownerPhone})`);
      }
    } catch (dbErr) {
      console.error("Db insert lead error:", dbErr);
    }

    res.json({ success: true, message: "Property lead received successfully" });
  } catch (error: any) {
    console.error("Property submission error:", error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/public/stores/:id/hotel-reservations and /api/public/hotel-reservations
const handlePublicHotelReservation = async (req: express.Request, res: express.Response) => {
  try {
    const storeIdParam = req.params.id || req.body.storeId || req.body.store_id;
    const storeId = Number(storeIdParam);

    if (!storeId || isNaN(storeId)) {
      return res.status(400).json({ error: "Store ID is required" });
    }

    const {
      reservation_code,
      code,
      room_id,
      roomId,
      room_number,
      roomNumber,
      room_type,
      roomType,
      guest,
      guest_name,
      guest_first_name,
      guest_last_name,
      guest_identity_no,
      guest_phone,
      guest_email,
      check_in_date,
      checkInDate,
      check_out_date,
      checkOutDate,
      nights,
      board_type,
      boardType,
      board_name,
      boardName,
      adults_count,
      adultsCount,
      children_count,
      childrenCount,
      total_amount,
      totalAmount,
      payment_method,
      paymentMethod,
      payment_label,
      paymentLabel,
      special_requests,
      specialRequests,
      details
    } = req.body;

    const resCode = reservation_code || code || `REZ-${Date.now().toString().slice(-6)}`;
    const fRoomId = String(room_id || roomId || '');
    const fRoomNumber = String(room_number || roomNumber || '');
    const fRoomType = String(room_type || roomType || 'Standart Oda');

    const fFirstName = String(guest_first_name || guest?.first_name || '').trim();
    const fLastName = String(guest_last_name || guest?.last_name || '').trim();
    const fGuestName = (fFirstName || fLastName ? `${fFirstName} ${fLastName}`.trim() : String(guest_name || 'Misafir')).trim();
    const fIdentityNo = String(guest_identity_no || guest?.identity_no || '').trim();
    const fPhone = String(guest_phone || guest?.phone || '').trim();
    const fEmail = String(guest_email || guest?.email || '').trim();

    if (!fFirstName || !fLastName || !fIdentityNo) {
      return res.status(400).json({ 
        error: "Otel rezervasyonu için Misafir Adı, Soyadı ve Pasaport veya Kimlik (TC) bilgileri zorunludur." 
      });
    }

    const fCheckIn = check_in_date || checkInDate || new Date().toISOString().split('T')[0];
    const fCheckOut = check_out_date || checkOutDate || new Date().toISOString().split('T')[0];
    const fNights = Number(nights) || 1;
    const fBoardType = board_type || boardType || 'RO';
    const fBoardName = board_name || boardName || 'Sadece Oda (RO)';
    const fAdults = Number(adults_count || adultsCount) || 1;
    const fChildren = Number(children_count || childrenCount) || 0;
    const fTotalAmount = Number(total_amount || totalAmount) || 0;
    const fPaymentMethod = payment_method || paymentMethod || 'at_hotel';
    const fPaymentLabel = payment_label || paymentLabel || 'Otelde Öde';
    const fSpecialRequests = special_requests || specialRequests || guest?.special_requests || '';
    const fDetails = details || req.body;

    const inserted = await pool.query(
      `INSERT INTO hotel_reservations (
        store_id, reservation_code, room_id, room_number, room_type,
        guest_name, guest_first_name, guest_last_name, guest_identity_no, guest_phone, guest_email,
        check_in_date, check_out_date, nights, board_type, board_name,
        adults_count, children_count, total_amount, payment_method, payment_label,
        special_requests, details, status
      ) VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8, $9, $10, $11,
        $12, $13, $14, $15, $16,
        $17, $18, $19, $20, $21,
        $22, $23, 'pending_action'
      ) RETURNING *`,
      [
        storeId, resCode, fRoomId, fRoomNumber, fRoomType,
        fGuestName, fFirstName, fLastName, fIdentityNo, fPhone, fEmail,
        fCheckIn, fCheckOut, fNights, fBoardType, fBoardName,
        fAdults, fChildren, fTotalAmount, fPaymentMethod, fPaymentLabel,
        fSpecialRequests, JSON.stringify(fDetails)
      ]
    );

    // Also safely create or update customer record for the hotel guest
    try {
      if (fPhone || fEmail) {
        await pool.query(
          `INSERT INTO customers (store_id, name, surname, full_name, phone, email, tc_id, address, password, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
           ON CONFLICT DO NOTHING`,
          [
            storeId,
            fFirstName || fGuestName,
            fLastName || '',
            fGuestName,
            fPhone,
            fEmail || null,
            fIdentityNo || '11111111111',
            `Otel Misafiri (Oda #${fRoomNumber})`,
            'no_password_guest'
          ]
        );
      }
    } catch (cErr) {
      console.warn("Hotel customer auto-insert note:", cErr);
    }

    res.json({
      success: true,
      message: "Hotel reservation created successfully",
      reservation: inserted.rows[0]
    });
  } catch (err: any) {
    console.error("Public hotel reservation error:", err);
    res.status(500).json({ error: err.message || "Failed to process hotel reservation" });
  }
};

// Public GET hotel rooms for store (no auth required for public website visitors)
router.get("/hotel-rooms", async (req: any, res) => {
  try {
    const storeId = req.query.storeId ? parseInt(req.query.storeId as string) : undefined;
    if (!storeId || isNaN(storeId)) {
      return res.status(400).json({ error: "Store ID is required" });
    }

    const storeRes = await pool.query(
      "SELECT branding, name, slug FROM stores WHERE id = $1",
      [storeId]
    );

    if (storeRes.rows.length === 0) {
      return res.status(404).json({ error: "Store not found" });
    }

    let branding = storeRes.rows[0].branding || {};
    if (typeof branding === "string") {
      try {
        branding = JSON.parse(branding);
      } catch (e) {
        branding = {};
      }
    }

    const { normalizeHotelRoomsMedia } = await import("../utils/imageStorage");
    const rooms = normalizeHotelRoomsMedia(
      Array.isArray(branding.hotel_rooms) ? branding.hotel_rooms : [],
      storeId
    );
    return res.json({ success: true, rooms });
  } catch (err: any) {
    console.error("Error in public GET /hotel-rooms:", err);
    return res.status(500).json({ error: err.message || "Failed to fetch hotel rooms" });
  }
});

router.post("/stores/:id/hotel-reservations", handlePublicHotelReservation);
router.post("/hotel-reservations", handlePublicHotelReservation);

// Public Digital Reconciliation Lookup (Official Document Portal)
router.get("/reconciliations/:reconId", async (req: any, res) => {
  try {
    const { reconId } = req.params;
    const result = await pool.query(
      "SELECT * FROM company_reconciliations WHERE id = $1 LIMIT 1",
      [reconId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Mutabakat belgesi bulunamadı." });
    }
    const row = result.rows[0];
    const payload = typeof row.payload === 'object' && row.payload !== null ? row.payload : {};
    const formatted = {
      ...payload,
      id: Number(row.id) || row.id,
      storeId: Number(row.store_id),
      companyId: row.company_id ? Number(row.company_id) : (payload.companyId || null),
      companyTitle: row.company_title || payload.companyTitle || '',
      companyAddress: row.company_address || payload.companyAddress || '',
      taxOffice: row.tax_office || payload.taxOffice || '',
      taxNumber: row.tax_number || payload.taxNumber || '',
      storeName: row.store_name || payload.storeName || '',
      storeAddress: row.store_address || payload.storeAddress || '',
      storeTaxOffice: row.store_tax_office || payload.storeTaxOffice || '',
      storeTaxNumber: row.store_tax_number || payload.storeTaxNumber || '',
      currency: row.currency || payload.currency || 'TRY',
      balance: Number(row.balance ?? payload.balance ?? 0),
      carryOverBalance: Number(row.carry_over_balance ?? payload.carryOverBalance ?? 0),
      startDate: row.start_date || payload.startDate || '',
      periodMonthName: row.period_month_name || payload.periodMonthName || '',
      transactions: Array.isArray(row.transactions) ? row.transactions : (Array.isArray(payload.transactions) ? payload.transactions : []),
      babsInvoiceCount: Number(row.babs_invoice_count ?? payload.babsInvoiceCount ?? 0),
      babsTotalSum: Number(row.babs_total_sum ?? payload.babsTotalSum ?? 0),
      date: row.date_str || payload.date || '',
      status: row.status || payload.status || 'pending',
      disputeNote: row.dispute_note ?? payload.disputeNote ?? '',
      responderName: row.responder_name ?? payload.responderName ?? '',
      responderIp: row.responder_ip ?? payload.responderIp ?? '',
      respondedAt: row.responded_at || payload.respondedAt || null,
      isArchived: Boolean(row.is_archived ?? payload.isArchived ?? false),
      archivedAt: row.archived_at || payload.archivedAt || null,
      archiveNote: row.archive_note ?? payload.archiveNote ?? '',
      notes: row.notes ?? payload.notes ?? '',
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
    return res.json({ success: true, reconciliation: formatted });
  } catch (err: any) {
    console.error("Error in public GET /reconciliations/:reconId:", err);
    return res.status(500).json({ error: err.message || "Failed to load reconciliation" });
  }
});

// Public Digital Reconciliation Response (Confirm / Dispute by Counterparty)
router.post("/reconciliations/:reconId/respond", async (req: any, res) => {
  try {
    const { reconId } = req.params;
    const { status, disputeNote, responderName } = req.body;
    if (!['confirmed', 'disputed'].includes(status)) {
      return res.status(400).json({ error: "Geçersiz mutabakat yanıt durumu." });
    }

    const ip = String(req.headers["x-forwarded-for"] || req.ip || "").split(",")[0].trim();

    const existingRes = await pool.query(
      "SELECT * FROM company_reconciliations WHERE id = $1 LIMIT 1",
      [reconId]
    );
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ error: "Mutabakat belgesi bulunamadı." });
    }

    const row = existingRes.rows[0];
    const updatedPayload = {
      ...(typeof row.payload === 'object' && row.payload ? row.payload : {}),
      status,
      disputeNote: disputeNote || '',
      responderName: responderName || '',
      responderIp: ip,
      respondedAt: new Date().toISOString()
    };

    const updateRes = await pool.query(
      `UPDATE company_reconciliations
       SET status = $1,
           dispute_note = $2,
           responder_name = COALESCE($3, responder_name),
           responder_ip = $4,
           responded_at = NOW(),
           payload = $5,
           updated_at = NOW()
       WHERE id = $6
       RETURNING *`,
      [status, disputeNote || null, responderName || null, ip || null, JSON.stringify(updatedPayload), reconId]
    );

    return res.json({
      success: true,
      reconciliation: updateRes.rows[0]
    });
  } catch (err: any) {
    console.error("Error in public POST /reconciliations/:reconId/respond:", err);
    return res.status(500).json({ error: err.message || "Failed to update reconciliation response" });
  }
});


export default router;
