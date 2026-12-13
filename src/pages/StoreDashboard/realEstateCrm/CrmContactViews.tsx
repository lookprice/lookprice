import React from "react";
import {
  Users,
  Trash2,
  Edit2,
  Phone,
  Mail,
  Home,
  Car,
  Key,
  Globe,
  Sparkles,
  MapPin,
} from "lucide-react";
import { RealEstateContact } from "../../../types";
import { formatDateTimeTR } from "../../../utils/formatUtils";
import {
  AuthContractTemplateId,
  ContactSubMeta,
  getLeadStage,
  INTENT_LABELS,
} from "./crmHelpers";
import { OwnerPropertiesList } from "./OwnerPropertiesList";

interface CrmContactViewsProps {
  filteredContacts: RealEstateContact[];
  viewMode: "table" | "grid";
  isTr: boolean;
  isAutomotive: boolean;
  isViewer?: boolean;
  getContactMeta: (c: RealEstateContact) => ContactSubMeta;
  onEditContact: (contact: RealEstateContact) => void;
  onDeleteContact: (id: string) => Promise<void>;
  onOpenFunnel: (contact: RealEstateContact) => void;
  onInspectProperty: (prop: any) => void;
  onOpenOwnerAuthContract: (
    contact: RealEstateContact,
    property: any,
    templateId: AuthContractTemplateId,
    forcedIntent?: "rent" | "sale"
  ) => void;
}

export const CrmContactViews: React.FC<CrmContactViewsProps> = ({
  filteredContacts,
  viewMode,
  isTr,
  isAutomotive,
  isViewer = false,
  getContactMeta,
  onEditContact,
  onDeleteContact,
  onOpenFunnel,
  onInspectProperty,
  onOpenOwnerAuthContract,
}) => {
  if (filteredContacts.length === 0) {
    return (
      <div className="text-center py-12 bg-white rounded-2xl border border-slate-200/80 shadow-2xs">
        <Users size={40} className="mx-auto text-slate-300 mb-2" />
        <p className="text-slate-500 text-xs font-bold">
          {isTr
            ? isAutomotive
              ? "Kayıtlı araç sahibi, konsinye satıcı veya alıcı bulunamadı."
              : "Kayıtlı mülk sahibi veya yatırımcı bulunamadı."
            : "No contacts found."}
        </p>
      </div>
    );
  }

  if (viewMode === "table") {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        {/* Mobile Compact Cards */}
        <div className="md:hidden divide-y divide-slate-100">
          {filteredContacts.map((contact) => {
            const stage = getLeadStage(contact.notes);
            const meta = getContactMeta(contact);
            return (
              <div key={contact.id} className="p-3 space-y-2 hover:bg-slate-50/70 transition-colors">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 font-extrabold ${
                        stage === "new"
                          ? "bg-amber-50 border-amber-200 text-amber-700"
                          : stage === "contacted"
                          ? "bg-blue-50 border-blue-200 text-blue-700"
                          : stage === "converted"
                          ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                          : "bg-slate-100 border-slate-200 text-slate-600"
                      }`}
                    >
                      {stage === "new" ? (
                        isAutomotive ? (
                          <Car size={14} />
                        ) : (
                          <Home size={14} />
                        )
                      ) : stage === "contacted" ? (
                        <Phone size={14} />
                      ) : stage === "converted" ? (
                        <Key size={14} />
                      ) : (
                        <Users size={14} />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-extrabold text-slate-900 text-xs truncate leading-tight">
                        {contact.name}
                      </h4>
                      <div className="flex flex-wrap items-center gap-1 mt-0.5">
                        <span
                          className={`text-[9px] font-black px-1.5 py-0.2 rounded border ${
                            contact.type === "owner"
                              ? "bg-indigo-50 text-indigo-700 border-indigo-200/80"
                              : "bg-emerald-50 text-emerald-700 border-emerald-200/80"
                          }`}
                        >
                          {contact.type === "owner"
                            ? isAutomotive
                              ? "Araç Sahibi"
                              : `Mülk Sahibi (${meta.linkedPropertiesCount})`
                            : isAutomotive
                            ? "Alıcı / Filo"
                            : "Yatırımcı"}
                        </span>
                        {stage === "new" && (
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-amber-500 text-slate-950 border border-amber-600 animate-pulse">
                            <Globe size={9} />
                            <span>Yeni Başvuru</span>
                          </span>
                        )}
                        {stage === "contacted" && (
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-blue-600 text-white">
                            <span>İletişime Geçildi</span>
                          </span>
                        )}
                        {stage === "converted" && (
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-emerald-600 text-white">
                            <span>Portföye Alındı</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {!isViewer && !isAutomotive && (contact.type !== "owner" || stage === "new") && (
                      <button
                        type="button"
                        onClick={() => onOpenFunnel(contact)}
                        className="px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-black rounded-lg flex items-center gap-1 cursor-pointer shadow-2xs"
                      >
                        <Sparkles size={11} />
                        <span>Talep Hunisi</span>
                      </button>
                    )}
                    {contact.phone && (
                      <a
                        href={`tel:${contact.phone}`}
                        className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg transition-colors"
                        title="Hemen Ara"
                      >
                        <Phone size={13} />
                      </a>
                    )}
                    {!isViewer && (
                      <>
                        <button
                          onClick={() => onEditContact(contact)}
                          className="px-2 py-1 bg-slate-100 hover:bg-indigo-50 text-indigo-700 text-[10px] font-black rounded-lg border border-slate-200 transition-colors cursor-pointer"
                        >
                          Kişi Kartı
                        </button>
                        {!String(contact.id || "").startsWith("prop_owner_") && (
                          <button
                            onClick={() => {
                              if (
                                window.confirm(
                                  isTr
                                    ? "Bu kişiyi silmek istediğinizden emin misiniz?"
                                    : "Are you sure you want to delete this contact?"
                                )
                              ) {
                                onDeleteContact(contact.id!);
                              }
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {contact.type === "owner" && !isAutomotive ? (
                  <OwnerPropertiesList
                    contact={contact}
                    linkedProps={meta.linkedProperties}
                    isAutomotive={isAutomotive}
                    compact
                    onInspectProperty={onInspectProperty}
                    onOpenOwnerAuthContract={onOpenOwnerAuthContract}
                  />
                ) : (
                  contact.notes && (
                    <p className="text-[11px] text-slate-600 font-medium line-clamp-2 bg-slate-50 p-2 rounded-lg border border-slate-100">
                      {contact.notes}
                    </p>
                  )
                )}
              </div>
            );
          })}
        </div>

        <div className="hidden md:block overflow-x-auto custom-scrollbar">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-500">
                <th className="py-2.5 px-3">Ad Soyad / Kişi</th>
                <th className="py-2.5 px-3">Rol & Portföy Özeti</th>
                <th className="py-2.5 px-3">İletişim</th>
                <th className="py-2.5 px-3">Sahip Olduğu Mülkler / Yetki Belgeleri & Notlar</th>
                <th className="py-2.5 px-3 text-right">Aksiyonlar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-bold text-slate-700">
              {filteredContacts.map((contact) => {
                const stage = getLeadStage(contact.notes);
                const meta = getContactMeta(contact);
                return (
                  <tr key={contact.id} className="hover:bg-slate-50/80 transition-colors align-top">
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 font-extrabold ${
                            stage === "new"
                              ? "bg-amber-50 border-amber-200 text-amber-700"
                              : stage === "contacted"
                              ? "bg-blue-50 border-blue-200 text-blue-700"
                              : stage === "converted"
                              ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                              : "bg-slate-100 border-slate-200 text-slate-600"
                          }`}
                        >
                          {stage === "new" ? (
                            isAutomotive ? (
                              <Car size={14} />
                            ) : (
                              <Home size={14} />
                            )
                          ) : stage === "contacted" ? (
                            <Phone size={14} />
                          ) : stage === "converted" ? (
                            <Key size={14} />
                          ) : (
                            <Users size={14} />
                          )}
                        </div>
                        <div>
                          <h4 className="font-extrabold text-slate-900 text-xs leading-tight">
                            {contact.name}
                          </h4>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {contact.created_at ? formatDateTimeTR(contact.created_at) : `#${contact.id}`}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <div className="flex flex-col items-start gap-1">
                        <div className="flex items-center gap-1">
                          <span
                            className={`inline-block text-[10px] font-black px-2 py-0.5 rounded-md border ${
                              contact.type === "owner"
                                ? "bg-indigo-50 text-indigo-700 border-indigo-200/80"
                                : "bg-emerald-50 text-emerald-700 border-emerald-200/80"
                            }`}
                          >
                            {contact.type === "owner"
                              ? isTr
                                ? isAutomotive
                                  ? "Araç Sahibi"
                                  : `Mülk Sahibi (${meta.linkedPropertiesCount} Mülk)`
                                : "Owner"
                              : isTr
                              ? isAutomotive
                                ? "Alıcı / Filo"
                                : "Yatırımcı"
                              : "Investor"}
                          </span>
                          {stage === "new" && (
                            <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md bg-amber-500 text-slate-950 border border-amber-600 animate-pulse">
                              <Globe size={10} />
                              <span>Yeni Başvuru</span>
                            </span>
                          )}
                        </div>
                        {!isAutomotive && (meta.intents.length > 0 || meta.regions.length > 0) && (
                          <div className="flex flex-wrap items-center gap-1">
                            {meta.intents.map((it) => (
                              <span
                                key={it}
                                className={`text-[9px] font-black px-1.5 py-0.2 rounded border ${
                                  it === "satilik"
                                    ? "bg-amber-50 text-amber-800 border-amber-300"
                                    : it === "kiralik"
                                    ? "bg-sky-50 text-sky-800 border-sky-300"
                                    : "bg-purple-50 text-purple-800 border-purple-300"
                                }`}
                              >
                                {INTENT_LABELS[it]}
                              </span>
                            ))}
                            {meta.regions.map((rg) => (
                              <span
                                key={rg}
                                className="inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.2 rounded bg-rose-50 text-rose-700 border border-rose-200"
                              >
                                <MapPin size={8} />
                                <span>{rg}</span>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </td>

                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <div className="space-y-0.5 text-[11px]">
                        {contact.phone ? (
                          <a
                            href={`tel:${contact.phone}`}
                            className="flex items-center gap-1 font-bold text-slate-900 hover:text-indigo-700"
                          >
                            <Phone size={12} className="text-emerald-600 shrink-0" />
                            <span>{contact.phone}</span>
                          </a>
                        ) : (
                          <span className="text-slate-400 text-[10px]">Telefon kayıtlı değil</span>
                        )}
                        {contact.email && (
                          <div className="flex items-center gap-1 text-slate-500">
                            <Mail size={12} className="text-slate-400 shrink-0" />
                            <span className="truncate max-w-[150px]">{contact.email}</span>
                          </div>
                        )}
                      </div>
                    </td>

                    <td className="py-2.5 px-3 min-w-[360px] max-w-xl">
                      {contact.type === "owner" && !isAutomotive ? (
                        <div className="space-y-1.5">
                          <OwnerPropertiesList
                            contact={contact}
                            linkedProps={meta.linkedProperties}
                            isAutomotive={isAutomotive}
                            compact
                            onInspectProperty={onInspectProperty}
                            onOpenOwnerAuthContract={onOpenOwnerAuthContract}
                          />
                          {contact.notes && (
                            <p className="text-[10px] text-slate-500 font-medium italic line-clamp-1">
                              Not: {contact.notes}
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-600 font-medium line-clamp-2 leading-snug">
                          {contact.notes || "---"}
                        </p>
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      {!isViewer ? (
                        <div className="flex items-center justify-end gap-1.5">
                          {!isAutomotive && (contact.type !== "owner" || stage === "new") && (
                            <button
                              type="button"
                              onClick={() => onOpenFunnel(contact)}
                              className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-black rounded-lg transition-colors flex items-center gap-1 cursor-pointer active:scale-95 shadow-2xs"
                            >
                              <Sparkles size={11} />
                              <span>Talep Hunisi</span>
                            </button>
                          )}
                          <button
                            onClick={() => onEditContact(contact)}
                            className="px-2.5 py-1 bg-slate-100 hover:bg-indigo-50 text-indigo-700 hover:text-indigo-800 text-[10px] font-black rounded-lg border border-slate-200 transition-colors flex items-center gap-1 cursor-pointer active:scale-95 shadow-2xs"
                          >
                            <Edit2 size={11} />
                            <span>Kişi Kartı</span>
                          </button>
                          {!String(contact.id || "").startsWith("prop_owner_") && (
                            <button
                              onClick={() => {
                                if (
                                  window.confirm(
                                    isTr
                                      ? "Bu kişiyi silmek istediğinizden emin misiniz?"
                                      : "Are you sure you want to delete this contact?"
                                  )
                                ) {
                                  onDeleteContact(contact.id!);
                                }
                              }}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title={isTr ? "Sil" : "Delete"}
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-400 font-medium">Salt Okunur</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  /* GRID CARD VIEW */
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {filteredContacts.map((contact) => {
        const stage = getLeadStage(contact.notes);
        const meta = getContactMeta(contact);
        return (
          <div
            key={contact.id}
            className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow"
          >
            <div>
              <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`p-2.5 rounded-full border ${
                      stage === "new"
                        ? "bg-amber-500/10 border-amber-500/30 text-amber-600"
                        : stage === "contacted"
                        ? "bg-blue-500/10 border-blue-500/30 text-blue-600"
                        : stage === "converted"
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-600"
                        : "bg-slate-50 border-slate-100 text-slate-600"
                    }`}
                  >
                    {stage === "new" ? (
                      isAutomotive ? (
                        <Car size={18} />
                      ) : (
                        <Home size={18} />
                      )
                    ) : stage === "contacted" ? (
                      <Phone size={18} />
                    ) : stage === "converted" ? (
                      <Key size={18} />
                    ) : (
                      <Users size={18} />
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">{contact.name}</h3>
                    <div className="flex flex-wrap gap-1 mt-1">
                      <span
                        className={`inline-block text-[9px] font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-full ${
                          contact.type === "owner"
                            ? "bg-indigo-50 text-indigo-700 border border-indigo-100"
                            : "bg-emerald-50 text-emerald-700 border border-emerald-100"
                        }`}
                      >
                        {contact.type === "owner"
                          ? isTr
                            ? isAutomotive
                              ? "Araç Sahibi"
                              : `Mülk Sahibi (${meta.linkedPropertiesCount} Mülk)`
                            : "Owner"
                          : isTr
                          ? isAutomotive
                            ? "Alıcı / Filo"
                            : "Yatırımcı"
                          : "Buyer / Investor"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="space-y-2 text-xs text-slate-600 mt-2">
                <div className="flex items-center gap-2">
                  <Phone size={13} className="text-slate-400" />
                  <span className="font-bold text-slate-800">{contact.phone || "---"}</span>
                </div>
                {contact.email && (
                  <div className="flex items-center gap-2">
                    <Mail size={13} className="text-slate-400" />
                    <span className="text-slate-600">{contact.email}</span>
                  </div>
                )}
                {contact.type === "owner" && !isAutomotive ? (
                  <div className="pt-1">
                    <OwnerPropertiesList
                      contact={contact}
                      linkedProps={meta.linkedProperties}
                      isAutomotive={isAutomotive}
                      compact
                      onInspectProperty={onInspectProperty}
                      onOpenOwnerAuthContract={onOpenOwnerAuthContract}
                    />
                  </div>
                ) : (
                  contact.notes && (
                    <div className="mt-2 text-[11px] p-2.5 rounded-xl border bg-slate-50 border-slate-100 text-slate-600">
                      {contact.notes}
                    </div>
                  )
                )}
              </div>
            </div>

            <div className="flex justify-between items-center gap-1.5 mt-3 pt-2 border-t border-slate-100">
              <span className="text-[10px] text-slate-400 font-medium">
                {contact.created_at ? formatDateTimeTR(contact.created_at) : ""}
              </span>
              {!isViewer && (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onEditContact(contact)}
                    className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <Edit2 size={12} />
                    <span>Kişi Kartı</span>
                  </button>
                  {!String(contact.id || "").startsWith("prop_owner_") && (
                    <button
                      onClick={() => {
                        if (
                          window.confirm(
                            isTr
                              ? "Bu kişiyi silmek istediğinizden emin misiniz?"
                              : "Are you sure you want to delete this contact?"
                          )
                        ) {
                          onDeleteContact(contact.id!);
                        }
                      }}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
