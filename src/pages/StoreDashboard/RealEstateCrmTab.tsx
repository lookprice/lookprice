import React, { useState, useDeferredValue, useMemo } from "react";
import { RealEstateContact } from "../../types";
import { translations } from "../../translations";
import { useLanguage } from "../../contexts/LanguageContext";
import { LeadFunnelWizardModal } from "../../components/realestate/LeadFunnelWizardModal";
import { toast } from "sonner";
import {
  normalizeTr,
  ContactIntentType,
  ContactPropertyType,
  ContactSubMeta,
  INTENT_LABELS,
  PROPERTY_TYPE_LABELS,
  KKTC_REGIONS,
  RE_PIPELINE_STAGES,
  AuthContractTemplateId,
  getPropertyOwnerDetails,
  cleanContactNotes,
  isPropertyRental,
  extractContactSubMeta,
  LeadStage,
  getLeadStage,
  updateLeadStageInNotes,
  standardizeOwnerPhone,
  consolidateCrmContacts,
} from "./realEstateCrm/crmHelpers";
import { CrmFilterBar } from "./realEstateCrm/CrmFilterBar";
import { CrmContactViews } from "./realEstateCrm/CrmContactViews";
import { CrmContactModal } from "./realEstateCrm/CrmContactModal";

export {
  INTENT_LABELS,
  PROPERTY_TYPE_LABELS,
  KKTC_REGIONS,
  getPropertyOwnerDetails,
  cleanContactNotes,
  isPropertyRental,
  extractContactSubMeta,
  getLeadStage,
  updateLeadStageInNotes,
};
export type { ContactIntentType, ContactPropertyType, ContactSubMeta, LeadStage };

const LegalContractModal = React.lazy(() =>
  import("../../components/LegalContractModal").then((m) => ({ default: m.LegalContractModal }))
);
const RealEstateModal = React.lazy(() =>
  import("../../components/RealEstateModal").then((m) => ({ default: m.RealEstateModal }))
);

interface RealEstateCrmTabProps {
  contacts: RealEstateContact[];
  onSaveContact: (contact: Partial<RealEstateContact>) => Promise<void>;
  onDeleteContact: (id: string) => Promise<void>;
  isAutomotive?: boolean;
  initialFilter?: "all" | "new" | "owner" | "investor";
  storeId?: number;
  properties?: any[];
  branding?: any;
  user?: any;
  onSaveProperty?: (prop: any) => Promise<void>;
  onNavigateToPipeline?: () => void;
  isViewer?: boolean;
}

const RealEstateCrmTab = ({
  contacts,
  onSaveContact,
  onDeleteContact,
  isAutomotive = false,
  initialFilter = "all",
  storeId,
  properties = [],
  branding,
  user,
  onSaveProperty,
  onNavigateToPipeline,
  isViewer = false,
}: RealEstateCrmTabProps) => {
  const { lang } = useLanguage();
  const t = translations[lang].dashboard;
  const isTr = lang === "tr";

  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [quickFilter, setQuickFilter] = useState<"all" | "new" | "owner" | "investor">(
    initialFilter
  );
  const [intentFilter, setIntentFilter] = useState<"all" | ContactIntentType>("all");
  const [propertyTypeFilter, setPropertyTypeFilter] = useState<"all" | ContactPropertyType>("all");
  const [regionFilter, setRegionFilter] = useState<string>("all");

  // Direct Property Inspection & Authorization Contract Modal States
  const [inspectingProperty, setInspectingProperty] = useState<any | null>(null);
  const [authContractState, setAuthContractState] = useState<{
    isOpen: boolean;
    property: any;
    templateId: AuthContractTemplateId;
    ownerName: string;
    ownerPhone: string;
    ownerIdNumber: string;
  } | null>(null);

  React.useEffect(() => {
    if (initialFilter) setQuickFilter(initialFilter);
  }, [initialFilter]);

  const consolidatedContacts = useMemo(
    () => consolidateCrmContacts(contacts, properties),
    [contacts, properties]
  );

  const contactMetaMap = useMemo(() => {
    const map = new Map<string, ContactSubMeta>();
    for (const c of consolidatedContacts) {
      const key = String(c.id || `${c.name}_${c.phone}`);
      map.set(key, extractContactSubMeta(c, properties));
    }
    return map;
  }, [consolidatedContacts, properties]);

  const getContactMeta = (c: RealEstateContact): ContactSubMeta => {
    const key = String(c.id || `${c.name}_${c.phone}`);
    return (
      contactMetaMap.get(key) || {
        intents: [],
        propertyTypes: [],
        regions: [],
        linkedPropertiesCount: 0,
        linkedProperties: [],
      }
    );
  };

  const openOwnerAuthContract = (
    contact: RealEstateContact,
    property: any,
    templateId: AuthContractTemplateId,
    forcedIntent?: "rent" | "sale"
  ) => {
    if (isViewer) {
      toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
      return;
    }
    const pOwner = getPropertyOwnerDetails(property);
    const ownerName = contact.name || pOwner.name || "";
    const ownerPhone = contact.phone || pOwner.phone || "";
    const ownerIdNumber = String((contact as any).id_number || pOwner.idNumber || "").trim();

    const resolvedIntent: "rent" | "sale" =
      forcedIntent ||
      (templateId === "rental_authorization"
        ? "rent"
        : templateId === "sales_authorization"
        ? "sale"
        : property
        ? isPropertyRental(property)
          ? "rent"
          : "sale"
        : "sale");

    const targetProperty = property
      ? {
          ...property,
          listing_intent: resolvedIntent,
          listing_type: resolvedIntent === "rent" ? "Kiralık" : "Satılık",
        }
      : {
          id: `pre_portfolio_${Date.now()}`,
          title: `Ön Portföy (Yetki Belgesi)`,
          address: contact.address || "",
          location: "KKTC",
          price: 0,
          currency: "GBP",
          listing_intent: resolvedIntent,
          listing_type: resolvedIntent === "rent" ? "Kiralık" : "Satılık",
          owner_name: ownerName,
          owner_phone: ownerPhone,
          owner_info: {
            fullName: ownerName,
            phone: ownerPhone,
            identityNo: ownerIdNumber,
            idNumber: ownerIdNumber,
          },
          documents: [],
        };

    setAuthContractState({
      isOpen: true,
      property: targetProperty,
      templateId,
      ownerName,
      ownerPhone,
      ownerIdNumber,
    });
  };

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<Partial<RealEstateContact> | null>(null);
  const [funnelTargetContact, setFunnelTargetContact] = useState<RealEstateContact | null>(null);
  const [formData, setFormData] = useState<Partial<RealEstateContact>>({
    name: "",
    phone: "",
    email: "",
    type: "owner",
    notes: "",
  });
  const [saveLoading, setSaveLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSaveFunnelLeadFromContact = (dealPayload: any) => {
    const storageKey = `restatelp_crm_deals_${storeId || "default"}`;
    try {
      const existingRaw = localStorage.getItem(storageKey);
      const existingList = existingRaw ? JSON.parse(existingRaw) : [];
      const nextList = Array.isArray(existingList) ? [dealPayload, ...existingList] : [dealPayload];
      localStorage.setItem(storageKey, JSON.stringify(nextList));
    } catch (e) {
      console.error(e);
    }
    setFunnelTargetContact(null);
    toast.success(
      `${dealPayload.criteria?.customerName || "Yatırımcı"} için 6 Adımlı Akıllı Talep Hunisi oluşturuldu!`
    );
    if (onNavigateToPipeline) {
      onNavigateToPipeline();
    }
  };

  const newLeadsCount = consolidatedContacts.filter((c) => getLeadStage(c.notes) === "new").length;
  const ownersCount = consolidatedContacts.filter((c) => c.type === "owner").length;
  const investorsCount = consolidatedContacts.filter((c) => c.type !== "owner").length;

  const filteredContacts = consolidatedContacts.filter((c) => {
    const s = normalizeTr(deferredSearch);
    const meta = getContactMeta(c);
    const matchesPropertySearch = meta.linkedProperties.some(
      (p) =>
        normalizeTr(p.title || "").includes(s) ||
        normalizeTr(String(p.reference_code || p.id || "")).includes(s) ||
        normalizeTr(p.location || p.kktc_region || "").includes(s)
    );
    const matchesSearch =
      !s ||
      normalizeTr(c.name || "").includes(s) ||
      (c.phone || "").includes(s) ||
      normalizeTr(c.email || "").includes(s) ||
      normalizeTr(c.notes || "").includes(s) ||
      meta.regions.some((r) => normalizeTr(r).includes(s)) ||
      matchesPropertySearch;
    if (!matchesSearch) return false;
    if (quickFilter === "new" && getLeadStage(c.notes) !== "new") return false;
    if (quickFilter === "owner" && c.type !== "owner") return false;
    if (quickFilter === "investor" && c.type === "owner") return false;

    if (!isAutomotive) {
      if (intentFilter !== "all" && !meta.intents.includes(intentFilter)) return false;
      if (propertyTypeFilter !== "all" && !meta.propertyTypes.includes(propertyTypeFilter))
        return false;
      if (regionFilter !== "all" && !meta.regions.includes(regionFilter)) return false;
    }
    return true;
  });

  const openAddModal = () => {
    if (isViewer) {
      toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
      return;
    }
    setEditingContact(null);
    setFormData({
      name: "",
      phone: "",
      email: "",
      type: "owner",
      notes: "",
    });
    setErrorMsg(null);
    setIsModalOpen(true);
  };

  const openEditModal = (contact: RealEstateContact) => {
    if (isViewer) {
      toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
      return;
    }
    setEditingContact(contact);
    setFormData({ ...contact });
    setErrorMsg(null);
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewer) {
      toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
      return;
    }
    if (!formData.name?.trim()) {
      setErrorMsg(isTr ? "İsim Soyisim alanı zorunludur!" : "Name field is required!");
      return;
    }
    if (!formData.phone?.trim()) {
      setErrorMsg(isTr ? "Telefon alanı zorunludur!" : "Phone field is required!");
      return;
    }

    setSaveLoading(true);
    setErrorMsg(null);
    try {
      let finalNotes = formData.notes || "";
      if (
        editingContact &&
        getLeadStage(editingContact.notes) === "new" &&
        getLeadStage(finalNotes) === "new"
      ) {
        finalNotes = updateLeadStageInNotes(finalNotes, "reviewed", isAutomotive);
      }

      const finalizedData: any = {
        ...formData,
        notes: finalNotes,
        phone: standardizeOwnerPhone(formData.phone || ""),
      };
      if (String(finalizedData.id || "").startsWith("prop_owner_")) {
        delete finalizedData.id;
      }
      await onSaveContact(finalizedData);
      setIsModalOpen(false);
    } catch (err: any) {
      setErrorMsg(err.message || (isTr ? "Bir hata oluştu" : "An error occurred"));
    } finally {
      setSaveLoading(false);
    }
  };

  const searchPlaceholder = isTr
    ? isAutomotive
      ? "Araç sahibi, konsinye satıcı, alıcı veya telefon ara..."
      : "Mülk sahibi, mülk adı, #Ref, yatırımcı veya telefon ara..."
    : t.search;

  return (
    <div className="space-y-3">
      <CrmFilterBar
        isTr={isTr}
        isAutomotive={isAutomotive}
        isViewer={isViewer}
        searchPlaceholder={searchPlaceholder}
        addLabel={t.add}
        search={search}
        setSearch={setSearch}
        viewMode={viewMode}
        setViewMode={setViewMode}
        quickFilter={quickFilter}
        setQuickFilter={setQuickFilter}
        intentFilter={intentFilter}
        setIntentFilter={setIntentFilter}
        propertyTypeFilter={propertyTypeFilter}
        setPropertyTypeFilter={setPropertyTypeFilter}
        regionFilter={regionFilter}
        setRegionFilter={setRegionFilter}
        totalContactsCount={consolidatedContacts.length}
        newLeadsCount={newLeadsCount}
        ownersCount={ownersCount}
        investorsCount={investorsCount}
        filteredContactsCount={filteredContacts.length}
        onOpenAddModal={openAddModal}
        onOpenOwnerAuthContract={openOwnerAuthContract}
      />

      <CrmContactViews
        filteredContacts={filteredContacts}
        viewMode={viewMode}
        isTr={isTr}
        isAutomotive={isAutomotive}
        isViewer={isViewer}
        getContactMeta={getContactMeta}
        onEditContact={openEditModal}
        onDeleteContact={async (id) => {
          if (isViewer) {
            toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
            return;
          }
          await onDeleteContact(id);
        }}
        onOpenFunnel={(contact) => {
          if (isViewer) {
            toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
            return;
          }
          setFunnelTargetContact(contact);
        }}
        onInspectProperty={(prop) => {
          if (isViewer) {
            toast.error(isTr ? "Bu modülde sadece inceleme yetkiniz var." : "Read-only permission.");
            return;
          }
          setInspectingProperty(prop);
        }}
        onOpenOwnerAuthContract={openOwnerAuthContract}
      />

      <CrmContactModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        editingContact={editingContact}
        formData={formData}
        setFormData={setFormData}
        saveLoading={saveLoading}
        errorMsg={errorMsg}
        isTr={isTr}
        isAutomotive={isAutomotive}
        onSubmit={handleFormSubmit}
        getContactMeta={getContactMeta}
        onInspectProperty={setInspectingProperty}
        onOpenOwnerAuthContract={openOwnerAuthContract}
      />

      {/* Property Inspect / Edit Modal launched directly from Owner's Property List */}
      {inspectingProperty && (
        <React.Suspense fallback={null}>
          <RealEstateModal
            isOpen={!!inspectingProperty}
            onClose={() => setInspectingProperty(null)}
            property={inspectingProperty}
            storeId={storeId || user?.store_id}
            userRole={user?.role || "store_admin"}
            safeProperties={properties}
            defaultStoreName={branding?.store_name || branding?.name || "Seçkin Emlak"}
            onSave={async (updatedProp) => {
              if (onSaveProperty) {
                await onSaveProperty(updatedProp);
                setInspectingProperty(null);
              }
            }}
          />
        </React.Suspense>
      )}

      {/* Tek Yetki Sözleşmesi & Kiralama Yetki Belgesi Modal (1. İmza: Mülk Sahibi, 2. İmza: İşletme Yetkilisi) */}
      {authContractState?.isOpen && authContractState.property && (
        <React.Suspense fallback={null}>
          <LegalContractModal
            isOpen={authContractState.isOpen}
            onClose={() => setAuthContractState(null)}
            property={authContractState.property}
            branding={branding}
            initialTemplateId={authContractState.templateId}
            initialClientName={authContractState.ownerName}
            initialClientPhone={authContractState.ownerPhone}
            initialClientIdentity={authContractState.ownerIdNumber}
            onSaveContract={async (contractDoc, prePortfolioMeta) => {
              if (!onSaveProperty) {
                toast.success("Yetki sözleşmesi hazırlandı!");
                return;
              }
              const isPrePortfolio =
                !authContractState.property?.id ||
                String(authContractState.property.id).startsWith("temp_") ||
                String(authContractState.property.id).startsWith("pre_portfolio_");

              const existingDocs = authContractState.property?.documents || [];
              const existingIdx = existingDocs.findIndex(
                (d: any) => d && d.id === contractDoc.id
              );
              const updatedDocs =
                existingIdx >= 0
                  ? existingDocs.map((d: any, idx: number) =>
                      idx === existingIdx ? contractDoc : d
                    )
                  : [...existingDocs, contractDoc];

              if (isPrePortfolio) {
                const isRentAuth =
                  prePortfolioMeta?.listingIntent === "rent" ||
                  contractDoc?.details?.templateId === "rental_authorization";
                const addrLabel = (
                  prePortfolioMeta?.address ||
                  contractDoc?.details?.rentalAddress ||
                  "KKTC"
                ).trim();
                const typeLabel = (
                  prePortfolioMeta?.propertyTypeFeatures ||
                  contractDoc?.details?.authPropertyTypeFeatures ||
                  "Gayrimenkul"
                ).trim();
                const ownerFullName = (
                  prePortfolioMeta?.ownerName ||
                  contractDoc?.details?.clientName ||
                  authContractState.ownerName ||
                  ""
                ).trim();
                const ownerTel = (
                  prePortfolioMeta?.ownerPhone ||
                  contractDoc?.details?.clientPhone ||
                  authContractState.ownerPhone ||
                  ""
                ).trim();
                const ownerIdNo = (
                  prePortfolioMeta?.ownerIdentity ||
                  contractDoc?.details?.clientIdentity ||
                  authContractState.ownerIdNumber ||
                  ""
                ).trim();

                const newPrePortfolioProp = {
                  ...authContractState.property,
                  title: `[YETKİ ALINDI] ${typeLabel} - ${addrLabel}`,
                  description: `Yetki Sözleşmesi ile Ön Portföye Alındı. Taşınmazın Adresi: ${addrLabel} | Cinsi ve Özellikleri: ${typeLabel}. (Fotoğraf çekimi ve detaylı ilan bilgileri bekleniyor)`,
                  address: addrLabel,
                  location: prePortfolioMeta?.district || addrLabel,
                  kktc_region:
                    prePortfolioMeta?.district ||
                    authContractState.property?.kktc_region ||
                    "Lefkoşa",
                  mahalle: prePortfolioMeta?.townVillage || "",
                  price: Number(prePortfolioMeta?.price || 0),
                  currency: prePortfolioMeta?.currency || "GBP",
                  listing_intent: isRentAuth ? "rent" : "sale",
                  listing_type: isRentAuth ? "Kiralık" : "Satılık",
                  kocan_no: prePortfolioMeta?.kocanNo || "",
                  pafta: prePortfolioMeta?.paftaNo || "",
                  ada: prePortfolioMeta?.adaNo || "",
                  parsel: prePortfolioMeta?.parselNo || "",
                  owner_name: ownerFullName,
                  owner_phone: ownerTel,
                  owner_info: {
                    fullName: ownerFullName,
                    phone: ownerTel,
                    identityNo: ownerIdNo,
                    idNumber: ownerIdNo,
                    address: prePortfolioMeta?.ownerAddress || "",
                  },
                  documents: updatedDocs,
                };

                const createdRes = await onSaveProperty(newPrePortfolioProp);
                const resolvedProp =
                  createdRes && typeof createdRes === "object"
                    ? createdRes
                    : { ...newPrePortfolioProp };
                setAuthContractState((prev) =>
                  prev ? { ...prev, property: resolvedProp } : null
                );
                toast.success(
                  "Yetki sözleşmesi kaydedildi ve mülk 'Ön Portföy' olarak portföye eklendi!"
                );
                return resolvedProp;
              }

              const savedRes = await onSaveProperty({
                ...authContractState.property,
                documents: updatedDocs,
              });
              setAuthContractState((prev) =>
                prev
                  ? { ...prev, property: { ...prev.property, documents: updatedDocs } }
                  : null
              );
              return savedRes;
            }}
          />
        </React.Suspense>
      )}

      {/* 6-Step Lead Funnel Wizard Modal launched directly from Investor CRM */}
      {!isAutomotive && (
        <LeadFunnelWizardModal
          isOpen={!!funnelTargetContact}
          onClose={() => setFunnelTargetContact(null)}
          initialContact={funnelTargetContact}
          agents={[]}
          portfolioItems={properties}
          stages={RE_PIPELINE_STAGES}
          storeId={storeId}
          onSaveDeal={handleSaveFunnelLeadFromContact}
        />
      )}
    </div>
  );
};

export default RealEstateCrmTab;
