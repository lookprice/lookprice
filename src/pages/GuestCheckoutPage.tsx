import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import { api } from "../services/api";
import { useLanguage } from "../contexts/LanguageContext";
import { useNavigate, useLocation, useParams } from "react-router-dom";
import { ShieldCheck, CreditCard, Landmark, Truck, AlertCircle } from "lucide-react";
import { IyzicoPaymentBadges } from "../components/showcase/IyzicoPaymentBadges";
import { BankTransferCheckoutBox, PublicBankAccount } from "../components/showcase/BankTransferCheckoutBox";
import { computeCurrencyConversion, normalizeCurrencyCode } from "../utils/currencyConversion";
import { getCurrencySymbol } from "../utils/thermalPrinter";

export default function GuestCheckoutPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"credit_card" | "bank_transfer" | "cash_on_delivery">("credit_card");
  const [selectedBankAccountId, setSelectedBankAccountId] = useState<number | null>(null);
  const [paymentReceiptData, setPaymentReceiptData] = useState<string | null>(null);
  const [paymentReceiptName, setPaymentReceiptName] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams<{ slug?: string }>();

  const basket = location.state?.basket || [];
  const storeIdFromState = location.state?.storeId;
  const total = location.state?.total || 0;
  const currency = location.state?.currency || "TRY";
  const storeNameFromState = location.state?.storeName || "";
  const storeSlug = params.slug || location.state?.storeSlug || "";

  const [storeConfig, setStoreConfig] = useState<any>(location.state?.store || null);

  useEffect(() => {
    let active = true;
    if (!storeConfig && storeSlug) {
      api
        .getPublicStore(storeSlug)
        .then((data) => {
          if (active && data && !data.redirect) {
            setStoreConfig(data);
          }
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [storeSlug, storeConfig]);

  const ps = storeConfig?.payment_settings || {};
  const hasStoreConfig = Boolean(storeConfig?.payment_settings);
  const isIyzicoActive = hasStoreConfig ? Boolean(ps.iyzico_enabled) : true;
  const isOtherCardActive = hasStoreConfig
    ? !isIyzicoActive &&
      Boolean(
        ps.credit_card_enabled === true ||
          ps.paytr_enabled ||
          ps.paypal_enabled ||
          ps.payoneer_enabled
      )
    : false;
  const isAnyCardActive = isIyzicoActive || isOtherCardActive;
  const isBankTransferActive = hasStoreConfig ? Boolean(ps.bank_transfer_enabled) : true;
  const isCodActive = hasStoreConfig ? Boolean(ps.cod_enabled) : true;

  const publicBankAccounts: PublicBankAccount[] = Array.isArray(storeConfig?.public_bank_accounts)
    ? storeConfig.public_bank_accounts
    : [];
  const receiptMode: "optional" | "required" =
    ps.bank_transfer_receipt_mode === "required" ? "required" : "optional";
  const approvalMode: "operator_approval" | "auto_complete_on_receipt" =
    ps.bank_transfer_approval_mode === "auto_complete_on_receipt"
      ? "auto_complete_on_receipt"
      : "operator_approval";

  const baseCurrency = normalizeCurrencyCode(storeConfig?.default_currency || currency || "TRY");
  const allowWebConversion = ps.allow_web_currency_conversion !== false;
  const storeRates = storeConfig?.currency_rates || storeConfig?.branding?.currency_rates || {};
  const availablePayCurrencies = React.useMemo(() => {
    if (baseCurrency === "TRY" || !allowWebConversion) return [baseCurrency];
    return Array.from(
      new Set([
        baseCurrency,
        ...publicBankAccounts.map((b) => normalizeCurrencyCode(b.currency || baseCurrency)),
        ...(isIyzicoActive ? ["TRY"] : []),
      ])
    );
  }, [baseCurrency, allowWebConversion, publicBankAccounts, isIyzicoActive]);

  const [paymentCurrency, setPaymentCurrency] = useState<string>(baseCurrency);

  const effectivePayCurrency =
    paymentMethod === "credit_card" && isIyzicoActive && baseCurrency !== "TRY"
      ? "TRY"
      : normalizeCurrencyCode(paymentCurrency || baseCurrency);

  const guestConversion = computeCurrencyConversion({
    baseAmount: Number(total || 0),
    baseCurrency,
    paymentCurrency: effectivePayCurrency,
    rates: storeRates,
  });
  const isGuestConverted = !guestConversion.isSameCurrency && Number(total || 0) > 0;
  const showGuestCurrencyPicker =
    baseCurrency !== "TRY" &&
    allowWebConversion &&
    availablePayCurrencies.length > 1 &&
    paymentMethod !== "credit_card";

  useEffect(() => {
    if (!availablePayCurrencies.includes(paymentCurrency)) {
      setPaymentCurrency(baseCurrency);
    }
  }, [availablePayCurrencies, paymentCurrency, baseCurrency]);

  useEffect(() => {
    if (!hasStoreConfig) return;
    const isCurrentValid =
      (paymentMethod === "credit_card" && isAnyCardActive) ||
      (paymentMethod === "bank_transfer" && isBankTransferActive) ||
      (paymentMethod === "cash_on_delivery" && isCodActive);

    if (!isCurrentValid) {
      if (isAnyCardActive) setPaymentMethod("credit_card");
      else if (isBankTransferActive) setPaymentMethod("bank_transfer");
      else if (isCodActive) setPaymentMethod("cash_on_delivery");
    }

    if (
      publicBankAccounts.length > 0 &&
      (selectedBankAccountId === null || !publicBankAccounts.some((b) => b.id === selectedBankAccountId))
    ) {
      setSelectedBankAccountId(publicBankAccounts[0].id);
    }
  }, [
    hasStoreConfig,
    isAnyCardActive,
    isBankTransferActive,
    isCodActive,
    paymentMethod,
    publicBankAccounts,
    selectedBankAccountId
  ]);

  const effectiveStoreId = storeIdFromState || storeConfig?.id;
  const effectiveStoreName = storeNameFromState || storeConfig?.name || "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (paymentMethod === "bank_transfer" && receiptMode === "required" && !paymentReceiptData) {
      setError(
        lang === "tr"
          ? "Banka havalesi ile siparişi tamamlamak için lütfen ödeme dekontunuzu yükleyin."
          : "Please upload your bank transfer receipt to complete the order."
      );
      return;
    }

    setLoading(true);
    try {
      const res = await api.createPublicSale({
        storeId: effectiveStoreId,
        customerName: name,
        customerEmail: email,
        customerPhone: phone,
        customerAddress: address,
        items: basket,
        total,
        currency: baseCurrency,
        paymentCurrency: effectivePayCurrency,
        paymentMethod,
        selectedBankAccountId:
          paymentMethod === "bank_transfer"
            ? selectedBankAccountId ?? publicBankAccounts[0]?.id ?? null
            : null,
        paymentReceiptData: paymentMethod === "bank_transfer" ? paymentReceiptData : null,
        paymentReceiptName: paymentMethod === "bank_transfer" ? paymentReceiptName : null,
      });

      if (res.success) {
        if (res.paymentProvider === "iyzico" && res.initializeUrl) {
          const initRes = await fetch(res.initializeUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ saleId: res.saleId, paymentMethod: "iyzico" }),
          });
          const initData = await initRes.json();
          if (initData.success && (initData.paymentPageUrl || initData.payWithIyzicoPageUrl)) {
            window.location.href = initData.paymentPageUrl || initData.payWithIyzicoPageUrl;
            return;
          } else {
            const detailedErr = initData.details ? `${initData.error || ''} (${initData.details})`.trim() : (initData.error || "Ödeme başlatılamadı");
            setError(detailedErr);
            setLoading(false);
            return;
          }
        } else if (res.paymentPageUrl) {
          navigate("/payment-gateway", { state: { paymentPageUrl: res.paymentPageUrl } });
        } else {
          navigate("/checkout/success", {
            state: {
              saleId: res.saleId,
              paymentMethod,
              orderStatus: res.orderStatus,
              receiptStatus: res.receiptStatus,
            },
          });
        }
      } else {
        setError(res.error || "Ödeme başlatılamadı");
      }
      setLoading(false);
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white p-4 sm:p-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-2xl mx-auto bg-[#111] p-6 sm:p-8 rounded-3xl border border-white/10"
      >
        {effectiveStoreName && (
          <div className="text-center mb-6">
            <h1 className="text-xl font-bold text-white/90">{effectiveStoreName}</h1>
          </div>
        )}
        <h2 className="text-2xl font-medium mb-6">{lang === "tr" ? "Güvenli Ödeme" : "Secure Checkout"}</h2>

        {basket.length > 0 && (
          <div className="mb-8 p-5 bg-white/5 border border-white/10 rounded-2xl">
            <h3 className="text-xs font-semibold text-white/50 uppercase tracking-wider mb-4">
              {lang === "tr" ? "Sipariş Özeti" : "Order Summary"}
            </h3>
            <div className="space-y-4">
              {basket.map((item: any, index: number) => (
                <div key={index} className="flex justify-between items-start text-sm">
                  <div className="flex">
                    <span className="font-medium">
                      {item.quantity} {item.name}
                    </span>
                  </div>
                  <span className="whitespace-nowrap ml-4">
                    {Number(item.price * item.quantity).toLocaleString(lang === "tr" ? "tr-TR" : "en-US", {
                      style: "currency",
                      currency: item.currency || "TRY",
                    })}
                  </span>
                </div>
              ))}
              <div className="pt-4 border-t border-white/10 flex justify-between font-bold text-lg mt-2">
                <span>{lang === "tr" ? "Toplam" : "Total"}</span>
                <span>
                  {Number(total).toLocaleString(lang === "tr" ? "tr-TR" : "en-US", {
                    style: "currency",
                    currency: baseCurrency || "TRY",
                  })}
                </span>
              </div>
              {isGuestConverted && (
                <div className="mt-2 p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-emerald-300 uppercase">
                      {lang === "tr" ? `Ödenecek (${guestConversion.paymentCurrency})` : `Payable (${guestConversion.paymentCurrency})`}
                    </div>
                    <div className="text-[11px] text-white/70">
                      1 {guestConversion.quoteLeftCode} = {guestConversion.activeDisplayRate.toFixed(2)} {guestConversion.quoteRightCode}
                    </div>
                  </div>
                  <div className="text-lg font-black text-emerald-300 tabular-nums">
                    {guestConversion.convertedAmount.toLocaleString(lang === "tr" ? "tr-TR" : "en-US", { minimumFractionDigits: 2 })} {getCurrencySymbol(guestConversion.paymentCurrency)}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-white/50 uppercase mb-2">
                {lang === "tr" ? "İsim Soyisim" : "Full Name"}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-3 bg-black border border-white/10 rounded-xl focus:border-white/30 transition-all outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-white/50 uppercase mb-2">
                {lang === "tr" ? "Telefon" : "Phone"}
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-4 py-3 bg-black border border-white/10 rounded-xl focus:border-white/30 transition-all outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-white/50 uppercase mb-2">
              {lang === "tr" ? "E-posta" : "Email"}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-black border border-white/10 rounded-xl focus:border-white/30 transition-all outline-none"
            />
          </div>

          <div>
            <label className="block text-xs text-white/50 uppercase mb-2">
              {lang === "tr" ? "Teslimat Adresi" : "Shipping Address"}
            </label>
            <textarea
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-4 py-3 bg-black border border-white/10 rounded-xl focus:border-white/30 transition-all outline-none h-24 resize-none"
            />
          </div>

          <div className="space-y-3">
            <label className="block text-xs text-white/50 uppercase mb-2">
              {lang === "tr" ? "Ödeme Yöntemi" : "Payment Method"}
            </label>
            <div className="grid grid-cols-1 gap-3">
              {isAnyCardActive && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod("credit_card")}
                  className={`flex items-center justify-between p-4 rounded-xl border transition-all cursor-pointer ${
                    paymentMethod === "credit_card" ? "border-white bg-white/10" : "border-white/10 bg-black"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <ShieldCheck className="w-5 h-5" />
                    <span className="font-medium">
                      {isIyzicoActive
                        ? lang === "tr"
                          ? "Kredi / Banka Kartı (iyzico)"
                          : "Credit / Debit Card (iyzico)"
                        : lang === "tr"
                        ? "Kredi / Banka Kartı"
                        : "Credit / Debit Card"}
                    </span>
                  </div>
                </button>
              )}

              {isBankTransferActive && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod("bank_transfer")}
                  className={`flex items-center justify-between p-4 rounded-xl border transition-all cursor-pointer ${
                    paymentMethod === "bank_transfer"
                      ? "border-indigo-400 bg-indigo-500/15"
                      : "border-white/10 bg-black"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Landmark className="w-5 h-5" />
                    <span className="font-medium">{lang === "tr" ? "Banka Havalesi / EFT" : "Bank Transfer"}</span>
                  </div>
                </button>
              )}

              {isCodActive && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod("cash_on_delivery")}
                  className={`flex items-center justify-between p-4 rounded-xl border transition-all cursor-pointer ${
                    paymentMethod === "cash_on_delivery" ? "border-white bg-white/10" : "border-white/10 bg-black"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Truck className="w-5 h-5" />
                    <span className="font-medium">{lang === "tr" ? "Kapıda Ödeme" : "Cash on Delivery"}</span>
                  </div>
                </button>
              )}
            </div>

            {showGuestCurrencyPicker && (
              <div className="p-3 rounded-xl bg-white/5 border border-white/15 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white/80 uppercase tracking-wider">
                    {lang === "tr" ? "Ödeme Para Birimi Seçin" : "Select Payment Currency"}
                  </span>
                  {isGuestConverted && (
                    <span className="text-[11px] font-semibold text-emerald-300">
                      1 {guestConversion.quoteLeftCode} = {guestConversion.activeDisplayRate.toFixed(2)} {guestConversion.quoteRightCode}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {availablePayCurrencies.map((currCode) => {
                    const optConv = computeCurrencyConversion({
                      baseAmount: Number(total || 0),
                      baseCurrency,
                      paymentCurrency: currCode,
                      rates: storeRates,
                    });
                    const active = effectivePayCurrency === currCode;
                    return (
                      <button
                        key={currCode}
                        type="button"
                        onClick={() => {
                          setPaymentCurrency(currCode);
                          const matchBank = publicBankAccounts.find(
                            (b) => normalizeCurrencyCode(b.currency || baseCurrency) === currCode
                          );
                          if (matchBank) setSelectedBankAccountId(matchBank.id);
                        }}
                        className={`p-2 rounded-lg border text-left transition-all cursor-pointer ${
                          active
                            ? "bg-white text-black border-white"
                            : "bg-black/60 text-white border-white/15 hover:border-white/40"
                        }`}
                      >
                        <div className="text-xs font-black">{getCurrencySymbol(currCode)} {currCode}</div>
                        <div className={`text-[11px] font-semibold tabular-nums ${active ? "text-emerald-700" : "text-white/70"}`}>
                          {optConv.convertedAmount.toLocaleString(lang === "tr" ? "tr-TR" : "en-US", { minimumFractionDigits: 2 })} {getCurrencySymbol(currCode)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {paymentMethod === "credit_card" && isIyzicoActive && isGuestConverted && (
              <div className="p-3 rounded-xl bg-indigo-500/15 border border-indigo-400/30 text-indigo-200 text-xs flex items-center justify-between gap-2">
                <span>
                  {lang === "tr"
                    ? `Kart tahsilatı güncel kur üzerinden (1 ${guestConversion.quoteLeftCode} = ${guestConversion.activeDisplayRate.toFixed(2)} ₺) TL olarak işlenecektir:`
                    : `Card payment will be processed in TRY (1 ${guestConversion.quoteLeftCode} = ${guestConversion.activeDisplayRate.toFixed(2)} TRY):`}
                </span>
                <span className="font-black text-white whitespace-nowrap">
                  {guestConversion.convertedAmount.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ₺
                </span>
              </div>
            )}

            {paymentMethod === "bank_transfer" && isBankTransferActive && (
              <BankTransferCheckoutBox
                accounts={publicBankAccounts}
                fallbackBankDetails={ps.bank_details || ps.hotel_bank_details}
                selectedBankAccountId={selectedBankAccountId ?? publicBankAccounts[0]?.id ?? null}
                onSelectBankAccount={(id) => {
                  setSelectedBankAccountId(id);
                  const picked = publicBankAccounts.find((b) => b.id === id);
                  if (picked && baseCurrency !== "TRY" && allowWebConversion) {
                    const pickedCurr = normalizeCurrencyCode(picked.currency || baseCurrency);
                    if (availablePayCurrencies.includes(pickedCurr)) {
                      setPaymentCurrency(pickedCurr);
                    }
                  }
                }}
                receiptMode={receiptMode}
                approvalMode={approvalMode}
                receiptData={paymentReceiptData}
                receiptName={paymentReceiptName}
                onReceiptChange={(data, fName) => {
                  setPaymentReceiptData(data);
                  setPaymentReceiptName(fName);
                  if (data) setError("");
                }}
                totalAmount={guestConversion.convertedAmount}
                currency={guestConversion.paymentCurrency}
                activePaymentCurrency={guestConversion.paymentCurrency}
                lang={lang}
                variant="dark"
              />
            )}

            {isAnyCardActive && (
              <div className="pt-2">
                <IyzicoPaymentBadges variant="compact" lang={lang} />
              </div>
            )}
          </div>

          {error && (
            <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 text-red-400 text-sm">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-white text-black rounded-xl font-bold text-lg hover:bg-gray-200 transition-all disabled:opacity-50 cursor-pointer"
          >
            {loading
              ? lang === "tr"
                ? "İşleniyor..."
                : "Processing..."
              : paymentMethod === "bank_transfer"
              ? lang === "tr"
                ? "Havale Siparişini Tamamla"
                : "Complete Bank Transfer Order"
              : lang === "tr"
              ? "Ödemeye Geç"
              : "Proceed to Payment"}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
