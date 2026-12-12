import React, { useState, useEffect, useRef } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { AnimatePresence } from "motion/react";
import { AlertTriangle, X } from "lucide-react";
import { resolvePropertyRegionLabel } from "../utils/contractTemplates";
import { formatDateTR } from "../utils/formatUtils";
import {
  parseContractSignParams,
  buildApproveSignPayload,
  buildRenderedContractContent,
  printSignedContractHtml,
  openForwardToSellerWhatsApp,
  openShareFinalContractWhatsApp,
  openAgentNotificationWhatsApp,
} from "./contractSign/contractSignHelpers";
import { ContractFinalView } from "./contractSign/ContractFinalView";
import { ContractSigningForm } from "./contractSign/ContractSigningForm";
import { ContractSuccessCard } from "./contractSign/ContractSuccessCard";

export default function ContractSignPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const p = parseContractSignParams(searchParams);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [itemData, setItemData] = useState<any>(null);
  const [isVehicle, setIsVehicle] = useState(false);
  const [activeDocId, setActiveDocId] = useState<string>(p.docIdParam);

  // Buyer states
  const [clientName, setClientName] = useState(p.clientNameParam);
  const [clientPhone, setClientPhone] = useState(p.clientPhoneParam);
  const [clientIdentity, setClientIdentity] = useState(p.clientIdentityParam);
  const [buyerIdType, setBuyerIdType] = useState(p.buyerIdTypeParam);
  const [signed, setSigned] = useState(false);
  const [signatureImage, setSignatureImage] = useState("");

  // Seller states
  const [ownerName, setOwnerName] = useState(p.ownerNameParam);
  const [ownerPhone, setOwnerPhone] = useState(p.ownerPhoneParam);
  const [sellerIdentity, setSellerIdentity] = useState(p.sellerIdentityParam);
  const [sellerIdType, setSellerIdType] = useState(p.sellerIdTypeParam);
  const [sellerSigned, setSellerSigned] = useState(false);
  const [sellerSignatureImage, setSellerSignatureImage] = useState("");

  // Stored doc details fallback
  const [savedDocDetails, setSavedDocDetails] = useState<any>(null);

  const [isSigningActive, setIsSigningActive] = useState(false);
  const [success, setSuccess] = useState(false);
  const [decisionStatus, setDecisionStatus] = useState<"approved" | "rejected">("approved");
  const [rejectionReason, setRejectionReason] = useState("");
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [fixtureAccepted, setFixtureAccepted] = useState(true);
  const [inspectPhotoUrl, setInspectPhotoUrl] = useState<{
    url: string;
    name: string;
    timestamp?: string;
  } | null>(null);
  const [generatedOtp] = useState(() => String(Math.floor(100000 + Math.random() * 900000)));
  const [enteredOtp, setEnteredOtp] = useState("");
  const [sealResult, setSealResult] = useState<{
    ipAddress?: string;
    timestamp?: string;
    legalSeal?: string;
    otpCode?: string;
  } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawing = useRef(false);

  const isSellerMode = p.roleParam === "seller";
  const isFinalViewMode = p.viewParam === "final";

  useEffect(() => {
    if (!id) {
      setError("Sözleşme ID bulunamadı.");
      setLoading(false);
      return;
    }

    const checkAndFetch = async () => {
      try {
        if (id.startsWith("consultant-") || p.templateIdParam === "consultant_partnership") {
          setIsVehicle(false);
          setItemData({
            id,
            title: "Danışman İş Ortaklığı Sözleşmesi",
            reference_no: id.toUpperCase(),
            store_name: p.storeNameParam || "Rodel Investment",
            store_phone: p.storePhoneParam || "",
            price: 0,
            currency: "GBP",
            listing_intent: "sale",
          });
        } else if (id.startsWith("pre_portfolio_") || id.startsWith("temp_")) {
          setIsVehicle(false);
          const isRentPrePortfolio =
            p.templateIdParam === "rental_authorization" ||
            (p.templateIdParam === "exclusivity_agreement" && p.exclusivityIntentParam === "rent");
          const rawPriceStr = isRentPrePortfolio ? p.rentPriceRawParam : p.salePriceRawParam;
          const numericPrice = parseInt(String(rawPriceStr || "0").replace(/[^\d]/g, ""), 10) || 0;
          setItemData({
            id,
            title: `${
              p.authPropertyCategoryParam ||
              p.authPropertyTypeFeaturesParam ||
              p.rentalPropertyDefParam ||
              "Gayrimenkul"
            } - ${p.rentalAddressParam || "KKTC"}`,
            address: p.rentalAddressParam || "",
            reference_no: "YETKİ-ÖN-PORTFÖY",
            store_name: p.storeNameParam || p.ownerNameParam || "Seçkin Emlak",
            store_phone: p.storePhoneParam || p.ownerPhoneParam || "",
            price: numericPrice,
            currency: (isRentPrePortfolio ? p.rentCurrencyParam : p.saleCurrencyParam) || "GBP",
            listing_intent: isRentPrePortfolio ? "rent" : "sale",
          });
        } else if (id.startsWith("vehicle-")) {
          setIsVehicle(true);
          const realVehicleId = id.replace("vehicle-", "");
          const res = await fetch(`/api/public/vehicles/${realVehicleId}`);
          if (!res.ok) throw new Error("Araç bulunamadı.");
          const data = await res.json();
          setItemData(data);
        } else {
          setIsVehicle(false);
          const res = await fetch(`/api/public/real-estate/${id}`);
          if (!res.ok) throw new Error("Gayrimenkul bulunamadı.");
          const data = await res.json();
          setItemData(data);

          const rawDocs = data.documents
            ? typeof data.documents === "string"
              ? JSON.parse(data.documents)
              : data.documents
            : [];
          if (Array.isArray(rawDocs) && rawDocs.length > 0) {
            let matchedDoc: any = null;
            if (p.docIdParam) {
              matchedDoc = rawDocs.find((d: any) => d && d.id === p.docIdParam);
            }
            if (!matchedDoc && (isSellerMode || isFinalViewMode)) {
              const targetTpl =
                p.templateIdParam ||
                (data.listing_intent === "rent" ? "rental_agreement" : "sales_brokerage");
              for (let i = rawDocs.length - 1; i >= 0; i--) {
                const d = rawDocs[i];
                if (d && d.category === "contract" && (!targetTpl || d.details?.templateId === targetTpl)) {
                  matchedDoc = d;
                  break;
                }
              }
            }
            if (matchedDoc && matchedDoc.details) {
              const det = matchedDoc.details;
              setActiveDocId(matchedDoc.id);
              setSavedDocDetails(det);
              if (det.clientName && !p.clientNameParam) setClientName(det.clientName);
              if (det.clientIdentity && !p.clientIdentityParam) setClientIdentity(det.clientIdentity);
              if (det.clientPhone && !p.clientPhoneParam) setClientPhone(det.clientPhone);
              if (det.buyerIdType) setBuyerIdType(det.buyerIdType);
              if (det.ownerName && !p.ownerNameParam) setOwnerName(det.ownerName);
              if (det.ownerPhone && !p.ownerPhoneParam) setOwnerPhone(det.ownerPhone);
              if (det.sellerIdentity && !p.sellerIdentityParam) setSellerIdentity(det.sellerIdentity);
              if (det.sellerIdType) setSellerIdType(det.sellerIdType);
              if (det.signed) {
                setSigned(true);
                setSignatureImage(det.signatureImage || "");
              }
              if (det.sellerSigned) {
                setSellerSigned(true);
                setSellerSignatureImage(det.sellerSignatureImage || "");
              }
              if (det.legalSeal) {
                setSealResult({
                  ipAddress: det.sellerIpAddress || det.ipAddress || "Kayıtlı IP",
                  timestamp: det.sellerSignedAt || det.contractDate,
                  legalSeal: det.legalSeal,
                  otpCode: det.sellerOtpCode || det.otpCode || "ONAYLI",
                });
              }
            }
          }
        }
      } catch (err: any) {
        setError(err.message || "Veri yüklenirken hata oluştu.");
      } finally {
        setLoading(false);
      }
    };

    checkAndFetch();
  }, [id, p.templateIdParam, p.storeNameParam, p.storePhoneParam, p.docIdParam, isSellerMode, isFinalViewMode]);

  const getEventPos = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>,
    canvas: HTMLCanvasElement
  ) => {
    const rect = canvas.getBoundingClientRect();
    if ("touches" in e) {
      if (e.touches.length === 0) return { x: 0, y: 0 };
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top,
      };
    }
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const startDrawing = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    isDrawing.current = true;
    const pos = getEventPos(e, canvas);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing.current) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const pos = getEventPos(e, canvas);
    ctx.lineTo(pos.x, pos.y);
    ctx.strokeStyle = isSellerMode ? "#064e3b" : "#0f172a";
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
    setIsSigningActive(true);
  };

  const stopDrawing = () => {
    isDrawing.current = false;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setIsSigningActive(false);
  };

  const fixturePhotosList: any[] = React.useMemo(() => {
    if (!itemData) return [];
    const raw = itemData.fixture_photos || itemData.sector_data?.fixture_photos;
    if (Array.isArray(raw)) return raw;
    if (typeof raw === "string") {
      try {
        return JSON.parse(raw);
      } catch {
        return [];
      }
    }
    return [];
  }, [itemData]);

  const effectiveTemplateId =
    p.templateIdParam ||
    savedDocDetails?.templateId ||
    (itemData?.listing_intent === "rent" ? "rental_agreement" : "sales_brokerage");

  const isOwnerAuthContract = [
    "exclusivity_agreement",
    "rental_authorization",
    "sales_authorization",
  ].includes(effectiveTemplateId);
  const isBilateralContract = [
    "sales_brokerage",
    "sales_deposit_agreement",
    "escrow_deposit_agreement",
    "property_reservation_deposit",
    "rental_agreement",
    "rental_deposit_agreement",
    "offer_letter",
    "exclusivity_agreement",
    "rental_authorization",
    "sales_authorization",
  ].includes(effectiveTemplateId);

  const firstSignerLabel = isOwnerAuthContract
    ? "Mülk Sahibi"
    : effectiveTemplateId === "rental_agreement" ||
      effectiveTemplateId === "rental_deposit_agreement" ||
      effectiveTemplateId === "eviction_undertaking"
    ? "Kiracı"
    : "Alıcı";
  const secondSignerLabel = isOwnerAuthContract
    ? "İşletme Yetkilisi"
    : effectiveTemplateId === "rental_deposit_agreement" ||
      effectiveTemplateId === "sales_deposit_agreement"
    ? "Emlak Komisyoncusu"
    : effectiveTemplateId === "escrow_deposit_agreement"
    ? "Emanetçi (Komisyoncu)"
    : effectiveTemplateId === "rental_agreement"
    ? "Kiraya Veren"
    : "Satıcı";

  const isFurnishedRental = Boolean(
    !isVehicle &&
      itemData &&
      (itemData.listing_intent === "rent" || effectiveTemplateId === "rental_agreement") &&
      (itemData.furnished === true ||
        itemData.furnished === "true" ||
        itemData.furnished === "esyali" ||
        itemData.furnished === "furnished" ||
        fixturePhotosList.length > 0)
  );

  const symbol =
    itemData?.currency === "GBP"
      ? "£"
      : itemData?.currency === "USD"
      ? "$"
      : itemData?.currency === "EUR"
      ? "€"
      : "₺";
  const resolvedRegionLabel = itemData ? resolvePropertyRegionLabel(itemData) : "KKTC";
  const effectiveDepositAmount =
    p.depositAmountParam ||
    savedDocDetails?.depositAmount ||
    (itemData?.deposit && Number(itemData.deposit) > 0
      ? `${itemData.deposit}`
      : itemData?.listing_intent === "rent"
      ? "1 Aylık Kira Bedeli"
      : "35.000");

  const resolvedOwnerName =
    ownerName ||
    savedDocDetails?.ownerName ||
    (isOwnerAuthContract
      ? itemData?.store_name?.replace(/lookprice/gi, "Seçkin") || "Yetkili Emlak Ofisi"
      : itemData?.owner_info?.fullName ||
        itemData?.sector_data?.owner_info?.fullName ||
        "Mülk Sahibi");

  const resolvedOwnerPhone =
    ownerPhone ||
    savedDocDetails?.ownerPhone ||
    (isOwnerAuthContract
      ? itemData?.store_phone || ""
      : itemData?.owner_info?.phone || itemData?.sector_data?.owner_phone || "");

  const storeName =
    itemData?.store_name?.replace(/lookprice/gi, "Seçkin") || "Seçkin VIP Portföy";

  const { dynamicContractTitle, renderedContractHtml } = buildRenderedContractContent({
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
  });

  const handleApprove = async () => {
    const isOfferLetter = effectiveTemplateId === "offer_letter";

    if (isSellerMode) {
      if (isBilateralContract && !signed) {
        alert(
          `İmza önceliği ${firstSignerLabel.toUpperCase()} tarafına aittir! ${secondSignerLabel} imzası öncesinde sözleşmenin ${firstSignerLabel} tarafından imzalanmış olması gerekmektedir.`
        );
        return;
      }
      if (!resolvedOwnerName.trim()) {
        alert(`Lütfen ${secondSignerLabel} Ad Soyad bilgisini giriniz.`);
        return;
      }
      if (effectiveTemplateId === "sales_brokerage" && !sellerIdentity.trim()) {
        alert("Lütfen Satıcı Kimlik / Pasaport numarasını giriniz.");
        return;
      }
    } else {
      if (!clientName.trim()) {
        alert(`Lütfen ${firstSignerLabel} Adı Soyadı bilgisini giriniz.`);
        return;
      }
      if (!isOfferLetter && !isOwnerAuthContract && !clientIdentity.trim()) {
        alert("Lütfen Kimlik veya Pasaport numaranızı giriniz.");
        return;
      }
      if (!clientPhone.trim()) {
        alert("Lütfen iletişim telefon numaranızı giriniz.");
        return;
      }
      if (isFurnishedRental && !fixtureAccepted) {
        alert(
          "Lütfen eşya/demirbaş listesini ve fotoğraflarını incelediğinizi onaylayan kutucuğu işaretleyiniz."
        );
        return;
      }
    }

    if (!isSigningActive) {
      alert("Lütfen parmağınızla imza alanına imzanızı atınız.");
      return;
    }
    const finalOtp = (enteredOtp.trim() || generatedOtp).trim();
    if (finalOtp.length < 4) {
      alert("Lütfen 6 haneli SMS/WhatsApp OTP doğrulama kodunu giriniz.");
      return;
    }

    const canvas = canvasRef.current;
    let signatureImgData = "";
    if (canvas) {
      signatureImgData = canvas.toDataURL("image/png");
      if (isSellerMode) {
        setSellerSignatureImage(signatureImgData);
      } else {
        setSignatureImage(signatureImgData);
      }
    }

    try {
      setLoading(true);
      if (id?.startsWith("consultant-") || effectiveTemplateId === "consultant_partnership") {
        const nowStr = formatDateTR(new Date());
        setSealResult({
          ipAddress: "Mobil Cihaz Onaylı",
          timestamp: nowStr,
          legalSeal: `DANIŞMAN İŞ ORTAKLIĞI ONAYI (${clientName} • OTP: #${finalOtp} • ${nowStr})`,
          otpCode: finalOtp,
        });
        setDecisionStatus("approved");
        setSigned(true);
        setSuccess(true);
        return;
      }
      const url = isVehicle ? `/api/public/vehicles/${id}/sign` : `/api/public/real-estate/${id}/sign`;
      const payload = buildApproveSignPayload({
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
      });

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const resData = await res.json();
      if (!res.ok) {
        throw new Error(resData.error || "Sözleşme kaydedilemedi.");
      }

      if (resData.docId) {
        setActiveDocId(resData.docId);
      }
      setSealResult({
        ipAddress: resData.ipAddress || "127.0.0.1",
        timestamp: resData.timestamp || new Date().toISOString(),
        legalSeal: resData.legalSeal,
        otpCode: resData.otpCode || finalOtp,
      });
      setDecisionStatus("approved");
      if (isSellerMode) {
        setSellerSigned(true);
      } else {
        setSigned(true);
      }
      setSuccess(true);
    } catch (err: any) {
      alert(err.message || "Sözleşme kaydedilirken hata oluştu. Lütfen tekrar deneyin.");
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      alert(
        "Lütfen sözleşme veya eşya listesi ile ilgili düzeltme/itiraz nedeninizi kısaca yazınız."
      );
      return;
    }

    try {
      setLoading(true);
      const res = await fetch(`/api/public/real-estate/${id}/sign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          docId: activeDocId || p.docIdParam || undefined,
          signerRole: isSellerMode ? "seller" : "buyer",
          clientName: clientName || "Müşteri",
          clientIdentity: clientIdentity || "-",
          clientPhone: clientPhone || "-",
          ownerName: resolvedOwnerName,
          ownerPhone: resolvedOwnerPhone,
          sellerIdentity,
          commissionRate: p.commissionRateParam,
          templateId: effectiveTemplateId,
          displayName: storeName,
          decision: "rejected",
          rejectionReason: rejectionReason.trim(),
          fixtureApproved: false,
          depositAmount: effectiveDepositAmount,
          rentDuration: p.rentDurationParam || "1 Yıl",
          paymentDay: p.paymentDayParam || "Her ayın en geç 5. günü",
          propertyLocation: resolvedRegionLabel,
          isFurnishedRental,
          fixturePhotosCount: fixturePhotosList.length,
          fixturePhotos: fixturePhotosList,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "İşlem kaydedilemedi.");
      }

      setDecisionStatus("rejected");
      setSuccess(true);
    } catch (err: any) {
      alert(err.message || "İşlem kaydedilirken hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  const handlePrintContract = () => printSignedContractHtml(dynamicContractTitle, renderedContractHtml);

  const handleForwardToSellerWhatsApp = () =>
    openForwardToSellerWhatsApp({
      activeDocId,
      id,
      itemData,
      dynamicContractTitle,
      firstSignerLabel,
      secondSignerLabel,
      clientName,
      resolvedOwnerName,
      resolvedOwnerPhone,
    });

  const handleShareFinalContractWhatsApp = (recipient: "buyer" | "seller") =>
    openShareFinalContractWhatsApp({
      recipient,
      activeDocId,
      id,
      itemData,
      dynamicContractTitle,
      firstSignerLabel,
      secondSignerLabel,
      clientName,
      clientPhone,
      resolvedOwnerName,
      resolvedOwnerPhone,
      storeName,
    });

  const sendNotificationToAgent = () =>
    openAgentNotificationWhatsApp({
      activeDocId,
      id,
      itemData,
      dynamicContractTitle,
      isSellerMode,
      firstSignerLabel,
      secondSignerLabel,
      clientName,
      resolvedOwnerName,
      signed,
      sellerSigned,
      decisionStatus,
      rejectionReason,
    });

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-slate-950">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-sm font-black text-slate-800">
          Güvenli Sözleşme & Dijital İmza Sistemi Yükleniyor...
        </p>
      </div>
    );
  }

  if (error || !itemData) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-6 text-slate-950">
        <div className="bg-white border-2 border-slate-300 p-6 rounded-2xl max-w-md w-full text-center shadow-xl">
          <AlertTriangle className="w-12 h-12 text-rose-600 mx-auto mb-3" />
          <h2 className="text-lg font-black mb-2">Bağlantı Hatası</h2>
          <p className="text-xs text-slate-700 leading-relaxed mb-4">
            {error || "Sözleşme verisi çekilemedi."}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-black text-xs rounded-xl uppercase transition-all"
          >
            Yeniden Dene
          </button>
        </div>
      </div>
    );
  }

  const isAlreadyFinalized =
    isFinalViewMode || (isBilateralContract && signed && sellerSigned && !success);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-950 flex items-center justify-center p-2 sm:p-6 font-sans">
      <AnimatePresence mode="wait">
        {isAlreadyFinalized ? (
          <ContractFinalView
            id={id}
            itemData={itemData}
            dynamicContractTitle={dynamicContractTitle}
            firstSignerLabel={firstSignerLabel}
            secondSignerLabel={secondSignerLabel}
            isOwnerAuthContract={isOwnerAuthContract}
            sealResult={sealResult}
            renderedContractHtml={renderedContractHtml}
            onPrint={handlePrintContract}
            onShareFinalWhatsApp={handleShareFinalContractWhatsApp}
          />
        ) : !success ? (
          <ContractSigningForm
            id={id}
            itemData={itemData}
            isVehicle={isVehicle}
            isSellerMode={isSellerMode}
            isBilateralContract={isBilateralContract}
            isOwnerAuthContract={isOwnerAuthContract}
            isFurnishedRental={isFurnishedRental}
            effectiveTemplateId={effectiveTemplateId}
            dynamicContractTitle={dynamicContractTitle}
            firstSignerLabel={firstSignerLabel}
            secondSignerLabel={secondSignerLabel}
            storeName={storeName}
            renderedContractHtml={renderedContractHtml}
            fixturePhotosList={fixturePhotosList}
            signed={signed}
            sellerSigned={sellerSigned}
            clientName={clientName}
            setClientName={setClientName}
            clientIdentity={clientIdentity}
            setClientIdentity={setClientIdentity}
            clientPhone={clientPhone}
            setClientPhone={setClientPhone}
            ownerName={ownerName}
            setOwnerName={setOwnerName}
            resolvedOwnerName={resolvedOwnerName}
            sellerIdentity={sellerIdentity}
            setSellerIdentity={setSellerIdentity}
            ownerPhone={ownerPhone}
            setOwnerPhone={setOwnerPhone}
            resolvedOwnerPhone={resolvedOwnerPhone}
            fixtureAccepted={fixtureAccepted}
            setFixtureAccepted={setFixtureAccepted}
            generatedOtp={generatedOtp}
            enteredOtp={enteredOtp}
            setEnteredOtp={setEnteredOtp}
            canvasRef={canvasRef}
            isSigningActive={isSigningActive}
            startDrawing={startDrawing}
            draw={draw}
            stopDrawing={stopDrawing}
            clearCanvas={clearCanvas}
            showRejectBox={showRejectBox}
            setShowRejectBox={setShowRejectBox}
            rejectionReason={rejectionReason}
            setRejectionReason={setRejectionReason}
            onApprove={handleApprove}
            onReject={handleReject}
            onInspectPhoto={setInspectPhotoUrl}
          />
        ) : (
          <ContractSuccessCard
            decisionStatus={decisionStatus}
            signed={signed}
            sellerSigned={sellerSigned}
            isBilateralContract={isBilateralContract}
            isOwnerAuthContract={isOwnerAuthContract}
            firstSignerLabel={firstSignerLabel}
            secondSignerLabel={secondSignerLabel}
            clientName={clientName}
            resolvedOwnerName={resolvedOwnerName}
            sealResult={sealResult}
            onForwardToSellerWhatsApp={handleForwardToSellerWhatsApp}
            onShareFinalContractWhatsApp={handleShareFinalContractWhatsApp}
            onPrintContract={handlePrintContract}
            onSendNotificationToAgent={sendNotificationToAgent}
          />
        )}
      </AnimatePresence>

      {/* Lightbox for Tenant Inspecting Fixture Photos */}
      {inspectPhotoUrl && (
        <div
          className="fixed inset-0 z-[200] bg-slate-950/90 flex flex-col items-center justify-center p-4"
          onClick={() => setInspectPhotoUrl(null)}
        >
          <div className="w-full max-w-3xl flex items-center justify-between text-white mb-2">
            <div>
              <h4 className="text-sm font-black text-amber-400">{inspectPhotoUrl.name}</h4>
              {inspectPhotoUrl.timestamp && (
                <p className="text-xs font-mono text-slate-300">
                  {inspectPhotoUrl.timestamp} • hukuki delil
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setInspectPhotoUrl(null)}
              className="p-2 bg-slate-800 rounded-lg text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <img
            src={inspectPhotoUrl.url}
            alt={inspectPhotoUrl.name}
            className="max-w-full max-h-[80vh] object-contain rounded-xl border-2 border-slate-700"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
