import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useLanguage } from '../../contexts/LanguageContext';
import { translations } from '../../translations';
import {
  Vehicle,
  Driver,
  VehicleDocument,
  VehicleAssignment,
  VehicleMaintenance,
  VehicleMileage,
  VehicleIncident
} from '../../types';
import { FleetStats } from '../../components/dashboard/fleet/FleetStats';
import { FleetMainTabContent } from '../../components/dashboard/fleet/FleetMainTabContent';
import {
  createInitialVehicleFormData,
  safeFormatFleetDate,
  generateVehicleTitle,
  getFleetStatusColor,
  getFleetStatusText,
  exportVehiclesToExcel
} from './fleet/fleetHelpers';
import {
  FleetHeaderBanner,
  FleetTabsBar,
  FleetPaginationBar,
  type FleetMainTabId
} from './fleet/FleetHeaderAndTabs';
import { FleetModalsContainer } from './fleet/FleetModalsContainer';
import {
  PortfolioPriceDropAlertsModal,
  PortfolioAlertListingContext
} from '../../components/dashboard/PortfolioPriceDropAlertsModal';

interface FleetTabProps {
  storeId: number;
  isViewer?: boolean;
  branding?: any;
}

const FleetTab: React.FC<FleetTabProps> = ({ storeId, isViewer, branding }) => {
  const { lang } = useLanguage();
  const t = translations[lang].dashboard;
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [shareVehicle, setShareVehicle] = useState<Vehicle | null>(null);

  // Auto Contract Generator States
  const [autoContractVehicle, setAutoContractVehicle] = useState<Vehicle | null>(null);
  const [isAutoContractOpen, setIsAutoContractOpen] = useState(false);

  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showDriverDetailModal, setShowDriverDetailModal] = useState(false);
  const [activeMainTab, setActiveMainTab] = useState<FleetMainTabId>('vehicles');
  const [activeDetailTab, setActiveDetailTab] = useState<'info' | 'docs' | 'maintenance' | 'assignments' | 'mileage' | 'incidents'>('info');

  // All Fleet Data (for main tabs)
  const [allDocuments, setAllDocuments] = useState<any[]>([]);
  const [allMaintenance, setAllMaintenance] = useState<any[]>([]);
  const [allAssignments, setAllAssignments] = useState<any[]>([]);
  const [allMileage, setAllMileage] = useState<any[]>([]);
  const [allIncidents, setAllIncidents] = useState<any[]>([]);
  const [allDriverDocuments, setAllDriverDocuments] = useState<any[]>([]);

  // Detail Data
  const [documents, setDocuments] = useState<VehicleDocument[]>([]);
  const [maintenance, setMaintenance] = useState<VehicleMaintenance[]>([]);
  const [assignments, setAssignments] = useState<VehicleAssignment[]>([]);
  const [driverAssignments, setDriverAssignments] = useState<VehicleAssignment[]>([]);
  const [mileageLogs, setMileageLogs] = useState<VehicleMileage[]>([]);
  const [incidents, setIncidents] = useState<VehicleIncident[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);

  // Action Modal States
  const [showAddDocumentModal, setShowAddDocumentModal] = useState(false);
  const [showAddMaintenanceModal, setShowAddMaintenanceModal] = useState(false);
  const [showAddAssignmentModal, setShowAddAssignmentModal] = useState(false);
  const [showAddMileageModal, setShowAddMileageModal] = useState(false);
  const [showAddIncidentModal, setShowAddIncidentModal] = useState(false);
  const [showAddDriverModal, setShowAddDriverModal] = useState(false);

  const [driverFormData, setDriverFormData] = useState<any>({ name: '', phone: '', email: '', status: 'active' });
  const [maintenanceFormData, setMaintenanceFormData] = useState<any>({ type: '', date: '', status: 'planned', cost: 0, currency: 'TRY' });
  const [assignmentFormData, setAssignmentFormData] = useState<any>({ user_email: '', start_date: '', start_mileage: 0 });
  const [mileageFormData, setMileageFormData] = useState<any>({ date: '', mileage: 0 });
  const [incidentFormData, setIncidentFormData] = useState<any>({ type: '', date: '', description: '', cost: 0 });
  const [documentFormData, setDocumentFormData] = useState<any>({ type: '', expiry_date: '', document_number: '' });

  const [statusFilter, setStatusFilter] = useState('all');
  const [brandFilter, setBrandFilter] = useState('all');
  const [modelFilter, setModelFilter] = useState('all');
  const [driverSearch, setDriverSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  // AI & Luxury Presentation States
  const [generatingVehicleDesc, setGeneratingVehicleDesc] = useState(false);
  const [vehicleAiNotice, setVehicleAiNotice] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<Vehicle>>(() => createInitialVehicleFormData(false));

  const handleGenerateVehicleDesc = async () => {
    if (!formData.brand || !formData.model) {
      alert("Lütfen önce marka ve model bilgilerini giriniz.");
      return;
    }
    setGeneratingVehicleDesc(true);
    try {
      const res = await api.post("/api/store/generate-vehicle-desc", {
        brand: formData.brand,
        model: formData.model,
        year: formData.year,
        currentMileage: formData.current_mileage,
        transmission: formData.transmission,
        fuelType: formData.fuel_type,
        color: formData.color,
        bodyType: formData.body_type,
        paintReport: formData.paint_report,
        tramer_amount: formData.tramer_amount,
        tramer_currency: formData.tramer_currency,
        sellingPrice: formData.selling_price,
        currency: formData.currency,
        lang: 'tr'
      });
      if (res.text) {
        setFormData(prev => ({
          ...prev,
          market_story: res.text,
          technical_description: res.text
        }));
        setVehicleAiNotice("Araç portföy hikayesi ve teknik açıklama yapay zeka tarafından başarıyla oluşturuldu.");
        setTimeout(() => setVehicleAiNotice(null), 5000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setGeneratingVehicleDesc(false);
    }
  };

  const [priceAlerts, setPriceAlerts] = useState<any[]>([]);
  const [priceAlertCounts, setPriceAlertCounts] = useState<Record<string, { pending: number; notified: number; total: number }>>({});
  const [pendingPriceAlertsTotal, setPendingPriceAlertsTotal] = useState(0);
  const [priceAlertModalState, setPriceAlertModalState] = useState<{ open: boolean; listing: PortfolioAlertListingContext | null }>({
    open: false,
    listing: null
  });

  const isAutomotiveStore =
    branding?.store_type !== 'project_developer' &&
    branding?.page_layout_settings?.sector !== 'project_developer' &&
    (['automotive', 'auto_gallery', 'motor_vehicle', 'auto', 'autolp'].includes(String(branding?.store_type || '').toLowerCase()) ||
      ['automotive', 'auto_gallery', 'motor_vehicle', 'auto', 'autolp'].includes(String(branding?.page_layout_settings?.sector || '').toLowerCase()));

  const fetchPriceAlerts = async () => {
    if (!storeId || !isAutomotiveStore) return;
    try {
      const res = await api.getStoreProductAlerts(Number(storeId));
      if (Array.isArray(res?.alerts)) {
        setPriceAlerts(res.alerts);
        setPriceAlertCounts(res.countsByProduct || {});
        setPendingPriceAlertsTotal(Number(res.pendingTotal || 0));
      }
    } catch (err) {
      console.error('Error fetching automotive price alerts:', err);
    }
  };

  useEffect(() => {
    fetchVehicles();
    fetchAllFleetData();
    fetchDrivers();
    fetchPriceAlerts();
  }, [storeId, isAutomotiveStore]);

  const fetchVehicles = async () => {
    try {
      setLoading(true);
      const res = await api.getVehicles(storeId);
      setVehicles(res);
    } catch (error) {
      console.error('Error fetching vehicles:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDrivers = async () => {
    try {
      const res = await api.getDrivers(storeId);
      setDrivers(Array.isArray(res) ? res : []);
    } catch (error) {
      console.error('Error fetching drivers:', error);
      setDrivers([]);
    }
  };

  const fetchAllFleetData = async () => {
    try {
      const [docs, maint, assign, mileage, inc, driverDocs] = await Promise.all([
        api.getAllFleetDocuments(storeId),
        api.getAllFleetMaintenance(storeId),
        api.getAllFleetAssignments(storeId),
        api.getAllFleetMileage(storeId),
        api.getAllFleetIncidents(storeId),
        api.getAllFleetDriverDocuments(storeId).catch(() => [])
      ]);
      setAllDocuments(docs);
      setAllMaintenance(maint);
      setAllAssignments(assign);
      setAllMileage(mileage);
      setAllIncidents(inc);
      setAllDriverDocuments(Array.isArray(driverDocs) ? driverDocs : []);
    } catch (error) {
      console.error('Error fetching all fleet data:', error);
    }
  };

  const fetchVehicleDetails = async (vehicle: Vehicle) => {
    try {
      const [docs, maint, assign, mileage, inc] = await Promise.all([
        api.getVehicleDocuments(vehicle.id),
        api.getVehicleMaintenance(vehicle.id),
        api.getVehicleAssignments(vehicle.id),
        api.getVehicleMileage(vehicle.id),
        api.getVehicleIncidents(vehicle.id)
      ]);
      setDocuments(Array.isArray(docs) ? docs : []);
      setMaintenance(Array.isArray(maint) ? maint : []);
      setAssignments(Array.isArray(assign) ? assign : []);
      setMileageLogs(Array.isArray(mileage) ? mileage : []);
      setIncidents(Array.isArray(inc) ? inc : []);
    } catch (error) {
      console.error('Error fetching vehicle details:', error);
    }
  };

  const fetchDriverDetails = async (driver: Driver) => {
    try {
      const [, assign] = await Promise.all([
        api.getDriverDocuments(driver.id),
        api.getDriverAssignments(driver.id)
      ]);
      setDriverAssignments(Array.isArray(assign) ? assign : []);
    } catch (error) {
      console.error('Error fetching driver details:', error);
    }
  };

  const handleCreateVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.createVehicle({ ...formData, store_id: storeId });
      if (res.error) {
        alert(res.error);
        return;
      }
      setVehicles([...(vehicles || []), res]);
      setShowAddModal(false);
      setFormData(createInitialVehicleFormData(false));
      alert(t.successSaved);
    } catch {
      alert(t.errorOccurred);
    }
  };

  const handleUpdateVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVehicle) return;
    try {
      const res = await api.updateVehicle(selectedVehicle.id, formData);
      if (res.error) {
        alert(res.error);
        return;
      }
      setVehicles((vehicles || []).map(v => v.id === selectedVehicle.id ? res : v));
      setShowAddModal(false);
      setSelectedVehicle(res);
    } catch {
      alert(t.errorOccurred);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Submitting vehicle form, formData:", formData);
    if (selectedVehicle) {
      await handleUpdateVehicle(e);
    } else {
      await handleCreateVehicle(e);
    }
  };

  const handleCreateDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.createDriver({ ...driverFormData, store_id: storeId });
      if (res.error) {
        alert(res.error);
        return;
      }
      setDrivers([...(drivers || []), res]);
      setShowAddDriverModal(false);
    } catch {
      alert(t.errorOccurred);
    }
  };

  const handleSubmitDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedDriver) {
      try {
        const res = await api.updateDriver(selectedDriver.id, driverFormData);
        if (res.error) {
          alert(res.error);
          return;
        }
        setDrivers((drivers || []).map(d => d.id === selectedDriver.id ? res : d));
        setShowAddDriverModal(false);
        setSelectedDriver(null);
      } catch {
        alert(t.errorOccurred);
      }
    } else {
      await handleCreateDriver(e);
    }
  };

  const handleCreateMaintenance = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { vehicle_id, ...rest } = maintenanceFormData;
      const res = await api.createVehicleMaintenance(vehicle_id, rest);
      if (res.error) {
        alert(res.error);
        return;
      }
      setAllMaintenance([...(allMaintenance || []), res]);
      if (selectedVehicle && Number(vehicle_id) === selectedVehicle.id) {
        setMaintenance([...(maintenance || []), res]);
      }
      setShowAddMaintenanceModal(false);
    } catch {
      alert(t.errorOccurred);
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { vehicle_id, ...rest } = assignmentFormData;
      const res = await api.createVehicleAssignment(vehicle_id, rest);
      if (res.error) {
        alert(res.error);
        return;
      }
      setAllAssignments([...(allAssignments || []), res]);
      if (selectedVehicle && Number(vehicle_id) === selectedVehicle.id) {
        setAssignments([...(assignments || []), res]);
      }
      setShowAddAssignmentModal(false);
    } catch {
      alert(t.errorOccurred);
    }
  };

  const handleCreateMileage = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { vehicle_id, ...rest } = mileageFormData;
      const res = await api.createVehicleMileage(vehicle_id, rest);
      if (res.error) {
        alert(res.error);
        return;
      }
      setAllMileage([...(allMileage || []), res]);
      if (selectedVehicle && Number(vehicle_id) === selectedVehicle.id) {
        setMileageLogs([...(mileageLogs || []), res]);
        setSelectedVehicle({ ...selectedVehicle, current_mileage: res.mileage });
        setVehicles(prev => (prev || []).map(v => v.id === selectedVehicle.id ? { ...v, current_mileage: res.mileage } : v));
      }
      setShowAddMileageModal(false);
    } catch {
      alert(t.errorOccurred);
    }
  };

  const handleCreateIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { vehicle_id, ...rest } = incidentFormData;
      const res = await api.createVehicleIncident(vehicle_id, rest);
      if (res.error) {
        alert(res.error);
        return;
      }
      setAllIncidents([...(allIncidents || []), res]);
      if (selectedVehicle && Number(vehicle_id) === selectedVehicle.id) {
        setIncidents([...(incidents || []), res]);
      }
      setShowAddIncidentModal(false);
    } catch {
      alert(t.errorOccurred);
    }
  };

  const handleCreateDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { vehicle_id, ...rest } = documentFormData;
      const res = await api.createVehicleDocument(vehicle_id, rest);
      if (res.error) {
        alert(res.error);
        return;
      }
      setAllDocuments([...(allDocuments || []), res]);
      if (selectedVehicle && Number(vehicle_id) === selectedVehicle.id) {
        setDocuments([...(documents || []), res]);
      }
      setShowAddDocumentModal(false);
    } catch {
      alert(t.errorOccurred);
    }
  };

  const handleDeleteVehicle = async (id: number) => {
    if (!window.confirm(t.deleteVehicleConfirm)) return;
    try {
      await api.deleteVehicle(id);
      setVehicles((vehicles || []).filter(v => v.id !== id));
    } catch {
      alert(t.errorOccurred);
    }
  };

  const handleDeleteDocument = async (id: number) => {
    if (!window.confirm(t.deleteConfirm)) return;
    try {
      await api.deleteVehicleDocument(id);
      setDocuments((documents || []).filter(d => d.id !== id));
    } catch {
      alert(t.errorDeletingDocument);
    }
  };

  const handleDeleteMaintenance = async (id: number) => {
    if (!window.confirm(t.deleteConfirm)) return;
    try {
      await api.deleteVehicleMaintenance(id);
      setMaintenance((maintenance || []).filter(m => m.id !== id));
    } catch {
      alert(t.errorSavingMaintenance);
    }
  };

  const handleUpdateAssignment = async (id: number, data: any) => {
    try {
      const existing = (allAssignments || []).find(a => a.id === id) || (assignments || []).find(a => a.id === id);
      const vehicle = existing ? vehicles.find(v => v.id === existing.vehicle_id) : null;
      const defaultEndMileage = vehicle?.current_mileage || existing?.start_mileage || 0;
      const payload = (typeof data === 'object' && data !== null)
        ? {
            end_date: data.end_date || new Date().toISOString().split('T')[0],
            end_mileage: data.end_mileage ?? defaultEndMileage,
            status: data.status || 'returned'
          }
        : {
            end_date: new Date().toISOString().split('T')[0],
            end_mileage: (typeof data === 'number' && data > 0) ? data : defaultEndMileage,
            status: 'returned'
          };
      const res = await api.updateVehicleAssignment(id, payload);
      if (res.error) {
        alert(res.error);
        return;
      }
      setAssignments(prev => (prev || []).map(a => a.id === id ? { ...a, ...res } : a));
      setAllAssignments(prev => (prev || []).map(a => a.id === id ? { ...a, ...res } : a));
    } catch {
      alert(t.errorSavingAssignment);
    }
  };

  const handleEditMaintenance = (m: VehicleMaintenance) => {
    setMaintenanceFormData({
      type: m.type,
      date: m.date ? m.date.split('T')[0] : '',
      mileage: m.mileage,
      cost: m.cost,
      currency: m.currency,
      provider_name: m.provider_name,
      description: m.description,
      status: m.status,
      next_maintenance_date: m.next_maintenance_date ? m.next_maintenance_date.split('T')[0] : '',
      next_maintenance_mileage: m.next_maintenance_mileage
    } as any);
    setShowAddMaintenanceModal(true);
  };

  const handleDeleteDriver = async (id: number) => {
    if (!window.confirm(t.deleteConfirm)) return;
    try {
      await api.deleteDriver(id);
      setDrivers((drivers || []).filter(d => d.id !== id));
    } catch {
      alert(t.errorDeletingDriver);
    }
  };

  const getStatusText = (status: string) => getFleetStatusText(status, t, lang);

  const getCurrentDriverName = (vehicleId: number) => {
    const activeAssignment = (allAssignments || []).find(a => a.vehicle_id === vehicleId && a.status === 'active');
    if (!activeAssignment) return '-';
    if (activeAssignment.driver_id) {
      const driver = (drivers || []).find(d => d.id === activeAssignment.driver_id);
      return driver ? driver.name : activeAssignment.user_email;
    }
    return activeAssignment.user_email;
  };

  const getVehiclePlate = (id: number) => (vehicles || []).find(v => v.id === id)?.plate || `ID: ${id}`;

  const filteredVehicles = (vehicles || []).filter(v => {
    const matchesSearch = (v.plate?.toLowerCase() || '').includes((searchQuery || '').toLowerCase()) ||
                          (v.brand?.toLowerCase() || '').includes((searchQuery || '').toLowerCase()) ||
                          (v.model?.toLowerCase() || '').includes((searchQuery || '').toLowerCase());
    const matchesStatus = statusFilter === 'all' || v.status === statusFilter;
    const matchesBrand = brandFilter === 'all' || !brandFilter || v.brand === brandFilter;
    const matchesModel = modelFilter === 'all' || !modelFilter || v.model === modelFilter;
    return matchesSearch && matchesStatus && matchesBrand && matchesModel;
  });

  const paginatedVehicles = filteredVehicles.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <FleetHeaderBanner
        vehicles={vehicles}
        branding={branding}
        isViewer={isViewer}
        t={t}
        pendingAlertsCount={pendingPriceAlertsTotal}
        onOpenAllPriceAlerts={() => setPriceAlertModalState({ open: true, listing: null })}
        onAddVehicle={() => {
          setSelectedVehicle(null);
          setFormData(createInitialVehicleFormData(Boolean(branding?.is_demo)));
          setShowAddModal(true);
        }}
        onExportExcel={() => exportVehiclesToExcel(vehicles, t, getStatusText, getCurrentDriverName)}
      />

      <FleetStats
        vehicles={vehicles}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        brandFilter={brandFilter}
        setBrandFilter={setBrandFilter}
        modelFilter={modelFilter}
        setModelFilter={setModelFilter}
        setCurrentPage={setCurrentPage}
        lang={lang}
        t={t}
      />

      <FleetTabsBar
        activeMainTab={activeMainTab}
        setActiveMainTab={setActiveMainTab}
        t={t}
      />

      <FleetMainTabContent
        activeTab={activeMainTab}
        vehicles={vehicles}
        paginatedVehicles={paginatedVehicles}
        drivers={drivers}
        driverSearch={driverSearch}
        setDriverSearch={setDriverSearch}
        allDocuments={allDocuments}
        allAssignments={allAssignments}
        allMaintenance={allMaintenance}
        allMileageLogs={allMileage}
        allIncidents={allIncidents}
        allDriverDocuments={allDriverDocuments}
        lang={lang}
        t={t}
        isViewer={!!isViewer}
        getStatusColor={getFleetStatusColor}
        getStatusText={getStatusText}
        generateVehicleTitle={generateVehicleTitle}
        getVehiclePlate={getVehiclePlate}
        safeFormatDate={safeFormatFleetDate}
        setSelectedVehicle={setSelectedVehicle}
        fetchVehicleDetails={fetchVehicleDetails}
        setShowDetailModal={setShowDetailModal}
        setShareVehicle={setShareVehicle}
        setIsShareModalOpen={setIsShareModalOpen}
        setFormData={setFormData}
        setShowAddModal={setShowAddModal}
        handleDeleteVehicle={handleDeleteVehicle}
        setDriverFormData={setDriverFormData}
        setShowAddDriverModal={setShowAddDriverModal}
        setSelectedDriver={setSelectedDriver}
        fetchDriverDetails={fetchDriverDetails}
        setShowDriverDetailModal={setShowDriverDetailModal}
        handleDeleteDriver={handleDeleteDriver}
        handleEditMaintenance={handleEditMaintenance}
        handleDeleteMaintenance={handleDeleteMaintenance}
        handleUpdateAssignment={handleUpdateAssignment}
        handleDeleteIncident={async (id) => {
          if (!window.confirm(t.deleteConfirm)) return;
          try {
            await api.delete(`/api/fleet/vehicle-incidents/${id}`);
            setAllIncidents(allIncidents.filter(i => i.id !== id));
            setIncidents(incidents.filter(i => i.id !== id));
          } catch {
            alert(t.errorOccurred);
          }
        }}
        handleDeleteDocument={handleDeleteDocument}
        setAutoContractVehicle={setAutoContractVehicle}
        setIsAutoContractOpen={setIsAutoContractOpen}
        setShowAddMaintenanceModal={setShowAddMaintenanceModal}
        setShowAddAssignmentModal={setShowAddAssignmentModal}
        setShowAddMileageModal={setShowAddMileageModal}
        setShowAddIncidentModal={setShowAddIncidentModal}
        setShowAddDocumentModal={setShowAddDocumentModal}
        priceAlertCounts={priceAlertCounts}
        onOpenPriceAlerts={
          isAutomotiveStore
            ? (vehicle) =>
                setPriceAlertModalState({
                  open: true,
                  listing: {
                    id: `v_${vehicle.id}`,
                    title: generateVehicleTitle(vehicle) || vehicle.plate,
                    referenceNo: vehicle.plate,
                    currentPrice: Number(vehicle.selling_price) || 0,
                    currency: vehicle.currency || 'TRY'
                  }
                })
            : undefined
        }
      />

      {activeMainTab === 'vehicles' && (
        <FleetPaginationBar
          totalItems={filteredVehicles.length}
          itemsPerPage={itemsPerPage}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
        />
      )}

      <FleetModalsContainer
        t={t}
        lang={lang}
        isViewer={!!isViewer}
        branding={branding}
        vehicles={vehicles}
        drivers={drivers}
        selectedVehicle={selectedVehicle}
        setSelectedVehicle={setSelectedVehicle}
        selectedDriver={selectedDriver}
        activeDetailTab={activeDetailTab}
        setActiveDetailTab={setActiveDetailTab}
        documents={documents}
        maintenance={maintenance}
        assignments={assignments}
        driverAssignments={driverAssignments}
        mileageLogs={mileageLogs}
        incidents={incidents}
        getStatusColor={getFleetStatusColor}
        getStatusText={getStatusText}
        generateVehicleTitle={generateVehicleTitle}
        getVehiclePlate={getVehiclePlate}
        safeFormatDate={safeFormatFleetDate}
        showAddModal={showAddModal}
        setShowAddModal={setShowAddModal}
        formData={formData}
        setFormData={setFormData}
        handleSubmitVehicle={handleSubmit}
        generatingVehicleDesc={generatingVehicleDesc}
        handleGenerateVehicleDesc={handleGenerateVehicleDesc}
        vehicleAiNotice={vehicleAiNotice}
        showDetailModal={showDetailModal}
        setShowDetailModal={setShowDetailModal}
        handleDeleteDocument={handleDeleteDocument}
        handleDeleteMaintenance={handleDeleteMaintenance}
        handleUpdateAssignment={handleUpdateAssignment}
        isAutoContractOpen={isAutoContractOpen}
        setIsAutoContractOpen={setIsAutoContractOpen}
        autoContractVehicle={autoContractVehicle}
        setAutoContractVehicle={setAutoContractVehicle}
        onSaveAutoContract={async (contractDoc) => {
          if (!autoContractVehicle) return;
          try {
            const res = await api.createVehicleDocument(autoContractVehicle.id, contractDoc);
            if (res.error) {
              alert(res.error);
              return;
            }
            setAllDocuments([...(allDocuments || []), res]);
            if (selectedVehicle && autoContractVehicle.id === selectedVehicle.id) {
              setDocuments([...(documents || []), res]);
            }
            alert("Sözleşme başarıyla GÜVENLİ DEPOLAMA alanına kaydedildi!");
            setIsAutoContractOpen(false);
            setAutoContractVehicle(null);
          } catch (error: any) {
            alert("Sözleşme kaydedilirken hata oluştu: " + error.message);
          }
        }}
        isShareModalOpen={isShareModalOpen}
        setIsShareModalOpen={setIsShareModalOpen}
        shareVehicle={shareVehicle}
        setShareVehicle={setShareVehicle}
        showAddDriverModal={showAddDriverModal}
        setShowAddDriverModal={setShowAddDriverModal}
        driverFormData={driverFormData}
        setDriverFormData={setDriverFormData}
        handleSubmitDriver={handleSubmitDriver}
        showDriverDetailModal={showDriverDetailModal}
        setShowDriverDetailModal={setShowDriverDetailModal}
        showAddMaintenanceModal={showAddMaintenanceModal}
        setShowAddMaintenanceModal={setShowAddMaintenanceModal}
        maintenanceFormData={maintenanceFormData}
        setMaintenanceFormData={setMaintenanceFormData}
        handleCreateMaintenance={handleCreateMaintenance}
        showAddAssignmentModal={showAddAssignmentModal}
        setShowAddAssignmentModal={setShowAddAssignmentModal}
        assignmentFormData={assignmentFormData}
        setAssignmentFormData={setAssignmentFormData}
        handleCreateAssignment={handleCreateAssignment}
        showAddMileageModal={showAddMileageModal}
        setShowAddMileageModal={setShowAddMileageModal}
        mileageFormData={mileageFormData}
        setMileageFormData={setMileageFormData}
        handleCreateMileage={handleCreateMileage}
        showAddIncidentModal={showAddIncidentModal}
        setShowAddIncidentModal={setShowAddIncidentModal}
        incidentFormData={incidentFormData}
        setIncidentFormData={setIncidentFormData}
        handleCreateIncident={handleCreateIncident}
        showAddDocumentModal={showAddDocumentModal}
        setShowAddDocumentModal={setShowAddDocumentModal}
        documentFormData={documentFormData}
        setDocumentFormData={setDocumentFormData}
        handleCreateDocument={handleCreateDocument}
      />

      {isAutomotiveStore && (
        <PortfolioPriceDropAlertsModal
          isOpen={priceAlertModalState.open}
          onClose={() => setPriceAlertModalState({ open: false, listing: null })}
          storeId={storeId}
          listing={priceAlertModalState.listing}
          alerts={priceAlerts}
          onRefreshAlerts={fetchPriceAlerts}
          sector="automotive"
        />
      )}
    </div>
  );
};

export default FleetTab;
