import React from "react";
import { X } from "lucide-react";
import { LegalContractModalProps, printContractHtml } from "./legalContract/helpers";
import {
  useLegalContractState,
  computeContractDerivedState,
} from "./legalContract/useLegalContractState";
import { createContractActions } from "./legalContract/contractActions";
import { TemplateSelectorAndParties } from "./legalContract/TemplateSelectorAndParties";
import { SalesAndCommissionFields } from "./legalContract/SalesAndCommissionFields";
import { AuthorizationAndOfferFields } from "./legalContract/AuthorizationAndOfferFields";
import { RentalAndShowingFields } from "./legalContract/RentalAndShowingFields";
import {
  SignatureCenter,
  ContractPreviewPane,
} from "./legalContract/SignatureCenterAndPreview";

export const LegalContractModal: React.FC<LegalContractModalProps> = ({
  isOpen,
  onClose,
  property,
  branding,
  onSaveContract,
  initialTemplateId,
  initialOfferPrice,
  initialClientName,
  initialClientPhone,
  initialClientIdentity,
  initialViewingDate,
  initialContractDoc,
}) => {
  const s = useLegalContractState({
    property,
    branding,
    initialTemplateId,
    initialOfferPrice,
    initialClientName,
    initialClientPhone,
    initialClientIdentity,
    initialViewingDate,
    initialContractDoc,
  });

  // Intercept Browser Back Button (popstate) & ESC key for smooth modal exit
  React.useEffect(() => {
    if (!isOpen) return;

    const stateObj = { modalOpen: true, modalType: "legalContractModal" };
    window.history.pushState(stateObj, "");

    const handlePopState = () => {
      onClose();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("popstate", handlePopState);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("keydown", handleKeyDown);
      if (
        window.history.state?.modalOpen &&
        window.history.state?.modalType === "legalContractModal"
      ) {
        window.history.back();
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const d = computeContractDerivedState(s, property, branding);
  const actions = createContractActions({
    s,
    d,
    property,
    branding,
    onSaveContract,
  });

  const handlePrint = () => {
    printContractHtml(d.currentTemplate.titleTr, d.html);
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-[120] flex items-center justify-center p-1 sm:p-4 bg-slate-900/75 backdrop-blur-xs overflow-hidden animate-in fade-in duration-200"
    >
      <div className="bg-white rounded-2xl w-full max-w-[98vw] sm:max-w-[96vw] xl:max-w-[1440px] h-[95vh] sm:h-[92vh] max-h-[95dvh] sm:max-h-[92dvh] flex flex-col md:flex-row overflow-hidden shadow-2xl relative border-2 border-slate-300 text-slate-950">
        {/* Mobile Tab Bar & Header */}
        <div className="md:hidden flex items-center justify-between bg-slate-900 border-b border-slate-800 p-2 shrink-0 gap-2">
          <div className="flex bg-slate-800 p-1 rounded-xl gap-1 flex-1">
            <button
              onClick={() => s.setActiveMobileTab("params")}
              className={`flex-1 py-1.5 text-center text-xs font-black rounded-lg transition-all ${
                s.activeMobileTab === "params"
                  ? "bg-amber-400 text-slate-950 shadow-sm"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Sözleşme Bilgileri
            </button>
            <button
              onClick={() => s.setActiveMobileTab("preview")}
              className={`flex-1 py-1.5 text-center text-xs font-black rounded-lg transition-all ${
                s.activeMobileTab === "preview"
                  ? "bg-amber-400 text-slate-950 shadow-sm"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Sözleşme Ön İzleme
            </button>
          </div>

          <button
            onClick={onClose}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl transition-all shrink-0 active:scale-95 cursor-pointer"
            title="Kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Left Side: Parameters Form */}
        <div
          className={`w-full flex-1 min-h-0 h-full md:h-auto md:flex-initial md:w-[40%] lg:w-[38%] md:shrink-0 bg-slate-50 p-3.5 sm:p-4 flex-col justify-between border-b-2 md:border-b-0 md:border-r-2 border-slate-300 overflow-y-auto text-slate-950 ${
            s.activeMobileTab === "params" ? "flex" : "hidden md:flex"
          }`}
        >
          <div className="space-y-3.5">
            <div className="flex justify-between items-start border-b border-slate-200 pb-2.5">
              <div>
                <span className="text-[10px] bg-slate-900 text-white font-black tracking-widest px-2 py-0.5 rounded uppercase font-mono">
                  Ref: {property.reference_no || `LP-${property.id}`}
                </span>
                <h3 className="text-sm sm:text-base font-black text-slate-950 mt-1">
                  Resmi Sözleşme & Dijital İmza Merkezi
                </h3>
              </div>
              <button
                onClick={onClose}
                className="hidden md:flex p-1.5 bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-600 border border-slate-300 rounded-lg transition-all shrink-0 cursor-pointer"
                title="Kapat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <TemplateSelectorAndParties
              property={property}
              filteredTemplates={d.filteredTemplates}
              selectedTemplateId={s.selectedTemplateId}
              isTemplateSelectorOpen={s.isTemplateSelectorOpen}
              setIsTemplateSelectorOpen={s.setIsTemplateSelectorOpen}
              handleSelectTemplate={s.handleSelectTemplate}
              isOwnerAuthContract={d.isOwnerAuthContract}
              isBilateralContract={d.isBilateralContract}
              clientName={s.clientName}
              setClientName={s.setClientName}
              setSigningName={s.setSigningName}
              clientIdentity={s.clientIdentity}
              setClientIdentity={s.setClientIdentity}
              buyerIdType={s.buyerIdType}
              setBuyerIdType={s.setBuyerIdType}
              clientPhone={s.clientPhone}
              setClientPhone={s.setClientPhone}
              commissionRate={s.commissionRate}
              setCommissionRate={s.setCommissionRate}
              contractDate={s.contractDate}
              setContractDate={s.setContractDate}
              ownerName={s.ownerName}
              setOwnerName={s.setOwnerName}
              setSellerSigningName={s.setSellerSigningName}
              ownerPhone={s.ownerPhone}
              setOwnerPhone={s.setOwnerPhone}
              sellerIdentity={s.sellerIdentity}
              setSellerIdentity={s.setSellerIdentity}
              sellerIdType={s.sellerIdType}
              setSellerIdType={s.setSellerIdType}
            />

            <SalesAndCommissionFields
              selectedTemplateId={s.selectedTemplateId}
              salePropertyDetails={s.salePropertyDetails}
              setSalePropertyDetails={s.setSalePropertyDetails}
              salePriceInput={s.salePriceInput}
              setSalePriceInput={s.setSalePriceInput}
              saleCurrency={s.saleCurrency}
              setSaleCurrency={s.setSaleCurrency}
              depositAmount={s.depositAmount}
              setDepositAmount={s.setDepositAmount}
              computedRemainingSaleRaw={d.computedRemainingSaleRaw}
              depositDate={s.depositDate}
              setDepositDate={s.setDepositDate}
              deedTransferDate={s.deedTransferDate}
              setDeedTransferDate={s.setDeedTransferDate}
              paymentDeadlineMonths={s.paymentDeadlineMonths}
              setPaymentDeadlineMonths={s.setPaymentDeadlineMonths}
              gracePeriodDays={s.gracePeriodDays}
              setGracePeriodDays={s.setGracePeriodDays}
              agentAndCompany={s.agentAndCompany}
              setAgentAndCompany={s.setAgentAndCompany}
              taxClauseText={s.taxClauseText}
              setTaxClauseText={s.setTaxClauseText}
              witness1Name={s.witness1Name}
              setWitness1Name={s.setWitness1Name}
              witness1Identity={s.witness1Identity}
              setWitness1Identity={s.setWitness1Identity}
              witness2Name={s.witness2Name}
              setWitness2Name={s.setWitness2Name}
              witness2Identity={s.witness2Identity}
              setWitness2Identity={s.setWitness2Identity}
              salesPaymentTerms={s.salesPaymentTerms}
              setSalesPaymentTerms={s.setSalesPaymentTerms}
              viewingDate={s.viewingDate}
              setViewingDate={s.setViewingDate}
              escrowDeadlineDays={s.escrowDeadlineDays}
              setEscrowDeadlineDays={s.setEscrowDeadlineDays}
              reservationDays={s.reservationDays}
              setReservationDays={s.setReservationDays}
              splitRatio={s.splitRatio}
              setSplitRatio={s.setSplitRatio}
              commissionReceiptAmount={s.commissionReceiptAmount}
              setCommissionReceiptAmount={s.setCommissionReceiptAmount}
              commissionReceiptCurrency={s.commissionReceiptCurrency}
              setCommissionReceiptCurrency={s.setCommissionReceiptCurrency}
              commissionReceiptPaymentMethod={s.commissionReceiptPaymentMethod}
              setCommissionReceiptPaymentMethod={s.setCommissionReceiptPaymentMethod}
              commissionReceiptNo={s.commissionReceiptNo}
              setCommissionReceiptNo={s.setCommissionReceiptNo}
              commissionReceiptPayerRole={s.commissionReceiptPayerRole}
              setCommissionReceiptPayerRole={s.setCommissionReceiptPayerRole}
              recordToCashRegister={s.recordToCashRegister}
              setRecordToCashRegister={s.setRecordToCashRegister}
            />

            <AuthorizationAndOfferFields
              selectedTemplateId={s.selectedTemplateId}
              rentalAddress={s.rentalAddress}
              setRentalAddress={s.setRentalAddress}
              authPropertyCategory={s.authPropertyCategory}
              setAuthPropertyCategory={s.setAuthPropertyCategory}
              authPropertyCategoryOther={s.authPropertyCategoryOther}
              setAuthPropertyCategoryOther={s.setAuthPropertyCategoryOther}
              clientAddress={s.clientAddress}
              setClientAddress={s.setClientAddress}
              brokerAddress={s.brokerAddress}
              setBrokerAddress={s.setBrokerAddress}
              authorizedPersonIdentity={s.authorizedPersonIdentity}
              setAuthorizedPersonIdentity={s.setAuthorizedPersonIdentity}
              rentPriceInput={s.rentPriceInput}
              setRentPriceInput={s.setRentPriceInput}
              rentCurrency={s.rentCurrency}
              setRentCurrency={s.setRentCurrency}
              rentPaymentMethod={s.rentPaymentMethod}
              setRentPaymentMethod={s.setRentPaymentMethod}
              depositAmount={s.depositAmount}
              setDepositAmount={s.setDepositAmount}
              authServiceFeePayer={s.authServiceFeePayer}
              setAuthServiceFeePayer={s.setAuthServiceFeePayer}
              authServiceFeeReceiver={s.authServiceFeeReceiver}
              setAuthServiceFeeReceiver={s.setAuthServiceFeeReceiver}
              authShowingDayType={s.authShowingDayType}
              setAuthShowingDayType={s.setAuthShowingDayType}
              authShowingHours={s.authShowingHours}
              setAuthShowingHours={s.setAuthShowingHours}
              authDurationDays={s.authDurationDays}
              setAuthDurationDays={s.setAuthDurationDays}
              authPropertyTypeFeatures={s.authPropertyTypeFeatures}
              setAuthPropertyTypeFeatures={s.setAuthPropertyTypeFeatures}
              authAdvancePayment={s.authAdvancePayment}
              setAuthAdvancePayment={s.setAuthAdvancePayment}
              authAnnualIncreaseRate={s.authAnnualIncreaseRate}
              setAuthAnnualIncreaseRate={s.setAuthAnnualIncreaseRate}
              authTenantCriteria={s.authTenantCriteria}
              setAuthTenantCriteria={s.setAuthTenantCriteria}
              contractDuration={s.contractDuration}
              setContractDuration={s.setContractDuration}
              authCopiesCount={s.authCopiesCount}
              setAuthCopiesCount={s.setAuthCopiesCount}
              kocanNo={s.kocanNo}
              setKocanNo={s.setKocanNo}
              rentalDistrict={s.rentalDistrict}
              setRentalDistrict={s.setRentalDistrict}
              rentalTownVillage={s.rentalTownVillage}
              setRentalTownVillage={s.setRentalTownVillage}
              adaNo={s.adaNo}
              setAdaNo={s.setAdaNo}
              paftaNo={s.paftaNo}
              setPaftaNo={s.setPaftaNo}
              parselNo={s.parselNo}
              setParselNo={s.setParselNo}
              salePriceInput={s.salePriceInput}
              setSalePriceInput={s.setSalePriceInput}
              saleCurrency={s.saleCurrency}
              setSaleCurrency={s.setSaleCurrency}
              witness1Name={s.witness1Name}
              setWitness1Name={s.setWitness1Name}
              witness1Identity={s.witness1Identity}
              setWitness1Identity={s.setWitness1Identity}
              witness2Name={s.witness2Name}
              setWitness2Name={s.setWitness2Name}
              witness2Identity={s.witness2Identity}
              setWitness2Identity={s.setWitness2Identity}
              evictionDate={s.evictionDate}
              setEvictionDate={s.setEvictionDate}
              offerPropertyNature={s.offerPropertyNature}
              setOfferPropertyNature={s.setOfferPropertyNature}
              viewingDate={s.viewingDate}
              setViewingDate={s.setViewingDate}
              offerPriceInput={s.offerPriceInput}
              setOfferPriceInput={s.setOfferPriceInput}
              offerCurrency={s.offerCurrency}
              setOfferCurrency={s.setOfferCurrency}
              formattedOfferPriceLabel={d.placeholderValues.offerPrice || ""}
              offerValidityPeriod={s.offerValidityPeriod}
              setOfferValidityPeriod={s.setOfferValidityPeriod}
              agentAndCompany={s.agentAndCompany}
              setAgentAndCompany={s.setAgentAndCompany}
              offerPropertyDetails={s.offerPropertyDetails}
              setOfferPropertyDetails={s.setOfferPropertyDetails}
              offerFreeNotes={s.offerFreeNotes}
              setOfferFreeNotes={s.setOfferFreeNotes}
            />

            <RentalAndShowingFields
              selectedTemplateId={s.selectedTemplateId}
              rentalPropertyDef={s.rentalPropertyDef}
              setRentalPropertyDef={s.setRentalPropertyDef}
              rentalUsagePurpose={s.rentalUsagePurpose}
              setRentalUsagePurpose={s.setRentalUsagePurpose}
              rentalAddress={s.rentalAddress}
              setRentalAddress={s.setRentalAddress}
              rentalDistrict={s.rentalDistrict}
              setRentalDistrict={s.setRentalDistrict}
              rentalTownVillage={s.rentalTownVillage}
              setRentalTownVillage={s.setRentalTownVillage}
              kocanNo={s.kocanNo}
              setKocanNo={s.setKocanNo}
              paftaNo={s.paftaNo}
              setPaftaNo={s.setPaftaNo}
              adaNo={s.adaNo}
              setAdaNo={s.setAdaNo}
              parselNo={s.parselNo}
              setParselNo={s.setParselNo}
              rentPriceInput={s.rentPriceInput}
              setRentPriceInput={s.setRentPriceInput}
              rentCurrency={s.rentCurrency}
              setRentCurrency={s.setRentCurrency}
              rentPaymentMethod={s.rentPaymentMethod}
              setRentPaymentMethod={s.setRentPaymentMethod}
              paymentDay={s.paymentDay}
              setPaymentDay={s.setPaymentDay}
              depositAmount={s.depositAmount}
              setDepositAmount={s.setDepositAmount}
              rentStartDate={s.rentStartDate}
              setRentStartDate={s.setRentStartDate}
              rentEndDate={s.rentEndDate}
              setRentEndDate={s.setRentEndDate}
              rentDuration={s.rentDuration}
              setRentDuration={s.setRentDuration}
              witness1Name={s.witness1Name}
              setWitness1Name={s.setWitness1Name}
              witness1Identity={s.witness1Identity}
              setWitness1Identity={s.setWitness1Identity}
              witness2Name={s.witness2Name}
              setWitness2Name={s.setWitness2Name}
              witness2Identity={s.witness2Identity}
              setWitness2Identity={s.setWitness2Identity}
              kaporaTenant2Info={s.kaporaTenant2Info}
              setKaporaTenant2Info={s.setKaporaTenant2Info}
              kaporaTenant3Info={s.kaporaTenant3Info}
              setKaporaTenant3Info={s.setKaporaTenant3Info}
              agentAndCompany={s.agentAndCompany}
              setAgentAndCompany={s.setAgentAndCompany}
              setOwnerName={s.setOwnerName}
              setSellerSigningName={s.setSellerSigningName}
              authorizedPersonIdentity={s.authorizedPersonIdentity}
              setAuthorizedPersonIdentity={s.setAuthorizedPersonIdentity}
              setSellerIdentity={s.setSellerIdentity}
              viewingDate={s.viewingDate}
              setViewingDate={s.setViewingDate}
              kaporaTotalRentAmount={s.kaporaTotalRentAmount}
              setKaporaTotalRentAmount={s.setKaporaTotalRentAmount}
              kaporaCommissionAmount={s.kaporaCommissionAmount}
              setKaporaCommissionAmount={s.setKaporaCommissionAmount}
              kaporaDuesAmount={s.kaporaDuesAmount}
              setKaporaDuesAmount={s.setKaporaDuesAmount}
              kaporaPaidAmount={s.kaporaPaidAmount}
              setKaporaPaidAmount={s.setKaporaPaidAmount}
              kaporaRemainingBalance={s.kaporaRemainingBalance}
              setKaporaRemainingBalance={s.setKaporaRemainingBalance}
              kaporaBalanceDueDate={s.kaporaBalanceDueDate}
              setKaporaBalanceDueDate={s.setKaporaBalanceDueDate}
              brokerAddress={s.brokerAddress}
              setBrokerAddress={s.setBrokerAddress}
              clientAddress={s.clientAddress}
              setClientAddress={s.setClientAddress}
              showingItem1Details={s.showingItem1Details}
              setShowingItem1Details={s.setShowingItem1Details}
              showingItem1Price={s.showingItem1Price}
              setShowingItem1Price={s.setShowingItem1Price}
              showingItem2Details={s.showingItem2Details}
              setShowingItem2Details={s.setShowingItem2Details}
              showingItem2Price={s.showingItem2Price}
              setShowingItem2Price={s.setShowingItem2Price}
            />

            <SignatureCenter
              isFurnishedRental={d.isFurnishedRental}
              fixturePhotosCount={d.fixturePhotosCount}
              customClauses={s.customClauses}
              setCustomClauses={s.setCustomClauses}
              isBilateralContract={d.isBilateralContract}
              isOwnerAuthContract={d.isOwnerAuthContract}
              firstSignerLabel={d.firstSignerLabel}
              secondSignerLabel={d.secondSignerLabel}
              clientName={s.clientName}
              ownerName={s.ownerName}
              resolvedOwnerName={d.placeholderValues.ownerName || ""}
              signed={s.signed}
              setSigned={s.setSigned}
              signingName={s.signingName}
              setSigningName={s.setSigningName}
              signatureImage={s.signatureImage}
              setSignatureImage={s.setSignatureImage}
              sellerSigned={s.sellerSigned}
              setSellerSigned={s.setSellerSigned}
              sellerSigningName={s.sellerSigningName}
              setSellerSigningName={s.setSellerSigningName}
              sellerSignatureImage={s.sellerSignatureImage}
              setSellerSignatureImage={s.setSellerSignatureImage}
              onPersistSignature={actions.persistContractRecord}
              handleShareBuyerWhatsApp={actions.handleShareBuyerWhatsApp}
              handleShareSellerWhatsApp={actions.handleShareSellerWhatsApp}
              handleSendFinalizedWhatsApp={actions.handleSendFinalizedWhatsApp}
              onSaveContract={onSaveContract}
              handleSaveContract={actions.handleSaveContract}
              saving={s.saving}
            />
          </div>
        </div>

        <ContractPreviewPane
          activeMobileTab={s.activeMobileTab}
          html={d.html}
          onSaveContract={onSaveContract}
          handleSaveContract={actions.handleSaveContract}
          saving={s.saving}
          handlePrint={handlePrint}
          handleShareBuyerWhatsApp={actions.handleShareBuyerWhatsApp}
          handleShareSellerWhatsApp={actions.handleShareSellerWhatsApp}
          handleSendFinalizedWhatsApp={actions.handleSendFinalizedWhatsApp}
          isOwnerAuthContract={d.isOwnerAuthContract}
          isBilateralContract={d.isBilateralContract}
          firstSignerLabel={d.firstSignerLabel}
          secondSignerLabel={d.secondSignerLabel}
          signed={s.signed}
          sellerSigned={s.sellerSigned}
          onClose={onClose}
        />
      </div>
    </div>
  );
};
