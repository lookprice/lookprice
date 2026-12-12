import React from "react";
import { FileText, ChevronDown, ChevronUp, Check, User } from "lucide-react";
import { ContractTemplate } from "../../utils/contractTemplates";
import { RealEstateProperty } from "../../types";
import { getTemplateBadge } from "./helpers";

interface TemplateSelectorAndPartiesProps {
  property: RealEstateProperty;
  filteredTemplates: ContractTemplate[];
  selectedTemplateId: string;
  isTemplateSelectorOpen: boolean;
  setIsTemplateSelectorOpen: React.Dispatch<React.SetStateAction<boolean>>;
  handleSelectTemplate: (templateId: string) => void;
  isOwnerAuthContract: boolean;
  isBilateralContract: boolean;
  // 1st party
  clientName: string;
  setClientName: (v: string) => void;
  setSigningName: (v: string) => void;
  clientIdentity: string;
  setClientIdentity: (v: string) => void;
  buyerIdType: string;
  setBuyerIdType: (v: string) => void;
  clientPhone: string;
  setClientPhone: (v: string) => void;
  commissionRate: string;
  setCommissionRate: (v: string) => void;
  contractDate: string;
  setContractDate: (v: string) => void;
  // 2nd party
  ownerName: string;
  setOwnerName: (v: string) => void;
  setSellerSigningName: (v: string) => void;
  ownerPhone: string;
  setOwnerPhone: (v: string) => void;
  sellerIdentity: string;
  setSellerIdentity: (v: string) => void;
  sellerIdType: string;
  setSellerIdType: (v: string) => void;
}

export const TemplateSelectorAndParties: React.FC<TemplateSelectorAndPartiesProps> = ({
  property,
  filteredTemplates,
  selectedTemplateId,
  isTemplateSelectorOpen,
  setIsTemplateSelectorOpen,
  handleSelectTemplate,
  isOwnerAuthContract,
  isBilateralContract,
  clientName,
  setClientName,
  setSigningName,
  clientIdentity,
  setClientIdentity,
  buyerIdType,
  setBuyerIdType,
  clientPhone,
  setClientPhone,
  commissionRate,
  setCommissionRate,
  contractDate,
  setContractDate,
  ownerName,
  setOwnerName,
  setSellerSigningName,
  ownerPhone,
  setOwnerPhone,
  sellerIdentity,
  setSellerIdentity,
  sellerIdType,
  setSellerIdType,
}) => {
  const activeTpl =
    filteredTemplates.find((t) => t.id === selectedTemplateId) || filteredTemplates[0];
  const activeTitle = activeTpl
    ? activeTpl.id === "exclusivity_agreement"
      ? "Kiralık Tek Yetki Sözleşmesi"
      : activeTpl.titleTr
    : "Sözleşme";
  const activeBadge = getTemplateBadge(selectedTemplateId);

  const showBuyerIdType = [
    "sales_brokerage",
    "sales_deposit_agreement",
    "escrow_deposit_agreement",
    "property_reservation_deposit",
    "rental_agreement",
    "rental_deposit_agreement",
  ].includes(selectedTemplateId);

  return (
    <>
      {/* Template Selector (Açılır-Kapanır / Collapsible Selector) */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
            <span>1. Sözleşme Şablonu</span>
            <span className="text-[9px] font-bold bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded-md">
              {filteredTemplates.length} Tip
            </span>
          </span>
          <button
            type="button"
            onClick={() => setIsTemplateSelectorOpen((prev) => !prev)}
            className="text-[10px] font-black text-indigo-700 hover:text-indigo-950 flex items-center gap-1 cursor-pointer transition-colors"
          >
            <span>{isTemplateSelectorOpen ? "Listeyi Gizle" : "Şablon Değiştir"}</span>
            {isTemplateSelectorOpen ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* Seçili Şablonun Kompakt Kartı */}
        <button
          type="button"
          onClick={() => setIsTemplateSelectorOpen((prev) => !prev)}
          className={`w-full px-3 py-2 rounded-xl flex items-center justify-between gap-2 transition-all text-left border-2 cursor-pointer shadow-xs ${
            isTemplateSelectorOpen
              ? "bg-slate-900 border-indigo-500 text-white ring-2 ring-indigo-500/20"
              : "bg-slate-900 border-slate-900 text-white hover:bg-slate-800"
          }`}
          title="Sözleşme şablonları listesini aç/kapat"
        >
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-4 h-4 shrink-0 text-amber-400" />
            <div className="min-w-0">
              <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider leading-none">
                Aktif Şablon
              </div>
              <h5 className="text-xs font-black leading-snug truncate mt-0.5 text-white">
                {activeTitle}
              </h5>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {activeBadge && (
              <span
                className={`text-[9px] font-black px-1.5 py-0.5 rounded uppercase ${activeBadge.bg}`}
              >
                {activeBadge.label}
              </span>
            )}
            <div className="p-1 rounded-lg bg-slate-800 text-slate-300">
              {isTemplateSelectorOpen ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </div>
          </div>
        </button>

        {/* Açılır Sözleşme Listesi */}
        {isTemplateSelectorOpen && (
          <div className="p-1.5 bg-slate-100 border-2 border-slate-300 rounded-2xl space-y-1 shadow-md max-h-64 sm:max-h-72 overflow-y-auto">
            <div className="text-[9px] font-black uppercase tracking-wider text-slate-500 px-2 py-0.5 flex items-center justify-between">
              <span>Kullanılabilir Sözleşmeler ({filteredTemplates.length})</span>
              <span>Seçmek İçin Tıklayın</span>
            </div>
            {filteredTemplates.map((template) => {
              const displayTitleTr =
                template.id === "exclusivity_agreement"
                  ? "Kiralık Tek Yetki Sözleşmesi"
                  : template.titleTr;
              const isSelected = selectedTemplateId === template.id;
              const badge = getTemplateBadge(template.id);

              return (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => {
                    handleSelectTemplate(template.id);
                    setIsTemplateSelectorOpen(false);
                  }}
                  className={`w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 transition-all text-left border cursor-pointer ${
                    isSelected
                      ? "bg-slate-900 border-slate-900 text-white shadow-xs"
                      : "bg-white border-slate-200 text-slate-900 hover:bg-slate-200/80 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText
                      className={`w-4 h-4 shrink-0 ${
                        isSelected ? "text-amber-400" : "text-slate-500"
                      }`}
                    />
                    <h5 className="text-xs font-black leading-tight truncate">{displayTitleTr}</h5>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {badge && (
                      <span
                        className={`text-[9px] font-black px-1.5 py-0.5 rounded uppercase ${
                          isSelected ? "bg-amber-400 text-slate-950" : badge.bg
                        }`}
                      >
                        {badge.label}
                      </span>
                    )}
                    {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 1. İMZA (ÖNCELİKLİ TARAF) */}
      <div className="p-3 bg-white border-2 border-indigo-200 rounded-xl space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-black text-indigo-950 uppercase tracking-wider">
            {isOwnerAuthContract
              ? "MÜLK SAHİBİ BİLGİLERİ"
              : selectedTemplateId === "rental_agreement" ||
                selectedTemplateId === "eviction_undertaking"
              ? "KİRACI BİLGİLERİ"
              : "ALICI / MÜŞTERİ BİLGİLERİ"}
          </span>
          <span className="text-[9px] font-black bg-indigo-600 text-white px-2 py-0.5 rounded">
            1. İmza (Öncelikli)
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2">
          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-900">
              {isOwnerAuthContract
                ? "Mülk Sahibi Adı Soyadı *"
                : selectedTemplateId === "rental_agreement" ||
                  selectedTemplateId === "eviction_undertaking"
                ? "Kiracı Adı Soyadı *"
                : "Alıcı Adı Soyadı *"}
            </label>
            <div className="relative">
              <User className="absolute left-2.5 top-2 w-4 h-4 text-slate-500" />
              <input
                type="text"
                className="w-full bg-slate-50 border-2 border-slate-300 pl-8 pr-3 py-1.5 rounded-lg text-xs font-black text-slate-950 focus:outline-none focus:border-indigo-600"
                placeholder={
                  isOwnerAuthContract
                    ? "Örn: AYSIN YILMAÇ"
                    : selectedTemplateId === "rental_agreement"
                    ? "Örn: KIVANÇ KÖKLÜ"
                    : "Örn: NEVZAT GÜNGÖR"
                }
                value={clientName}
                onChange={(e) => {
                  setClientName(e.target.value);
                  setSigningName(e.target.value);
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">
                {isOwnerAuthContract ? "Mülk Sahibi Kimlik / Pasaport No" : "Kimlik / Pasaport No *"}
              </label>
              <input
                type="text"
                className="w-full bg-slate-50 border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950 focus:outline-none focus:border-indigo-600"
                placeholder={
                  selectedTemplateId === "rental_agreement" ? "Örn: 26710811422" : "Örn: 213066"
                }
                value={clientIdentity}
                onChange={(e) => setClientIdentity(e.target.value)}
              />
            </div>

            {showBuyerIdType && (
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-900">
                  Kimlik / Pasaport Türü
                </label>
                <select
                  className="w-full bg-slate-50 border-2 border-slate-300 px-2 py-1.5 rounded-lg text-xs font-black text-slate-950 focus:outline-none focus:border-indigo-600"
                  value={buyerIdType}
                  onChange={(e) => setBuyerIdType(e.target.value)}
                >
                  <option value="PASAPORT">PASAPORT</option>
                  <option value="TC kimlik">TC kimlik</option>
                  <option value="KKTC kimlik">KKTC kimlik</option>
                  <option value="KKTC KİMLİK">KKTC KİMLİK</option>
                  <option value="TC KİMLİK">TC KİMLİK</option>
                </select>
              </div>
            )}

            <div className={showBuyerIdType ? "space-y-1" : "space-y-1 sm:col-span-2"}>
              <label className="text-[10px] font-black text-slate-900">
                {isOwnerAuthContract
                  ? "Mülk Sahibi Telefon (WhatsApp) *"
                  : selectedTemplateId === "rental_agreement" ||
                    selectedTemplateId === "rental_deposit_agreement" ||
                    selectedTemplateId === "eviction_undertaking"
                  ? "Kiracı Telefon (WhatsApp) *"
                  : "Alıcı Telefon (WhatsApp) *"}
              </label>
              <input
                type="text"
                className="w-full bg-slate-50 border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950 focus:outline-none focus:border-indigo-600"
                placeholder="Örn: 0548 863 89 31"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {(property.listing_intent === "rent" ||
              selectedTemplateId === "rental_authorization") &&
            selectedTemplateId !== "exclusivity_agreement" ? (
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-900">Hizmet Komisyonu</label>
                <input
                  type="text"
                  className="w-full bg-slate-50 border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950 focus:outline-none focus:border-indigo-600"
                  placeholder="1 Aylık Kira"
                  value={commissionRate}
                  onChange={(e) => setCommissionRate(e.target.value)}
                />
              </div>
            ) : (
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-900">
                  Emlak Komisyonu (%)
                </label>
                <div className="flex items-center gap-1.5">
                  <div className="relative w-20 shrink-0">
                    <span className="absolute left-2.5 top-1.5 text-xs text-slate-600 font-black">
                      %
                    </span>
                    <input
                      type="number"
                      className="w-full bg-slate-50 border-2 border-slate-300 pl-6 pr-2 py-1.5 rounded-lg text-xs font-black text-slate-950 focus:outline-none focus:border-indigo-600"
                      placeholder="5"
                      min="1"
                      max="15"
                      value={commissionRate}
                      onChange={(e) => setCommissionRate(e.target.value)}
                    />
                  </div>
                  <span className="text-[10px] font-bold text-slate-600 truncate">
                    Sözleşme Günü
                  </span>
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">Sözleşme Tarihi</label>
              <input
                type="date"
                className="w-full bg-slate-50 border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950 focus:outline-none focus:border-indigo-600"
                value={contractDate}
                onChange={(e) => setContractDate(e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 2. İMZA (FİNAL ONAY TARAF) */}
      {isBilateralContract && (
        <div className="p-3 bg-white border-2 border-slate-300 rounded-xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black text-slate-900 uppercase tracking-wider">
              {isOwnerAuthContract || selectedTemplateId === "rental_deposit_agreement"
                ? "EMLAK KOMİSYONCUSU / ARACI OFİS BİLGİLERİ"
                : selectedTemplateId === "rental_agreement"
                ? "KİRAYA VEREN (MÜLK SAHİBİ) BİLGİLERİ"
                : "SATICI / MÜLK SAHİBİ BİLGİLERİ"}
            </span>
            <span className="text-[9px] font-black bg-slate-900 text-amber-400 px-2 py-0.5 rounded">
              2. İmza (Final)
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">
                {isOwnerAuthContract || selectedTemplateId === "rental_deposit_agreement"
                  ? "Emlak Komisyoncusu / Yetkili *"
                  : selectedTemplateId === "rental_agreement"
                  ? "Kiraya Veren Adı Soyadı *"
                  : "Satıcı Adı Soyadı *"}
              </label>
              <input
                type="text"
                className="w-full bg-slate-50 border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950 focus:outline-none focus:border-indigo-600"
                placeholder={
                  isOwnerAuthContract || selectedTemplateId === "rental_deposit_agreement"
                    ? "Örn: Rodel Investment - Emrah CEYHAN"
                    : selectedTemplateId === "rental_agreement"
                    ? "Örn: TUNCEL SOYCAN"
                    : "Örn: İMAM YILDIRIM"
                }
                value={ownerName}
                onChange={(e) => {
                  setOwnerName(e.target.value);
                  setSellerSigningName(e.target.value);
                }}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-900">
                {isOwnerAuthContract
                  ? "Ofis / Yetkili Telefon (WhatsApp)"
                  : selectedTemplateId === "rental_agreement"
                  ? "Kiraya Veren Telefon"
                  : "Satıcı Telefon (WhatsApp)"}
              </label>
              <input
                type="text"
                className="w-full bg-slate-50 border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950 focus:outline-none focus:border-indigo-600"
                placeholder="Örn: 0548 839 4982"
                value={ownerPhone}
                onChange={(e) => setOwnerPhone(e.target.value)}
              />
            </div>
          </div>
          {(selectedTemplateId === "sales_brokerage" ||
            selectedTemplateId === "rental_agreement") && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-900">
                  Kimlik / Pasaport No
                </label>
                <input
                  type="text"
                  className="w-full bg-slate-50 border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-black text-slate-950 focus:outline-none focus:border-indigo-600"
                  placeholder={
                    selectedTemplateId === "rental_agreement"
                      ? "Örn: 2150296214"
                      : "Örn: 2010390619"
                  }
                  value={sellerIdentity}
                  onChange={(e) => setSellerIdentity(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-900">Kimlik Türü</label>
                <select
                  className="w-full bg-slate-50 border-2 border-slate-300 px-2 py-1.5 rounded-lg text-xs font-black text-slate-950 focus:outline-none focus:border-indigo-600"
                  value={sellerIdType}
                  onChange={(e) => setSellerIdType(e.target.value)}
                >
                  <option value="KKTC kimlik">KKTC kimlik</option>
                  <option value="KKTC Kimlik Kartı">KKTC Kimlik Kartı</option>
                  <option value="TC kimlik">TC kimlik</option>
                  <option value="TC Kimlik Kartı">TC Kimlik Kartı</option>
                  <option value="Pasaport">Pasaport</option>
                </select>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
};
