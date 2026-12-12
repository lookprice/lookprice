import React from "react";
import { formatThousandsInput, getDefaultRentEndIso } from "./helpers";

interface RentalAndShowingFieldsProps {
  selectedTemplateId: string;
  rentalPropertyDef: string;
  setRentalPropertyDef: (v: string) => void;
  rentalUsagePurpose: string;
  setRentalUsagePurpose: (v: string) => void;
  rentalAddress: string;
  setRentalAddress: (v: string) => void;
  rentalDistrict: string;
  setRentalDistrict: (v: string) => void;
  rentalTownVillage: string;
  setRentalTownVillage: (v: string) => void;
  kocanNo: string;
  setKocanNo: (v: string) => void;
  paftaNo: string;
  setPaftaNo: (v: string) => void;
  adaNo: string;
  setAdaNo: (v: string) => void;
  parselNo: string;
  setParselNo: (v: string) => void;
  rentPriceInput: string;
  setRentPriceInput: (v: string) => void;
  rentCurrency: string;
  setRentCurrency: (v: string) => void;
  rentPaymentMethod: string;
  setRentPaymentMethod: (v: string) => void;
  paymentDay: string;
  setPaymentDay: (v: string) => void;
  depositAmount: string;
  setDepositAmount: (v: string) => void;
  rentStartDate: string;
  setRentStartDate: (v: string) => void;
  rentEndDate: string;
  setRentEndDate: (v: string) => void;
  rentDuration: string;
  setRentDuration: (v: string) => void;
  witness1Name: string;
  setWitness1Name: (v: string) => void;
  witness1Identity: string;
  setWitness1Identity: (v: string) => void;
  witness2Name: string;
  setWitness2Name: (v: string) => void;
  witness2Identity: string;
  setWitness2Identity: (v: string) => void;
  // Rental deposit / kapora
  kaporaTenant2Info: string;
  setKaporaTenant2Info: (v: string) => void;
  kaporaTenant3Info: string;
  setKaporaTenant3Info: (v: string) => void;
  agentAndCompany: string;
  setAgentAndCompany: (v: string) => void;
  setOwnerName: (v: string) => void;
  setSellerSigningName: (v: string) => void;
  authorizedPersonIdentity: string;
  setAuthorizedPersonIdentity: (v: string) => void;
  setSellerIdentity: (v: string) => void;
  viewingDate: string;
  setViewingDate: (v: string) => void;
  kaporaTotalRentAmount: string;
  setKaporaTotalRentAmount: (v: string) => void;
  kaporaCommissionAmount: string;
  setKaporaCommissionAmount: (v: string) => void;
  kaporaDuesAmount: string;
  setKaporaDuesAmount: (v: string) => void;
  kaporaPaidAmount: string;
  setKaporaPaidAmount: (v: string) => void;
  kaporaRemainingBalance: string;
  setKaporaRemainingBalance: (v: string) => void;
  kaporaBalanceDueDate: string;
  setKaporaBalanceDueDate: (v: string) => void;
  // Showing agreement
  brokerAddress: string;
  setBrokerAddress: (v: string) => void;
  clientAddress: string;
  setClientAddress: (v: string) => void;
  showingItem1Details: string;
  setShowingItem1Details: (v: string) => void;
  showingItem1Price: string;
  setShowingItem1Price: (v: string) => void;
  showingItem2Details: string;
  setShowingItem2Details: (v: string) => void;
  showingItem2Price: string;
  setShowingItem2Price: (v: string) => void;
}

export const RentalAndShowingFields: React.FC<RentalAndShowingFieldsProps> = ({
  selectedTemplateId,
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
  paymentDay,
  setPaymentDay,
  depositAmount,
  setDepositAmount,
  rentStartDate,
  setRentStartDate,
  rentEndDate,
  setRentEndDate,
  rentDuration,
  setRentDuration,
  witness1Name,
  setWitness1Name,
  witness1Identity,
  setWitness1Identity,
  witness2Name,
  setWitness2Name,
  witness2Identity,
  setWitness2Identity,
  kaporaTenant2Info,
  setKaporaTenant2Info,
  kaporaTenant3Info,
  setKaporaTenant3Info,
  agentAndCompany,
  setAgentAndCompany,
  setOwnerName,
  setSellerSigningName,
  authorizedPersonIdentity,
  setAuthorizedPersonIdentity,
  setSellerIdentity,
  viewingDate,
  setViewingDate,
  kaporaTotalRentAmount,
  setKaporaTotalRentAmount,
  kaporaCommissionAmount,
  setKaporaCommissionAmount,
  kaporaDuesAmount,
  setKaporaDuesAmount,
  kaporaPaidAmount,
  setKaporaPaidAmount,
  kaporaRemainingBalance,
  setKaporaRemainingBalance,
  kaporaBalanceDueDate,
  setKaporaBalanceDueDate,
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
}) => {
  return (
    <>
      {selectedTemplateId === "rental_agreement" && (
        <div className="space-y-2.5 mt-1 p-3 bg-amber-50/80 border-2 border-amber-300 rounded-xl">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-950">
              3. Taşınmazın Bilgileri & Kira Şartları
            </span>
            <span className="text-[9px] font-black bg-slate-900 text-amber-400 px-2 py-0.5 rounded uppercase">
              9 + 9 Madde • KKTC
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">Taşınmazın Tanımı</label>
              <input
                type="text"
                className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                placeholder="Örn: 3+1 Daire"
                value={rentalPropertyDef}
                onChange={(e) => setRentalPropertyDef(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">Kullanım Amacı</label>
              <input
                type="text"
                className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                placeholder="Örn: Aile Yaşam Alanı"
                value={rentalUsagePurpose}
                onChange={(e) => setRentalUsagePurpose(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-900">
              Taşınmazın Açık Adresi
            </label>
            <input
              type="text"
              className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950"
              placeholder="Örn: Lavinium Sitesi A 19 (C2) Blok Daire No: 6 Aşağı Dikmen / Girne"
              value={rentalAddress}
              onChange={(e) => setRentalAddress(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            <div className="space-y-0.5">
              <label className="text-[10px] font-black text-slate-900">Kaza</label>
              <input
                type="text"
                className="w-full bg-white border border-slate-300 px-2 py-1 rounded-lg text-xs font-bold text-slate-950"
                placeholder="Girne"
                value={rentalDistrict}
                onChange={(e) => setRentalDistrict(e.target.value)}
              />
            </div>
            <div className="space-y-0.5">
              <label className="text-[10px] font-black text-slate-900">Kasaba / Köy</label>
              <input
                type="text"
                className="w-full bg-white border border-slate-300 px-2 py-1 rounded-lg text-xs font-bold text-slate-950"
                placeholder="Aşağı Dikmen"
                value={rentalTownVillage}
                onChange={(e) => setRentalTownVillage(e.target.value)}
              />
            </div>
            <div className="space-y-0.5">
              <label className="text-[10px] font-black text-slate-900">Koçan No</label>
              <input
                type="text"
                className="w-full bg-white border border-slate-300 px-2 py-1 rounded-lg text-xs font-bold text-slate-950"
                placeholder="Koçan No"
                value={kocanNo}
                onChange={(e) => setKocanNo(e.target.value)}
              />
            </div>
            <div className="space-y-0.5">
              <label className="text-[10px] font-black text-slate-900">Pafta / Harita</label>
              <input
                type="text"
                className="w-full bg-white border border-slate-300 px-2 py-1 rounded-lg text-xs font-bold text-slate-950"
                placeholder="Pafta/Harita"
                value={paftaNo}
                onChange={(e) => setPaftaNo(e.target.value)}
              />
            </div>
            <div className="space-y-0.5">
              <label className="text-[10px] font-black text-slate-900">Ada / Blok</label>
              <input
                type="text"
                className="w-full bg-white border border-slate-300 px-2 py-1 rounded-lg text-xs font-bold text-slate-950"
                placeholder="Ada/Blok"
                value={adaNo}
                onChange={(e) => setAdaNo(e.target.value)}
              />
            </div>
            <div className="space-y-0.5">
              <label className="text-[10px] font-black text-slate-900">Parsel</label>
              <input
                type="text"
                className="w-full bg-white border border-slate-300 px-2 py-1 rounded-lg text-xs font-bold text-slate-950"
                placeholder="Parsel"
                value={parselNo}
                onChange={(e) => setParselNo(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-amber-300">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">
                Bir Aylık Kira Bedeli *
              </label>
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  inputMode="numeric"
                  className="flex-1 min-w-0 bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                  placeholder="17.000"
                  value={rentPriceInput}
                  onChange={(e) => setRentPriceInput(formatThousandsInput(e.target.value))}
                />
                <select
                  className="w-20 bg-slate-900 text-white border-2 border-slate-900 px-1.5 py-1.5 rounded-lg text-xs font-black shrink-0"
                  value={rentCurrency}
                  onChange={(e) => setRentCurrency(e.target.value)}
                >
                  <option value="TL">TL</option>
                  <option value="GBP">GBP</option>
                  <option value="EUR">EUR</option>
                  <option value="USD">USD</option>
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">Ödeme Şekli</label>
              <input
                type="text"
                className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                placeholder="Örn: Aylık Ödemeli"
                value={rentPaymentMethod}
                onChange={(e) => setRentPaymentMethod(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-900">
              Ödeme Şartları (Ödeme Günü)
            </label>
            <input
              type="text"
              className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950"
              placeholder="Her Ayın En Geç 5 (Beş)’inde Ödenecektir."
              value={paymentDay}
              onChange={(e) => setPaymentDay(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-900">
              Alınan Depozito Miktarı ve Ödeme Planı
            </label>
            <input
              type="text"
              className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950"
              placeholder="Örn: 8.500 TL Ödendi 8.500 TL 01/10/2025 Tarihinde ödenecek ve Toplamda 17.000 TL Olacaktır."
              value={depositAmount}
              onChange={(e) => setDepositAmount(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">
                Kira Başlangıç Tarihi
              </label>
              <input
                type="date"
                className="w-full bg-white border-2 border-slate-300 px-2 py-1.5 rounded-lg text-xs font-black text-slate-950"
                value={rentStartDate}
                onChange={(e) => {
                  setRentStartDate(e.target.value);
                  setRentEndDate(getDefaultRentEndIso(e.target.value));
                }}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">Kira Bitiş Tarihi</label>
              <input
                type="date"
                className="w-full bg-white border-2 border-slate-300 px-2 py-1.5 rounded-lg text-xs font-black text-slate-950"
                value={rentEndDate}
                onChange={(e) => setRentEndDate(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">
                Kira Sözleşme Süresi
              </label>
              <input
                type="text"
                className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                placeholder="1 (Bir) Yıl"
                value={rentDuration}
                onChange={(e) => setRentDuration(e.target.value)}
              />
            </div>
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
                placeholder="2. Şahit Ad Soyad (Örn: Tuncel Tahir SOYCAN)"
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

      {selectedTemplateId === "rental_deposit_agreement" && (
        <div className="space-y-2.5 mt-1 p-3 bg-amber-50/80 border-2 border-amber-300 rounded-xl">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-950">
              3. Kapora Sözleşmesi Detayları & Hesaplama
            </span>
            <span className="text-[9px] font-black bg-slate-900 text-amber-400 px-2 py-0.5 rounded uppercase">
              Kiralık Rezervasyon • KKTC
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">
                Varsa 2. Kiracı (Ad Soyad & Pasaport/Kimlik)
              </label>
              <input
                type="text"
                className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950"
                placeholder="Örn: RADMAN ARZANI (PASAPORT NO: B97439253)"
                value={kaporaTenant2Info}
                onChange={(e) => setKaporaTenant2Info(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">
                Varsa 3. Kiracı (Ad Soyad & Pasaport/Kimlik)
              </label>
              <input
                type="text"
                className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950"
                placeholder="Örn: NAIMA RAJABOVA (PASAPORT NO: 405143945)"
                value={kaporaTenant3Info}
                onChange={(e) => setKaporaTenant3Info(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 border-t border-amber-300">
            <div className="space-y-1 sm:col-span-2">
              <label className="text-[10px] font-black text-slate-900">
                Emlak Komisyoncusu (Ünvan & Yetkili Ad Soyad)
              </label>
              <input
                type="text"
                className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                placeholder="Rodel Investment - EMRAH CEYHAN"
                value={agentAndCompany}
                onChange={(e) => {
                  setAgentAndCompany(e.target.value);
                  setOwnerName(e.target.value);
                  setSellerSigningName(e.target.value);
                }}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">KKTC Kimlik / MŞ No</label>
              <input
                type="text"
                className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                placeholder="1170237140"
                value={authorizedPersonIdentity}
                onChange={(e) => {
                  setAuthorizedPersonIdentity(e.target.value);
                  setSellerIdentity(e.target.value);
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 border-t border-amber-300">
            <div className="space-y-1 sm:col-span-2">
              <label className="text-[10px] font-black text-slate-900">
                Malın Tanımı (Örn: 3+1 Eşyalı Daire / 2+1 Daire) *
              </label>
              <input
                type="text"
                className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                placeholder="Örn: 3+1 Eşyalı Daire"
                value={rentalPropertyDef}
                onChange={(e) => setRentalPropertyDef(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">Görülme Tarihi</label>
              <input
                type="date"
                className="w-full bg-white border-2 border-slate-300 px-2 py-1.5 rounded-lg text-xs font-black text-slate-950"
                value={viewingDate}
                onChange={(e) => setViewingDate(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-900">
              Taşınmazın Açık Adresi *
            </label>
            <input
              type="text"
              className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950"
              placeholder="Örn: Altınova Sokak No: 3 Dilek Yılmaz Apt. Daire No: 3 Kızılbaş / Lefkoşa"
              value={rentalAddress}
              onChange={(e) => setRentalAddress(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 border-t border-amber-300">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">Aylık Kira Bedeli *</label>
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  inputMode="numeric"
                  className="flex-1 min-w-0 bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                  placeholder="550"
                  value={rentPriceInput}
                  onChange={(e) => setRentPriceInput(formatThousandsInput(e.target.value))}
                />
                <select
                  className="w-18 bg-slate-900 text-white border-2 border-slate-900 px-1 py-1.5 rounded-lg text-xs font-black shrink-0"
                  value={rentCurrency}
                  onChange={(e) => setRentCurrency(e.target.value)}
                >
                  <option value="GBP">GBP</option>
                  <option value="EUR">EUR</option>
                  <option value="USD">USD</option>
                  <option value="TL">TL</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">Ödeme Şekli</label>
              <select
                className="w-full bg-white border-2 border-slate-300 px-2 py-1.5 rounded-lg text-xs font-black text-slate-950"
                value={rentPaymentMethod}
                onChange={(e) => setRentPaymentMethod(e.target.value)}
              >
                <option value="1 Yıl Peşin Ödemeli">1 Yıl Peşin Ödemeli (12 Ay)</option>
                <option value="6 Ay Peşin Ödemeli">6 Ay Peşin Ödemeli</option>
                <option value="3 Ay Peşin Ödemeli">3 Ay Peşin Ödemeli</option>
                <option value="Aylık Ödemeli">Aylık Ödemeli</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">
                Dönem Kira Toplamı (Opsiyonel)
              </label>
              <input
                type="text"
                inputMode="numeric"
                className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                placeholder="Boşsa otomatik (Örn: 6.600)"
                value={kaporaTotalRentAmount}
                onChange={(e) => setKaporaTotalRentAmount(formatThousandsInput(e.target.value))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">Depozit Bedeli</label>
              <input
                type="text"
                className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                placeholder="Örn: 2 Kira Bedeli veya 1.100"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">
                Komisyon (Hizmet Bedeli)
              </label>
              <input
                type="text"
                className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                placeholder="Örn: 1 Kira Bedeli veya 550"
                value={kaporaCommissionAmount}
                onChange={(e) => setKaporaCommissionAmount(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">Aidat Bilgisi</label>
              <input
                type="text"
                className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950"
                placeholder="Örn: Aylık 300 TL veya 15.000 TL 1 Yıllık"
                value={kaporaDuesAmount}
                onChange={(e) => setKaporaDuesAmount(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-amber-300">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">
                Bugün Alınan Kapora Tutarı ({rentCurrency}) *
              </label>
              <input
                type="text"
                inputMode="numeric"
                className="w-full bg-white border-2 border-indigo-400 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                placeholder="Örn: 1.100 veya 800"
                value={kaporaPaidAmount}
                onChange={(e) => setKaporaPaidAmount(formatThousandsInput(e.target.value))}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">
                Geriye Kalan Bakiye (Boşsa Otomatik Hesaplanır)
              </label>
              <input
                type="text"
                inputMode="numeric"
                className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                placeholder="Otomatik (Toplam - Kapora)"
                value={kaporaRemainingBalance}
                onChange={(e) => setKaporaRemainingBalance(formatThousandsInput(e.target.value))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">
                Bakiye Son Ödeme & Rezervasyon Bitiş Tarihi *
              </label>
              <input
                type="date"
                className="w-full bg-white border-2 border-slate-300 px-2 py-1.5 rounded-lg text-xs font-black text-slate-950"
                value={kaporaBalanceDueDate}
                onChange={(e) => setKaporaBalanceDueDate(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">
                Kira Sözleşme Başlangıç Tarihi *
              </label>
              <input
                type="date"
                className="w-full bg-white border-2 border-slate-300 px-2 py-1.5 rounded-lg text-xs font-black text-slate-950"
                value={rentStartDate}
                onChange={(e) => setRentStartDate(e.target.value)}
              />
            </div>
          </div>
        </div>
      )}

      {selectedTemplateId === "showing_agreement" && (
        <div className="space-y-2.5 mt-1 p-3 bg-amber-50/80 border-2 border-amber-300 rounded-xl">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-950">
              3. Emlak Komisyoncusu & Gösterilen Gayrimenkuller
            </span>
            <span className="text-[9px] font-black bg-slate-900 text-amber-400 px-2 py-0.5 rounded uppercase">
              A–F Şartlar • KKTC
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="space-y-1 sm:col-span-2">
              <label className="text-[10px] font-black text-slate-900">
                Emlak Komisyoncusu (Ünvan & Ad Soyad)
              </label>
              <input
                type="text"
                className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                placeholder="Rodel investment EMRAH CEYHAN"
                value={agentAndCompany}
                onChange={(e) => setAgentAndCompany(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">Komisyoncu Kimlik No</label>
              <input
                type="text"
                className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                placeholder="1170237140"
                value={authorizedPersonIdentity}
                onChange={(e) => setAuthorizedPersonIdentity(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">Komisyoncu Adresi</label>
              <input
                type="text"
                className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950"
                placeholder="Atatürk Caddesi No: 81/A Küçük Kaymaklı / Lefkoşa"
                value={brokerAddress}
                onChange={(e) => setBrokerAddress(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">
                Müşteri Adresi (Opsiyonel)
              </label>
              <input
                type="text"
                className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950"
                placeholder="Alıcı / Kiracı adayı adresi..."
                value={clientAddress}
                onChange={(e) => setClientAddress(e.target.value)}
              />
            </div>
          </div>

          <div className="pt-1.5 border-t border-amber-300 space-y-2">
            <span className="text-[10px] font-black text-slate-900 uppercase block">
              Gösterilen Yerler (Gayrimenkuller) Tablosu
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="space-y-0.5 sm:col-span-2">
                <label className="text-[10px] font-black text-slate-900">
                  1- Gayrimenkul Adres ve Bilgiler
                </label>
                <input
                  type="text"
                  className="w-full bg-white border border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950"
                  placeholder="1. Gösterilen taşınmaz adres ve bilgileri"
                  value={showingItem1Details}
                  onChange={(e) => setShowingItem1Details(e.target.value)}
                />
              </div>
              <div className="space-y-0.5">
                <label className="text-[10px] font-black text-slate-900">1- Ortalama Değeri</label>
                <input
                  type="text"
                  className="w-full bg-white border border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                  placeholder="Örn: 85.000 £"
                  value={showingItem1Price}
                  onChange={(e) => setShowingItem1Price(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="space-y-0.5 sm:col-span-2">
                <label className="text-[10px] font-black text-slate-900">
                  2- Gayrimenkul Adres ve Bilgiler (Opsiyonel)
                </label>
                <input
                  type="text"
                  className="w-full bg-white border border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950"
                  placeholder="Varsa 2. gösterilen taşınmaz adres ve bilgileri"
                  value={showingItem2Details}
                  onChange={(e) => setShowingItem2Details(e.target.value)}
                />
              </div>
              <div className="space-y-0.5">
                <label className="text-[10px] font-black text-slate-900">2- Ortalama Değeri</label>
                <input
                  type="text"
                  className="w-full bg-white border border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                  placeholder="Örn: 92.000 £"
                  value={showingItem2Price}
                  onChange={(e) => setShowingItem2Price(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
