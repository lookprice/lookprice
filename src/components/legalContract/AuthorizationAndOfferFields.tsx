import React from "react";
import { Calendar } from "lucide-react";
import { formatThousandsInput } from "./helpers";

interface AuthorizationAndOfferFieldsProps {
  selectedTemplateId: string;
  rentalAddress: string;
  setRentalAddress: (v: string) => void;
  authPropertyCategory: string;
  setAuthPropertyCategory: (v: string) => void;
  authPropertyCategoryOther: string;
  setAuthPropertyCategoryOther: (v: string) => void;
  clientAddress: string;
  setClientAddress: (v: string) => void;
  brokerAddress: string;
  setBrokerAddress: (v: string) => void;
  authorizedPersonIdentity: string;
  setAuthorizedPersonIdentity: (v: string) => void;
  rentPriceInput: string;
  setRentPriceInput: (v: string) => void;
  rentCurrency: string;
  setRentCurrency: (v: string) => void;
  rentPaymentMethod: string;
  setRentPaymentMethod: (v: string) => void;
  depositAmount: string;
  setDepositAmount: (v: string) => void;
  authServiceFeePayer: string;
  setAuthServiceFeePayer: (v: string) => void;
  authServiceFeeReceiver: string;
  setAuthServiceFeeReceiver: (v: string) => void;
  authShowingDayType: string;
  setAuthShowingDayType: (v: string) => void;
  authShowingHours: string;
  setAuthShowingHours: (v: string) => void;
  authDurationDays: string;
  setAuthDurationDays: (v: string) => void;
  authPropertyTypeFeatures: string;
  setAuthPropertyTypeFeatures: (v: string) => void;
  authAdvancePayment: string;
  setAuthAdvancePayment: (v: string) => void;
  authAnnualIncreaseRate: string;
  setAuthAnnualIncreaseRate: (v: string) => void;
  authTenantCriteria: string;
  setAuthTenantCriteria: (v: string) => void;
  contractDuration: string;
  setContractDuration: (v: string) => void;
  authCopiesCount: string;
  setAuthCopiesCount: (v: string) => void;
  kocanNo: string;
  setKocanNo: (v: string) => void;
  rentalDistrict: string;
  setRentalDistrict: (v: string) => void;
  rentalTownVillage: string;
  setRentalTownVillage: (v: string) => void;
  adaNo: string;
  setAdaNo: (v: string) => void;
  paftaNo: string;
  setPaftaNo: (v: string) => void;
  parselNo: string;
  setParselNo: (v: string) => void;
  salePriceInput: string;
  setSalePriceInput: (v: string) => void;
  saleCurrency: string;
  setSaleCurrency: (v: string) => void;
  witness1Name: string;
  setWitness1Name: (v: string) => void;
  witness1Identity: string;
  setWitness1Identity: (v: string) => void;
  witness2Name: string;
  setWitness2Name: (v: string) => void;
  witness2Identity: string;
  setWitness2Identity: (v: string) => void;
  evictionDate: string;
  setEvictionDate: (v: string) => void;
  // Offer letter
  offerPropertyNature: string;
  setOfferPropertyNature: (v: string) => void;
  viewingDate: string;
  setViewingDate: (v: string) => void;
  offerPriceInput: string;
  setOfferPriceInput: (v: string) => void;
  offerCurrency: string;
  setOfferCurrency: (v: string) => void;
  formattedOfferPriceLabel: string;
  offerValidityPeriod: string;
  setOfferValidityPeriod: (v: string) => void;
  agentAndCompany: string;
  setAgentAndCompany: (v: string) => void;
  offerPropertyDetails: string;
  setOfferPropertyDetails: (v: string) => void;
  offerFreeNotes: string;
  setOfferFreeNotes: (v: string) => void;
}

export const AuthorizationAndOfferFields: React.FC<AuthorizationAndOfferFieldsProps> = ({
  selectedTemplateId,
  rentalAddress,
  setRentalAddress,
  authPropertyCategory,
  setAuthPropertyCategory,
  authPropertyCategoryOther,
  setAuthPropertyCategoryOther,
  clientAddress,
  setClientAddress,
  brokerAddress,
  setBrokerAddress,
  authorizedPersonIdentity,
  setAuthorizedPersonIdentity,
  rentPriceInput,
  setRentPriceInput,
  rentCurrency,
  setRentCurrency,
  rentPaymentMethod,
  setRentPaymentMethod,
  depositAmount,
  setDepositAmount,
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
  contractDuration,
  setContractDuration,
  authCopiesCount,
  setAuthCopiesCount,
  kocanNo,
  setKocanNo,
  rentalDistrict,
  setRentalDistrict,
  rentalTownVillage,
  setRentalTownVillage,
  adaNo,
  setAdaNo,
  paftaNo,
  setPaftaNo,
  parselNo,
  setParselNo,
  salePriceInput,
  setSalePriceInput,
  saleCurrency,
  setSaleCurrency,
  witness1Name,
  setWitness1Name,
  witness1Identity,
  setWitness1Identity,
  witness2Name,
  setWitness2Name,
  witness2Identity,
  setWitness2Identity,
  evictionDate,
  setEvictionDate,
  offerPropertyNature,
  setOfferPropertyNature,
  viewingDate,
  setViewingDate,
  offerPriceInput,
  setOfferPriceInput,
  offerCurrency,
  setOfferCurrency,
  formattedOfferPriceLabel,
  offerValidityPeriod,
  setOfferValidityPeriod,
  agentAndCompany,
  setAgentAndCompany,
  offerPropertyDetails,
  setOfferPropertyDetails,
  offerFreeNotes,
  setOfferFreeNotes,
}) => {
  return (
    <>
      {(selectedTemplateId === "rental_authorization" ||
        selectedTemplateId === "exclusivity_agreement" ||
        selectedTemplateId === "sales_authorization") && (
        <div className="p-3 bg-emerald-50/80 border-2 border-emerald-300 rounded-xl space-y-2.5 mt-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-950">
              {selectedTemplateId === "exclusivity_agreement"
                ? "2 & 3. Kiralık Gayrimenkul Tek Yetkili Kiralama Bilgileri"
                : selectedTemplateId === "sales_authorization"
                ? "2 & 3. Satılık Gayrimenkul Yetkili Satış Sözleşmesi (Hizmet Bedeli Eklenerek)"
                : "3. Sözleşmenin Konusu (Taşınmazın Adresi & Cinsi) ve Yetki Şartları"}
            </span>
            <span className="text-[9px] font-black bg-slate-900 text-emerald-400 px-2 py-0.5 rounded uppercase shrink-0">
              Mülk Adresi Esaslı
            </span>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-900">
              {selectedTemplateId === "rental_authorization"
                ? "Taşınmazın Açık Adresi * (İlan açıklaması değil, mülkün gerçek adresi)"
                : "2- Gayrimenkulün Adresi * (İlan açıklaması değil, mülkün gerçek adresi)"}
            </label>
            <input
              type="text"
              className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950 focus:outline-none focus:border-emerald-600"
              placeholder="Örn: Ortaköy Mah. Şehit Gazeteci Hasan Tahsin Cad. No:14 Lefkoşa / KKTC"
              value={rentalAddress}
              onChange={(e) => setRentalAddress(e.target.value)}
            />
          </div>

          {selectedTemplateId === "exclusivity_agreement" ? (
            <div className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-900">
                    2- Gayrimenkulün Çeşidi *
                  </label>
                  <select
                    className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950 focus:outline-none focus:border-emerald-600"
                    value={authPropertyCategory}
                    onChange={(e) => setAuthPropertyCategory(e.target.value)}
                  >
                    <option value="EV">EV</option>
                    <option value="APT.DAİRESİ">APT.DAİRESİ</option>
                    <option value="BİNA">BİNA</option>
                    <option value="DEPO">DEPO</option>
                    <option value="BÜRO">BÜRO</option>
                    <option value="DÜKKAN">DÜKKAN</option>
                    <option value="DİĞER">DİĞER</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-900">
                    Diğer / Oda & Detay Açıklaması
                  </label>
                  <input
                    type="text"
                    className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950 focus:outline-none focus:border-emerald-600"
                    placeholder="Örn: 3+1 Eşyalı Daire / İkiz Villa"
                    value={authPropertyCategoryOther}
                    onChange={(e) => setAuthPropertyCategoryOther(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-900">
                    1- Gayrimenkul Sahibinin Adresi
                  </label>
                  <input
                    type="text"
                    className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950 focus:outline-none focus:border-emerald-600"
                    placeholder="Mülk sahibinin ikamet / tebligat adresi..."
                    value={clientAddress}
                    onChange={(e) => setClientAddress(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-900">
                    Komisyoncu Adresi & K/P/MŞ No
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      className="flex-1 min-w-0 bg-white border-2 border-slate-300 px-2 py-1.5 rounded-lg text-xs font-bold text-slate-950"
                      placeholder="Komisyoncu Adresi"
                      value={brokerAddress}
                      onChange={(e) => setBrokerAddress(e.target.value)}
                    />
                    <input
                      type="text"
                      className="w-24 bg-white border-2 border-slate-300 px-2 py-1.5 rounded-lg text-xs font-black text-slate-950 shrink-0"
                      placeholder="K/P/MŞ No"
                      value={authorizedPersonIdentity}
                      onChange={(e) => setAuthorizedPersonIdentity(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1.5 border-t border-emerald-300">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-900">
                    3- Minimum Kira Bedeli (/ ay) *
                  </label>
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      inputMode="numeric"
                      className="flex-1 min-w-0 bg-white border-2 border-slate-300 px-2 py-1.5 rounded-lg text-xs font-black text-slate-950"
                      placeholder="25.000"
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
                  <label className="text-[10px] font-black text-slate-900">3- Ödeme Şekli</label>
                  <input
                    type="text"
                    className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                    placeholder="Örn: Aylık Peşin / 6 Aylık Peşin"
                    value={rentPaymentMethod}
                    onChange={(e) => setRentPaymentMethod(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-900">3- Depozit</label>
                  <input
                    type="text"
                    className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                    placeholder="Örn: 2 Kira Depozito"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-900">
                    3- Hizmet Bedelini Ödeyecek Taraf (... tarafından)
                  </label>
                  <input
                    type="text"
                    className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                    placeholder="Örn: Kiraya Veren / Mülk Sahibi Adı"
                    value={authServiceFeePayer}
                    onChange={(e) => setAuthServiceFeePayer(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-900">
                    3- Hizmet Bedelini Alacak Komisyoncu (...&apos;a ödenecektir)
                  </label>
                  <input
                    type="text"
                    className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                    placeholder="Örn: Rodel Investment - Emrah CEYHAN"
                    value={authServiceFeeReceiver}
                    onChange={(e) => setAuthServiceFeeReceiver(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-900">
                    3- Gösterim Zamanı
                  </label>
                  <select
                    className="w-full bg-white border-2 border-slate-300 px-2 py-1.5 rounded-lg text-xs font-black text-slate-950"
                    value={authShowingDayType}
                    onChange={(e) => setAuthShowingDayType(e.target.value)}
                  >
                    <option value="TÜMÜ">TÜMÜ (Hafta İçi + Sonu)</option>
                    <option value="HAFTA İÇİ">HAFTA İÇİ</option>
                    <option value="HAFTA SONU">HAFTA SONU</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-900">
                    Gösterim Saatleri (SAAT)
                  </label>
                  <input
                    type="text"
                    className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                    placeholder="Örn: 09:00 - 18:00"
                    value={authShowingHours}
                    onChange={(e) => setAuthShowingHours(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-900">
                    5- Yetki Süresi (Gün)
                  </label>
                  <input
                    type="text"
                    className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                    placeholder="Örn: 90 (Doksan)"
                    value={authDurationDays}
                    onChange={(e) => setAuthDurationDays(e.target.value)}
                  />
                </div>
              </div>

              <div className="pt-1.5 border-t border-emerald-300 space-y-1.5">
                <span className="text-[10px] font-black text-slate-900 uppercase">
                  Şahitler (İmza Altı)
                </span>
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
          ) : selectedTemplateId === "rental_authorization" ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-900">
                    Taşınmazın Cinsi ve Özellikleri *
                  </label>
                  <input
                    type="text"
                    className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950 focus:outline-none focus:border-emerald-600"
                    placeholder="Örn: 3+1 Eşyalı Daire / Müstakil Villa / Arsa"
                    value={authPropertyTypeFeatures}
                    onChange={(e) => setAuthPropertyTypeFeatures(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-900">
                    Kiraya Veren Adresi
                  </label>
                  <input
                    type="text"
                    className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950 focus:outline-none focus:border-emerald-600"
                    placeholder="Mülk sahibinin tebligat / ikamet adresi..."
                    value={clientAddress}
                    onChange={(e) => setClientAddress(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-[10px] font-black text-slate-900">
                    Emlak Komisyoncusu (Tellal) Adresi
                  </label>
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
                    Tellal K / P / MŞ No
                  </label>
                  <input
                    type="text"
                    className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                    placeholder="1170237140"
                    value={authorizedPersonIdentity}
                    onChange={(e) => setAuthorizedPersonIdentity(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1.5 border-t border-emerald-300">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-900">
                    a) Talep Edilen Kira Bedeli *
                  </label>
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      inputMode="numeric"
                      className="flex-1 min-w-0 bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                      placeholder="25.000"
                      value={rentPriceInput}
                      onChange={(e) => setRentPriceInput(formatThousandsInput(e.target.value))}
                    />
                    <select
                      className="w-20 bg-slate-900 text-white border-2 border-slate-900 px-1.5 py-1.5 rounded-lg text-xs font-black shrink-0"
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
                  <label className="text-[10px] font-black text-slate-900">
                    b) Güvence Bedeli (Depozito)
                  </label>
                  <input
                    type="text"
                    className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                    placeholder="Örn: 2 Aylık Kira Bedeli veya 1.000 GBP"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-900">c) Peşinat Şartı</label>
                  <input
                    type="text"
                    className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                    placeholder="Örn: 1 Aylık Kira Peşin / 6 Aylık Peşin"
                    value={authAdvancePayment}
                    onChange={(e) => setAuthAdvancePayment(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-900">
                    d) Yıllık Artış Oranı
                  </label>
                  <input
                    type="text"
                    className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                    placeholder="Örn: %10 veya TÜFE Oranında"
                    value={authAnnualIncreaseRate}
                    onChange={(e) => setAuthAnnualIncreaseRate(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-900">
                  B) Kiracı Adayında Aranılacak Başlıca Özellikler
                </label>
                <input
                  type="text"
                  className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950"
                  placeholder="Örn: Düzenli gelir sahibi, kurumsal çalışan veya aile"
                  value={authTenantCriteria}
                  onChange={(e) => setAuthTenantCriteria(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-900">
                    C) Sözleşme Süresi (Ay)
                  </label>
                  <input
                    type="text"
                    className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                    placeholder="Örn: 6 (Altı)"
                    value={contractDuration}
                    onChange={(e) => setContractDuration(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-900">
                    J) Düzenlenen Nüsha Sayısı
                  </label>
                  <input
                    type="text"
                    className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                    placeholder="Örn: 2 (İki)"
                    value={authCopiesCount}
                    onChange={(e) => setAuthCopiesCount(e.target.value)}
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-900">
                    2- Gayrimenkulün Çeşidi *
                  </label>
                  <select
                    className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950 focus:outline-none focus:border-emerald-600"
                    value={authPropertyCategory}
                    onChange={(e) => setAuthPropertyCategory(e.target.value)}
                  >
                    <option value="EV">EV</option>
                    <option value="APT.DAİRESİ">APT.DAİRESİ</option>
                    <option value="BİNA">BİNA</option>
                    <option value="DEPO">DEPO</option>
                    <option value="BÜRO">BÜRO</option>
                    <option value="DÜKKAN">DÜKKAN</option>
                    <option value="DİĞER">DİĞER</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-900">
                    Diğer / Oda & Detay Açıklaması
                  </label>
                  <input
                    type="text"
                    className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950 focus:outline-none focus:border-emerald-600"
                    placeholder="Örn: 3+1 Daire / Müstakil Villa / Arsa"
                    value={authPropertyCategoryOther}
                    onChange={(e) => setAuthPropertyCategoryOther(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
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
                  <label className="text-[10px] font-black text-slate-900">Kaza</label>
                  <input
                    type="text"
                    className="w-full bg-white border border-slate-300 px-2 py-1 rounded-lg text-xs font-bold text-slate-950"
                    placeholder="Örn: Girne"
                    value={rentalDistrict}
                    onChange={(e) => setRentalDistrict(e.target.value)}
                  />
                </div>
                <div className="space-y-0.5">
                  <label className="text-[10px] font-black text-slate-900">Mahalle</label>
                  <input
                    type="text"
                    className="w-full bg-white border border-slate-300 px-2 py-1 rounded-lg text-xs font-bold text-slate-950"
                    placeholder="Örn: Karakum"
                    value={rentalTownVillage}
                    onChange={(e) => setRentalTownVillage(e.target.value)}
                  />
                </div>
                <div className="space-y-0.5">
                  <label className="text-[10px] font-black text-slate-900">Ada</label>
                  <input
                    type="text"
                    className="w-full bg-white border border-slate-300 px-2 py-1 rounded-lg text-xs font-bold text-slate-950"
                    placeholder="Ada"
                    value={adaNo}
                    onChange={(e) => setAdaNo(e.target.value)}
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-900">
                    1- Gayrimenkul Sahibinin Adresi
                  </label>
                  <input
                    type="text"
                    className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950 focus:outline-none focus:border-emerald-600"
                    placeholder="Mülk sahibinin ikamet / tebligat adresi..."
                    value={clientAddress}
                    onChange={(e) => setClientAddress(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-900">
                    Komisyoncu Adresi & P./K./MŞ. No
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      className="flex-1 min-w-0 bg-white border-2 border-slate-300 px-2 py-1.5 rounded-lg text-xs font-bold text-slate-950"
                      placeholder="Komisyoncu Adresi"
                      value={brokerAddress}
                      onChange={(e) => setBrokerAddress(e.target.value)}
                    />
                    <input
                      type="text"
                      className="w-24 bg-white border-2 border-slate-300 px-2 py-1.5 rounded-lg text-xs font-black text-slate-950 shrink-0"
                      placeholder="P./K./MŞ. No"
                      value={authorizedPersonIdentity}
                      onChange={(e) => setAuthorizedPersonIdentity(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1.5 border-t border-emerald-300">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-900">
                    3- Gayrimenkulün Minimum Satış Bedeli *
                  </label>
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      inputMode="numeric"
                      className="flex-1 min-w-0 bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                      placeholder="125.000"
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
                    5- Yetki Süresi (Gün)
                  </label>
                  <input
                    type="text"
                    className="w-full bg-white border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950"
                    placeholder="Örn: 90 (Doksan)"
                    value={authDurationDays}
                    onChange={(e) => setAuthDurationDays(e.target.value)}
                  />
                </div>
              </div>

              <div className="pt-1.5 border-t border-emerald-300 space-y-1.5">
                <span className="text-[10px] font-black text-slate-900 uppercase">
                  Şahitler (İmza Altı)
                </span>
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
        </div>
      )}

      {selectedTemplateId === "eviction_undertaking" && (
        <div className="space-y-1 mt-1">
          <label className="text-[10px] font-black text-slate-900 ml-0.5">Tahliye Tarihi</label>
          <div className="relative">
            <Calendar className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
            <input
              type="date"
              className="w-full bg-white border-2 border-slate-300 pl-9 pr-3 py-2 rounded-xl text-xs font-black text-slate-950 focus:outline-none focus:border-indigo-600"
              value={evictionDate}
              onChange={(e) => setEvictionDate(e.target.value)}
            />
          </div>
        </div>
      )}

      {selectedTemplateId === "offer_letter" && (
        <div className="space-y-2.5 mt-1 p-3 bg-amber-50/70 border-2 border-amber-300 rounded-xl">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-950">
              Teklif Bilgileri
            </span>
            <span className="text-[9px] font-black bg-amber-400 text-slate-950 px-2 py-0.5 rounded uppercase">
              Teklif
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900 ml-0.5">Mülk Niteliği</label>
              <select
                className="w-full bg-white border-2 border-slate-300 px-2.5 py-2 rounded-xl text-xs font-black text-slate-950 focus:outline-none focus:border-indigo-600"
                value={offerPropertyNature}
                onChange={(e) => setOfferPropertyNature(e.target.value)}
              >
                <option value="Arsa">Arsa</option>
                <option value="Daire">Daire</option>
                <option value="Villa">Villa</option>
                <option value="Müstakil Ev">Müstakil Ev</option>
                <option value="Ticari Gayrimenkul">Ticari Mülk</option>
                <option value="Gayrimenkul">Gayrimenkul</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900 ml-0.5">Gezi Tarihi</label>
              <input
                type="date"
                className="w-full bg-white border-2 border-slate-300 px-2.5 py-2 rounded-xl text-xs font-black text-slate-950 focus:outline-none focus:border-indigo-600"
                value={viewingDate}
                onChange={(e) => setViewingDate(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-900 ml-0.5">
              Teklif Fiyatı *
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                inputMode="numeric"
                className="flex-1 bg-white border-2 border-indigo-400 px-3 py-2 rounded-xl text-sm font-black text-slate-950 focus:outline-none focus:border-indigo-600"
                placeholder="Örn: 98.000"
                value={offerPriceInput}
                onChange={(e) => setOfferPriceInput(formatThousandsInput(e.target.value))}
              />
              <select
                className="w-20 bg-slate-900 text-white border-2 border-slate-900 px-2 py-2 rounded-xl text-xs font-black focus:outline-none shrink-0"
                value={offerCurrency}
                onChange={(e) => setOfferCurrency(e.target.value)}
              >
                <option value="GBP">GBP</option>
                <option value="EUR">EUR</option>
                <option value="USD">USD</option>
                <option value="TRY">TRY</option>
              </select>
            </div>
            <p className="text-[10px] font-bold text-indigo-900 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-200 truncate">
              {formattedOfferPriceLabel}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900 ml-0.5">
                Geçerlilik Süresi
              </label>
              <input
                type="text"
                className="w-full bg-white border-2 border-slate-300 px-3 py-2 rounded-xl text-xs font-black text-slate-950 focus:outline-none focus:border-indigo-600"
                placeholder="Örn: 7 (yedi) gün"
                value={offerValidityPeriod}
                onChange={(e) => setOfferValidityPeriod(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900 ml-0.5">
                Aracı Emlakçı / Şirket
              </label>
              <input
                type="text"
                className="w-full bg-white border-2 border-slate-300 px-3 py-2 rounded-xl text-xs font-black text-slate-950 focus:outline-none focus:border-indigo-600"
                placeholder="Örn: Emrah CEYHAN"
                value={agentAndCompany}
                onChange={(e) => setAgentAndCompany(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-900 ml-0.5">
              Adres & Parsel Bilgileri
            </label>
            <textarea
              rows={2}
              className="w-full bg-white border-2 border-slate-300 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-950 focus:outline-none focus:border-indigo-600"
              placeholder="Bölge, koçan, pafta, parsel bilgileri..."
              value={offerPropertyDetails}
              onChange={(e) => setOfferPropertyDetails(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-900 ml-0.5">Ek Koşul / Not</label>
            <input
              type="text"
              className="w-full bg-white border-2 border-slate-300 px-3 py-2 rounded-xl text-xs font-bold text-slate-950 focus:outline-none focus:border-indigo-600"
              placeholder="Opsiyonel ek şart..."
              value={offerFreeNotes}
              onChange={(e) => setOfferFreeNotes(e.target.value)}
            />
          </div>
        </div>
      )}
    </>
  );
};
