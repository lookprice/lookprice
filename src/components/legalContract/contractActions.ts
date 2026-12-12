import { api } from "../../services/api";
import {
  resolveOfficialPropertyTitle,
  parseNumericAmount,
} from "../../utils/contractTemplates";
import { formatPhoneForWhatsApp } from "../../utils/formatUtils";
import {
  LegalContractModalProps,
  resolveOwnerPhone,
  buildContractSignUrlHelper,
  buildContractPersistPayloads,
} from "./helpers";
import { LegalContractState, ContractDerivedState } from "./useLegalContractState";

export interface ContractActionsContext {
  s: LegalContractState;
  d: ContractDerivedState;
  property: LegalContractModalProps["property"];
  branding: LegalContractModalProps["branding"];
  onSaveContract: LegalContractModalProps["onSaveContract"];
}

export const createContractActions = ({
  s,
  d,
  property,
  branding,
  onSaveContract,
}: ContractActionsContext) => {
  const buildContractSignUrl = (
    role: "buyer" | "seller" | "final" = "buyer",
    customDocId?: string,
    customPropId?: string | number
  ) =>
    buildContractSignUrlHelper({
      role,
      targetPropId: customPropId || s.resolvedPropertyId || property.id,
      resolvedDocId: customDocId || s.activeDocId,
      selectedTemplateId: s.selectedTemplateId,
      clientName: s.clientName,
      clientPhone: s.clientPhone,
      clientIdentity: s.clientIdentity,
      buyerIdType: s.buyerIdType,
      ownerPhone: s.ownerPhone,
      sellerIdentity: s.sellerIdentity,
      sellerIdType: s.sellerIdType,
      commissionRate: s.commissionRate,
      splitRatio: s.splitRatio,
      contractDuration: s.contractDuration,
      evictionDate: s.evictionDate,
      depositAmount: s.depositAmount,
      rentDuration: s.rentDuration,
      paymentDay: s.paymentDay,
      kocanNo: s.kocanNo,
      paftaNo: s.paftaNo,
      adaNo: s.adaNo,
      parselNo: s.parselNo,
      customClauses: s.customClauses,
      placeholderValues: d.placeholderValues,
    });

  const persistContractRecord = async (overrideFlags?: {
    buyerSigned?: boolean;
    buyerSigImg?: string;
    sellerSigned?: boolean;
    sellerSigImg?: string;
    silent?: boolean;
  }) => {
    if (!onSaveContract) return s.activeDocId;
    const { docRecord, prePortfolioMeta } = buildContractPersistPayloads({
      activeDocId: s.activeDocId,
      selectedTemplateId: s.selectedTemplateId,
      exclusivityIntent: s.exclusivityIntent,
      currentTemplate: d.currentTemplate,
      firstSignerLabel: d.firstSignerLabel,
      secondSignerLabel: d.secondSignerLabel,
      isBilateralContract: d.isBilateralContract,
      contractDate: s.contractDate,
      clientName: s.clientName,
      clientIdentity: s.clientIdentity,
      buyerIdType: s.buyerIdType,
      clientPhone: s.clientPhone,
      clientAddress: s.clientAddress,
      ownerPhone: s.ownerPhone,
      sellerIdentity: s.sellerIdentity,
      sellerIdType: s.sellerIdType,
      commissionRate: s.commissionRate,
      isBuyerSigned: overrideFlags?.buyerSigned ?? s.signed,
      bSigImg: overrideFlags?.buyerSigImg ?? s.signatureImage,
      signingName: s.signingName,
      isSellerSigned: overrideFlags?.sellerSigned ?? s.sellerSigned,
      sSigImg: overrideFlags?.sellerSigImg ?? s.sellerSignatureImage,
      sellerSigningName: s.sellerSigningName,
      splitRatio: s.splitRatio,
      contractDuration: s.contractDuration,
      evictionDate: s.evictionDate,
      depositAmount: s.depositAmount,
      rentDuration: s.rentDuration,
      paymentDay: s.paymentDay,
      kocanNo: s.kocanNo,
      paftaNo: s.paftaNo,
      adaNo: s.adaNo,
      parselNo: s.parselNo,
      rentalAddress: s.rentalAddress,
      authPropertyTypeFeatures: s.authPropertyTypeFeatures,
      rentalPropertyDef: s.rentalPropertyDef,
      rentPriceInput: s.rentPriceInput,
      salePriceInput: s.salePriceInput,
      rentCurrency: s.rentCurrency,
      saleCurrency: s.saleCurrency,
      property,
      placeholderValues: d.placeholderValues,
    });

    const savedProp = await onSaveContract(docRecord, prePortfolioMeta);
    const nextPropId = savedProp?.id || s.resolvedPropertyId || property.id;
    if (savedProp?.id) {
      s.setResolvedPropertyId(savedProp.id);
    }
    return { docId: s.activeDocId, propId: nextPropId };
  };

  const handleShareBuyerWhatsApp = async () => {
    const isOfferLetter = s.selectedTemplateId === "offer_letter";
    if (
      !s.clientName.trim() ||
      (!isOfferLetter && !d.isOwnerAuthContract && !s.clientIdentity.trim()) ||
      !s.clientPhone.trim()
    ) {
      alert(
        `Lütfen ${d.firstSignerLabel} tarafına imza bağlantısı göndermeden önce ${d.firstSignerLabel} Adı Soyadı ve Telefon Numarasını eksiksiz doldurunuz.`
      );
      return;
    }
    let targetPropId: string | number = s.resolvedPropertyId || property.id;
    try {
      const persisted = await persistContractRecord({ silent: true });
      if (persisted && typeof persisted === "object" && persisted.propId) {
        targetPropId = persisted.propId;
      }
    } catch {
      // ignore if offline
    }
    const formattedPhone = formatPhoneForWhatsApp(s.clientPhone);
    const signUrl = buildContractSignUrl("buyer", s.activeDocId, targetPropId);
    const subjectLabel = d.isOwnerAuthContract
      ? `${d.placeholderValues.propertyAddress || "Belirtilen Adres"} (${
          d.placeholderValues.authPropertyTypeFeatures || "Gayrimenkul"
        })`
      : resolveOfficialPropertyTitle(property);
    const message = `Sayın *${s.clientName}*,\n\n*${subjectLabel}* taşınmazı için hazırlanan resmi *${d.currentTemplate.titleTr}* belgesi **1. İmza (${d.firstSignerLabel} Onayı)** için tarafınıza sunulmuştur.\n\nSözleşmeyi mobil cihazınızdan incelemek ve dijital olarak *İMZALAMAK* için lütfen aşağıdaki bağlantıya tıklayınız:\n\n${signUrl}\n\nSözleşme Tarihi: ${d.placeholderValues.contractDate}\n\nSaygılarımızla,\n*${d.storeNameVal}*\nİrtibat: ${d.storePhoneVal}`;
    window.open(`https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`, "_blank");
  };

  const handleShareSellerWhatsApp = async () => {
    if (d.isBilateralContract && !s.signed) {
      alert(
        `İmza önceliği ${d.firstSignerLabel.toUpperCase()} tarafındadır! ${d.secondSignerLabel} imzasına göndermeden önce sözleşmenin ${d.firstSignerLabel} tarafından imzalanmış olması gerekmektedir.`
      );
      return;
    }
    try {
      await persistContractRecord({ silent: true });
    } catch {
      // ignore
    }
    const targetPhone =
      s.ownerPhone || (d.isOwnerAuthContract ? d.storePhoneVal : resolveOwnerPhone(property));
    const formattedOwnerPhone =
      targetPhone && !targetPhone.includes("5XX") ? formatPhoneForWhatsApp(targetPhone) : "";
    const signUrl = buildContractSignUrl("seller", s.activeDocId);
    const message = `*2. İMZA (${d.secondSignerLabel.toUpperCase()} FİNAL ONAYI) - ${d.currentTemplate.titleTr.toUpperCase()}*\nTarih: ${d.placeholderValues.contractDate}\n\n*Sn. ${d.placeholderValues.ownerName}*,\n\n*${resolveOfficialPropertyTitle(property)}* taşınmazı için hazırlanan *${d.currentTemplate.titleTr}*, ${d.firstSignerLabel} *${s.clientName || d.firstSignerLabel}* tarafından dijital olarak imzalanmıştır (✔ 1. İmza Tamamlandı).\n\nİmzalı sözleşmeyi incelemek ve **${d.secondSignerLabel} olarak aynı sözleşme üzerinde dijital imzanızla FİNALLEMEK** için lütfen aşağıdaki bağlantıya tıklayınız:\n\n${signUrl}\n\nSaygılarımızla,\n*${d.storeNameVal}*\nİrtibat: ${d.storePhoneVal}`;
    if (formattedOwnerPhone) {
      window.open(
        `https://wa.me/${formattedOwnerPhone}?text=${encodeURIComponent(message)}`,
        "_blank"
      );
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank");
    }
  };

  const handleSendFinalizedWhatsApp = async (recipient: "buyer" | "seller") => {
    try {
      await persistContractRecord({ silent: true });
    } catch {
      // ignore
    }
    const finalUrl = buildContractSignUrl("final", s.activeDocId);
    const isFirstParty = recipient === "buyer";
    const rawPhone = isFirstParty
      ? s.clientPhone
      : s.ownerPhone || (d.isOwnerAuthContract ? d.storePhoneVal : resolveOwnerPhone(property));
    const formattedPhone =
      rawPhone && !rawPhone.includes("5XX") ? formatPhoneForWhatsApp(rawPhone) : "";
    const recipientName = isFirstParty
      ? s.clientName || d.firstSignerLabel
      : d.placeholderValues.ownerName || d.secondSignerLabel;

    const message = `*FİNAL İMZALI ${d.currentTemplate.titleTr.toUpperCase()} (${d.firstSignerLabel.toUpperCase()} + ${d.secondSignerLabel.toUpperCase()} ONAYLI)*\nTarih: ${d.placeholderValues.contractDate}\n\nSayın *${recipientName}*,\n\n*${resolveOfficialPropertyTitle(property)}* taşınmazına ait *${d.currentTemplate.titleTr}*, hem ${d.firstSignerLabel} (*${s.clientName}*) hem de ${d.secondSignerLabel} (*${d.placeholderValues.ownerName}*) tarafından karşılıklı dijital imzalarla tamamlanarak sistemde mühürlenmiştir.\n\nHer iki tarafın imzasını taşıyan **Sözleşmenin Son Halini** görüntülemek ve PDF olarak indirmek için:\n\n${finalUrl}\n\nHayırlı ve uğurlu olmasını dileriz.\n*${d.storeNameVal}*\nİrtibat: ${d.storePhoneVal}`;

    if (formattedPhone) {
      window.open(
        `https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`,
        "_blank"
      );
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank");
    }
  };

  const handleSaveContract = async () => {
    const isOfferLetter = s.selectedTemplateId === "offer_letter";
    const isCommissionReceipt =
      s.selectedTemplateId === "rental_commission_receipt" ||
      s.selectedTemplateId === "sales_commission_receipt";
    const primaryName = isCommissionReceipt
      ? s.commissionReceiptPayerName || s.clientName || s.ownerName
      : s.clientName;
    const primaryId = isCommissionReceipt
      ? s.commissionReceiptPayerIdentity || s.clientIdentity || s.sellerIdentity
      : s.clientIdentity;

    if (
      !primaryName.trim() ||
      (!isOfferLetter && !d.isOwnerAuthContract && !isCommissionReceipt && !primaryId.trim())
    ) {
      alert(
        `Lütfen belgeyi kaydetmeden önce ${d.firstSignerLabel} Adı Soyadı bilgisini giriniz.`
      );
      return;
    }
    if (!onSaveContract) return;
    s.setSaving(true);
    try {
      await persistContractRecord();

      if (isCommissionReceipt && s.recordToCashRegister) {
        try {
          const rawNum = parseNumericAmount(s.commissionReceiptAmount);
          if (rawNum > 0) {
            const isRentReceipt = s.selectedTemplateId === "rental_commission_receipt";
            const targetStoreId = property?.store_id || branding?.store_id || branding?.id || 1;
            const payerLabel = primaryName || (isRentReceipt ? "Kiracı" : "Mal Sahibi");
            await api.addPortfolioTransaction(
              {
                type: "income",
                category: isRentReceipt ? "rental_placement" : "commission",
                title: isRentReceipt
                  ? "Kiralama Hizmet Bedeli (Komisyon)"
                  : "Gayrimenkul Satış Komisyonu",
                amount: rawNum,
                currency: s.commissionReceiptCurrency || "GBP",
                date: s.contractDate || new Date().toISOString().split("T")[0],
                property_id: property.id || null,
                property_title: resolveOfficialPropertyTitle(property),
                description: `${s.commissionReceiptNo || "Makbuz"} no'lu ${
                  isRentReceipt ? "Kiralık" : "Satılık"
                } Komisyon Alım Belgesi - ${payerLabel}`,
                payment_method: s.commissionReceiptPaymentMethod || "Nakit",
                contact_name: payerLabel,
                reference_no: s.commissionReceiptNo || property.reference_no || "",
              },
              targetStoreId
            );
          }
        } catch (kasaErr) {
          console.warn("Kasa gelir kaydı eklenirken hata:", kasaErr);
        }
      }

      const kasaMsg =
        isCommissionReceipt && s.recordToCashRegister
          ? "\n\n💰 Komisyon bedeli Mağaza Finans Kasasına (Gelir olarak) başarıyla işlendi."
          : "";

      alert(
        s.signed && s.sellerSigned
          ? `${d.firstSignerLabel} ve ${d.secondSignerLabel} onaylı FİNAL BELGE sistem arşivine kaydedildi! Şimdi son halini taraflara iletebilirsiniz.${kasaMsg}`
          : s.signed
          ? `1. İmza (${d.firstSignerLabel} onaylı belge) kaydedildi! Şimdi 2. adım olarak ${d.secondSignerLabel} onayına geçebilirsiniz.${kasaMsg}`
          : `Belge başarıyla kaydedildi!${kasaMsg}`
      );
    } catch (err: any) {
      alert("Belge kaydedilemedi: " + err.message);
    } finally {
      s.setSaving(false);
    }
  };

  return {
    persistContractRecord,
    handleShareBuyerWhatsApp,
    handleShareSellerWhatsApp,
    handleSendFinalizedWhatsApp,
    handleSaveContract,
  };
};
