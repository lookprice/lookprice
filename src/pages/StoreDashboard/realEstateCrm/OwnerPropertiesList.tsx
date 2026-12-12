import React from "react";
import { Building, MapPin, Eye, FileSignature, FileCheck } from "lucide-react";
import { RealEstateContact } from "../../../types";
import { AuthContractTemplateId, isPropertyRental } from "./crmHelpers";

interface OwnerPropertiesListProps {
  contact: RealEstateContact;
  linkedProps: any[];
  isAutomotive: boolean;
  compact?: boolean;
  onInspectProperty: (prop: any) => void;
  onOpenOwnerAuthContract: (
    contact: RealEstateContact,
    property: any,
    templateId: AuthContractTemplateId,
    forcedIntent?: "rent" | "sale"
  ) => void;
}

export const OwnerPropertiesList: React.FC<OwnerPropertiesListProps> = ({
  contact,
  linkedProps,
  isAutomotive,
  compact = false,
  onInspectProperty,
  onOpenOwnerAuthContract,
}) => {
  if (isAutomotive) return null;

  if (linkedProps.length === 0) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-200/80">
        <span className="text-[10px] font-bold text-slate-500">Henüz bağlı portföy ilanı yok</span>
        <div className="flex items-center gap-1 flex-wrap">
          <button
            type="button"
            onClick={() => onOpenOwnerAuthContract(contact, null, "sales_authorization", "sale")}
            className="px-2 py-0.5 bg-indigo-600 hover:bg-indigo-700 text-white text-[9px] font-black rounded-md flex items-center gap-1 cursor-pointer shadow-2xs"
            title="Satılık Gayrimenkul Yetkili Satış Sözleşmesi (Hizmet Bedeli Eklenerek) Hazırla (1. İmza: Mülk Sahibi)"
          >
            <FileSignature size={10} />
            <span>Yetkili Satış Sözleşmesi</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenOwnerAuthContract(contact, null, "exclusivity_agreement", "rent")}
            className="px-2 py-0.5 bg-sky-600 hover:bg-sky-700 text-white text-[9px] font-black rounded-md flex items-center gap-1 cursor-pointer shadow-2xs"
            title="Kiralık Gayrimenkul Tek Yetkili Kiralama Sözleşmesi Hazırla (1. İmza: Mülk Sahibi)"
          >
            <FileSignature size={10} />
            <span>Kiralık Tek Yetki</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenOwnerAuthContract(contact, null, "rental_authorization", "rent")}
            className="px-2 py-0.5 bg-teal-600 hover:bg-teal-700 text-white text-[9px] font-black rounded-md flex items-center gap-1 cursor-pointer shadow-2xs"
            title="Kiralıklarda Yetki Belgesi Sözleşmesi Hazırla (1. İmza: Mülk Sahibi)"
          >
            <FileCheck size={10} />
            <span>Kiralama Yetki</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-1">
        <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700 flex items-center gap-1">
          <Building size={11} />
          <span>Sahip Olduğu Mülkler ({linkedProps.length})</span>
        </span>
      </div>
      <div
        className={`space-y-1 ${compact ? "max-h-44 overflow-y-auto pr-0.5 custom-scrollbar" : ""}`}
      >
        {linkedProps.map((prop) => {
          const isRent = isPropertyRental(prop);
          const priceFormatted = Number(prop.price || 0).toLocaleString("tr-TR");
          const curr = prop.currency || "GBP";
          const refCode = prop.reference_code || prop.id;
          return (
            <div
              key={prop.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 bg-slate-50 hover:bg-indigo-50/40 px-2.5 py-1.5 rounded-xl border border-slate-200/90 transition-colors"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[9px] font-mono font-black px-1.5 py-0.2 rounded bg-slate-900 text-white shrink-0">
                    #{refCode}
                  </span>
                  <span
                    className={`text-[9px] font-black px-1.5 py-0.2 rounded border shrink-0 ${
                      isRent
                        ? "bg-sky-50 text-sky-800 border-sky-300"
                        : "bg-amber-50 text-amber-800 border-amber-300"
                    }`}
                  >
                    {isRent ? "Kiralık" : "Satılık"}
                  </span>
                  <button
                    type="button"
                    onClick={() => onInspectProperty(prop)}
                    className="text-[11px] font-extrabold text-slate-900 hover:text-indigo-700 truncate text-left cursor-pointer"
                    title={prop.title}
                  >
                    {prop.title || "İsimsiz Gayrimenkul"}
                  </button>
                </div>
                <div className="flex items-center gap-2 mt-0.5 text-[10px] font-bold text-slate-500">
                  {(prop.kktc_region || prop.location) && (
                    <span className="inline-flex items-center gap-0.5 text-slate-600 truncate">
                      <MapPin size={9} className="text-rose-500 shrink-0" />
                      <span>{prop.kktc_region || prop.location}</span>
                    </span>
                  )}
                  <span className="font-black text-indigo-700">
                    {priceFormatted} {curr}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onInspectProperty(prop)}
                  className="px-2 py-1 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded-lg text-[9px] font-black flex items-center gap-1 cursor-pointer shadow-2xs"
                  title="Mülk Detaylarını İncele / Düzenle"
                >
                  <Eye size={10} className="text-indigo-600" />
                  <span>İncele</span>
                </button>
                {isRent ? (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenOwnerAuthContract(contact, prop, "exclusivity_agreement", "rent")
                      }
                      className="px-2 py-1 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-[9px] font-black flex items-center gap-1 cursor-pointer shadow-2xs"
                      title="Bu kiralık mülk için Kiralık Gayrimenkul Tek Yetkili Kiralama Sözleşmesi (1. İmza: Mülk Sahibi)"
                    >
                      <FileSignature size={10} />
                      <span>Kiralık Tek Yetki</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenOwnerAuthContract(contact, prop, "rental_authorization", "rent")
                      }
                      className="px-2 py-1 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-[9px] font-black flex items-center gap-1 cursor-pointer shadow-2xs"
                      title="Bu kiralık mülk için Kiralama Yetki Belgesi (1. İmza: Mülk Sahibi)"
                    >
                      <FileCheck size={10} />
                      <span>Kiralama Yetki</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenOwnerAuthContract(contact, prop, "sales_authorization", "sale")
                    }
                    className="px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[9px] font-black flex items-center gap-1 cursor-pointer shadow-2xs"
                    title="Bu satılık mülk için Satılık Gayrimenkul Yetkili Satış Sözleşmesi (Hizmet Bedeli Eklenerek) (1. İmza: Mülk Sahibi)"
                  >
                    <FileSignature size={10} />
                    <span>Yetkili Satış Sözleşmesi</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
