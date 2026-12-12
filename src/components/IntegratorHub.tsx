import React from "react";
import { PackageCheck, Layers, ListTree } from "lucide-react";
import { useIntegratorHub } from "./integrator/useIntegratorHub";
import { IntegratorCatalogTab } from "./integrator/IntegratorCatalogTab";
import { IntegratorInventoryTab } from "./integrator/IntegratorInventoryTab";
import { IntegratorOmsTab } from "./integrator/IntegratorOmsTab";
import { IntegratorConfigModal } from "./integrator/IntegratorConfigModal";

export const IntegratorHub = () => {
  const vm = useIntegratorHub();

  return (
    <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900">
              Merkezi Pazaryeri Entegratör Hub
            </h2>
            <span className="text-xs px-2.5 py-0.5 bg-orange-100 text-orange-800 font-bold rounded-full">
              Hepsiburada Test & Canlı Protokolü
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Katalog tanımlama, Envanter (fiyat/stok) revizyonu ve OMS sipariş
            akışı yönetimi
          </p>
        </div>
        <button
          onClick={() =>
            vm.setEditingConfig({
              marketplace: "hepsiburada",
              env: "production",
              client_id: "",
              client_secret: "",
              config: { user_agent: "enrakipsiz_dev" },
            })
          }
          className="bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-indigo-700 transition-all shadow-sm self-start md:self-auto"
        >
          Yeni Konfigürasyon
        </button>
      </div>

      {/* Configs Card */}
      {vm.loading ? (
        <div className="text-center py-6 text-slate-400 font-medium">
          Yükleniyor...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {vm.configs.map((c) => (
            <div
              key={c.id}
              className="p-3.5 border border-slate-200 rounded-xl flex items-center justify-between hover:border-slate-300 transition-all bg-slate-50/70"
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-bold uppercase text-xs text-slate-900">
                    {c.marketplace}
                  </p>
                  <span
                    className={`text-[9px] font-extrabold px-2 py-0.5 rounded-md uppercase tracking-wider ${
                      c.env === "production"
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-amber-100 text-amber-700"
                    }`}
                  >
                    {c.env === "production" ? "CANLI (PROD)" : "TEST (SIT)"}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                  Merchant ID: {c.client_id}
                </p>
              </div>
              <button
                onClick={() => vm.setEditingConfig(c)}
                className="px-2.5 py-1 bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white rounded-lg text-xs font-bold transition-all"
              >
                Düzenle
              </button>
            </div>
          ))}
        </div>
      )}

      {/* SUB-TABS NAVIGATION */}
      <div className="flex border-b border-slate-200 gap-2">
        <button
          onClick={() => vm.setActiveSubTab("catalog")}
          className={`pb-3 px-4 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 ${
            vm.activeSubTab === "catalog"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-900"
          }`}
        >
          <ListTree className="w-4 h-4" />
          1. Katalog & Ürün Tanımlama (Test Şartı)
        </button>

        <button
          onClick={() => vm.setActiveSubTab("inventory")}
          className={`pb-3 px-4 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 ${
            vm.activeSubTab === "inventory"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-900"
          }`}
        >
          <Layers className="w-4 h-4" />
          2. Envanter (Fiyat & Stok Revizyonu)
        </button>

        <button
          onClick={() => vm.setActiveSubTab("oms")}
          className={`pb-3 px-4 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 ${
            vm.activeSubTab === "oms"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-900"
          }`}
        >
          <PackageCheck className="w-4 h-4" />
          3. OMS Sipariş & Fatura Akışı
        </button>
      </div>

      {vm.activeSubTab === "catalog" && (
        <IntegratorCatalogTab
          fetchingCategories={vm.fetchingCategories}
          categories={vm.categories}
          selectedCategoryId={vm.selectedCategoryId}
          setSelectedCategoryId={vm.setSelectedCategoryId}
          categoryAttributes={vm.categoryAttributes}
          fetchingAttributes={vm.fetchingAttributes}
          catalogSending={vm.catalogSending}
          useUniqueBarcode={vm.useUniqueBarcode}
          setUseUniqueBarcode={vm.setUseUniqueBarcode}
          catalogTrackingId={vm.catalogTrackingId}
          catalogTaskStatus={vm.catalogTaskStatus}
          onFetchCategories={() => vm.handleFetchCategories("production")}
          onFetchAttributes={(catId) =>
            vm.handleFetchAttributes(catId, "production")
          }
          onSendSingle={() => vm.handleSendSingleCatalogProduct("production")}
          onSendVariant={() =>
            vm.handleSendVariantCatalogProducts("production")
          }
          onCheckStatus={(id) => vm.handleCheckCatalogStatus(id, "production")}
        />
      )}

      {vm.activeSubTab === "inventory" && (
        <IntegratorInventoryTab
          customSku1={vm.customSku1}
          setCustomSku1={vm.setCustomSku1}
          customSku2={vm.customSku2}
          setCustomSku2={vm.setCustomSku2}
          listingTrackingId={vm.listingTrackingId}
          listingTaskStatus={vm.listingTaskStatus}
          onSendSpecific={(item) =>
            vm.handleSendSpecificProduct(item, "production")
          }
          onSendBoth={() => vm.handleSendBothProducts("production")}
          onCheckListingStatus={(id) =>
            vm.checkListingStatus("production", id)
          }
        />
      )}

      {vm.activeSubTab === "oms" && (
        <IntegratorOmsTab
          fetchingOrders={vm.fetchingOrders}
          ordersResult={vm.ordersResult}
          simulatingOrder={vm.simulatingOrder}
          simulatedOrderResult={vm.simulatedOrderResult}
          onFetchLiveOrders={() => vm.handleFetchLiveOrders("production")}
          onSimulateTestOrder={vm.handleSimulateTestOrder}
        />
      )}

      <IntegratorConfigModal
        editingConfig={vm.editingConfig}
        setEditingConfig={vm.setEditingConfig}
        onSave={vm.handleSaveConfig}
      />
    </div>
  );
};
