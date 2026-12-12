import React from "react";
import { Percent, Receipt, Banknote } from "lucide-react";
import { formatSaleContractAmount } from "../../utils/contractTemplates";
import { formatThousandsInput } from "./helpers";

interface SalesAndCommissionFieldsProps {
  selectedTemplateId: string;
  // Sales brokerage / deposit / escrow / reservation
  salePropertyDetails: string;
  setSalePropertyDetails: (v: string) => void;
  salePriceInput: string;
  setSalePriceInput: (v: string) => void;
  saleCurrency: string;
  setSaleCurrency: (v: string) => void;
  depositAmount: string;
  setDepositAmount: (v: string) => void;
  computedRemainingSaleRaw: string;
  depositDate: string;
  setDepositDate: (v: string) => void;
  deedTransferDate: string;
  setDeedTransferDate: (v: string) => void;
  paymentDeadlineMonths: string;
  setPaymentDeadlineMonths: (v: string) => void;
  gracePeriodDays: string;
  setGracePeriodDays: (v: string) => void;
  agentAndCompany: string;
  setAgentAndCompany: (v: string) => void;
  taxClauseText: string;
  setTaxClauseText: (v: string) => void;
  witness1Name: string;
  setWitness1Name: (v: string) => void;
  witness1Identity: string;
  setWitness1Identity: (v: string) => void;
  witness2Name: string;
  setWitness2Name: (v: string) => void;
  witness2Identity: string;
  setWitness2Identity: (v: string) => void;
  salesPaymentTerms: string;
  setSalesPaymentTerms: (v: string) => void;
  viewingDate: string;
  setViewingDate: (v: string) => void;
  escrowDeadlineDays: string;
  setEscrowDeadlineDays: (v: string) => void;
  reservationDays: string;
  setReservationDays: (v: string) => void;
  splitRatio: string;
  setSplitRatio: (v: string) => void;
  // Commission receipt
  commissionReceiptAmount: string;
  setCommissionReceiptAmount: (v: string) => void;
  commissionReceiptCurrency: string;
  setCommissionReceiptCurrency: (v: string) => void;
  commissionReceiptPaymentMethod: string;
  setCommissionReceiptPaymentMethod: (v: string) => void;
  commissionReceiptNo: string;
  setCommissionReceiptNo: (v: string) => void;
  commissionReceiptPayerRole: string;
  setCommissionReceiptPayerRole: (v: string) => void;
  recordToCashRegister: boolean;
  setRecordToCashRegister: (v: boolean) => void;
}

export const SalesAndCommissionFields: React.FC<SalesAndCommissionFieldsProps> = ({
  selectedTemplateId,
  salePropertyDetails,
  setSalePropertyDetails,
  salePriceInput,
  setSalePriceInput,
  saleCurrency,
  setSaleCurrency,
  depositAmount,
  setDepositAmount,
  computedRemainingSaleRaw,
  depositDate,
  setDepositDate,
  deedTransferDate,
  setDeedTransferDate,
  paymentDeadlineMonths,
  setPaymentDeadlineMonths,
  gracePeriodDays,
  setGracePeriodDays,
  agentAndCompany,
  setAgentAndCompany,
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
  salesPaymentTerms,
  setSalesPaymentTerms,
  viewingDate,
  setViewingDate,
  escrowDeadlineDays,
  setEscrowDeadlineDays,
  reservationDays,
  setReservationDays,
  splitRatio,
  setSplitRatio,
  commissionReceiptAmount,
  setCommissionReceiptAmount,
  commissionReceiptCurrency,
  setCommissionReceiptCurrency,
  commissionReceiptPaymentMethod,
  setCommissionReceiptPaymentMethod,
  commissionReceiptNo,
  setCommissionReceiptNo,
  commissionReceiptPayerRole,
  setCommissionReceiptPayerRole,
  recordToCashRegister,
  setRecordToCashRegister,
}) => {
  return (
    <>
      {/* SATIŞ SÖZLEŞMESİ (sales_brokerage) Özel Değişkenleri */}
      {selectedTemplateId === "sales_brokerage" && (
        <div className="p-3 bg-amber-50/80 border-2 border-amber-300 rounded-xl space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-950">
              3. Satış Sözleşmesi Maddeleri & Değişkenler
            </span>
            <span className="text-[9px] font-black bg-slate-900 text-amber-400 px-2 py-0.5 rounded uppercase">
              9 Madde • KKTC
            </span>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-900">
              Madde 1 - Taşınmaz Koçan / Pafta / Ada / Parsel / Bağımsız Bölüm Tanımı
            </label>
            <textarea
              rows={2}
              className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950 focus:outline-none focus:border-indigo-600"
              placeholder="Örn: Lefkoşa Küçük Kaymaklı’da C3006 koçan numaralı, XXI 30-E-1,E-2 Pafta / Haritalı C Ada/Blok 1623 Parsel numarada kain 3. Kat 2 nolu daire"
              value={salePropertyDetails}
              onChange={(e) => setSalePropertyDetails(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">Satış Bedeli *</label>
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  inputMode="numeric"
                  className="flex-1 min-w-0 bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950 focus:outline-none focus:border-indigo-600"
                  placeholder="78.000"
                  value={salePriceInput}
                  onChange={(e) => setSalePriceInput(formatThousandsInput(e.target.value))}
                />
                <select
                  className="w-20 bg-slate-900 text-white border-2 border-slate-900 px-1.5 py-1.5 rounded-lg text-xs font-black shrink-0"
                  value={saleCurrency}
                  onChange={(e) => setSaleCurrency(e.target.value)}
                >
                  <option value="GBP">GBP</option>
                  <option value="EUR">EUR</option>
                  <option value="USD">USD</option>
                  <option value="TRY">TRY</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">
                Ödenen Kapora Tutarı *
              </label>
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  inputMode="numeric"
                  className="flex-1 min-w-0 bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950 focus:outline-none focus:border-indigo-600"
                  placeholder="35.000"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(formatThousandsInput(e.target.value))}
                />
                <span className="px-2 py-1.5 bg-slate-200 text-slate-900 rounded-lg text-xs font-black shrink-0">
                  {saleCurrency}
                </span>
              </div>
            </div>
          </div>

          <div className="p-2 bg-white border border-amber-300 rounded-lg flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-black text-slate-700">Geriye Kalan Tutar (Otomatik):</span>
            <span className="font-black text-indigo-950">
              {formatSaleContractAmount(computedRemainingSaleRaw || "0", saleCurrency, false)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">Kapora Ödeme Tarihi</label>
              <input
                type="date"
                className="w-full bg-white border-2 border-slate-300 px-2 py-1.5 rounded-lg text-xs font-black text-slate-950 focus:outline-none focus:border-indigo-600"
                value={depositDate}
                onChange={(e) => setDepositDate(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">
                En Geç Tapu Devir Tarihi
              </label>
              <input
                type="date"
                className="w-full bg-white border-2 border-slate-300 px-2 py-1.5 rounded-lg text-xs font-black text-slate-950 focus:outline-none focus:border-indigo-600"
                value={deedTransferDate}
                onChange={(e) => setDeedTransferDate(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">
                Devir Süresi (Madde 4)
              </label>
              <input
                type="text"
                className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                placeholder="4 (dört) ay"
                value={paymentDeadlineMonths}
                onChange={(e) => setPaymentDeadlineMonths(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">Lütuf Süresi (Gün)</label>
              <input
                type="text"
                className="w-20 bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                placeholder="14"
                value={gracePeriodDays}
                onChange={(e) => setGracePeriodDays(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">
                Aracı Emlakçı (Madde 5)
              </label>
              <input
                type="text"
                className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                placeholder="RODEL INVESTMENT EMRAH CEYHAN"
                value={agentAndCompany}
                onChange={(e) => setAgentAndCompany(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-900">
              Madde 5 - Tapu Harç & Vergi Dağılımı
            </label>
            <input
              type="text"
              className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950"
              value={taxClauseText}
              onChange={(e) => setTaxClauseText(e.target.value)}
            />
          </div>

          <div className="pt-1.5 border-t border-amber-300 space-y-1.5">
            <span className="text-[10px] font-black text-slate-900 uppercase">
              Şahitler (İmza Altı)
            </span>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                className="bg-white border border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950"
                placeholder="1. Şahit Ad Soyad (Örn: Emrah CEYHAN)"
                value={witness1Name}
                onChange={(e) => setWitness1Name(e.target.value)}
              />
              <input
                type="text"
                className="bg-white border border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950"
                placeholder="1. Şahit Kimlik No"
                value={witness1Identity}
                onChange={(e) => setWitness1Identity(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                className="bg-white border border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950"
                placeholder="2. Şahit Ad Soyad (Opsiyonel)"
                value={witness2Name}
                onChange={(e) => setWitness2Name(e.target.value)}
              />
              <input
                type="text"
                className="bg-white border border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950"
                placeholder="2. Şahit Kimlik No"
                value={witness2Identity}
                onChange={(e) => setWitness2Identity(e.target.value)}
              />
            </div>
          </div>
        </div>
      )}

      {/* KOMİSYON ALIM BELGESİ (Kiralık & Satılık) */}
      {(selectedTemplateId === "rental_commission_receipt" ||
        selectedTemplateId === "sales_commission_receipt") && (
        <div className="p-3 bg-emerald-50/90 border-2 border-emerald-400 rounded-xl space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-950 flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5 text-emerald-700" />
              3. {selectedTemplateId === "rental_commission_receipt" ? "Kiralık" : "Satılık"}{" "}
              Komisyon Alım Belgesi & Kasa Entegrasyonu
            </span>
            <span className="text-[9px] font-black bg-slate-900 text-emerald-400 px-2 py-0.5 rounded uppercase">
              {selectedTemplateId === "rental_commission_receipt"
                ? "Kiracı ➔ Aracı"
                : "Mal Sahibi ➔ Aracı"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="space-y-0.5 sm:col-span-2">
              <label className="text-[10px] font-black text-slate-900">
                Alınan Komisyon Bedeli *
              </label>
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  inputMode="numeric"
                  className="flex-1 min-w-0 bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950 focus:outline-none focus:border-emerald-600"
                  placeholder="Örn: 800"
                  value={commissionReceiptAmount}
                  onChange={(e) =>
                    setCommissionReceiptAmount(formatThousandsInput(e.target.value))
                  }
                />
                <select
                  className="w-20 bg-slate-900 text-white border-2 border-slate-900 px-1.5 py-1.5 rounded-lg text-xs font-black shrink-0"
                  value={commissionReceiptCurrency}
                  onChange={(e) => setCommissionReceiptCurrency(e.target.value)}
                >
                  <option value="GBP">GBP</option>
                  <option value="EUR">EUR</option>
                  <option value="USD">USD</option>
                  <option value="TRY">TRY</option>
                </select>
              </div>
            </div>

            <div className="space-y-0.5">
              <label className="text-[10px] font-black text-slate-900">
                Tahsilat / Ödeme Şekli
              </label>
              <select
                className="w-full bg-white border-2 border-slate-300 px-2 py-1.5 rounded-lg text-xs font-black text-slate-950 focus:outline-none focus:border-emerald-600"
                value={commissionReceiptPaymentMethod}
                onChange={(e) => setCommissionReceiptPaymentMethod(e.target.value)}
              >
                <option value="Nakit">Nakit</option>
                <option value="Banka Havalesi / EFT">Banka Havalesi / EFT</option>
                <option value="Kredi Kartı">Kredi Kartı</option>
                <option value="Çek">Çek</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="space-y-0.5">
              <label className="text-[10px] font-black text-slate-900">
                Makbuz / Belge Numarası
              </label>
              <input
                type="text"
                className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold text-slate-950 focus:outline-none focus:border-emerald-600"
                placeholder="MAK-001"
                value={commissionReceiptNo}
                onChange={(e) => setCommissionReceiptNo(e.target.value)}
              />
            </div>
            <div className="space-y-0.5">
              <label className="text-[10px] font-black text-slate-900">
                Ödemeyi Yapan Taraf Rolü
              </label>
              <select
                className="w-full bg-white border-2 border-slate-300 px-2 py-1.5 rounded-lg text-xs font-bold text-slate-950 focus:outline-none focus:border-emerald-600"
                value={commissionReceiptPayerRole}
                onChange={(e) => setCommissionReceiptPayerRole(e.target.value)}
              >
                {selectedTemplateId === "rental_commission_receipt" ? (
                  <>
                    <option value="KİRACI">KİRACI</option>
                    <option value="MÜLK SAHİBİ">MÜLK SAHİBİ</option>
                  </>
                ) : (
                  <>
                    <option value="MAL SAHİBİ">MAL SAHİBİ</option>
                    <option value="ALICI">ALICI</option>
                    <option value="MÜŞTERİ">MÜŞTERİ</option>
                  </>
                )}
              </select>
            </div>
          </div>

          <div className="p-2.5 bg-white border-2 border-emerald-500 rounded-xl shadow-xs">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={recordToCashRegister}
                onChange={(e) => setRecordToCashRegister(e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-emerald-600 rounded text-emerald-600 focus:ring-emerald-500 shrink-0 cursor-pointer"
              />
              <div className="space-y-0.5">
                <div className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
                  <Banknote className="w-3.5 h-3.5 text-emerald-600" />
                  Bu Tahsilatı Mağaza Finans Kasasına (Gelir) İşle
                </div>
                <p className="text-[10.5px] font-medium text-slate-600 leading-tight">
                  Kaydedildiğinde bu tutar ({commissionReceiptAmount || "0"}{" "}
                  {commissionReceiptCurrency}) Mağaza Finans & Kasa Yönetimi modülüne otomatik
                  gelir hareketi olarak işlenir.
                </p>
              </div>
            </label>
          </div>
        </div>
      )}

      {/* KAPORA SÖZLEŞMESİ (sales_deposit_agreement) */}
      {selectedTemplateId === "sales_deposit_agreement" && (
        <div className="p-3 bg-amber-50/80 border-2 border-amber-300 rounded-xl space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-950">
              3. Kapora Sözleşmesi Değişkenleri (Emlakçı Kasa Muhafazalı)
            </span>
            <span className="text-[9px] font-black bg-slate-900 text-amber-400 px-2 py-0.5 rounded uppercase">
              Alıcı ➔ Komisyoncu
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">
                Gayrimenkul Satış Fiyatı *
              </label>
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  inputMode="numeric"
                  className="flex-1 min-w-0 bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950 focus:outline-none focus:border-indigo-600"
                  placeholder="38.500"
                  value={salePriceInput}
                  onChange={(e) => setSalePriceInput(formatThousandsInput(e.target.value))}
                />
                <select
                  className="w-20 bg-slate-900 text-white border-2 border-slate-900 px-1.5 py-1.5 rounded-lg text-xs font-black shrink-0"
                  value={saleCurrency}
                  onChange={(e) => setSaleCurrency(e.target.value)}
                >
                  <option value="GBP">GBP</option>
                  <option value="EUR">EUR</option>
                  <option value="USD">USD</option>
                  <option value="TRY">TRY</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">
                Bırakılan Kapora Tutarı *
              </label>
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  inputMode="numeric"
                  className="flex-1 min-w-0 bg-white border-2 border-indigo-400 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950 focus:outline-none focus:border-indigo-600"
                  placeholder="3.500"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(formatThousandsInput(e.target.value))}
                />
                <span className="px-2 py-1.5 bg-slate-200 text-slate-900 rounded-lg text-xs font-black shrink-0">
                  {saleCurrency}
                </span>
              </div>
            </div>
          </div>

          <div className="p-2 bg-white border border-amber-300 rounded-lg flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-black text-slate-700">Geriye Kalan Tutar (Otomatik):</span>
            <span className="font-black text-indigo-950">
              {formatSaleContractAmount(computedRemainingSaleRaw || "0", saleCurrency, false)}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">Ödeme Şekli</label>
              <input
                type="text"
                className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                placeholder="Tapu devrinde hepsi ödenecektir."
                value={salesPaymentTerms}
                onChange={(e) => setSalesPaymentTerms(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">
                Taşınmazı Görme Tarihi
              </label>
              <input
                type="date"
                className="w-full bg-white border-2 border-slate-300 px-2 py-1.5 rounded-lg text-xs font-black text-slate-950"
                value={viewingDate}
                onChange={(e) => setViewingDate(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1 pt-1 border-t border-amber-200">
            <label className="text-[10px] font-black text-slate-900">
              Şahitler (Ad Soyad / Kimlik)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                className="bg-white border border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950"
                placeholder="1. Şahit Ad Soyad"
                value={witness1Name}
                onChange={(e) => setWitness1Name(e.target.value)}
              />
              <input
                type="text"
                className="bg-white border border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950"
                placeholder="1. Şahit Kimlik No"
                value={witness1Identity}
                onChange={(e) => setWitness1Identity(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                className="bg-white border border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950"
                placeholder="2. Şahit Ad Soyad"
                value={witness2Name}
                onChange={(e) => setWitness2Name(e.target.value)}
              />
              <input
                type="text"
                className="bg-white border border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950"
                placeholder="2. Şahit Kimlik No"
                value={witness2Identity}
                onChange={(e) => setWitness2Identity(e.target.value)}
              />
            </div>
          </div>
        </div>
      )}

      {/* EMANET SÖZLEŞMESİ (escrow_deposit_agreement) */}
      {selectedTemplateId === "escrow_deposit_agreement" && (
        <div className="p-3 bg-amber-50/80 border-2 border-amber-300 rounded-xl space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-950">
              3. -Emanet Sözleşmesi- Değişkenleri
            </span>
            <span className="text-[9px] font-black bg-slate-900 text-amber-400 px-2 py-0.5 rounded uppercase">
              Alıcı ➔ Emanetçi
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">Peşin Satış Bedeli *</label>
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  inputMode="numeric"
                  className="flex-1 min-w-0 bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950 focus:outline-none focus:border-indigo-600"
                  placeholder="38.500"
                  value={salePriceInput}
                  onChange={(e) => setSalePriceInput(formatThousandsInput(e.target.value))}
                />
                <select
                  className="w-20 bg-slate-900 text-white border-2 border-slate-900 px-1.5 py-1.5 rounded-lg text-xs font-black shrink-0"
                  value={saleCurrency}
                  onChange={(e) => setSaleCurrency(e.target.value)}
                >
                  <option value="GBP">GBP</option>
                  <option value="EUR">EUR</option>
                  <option value="USD">USD</option>
                  <option value="TRY">TRY</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">
                Emanet Verilen Kapora *
              </label>
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  inputMode="numeric"
                  className="flex-1 min-w-0 bg-white border-2 border-indigo-400 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950 focus:outline-none focus:border-indigo-600"
                  placeholder="3.500"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(formatThousandsInput(e.target.value))}
                />
                <span className="px-2 py-1.5 bg-slate-200 text-slate-900 rounded-lg text-xs font-black shrink-0">
                  {saleCurrency}
                </span>
              </div>
            </div>
          </div>

          <div className="p-2 bg-white border border-amber-300 rounded-lg flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-black text-slate-700">Kalan Bakiye (Otomatik):</span>
            <span className="font-black text-indigo-950">
              {formatSaleContractAmount(computedRemainingSaleRaw || "0", saleCurrency, false)}
            </span>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-900">
              Tapu Devir & Kalan Ödeme Süresi (Gün - Madde 5)
            </label>
            <input
              type="text"
              className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
              placeholder="15"
              value={escrowDeadlineDays}
              onChange={(e) => setEscrowDeadlineDays(e.target.value)}
            />
            <p className="text-[10px] text-slate-500">
              Sözleşme metninde &ldquo;en geç tapu devrinde (ortalama{" "}
              {escrowDeadlineDays || "15"} gün içerisinde)&rdquo; olarak geçer.
            </p>
          </div>
        </div>
      )}

      {/* GAYRİMENKUL KAPORA ANLAŞMASI (property_reservation_deposit) */}
      {selectedTemplateId === "property_reservation_deposit" && (
        <div className="p-3 bg-amber-50/80 border-2 border-amber-300 rounded-xl space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-950">
              3. Gayrimenkul Kapora Anlaşması Değişkenleri (2 Katı Cayma Cezalı)
            </span>
            <span className="text-[9px] font-black bg-slate-900 text-amber-400 px-2 py-0.5 rounded uppercase">
              Alıcı ➔ Satıcı
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">Satış Bedeli *</label>
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  inputMode="numeric"
                  className="flex-1 min-w-0 bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950 focus:outline-none focus:border-indigo-600"
                  placeholder="38.500"
                  value={salePriceInput}
                  onChange={(e) => setSalePriceInput(formatThousandsInput(e.target.value))}
                />
                <select
                  className="w-20 bg-slate-900 text-white border-2 border-slate-900 px-1.5 py-1.5 rounded-lg text-xs font-black shrink-0"
                  value={saleCurrency}
                  onChange={(e) => setSaleCurrency(e.target.value)}
                >
                  <option value="GBP">GBP</option>
                  <option value="EUR">EUR</option>
                  <option value="USD">USD</option>
                  <option value="TRY">TRY</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">
                Alınan Kapora Miktarı *
              </label>
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  inputMode="numeric"
                  className="flex-1 min-w-0 bg-white border-2 border-indigo-400 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950 focus:outline-none focus:border-indigo-600"
                  placeholder="3.500"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(formatThousandsInput(e.target.value))}
                />
                <span className="px-2 py-1.5 bg-slate-200 text-slate-900 rounded-lg text-xs font-black shrink-0">
                  {saleCurrency}
                </span>
              </div>
            </div>
          </div>

          <div className="p-2 bg-white border border-amber-300 rounded-lg flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-black text-slate-700">Geriye Kalan Tutar (Otomatik):</span>
            <span className="font-black text-indigo-950">
              {formatSaleContractAmount(computedRemainingSaleRaw || "0", saleCurrency, false)}
            </span>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-900">
              Rezervasyon Süresi (Gün - Madde 1)
            </label>
            <input
              type="text"
              className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
              placeholder="15 (on beş)"
              value={reservationDays}
              onChange={(e) => setReservationDays(e.target.value)}
            />
            <p className="text-[10px] text-slate-500">
              Örn: &ldquo;15 (on beş)&rdquo; veya &ldquo;21 (yirmi bir)&rdquo; gün
            </p>
          </div>

          <div className="space-y-1 pt-1 border-t border-amber-200">
            <label className="text-[10px] font-black text-slate-900">
              Şahitler (Ad Soyad / Kimlik)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                className="bg-white border border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950"
                placeholder="1. Şahit Ad Soyad"
                value={witness1Name}
                onChange={(e) => setWitness1Name(e.target.value)}
              />
              <input
                type="text"
                className="bg-white border border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950"
                placeholder="1. Şahit Kimlik No"
                value={witness1Identity}
                onChange={(e) => setWitness1Identity(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                className="bg-white border border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950"
                placeholder="2. Şahit Ad Soyad"
                value={witness2Name}
                onChange={(e) => setWitness2Name(e.target.value)}
              />
              <input
                type="text"
                className="bg-white border border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950"
                placeholder="2. Şahit Kimlik No"
                value={witness2Identity}
                onChange={(e) => setWitness2Identity(e.target.value)}
              />
            </div>
          </div>
        </div>
      )}

      {selectedTemplateId === "inter_branch_split" && (
        <div className="space-y-1 mt-1">
          <label className="text-[10px] font-black text-slate-900 ml-0.5">Paylaşım Oranı</label>
          <div className="relative">
            <Percent className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
            <input
              type="text"
              className="w-full bg-white border-2 border-slate-300 pl-9 pr-3 py-2 rounded-xl text-xs font-black text-slate-950 focus:outline-none focus:border-indigo-600"
              placeholder="Örn: 50 / 50"
              value={splitRatio}
              onChange={(e) => setSplitRatio(e.target.value)}
            />
          </div>
        </div>
      )}
    </>
  );
};
