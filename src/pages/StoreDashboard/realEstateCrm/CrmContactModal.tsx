import React from "react";
import { Users, X, Home, Car, Briefcase } from "lucide-react";
import { RealEstateContact } from "../../../types";
import { AuthContractTemplateId, ContactSubMeta, standardizeOwnerPhone } from "./crmHelpers";
import { OwnerPropertiesList } from "./OwnerPropertiesList";

interface CrmContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingContact: Partial<RealEstateContact> | null;
  formData: Partial<RealEstateContact>;
  setFormData: React.Dispatch<React.SetStateAction<Partial<RealEstateContact>>>;
  saveLoading: boolean;
  errorMsg: string | null;
  isTr: boolean;
  isAutomotive: boolean;
  onSubmit: (e: React.FormEvent) => void;
  getContactMeta: (c: RealEstateContact) => ContactSubMeta;
  onInspectProperty: (prop: any) => void;
  onOpenOwnerAuthContract: (
    contact: RealEstateContact,
    property: any,
    templateId: AuthContractTemplateId,
    forcedIntent?: "rent" | "sale"
  ) => void;
}

export const CrmContactModal: React.FC<CrmContactModalProps> = ({
  isOpen,
  onClose,
  editingContact,
  formData,
  setFormData,
  saveLoading,
  errorMsg,
  isTr,
  isAutomotive,
  onSubmit,
  getContactMeta,
  onInspectProperty,
  onOpenOwnerAuthContract,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-[100] p-2 sm:p-4 overflow-hidden flex items-start sm:items-center justify-center py-4 sm:py-6">
      <div className="bg-white rounded-2xl max-w-xl w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col my-auto max-h-[calc(100vh-2rem)] sm:max-h-[88vh]">
        {/* Modal Fixed Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-900 text-white shrink-0">
          <h3 className="font-black text-white text-xs sm:text-sm flex items-center gap-2 uppercase tracking-tight">
            <Users size={16} className="text-indigo-400" />
            {editingContact
              ? isTr
                ? "Kişi Kartı & Portföy Mülkleri"
                : "Edit & Review Contact"
              : isTr
              ? "Yeni Kişi Ekle"
              : "Add New Contact"}
          </h3>
          <button
            onClick={onClose}
            className="text-slate-300 hover:text-white p-1 hover:bg-slate-800 rounded-full transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={onSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="p-3 sm:p-4 space-y-3 overflow-y-auto custom-scrollbar flex-1 text-xs font-bold">
            {errorMsg && (
              <div className="bg-rose-50 border border-rose-100 text-rose-700 p-2 rounded-xl text-xs font-semibold">
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider mb-0.5">
                  {isTr ? "İsim Soyisim *" : "Name *"}
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ahmet Yılmaz"
                  className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
                  value={formData.name || ""}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider mb-0.5">
                  {isTr ? "Telefon Numarası *" : "Phone Number *"}
                </label>
                <input
                  type="tel"
                  required
                  placeholder="+90 533 123 4567"
                  className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
                  value={formData.phone || ""}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  onBlur={(e) => {
                    const norm = standardizeOwnerPhone(e.target.value);
                    setFormData({ ...formData, phone: norm });
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider mb-0.5">
                  {isTr ? "E-Posta Adresi" : "Email Address"}
                </label>
                <input
                  type="email"
                  placeholder="example@mail.com"
                  className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
                  value={formData.email || ""}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider mb-0.5">
                  {isTr ? "Kişi Rolü / Tipi" : "Role / Type"}
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, type: "owner" })}
                    className={`py-1.5 px-2 text-[11px] font-black rounded-lg border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      formData.type === "owner"
                        ? "bg-indigo-50 text-indigo-700 border-indigo-300 shadow-2xs"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {isAutomotive ? <Car size={12} /> : <Home size={12} />}
                    <span>{isTr ? (isAutomotive ? "Araç Sahibi" : "Mülk Sahibi") : "Owner"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, type: "investor" })}
                    className={`py-1.5 px-2 text-[11px] font-black rounded-lg border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      formData.type === "investor"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-300 shadow-2xs"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <Briefcase size={12} />
                    <span>
                      {isTr ? (isAutomotive ? "Alıcı / Filo" : "Yatırımcı") : "Buyer / Investor"}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Owner Linked Properties & Quick Authorization Contracts inside Contact Modal */}
            {editingContact && formData.type === "owner" && !isAutomotive && (
              <div className="bg-indigo-50/40 p-3 rounded-xl border border-indigo-200/80 space-y-2">
                <OwnerPropertiesList
                  contact={editingContact as RealEstateContact}
                  linkedProps={getContactMeta(editingContact as RealEstateContact).linkedProperties}
                  isAutomotive={isAutomotive}
                  compact={false}
                  onInspectProperty={onInspectProperty}
                  onOpenOwnerAuthContract={onOpenOwnerAuthContract}
                />
              </div>
            )}

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider mb-0.5">
                {isTr ? "Özel İletişim Notları" : "Notes"}
              </label>
              <textarea
                rows={2}
                placeholder={
                  isTr
                    ? "Mülk sahibi veya yatırımcı ile ilgili özel iletişim notları..."
                    : "Additional notes..."
                }
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500 min-h-[50px]"
                value={formData.notes || ""}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              />
            </div>
          </div>

          {/* Fixed Footer Buttons */}
          <div className="flex justify-end gap-2 px-4 py-2.5 bg-slate-50 border-t border-slate-100 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              {isTr ? "Vazgeç" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={saveLoading}
              className="px-4 py-1.5 bg-indigo-600 text-white rounded-xl text-xs font-black hover:bg-indigo-700 transition-all shadow-2xs active:scale-95 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isTr ? "Kaydet" : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
