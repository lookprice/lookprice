import React from 'react';
import {
  Vehicle,
  Driver,
  VehicleDocument,
  VehicleAssignment,
  VehicleMaintenance,
  VehicleMileage,
  VehicleIncident
} from '../../../types';
import { VehicleFormModal } from '../../../components/dashboard/fleet/VehicleFormModal';
import { VehicleDetailModal } from '../../../components/dashboard/fleet/VehicleDetailModal';
import { DriverFormModal } from '../../../components/dashboard/fleet/DriverFormModal';
import { MaintenanceFormModal } from '../../../components/dashboard/fleet/MaintenanceFormModal';
import { AssignmentFormModal } from '../../../components/dashboard/fleet/AssignmentFormModal';
import { MileageFormModal } from '../../../components/dashboard/fleet/MileageFormModal';
import { IncidentFormModal } from '../../../components/dashboard/fleet/IncidentFormModal';
import { DocumentFormModal } from '../../../components/dashboard/fleet/DocumentFormModal';
import { AutoContractModal } from '../../../components/AutoContractModal';
import { AutomotiveSocialMediaShareModal } from '../../../components/AutomotiveSocialMediaShareModal';
import { DriverDetailModal } from './DriverDetailModal';
import { mapVehicleToFormData } from './fleetHelpers';

interface FleetModalsContainerProps {
  t: any;
  lang: string;
  isViewer: boolean;
  branding?: any;
  vehicles: Vehicle[];
  drivers: Driver[];
  selectedVehicle: Vehicle | null;
  setSelectedVehicle: React.Dispatch<React.SetStateAction<Vehicle | null>>;
  selectedDriver: Driver | null;
  activeDetailTab: 'info' | 'docs' | 'maintenance' | 'assignments' | 'mileage' | 'incidents';
  setActiveDetailTab: React.Dispatch<React.SetStateAction<'info' | 'docs' | 'maintenance' | 'assignments' | 'mileage' | 'incidents'>>;
  documents: VehicleDocument[];
  maintenance: VehicleMaintenance[];
  assignments: VehicleAssignment[];
  driverAssignments: VehicleAssignment[];
  mileageLogs: VehicleMileage[];
  incidents: VehicleIncident[];
  getStatusColor: (status: string) => string;
  getStatusText: (status: string) => string;
  generateVehicleTitle: (v: any) => string;
  getVehiclePlate: (id: number) => string;
  safeFormatDate: (dateString: string | Date | null | undefined, formatStr?: string) => string;
  showAddModal: boolean;
  setShowAddModal: React.Dispatch<React.SetStateAction<boolean>>;
  formData: Partial<Vehicle>;
  setFormData: React.Dispatch<React.SetStateAction<Partial<Vehicle>>>;
  handleSubmitVehicle: (e: React.FormEvent) => void;
  generatingVehicleDesc: boolean;
  handleGenerateVehicleDesc: () => void;
  vehicleAiNotice: string | null;
  showDetailModal: boolean;
  setShowDetailModal: React.Dispatch<React.SetStateAction<boolean>>;
  handleDeleteDocument: (id: number) => void;
  handleDeleteMaintenance: (id: number) => void;
  handleUpdateAssignment: (id: number, data: any) => void;
  isAutoContractOpen: boolean;
  setIsAutoContractOpen: React.Dispatch<React.SetStateAction<boolean>>;
  autoContractVehicle: Vehicle | null;
  setAutoContractVehicle: React.Dispatch<React.SetStateAction<Vehicle | null>>;
  onSaveAutoContract: (contractDoc: any) => Promise<void>;
  isShareModalOpen: boolean;
  setIsShareModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  shareVehicle: Vehicle | null;
  setShareVehicle: React.Dispatch<React.SetStateAction<Vehicle | null>>;
  showAddDriverModal: boolean;
  setShowAddDriverModal: React.Dispatch<React.SetStateAction<boolean>>;
  driverFormData: any;
  setDriverFormData: React.Dispatch<React.SetStateAction<any>>;
  handleSubmitDriver: (e: React.FormEvent) => void;
  showDriverDetailModal: boolean;
  setShowDriverDetailModal: React.Dispatch<React.SetStateAction<boolean>>;
  showAddMaintenanceModal: boolean;
  setShowAddMaintenanceModal: React.Dispatch<React.SetStateAction<boolean>>;
  maintenanceFormData: any;
  setMaintenanceFormData: React.Dispatch<React.SetStateAction<any>>;
  handleCreateMaintenance: (e: React.FormEvent) => void;
  showAddAssignmentModal: boolean;
  setShowAddAssignmentModal: React.Dispatch<React.SetStateAction<boolean>>;
  assignmentFormData: any;
  setAssignmentFormData: React.Dispatch<React.SetStateAction<any>>;
  handleCreateAssignment: (e: React.FormEvent) => void;
  showAddMileageModal: boolean;
  setShowAddMileageModal: React.Dispatch<React.SetStateAction<boolean>>;
  mileageFormData: any;
  setMileageFormData: React.Dispatch<React.SetStateAction<any>>;
  handleCreateMileage: (e: React.FormEvent) => void;
  showAddIncidentModal: boolean;
  setShowAddIncidentModal: React.Dispatch<React.SetStateAction<boolean>>;
  incidentFormData: any;
  setIncidentFormData: React.Dispatch<React.SetStateAction<any>>;
  handleCreateIncident: (e: React.FormEvent) => void;
  showAddDocumentModal: boolean;
  setShowAddDocumentModal: React.Dispatch<React.SetStateAction<boolean>>;
  documentFormData: any;
  setDocumentFormData: React.Dispatch<React.SetStateAction<any>>;
  handleCreateDocument: (e: React.FormEvent) => void;
}

export const FleetModalsContainer: React.FC<FleetModalsContainerProps> = ({
  t,
  lang,
  isViewer,
  branding,
  vehicles,
  drivers,
  selectedVehicle,
  setSelectedVehicle,
  selectedDriver,
  activeDetailTab,
  setActiveDetailTab,
  documents,
  maintenance,
  assignments,
  driverAssignments,
  mileageLogs,
  incidents,
  getStatusColor,
  getStatusText,
  generateVehicleTitle,
  getVehiclePlate,
  safeFormatDate,
  showAddModal,
  setShowAddModal,
  formData,
  setFormData,
  handleSubmitVehicle,
  generatingVehicleDesc,
  handleGenerateVehicleDesc,
  vehicleAiNotice,
  showDetailModal,
  setShowDetailModal,
  handleDeleteDocument,
  handleDeleteMaintenance,
  handleUpdateAssignment,
  isAutoContractOpen,
  setIsAutoContractOpen,
  autoContractVehicle,
  setAutoContractVehicle,
  onSaveAutoContract,
  isShareModalOpen,
  setIsShareModalOpen,
  shareVehicle,
  setShareVehicle,
  showAddDriverModal,
  setShowAddDriverModal,
  driverFormData,
  setDriverFormData,
  handleSubmitDriver,
  showDriverDetailModal,
  setShowDriverDetailModal,
  showAddMaintenanceModal,
  setShowAddMaintenanceModal,
  maintenanceFormData,
  setMaintenanceFormData,
  handleCreateMaintenance,
  showAddAssignmentModal,
  setShowAddAssignmentModal,
  assignmentFormData,
  setAssignmentFormData,
  handleCreateAssignment,
  showAddMileageModal,
  setShowAddMileageModal,
  mileageFormData,
  setMileageFormData,
  handleCreateMileage,
  showAddIncidentModal,
  setShowAddIncidentModal,
  incidentFormData,
  setIncidentFormData,
  handleCreateIncident,
  showAddDocumentModal,
  setShowAddDocumentModal,
  documentFormData,
  setDocumentFormData,
  handleCreateDocument
}) => {
  return (
    <>
      <VehicleFormModal
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          setSelectedVehicle(null);
        }}
        selectedVehicle={selectedVehicle}
        formData={formData}
        setFormData={setFormData}
        handleSubmit={handleSubmitVehicle}
        t={t}
        lang={lang}
        isTr={lang === 'tr'}
        generatingVehicleDesc={generatingVehicleDesc}
        handleGenerateVehicleDesc={handleGenerateVehicleDesc}
        vehicleAiNotice={vehicleAiNotice}
        isDemoStore={Boolean(branding?.is_demo)}
      />

      <VehicleDetailModal
        isOpen={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        vehicle={selectedVehicle}
        t={t}
        lang={lang}
        isViewer={isViewer}
        activeVehicleTab={activeDetailTab}
        setActiveVehicleTab={setActiveDetailTab}
        documents={documents}
        maintenance={maintenance}
        assignments={assignments}
        mileageLogs={mileageLogs}
        incidents={incidents}
        drivers={drivers}
        getStatusColor={getStatusColor}
        getStatusText={getStatusText}
        generateVehicleTitle={generateVehicleTitle}
        onAddDocument={() => {
          if (!selectedVehicle) return;
          setDocumentFormData({
            vehicle_id: selectedVehicle.id,
            type: '',
            expiry_date: '',
            document_number: '',
            issue_date: '',
            document_url: '',
            notes: ''
          });
          setShowAddDocumentModal(true);
        }}
        onAddMaintenance={() => {
          if (!selectedVehicle) return;
          setMaintenanceFormData({
            vehicle_id: selectedVehicle.id,
            type: '',
            date: '',
            status: 'planned',
            cost: 0,
            currency: 'TRY',
            provider_name: '',
            notes: ''
          });
          setShowAddMaintenanceModal(true);
        }}
        onAddAssignment={() => {
          if (!selectedVehicle) return;
          setAssignmentFormData({
            vehicle_id: selectedVehicle.id,
            user_email: '',
            start_date: '',
            start_mileage: selectedVehicle.current_mileage || 0,
            status: 'active'
          });
          setShowAddAssignmentModal(true);
        }}
        onAddMileage={() => {
          if (!selectedVehicle) return;
          setMileageFormData({
            vehicle_id: selectedVehicle.id,
            date: '',
            mileage: selectedVehicle.current_mileage || 0
          });
          setShowAddMileageModal(true);
        }}
        onAddIncident={() => {
          if (!selectedVehicle) return;
          setIncidentFormData({
            vehicle_id: selectedVehicle.id,
            type: '',
            date: '',
            description: '',
            cost: 0
          });
          setShowAddIncidentModal(true);
        }}
        handleDeleteDocument={handleDeleteDocument}
        handleDeleteMaintenance={handleDeleteMaintenance}
        handleUpdateAssignment={handleUpdateAssignment}
        onEditVehicle={() => {
          if (!selectedVehicle) return;
          setFormData(mapVehicleToFormData(selectedVehicle));
          setShowAddModal(true);
        }}
      />

      <AutoContractModal
        isOpen={isAutoContractOpen}
        onClose={() => {
          setIsAutoContractOpen(false);
          setAutoContractVehicle(null);
        }}
        vehicle={autoContractVehicle}
        storeName={branding?.store_name || branding?.name || (lang === 'tr' ? 'Seçkin Otomotiv' : 'Premium Automotive')}
        branding={branding}
        onSaveContract={onSaveAutoContract}
      />

      <AutomotiveSocialMediaShareModal
        isOpen={isShareModalOpen}
        onClose={() => {
          setIsShareModalOpen(false);
          setShareVehicle(null);
        }}
        vehicle={shareVehicle}
        branding={branding}
      />

      <DriverFormModal
        isOpen={showAddDriverModal}
        onClose={() => setShowAddDriverModal(false)}
        lang={lang}
        formData={driverFormData}
        setFormData={setDriverFormData}
        handleSubmit={handleSubmitDriver}
      />

      <DriverDetailModal
        isOpen={showDriverDetailModal}
        driver={selectedDriver}
        driverAssignments={driverAssignments}
        lang={lang}
        isViewer={isViewer}
        getVehiclePlate={getVehiclePlate}
        safeFormatDate={safeFormatDate}
        onClose={() => setShowDriverDetailModal(false)}
        onEditDriver={(driver) => {
          setDriverFormData(driver);
          setShowDriverDetailModal(false);
          setShowAddDriverModal(true);
        }}
      />

      <MaintenanceFormModal
        isOpen={showAddMaintenanceModal}
        onClose={() => setShowAddMaintenanceModal(false)}
        lang={lang}
        formData={maintenanceFormData}
        setFormData={setMaintenanceFormData}
        handleSubmit={handleCreateMaintenance}
        vehicles={vehicles || []}
      />

      <AssignmentFormModal
        isOpen={showAddAssignmentModal}
        onClose={() => setShowAddAssignmentModal(false)}
        lang={lang}
        formData={assignmentFormData}
        setFormData={setAssignmentFormData}
        handleSubmit={handleCreateAssignment}
        vehicles={vehicles || []}
        drivers={drivers || []}
      />

      <MileageFormModal
        isOpen={showAddMileageModal}
        onClose={() => setShowAddMileageModal(false)}
        lang={lang}
        formData={mileageFormData}
        setFormData={setMileageFormData}
        handleSubmit={handleCreateMileage}
        vehicles={vehicles || []}
      />

      <IncidentFormModal
        isOpen={showAddIncidentModal}
        onClose={() => setShowAddIncidentModal(false)}
        lang={lang}
        formData={incidentFormData}
        setFormData={setIncidentFormData}
        handleSubmit={handleCreateIncident}
        vehicles={vehicles || []}
      />

      <DocumentFormModal
        isOpen={showAddDocumentModal}
        onClose={() => setShowAddDocumentModal(false)}
        lang={lang}
        formData={documentFormData}
        setFormData={setDocumentFormData}
        handleSubmit={handleCreateDocument}
        vehicles={vehicles || []}
      />
    </>
  );
};
