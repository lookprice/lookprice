import React, { useState, useEffect } from "react";
import { api } from "../../services/api";
import { HotelCalendarTab } from "./hotel/HotelCalendarTab";
import { HotelGuestsTab } from "./hotel/HotelGuestsTab";
import { HotelOnlineBookingsTab } from "./hotel/HotelOnlineBookingsTab";
import { HotelPmsHeaderAndBanners } from "./hotel/HotelPmsHeaderAndBanners";
import { HotelRoomsGridAndListTab, RoomStatusFilter } from "./hotel/HotelRoomsGridAndListTab";
import { HotelModalsLayer } from "./hotel/HotelModalsLayer";
import { useHotelOnlineReservations } from "./hotel/useHotelOnlineReservations";
import { useHotelRoomActions } from "./hotel/useHotelRoomActions";
import {
  HotelRoom,
  RoomReservation,
  ParsedBedAndCapacity,
  parseBedAndCapacity,
  getDemoRooms,
} from "./hotel/hotelTypes";
import {
  RoomFormState,
  GuestFormState,
  BedConfigState,
  AgeDiscountPolicy,
  DEFAULT_AGE_POLICY,
  DEFAULT_BED_CONFIG,
  createEmptyRoomForm,
  createEmptyGuestForm,
  cleanVacantFolioRooms,
  createInitialFallbackRooms,
  getNextDayString,
  formatThousand,
  formatDisplayDateHelper,
  calculateAgeDetailsHelper,
  getEffectiveRoomStatus,
  isTodayCheckOut,
  getAnalizDateRangeHelper,
  calculateAgeBreakdownStatsHelper,
  computeRoomFolioDetailsHelper,
} from "./hotel/hotelRoomHelpers";
import {
  printKbsManifestHtml,
  printRoomFolioHtml,
  exportHotelRoomsCsv,
} from "./hotel/hotelPrintAndExport";

export {
  type HotelRoom,
  type RoomReservation,
  type ParsedBedAndCapacity,
  parseBedAndCapacity,
  getDemoRooms,
};

interface HotelRoomManagementProps {
  storeId?: number;
  isTr: boolean;
  initialRooms?: HotelRoom[];
  onRoomsUpdated?: (rooms: HotelRoom[]) => void;
  onChargeOrderToRoom?: (roomNumber: string, amount: number, orderTitle: string) => void;
}

export const HotelRoomManagement: React.FC<HotelRoomManagementProps> = ({
  storeId,
  isTr,
  initialRooms,
  onRoomsUpdated,
}) => {
  const isInitialMount = React.useRef(true);

  const [rooms, setRooms] = useState<HotelRoom[]>(() => {
    if (initialRooms && Array.isArray(initialRooms) && initialRooms.length > 0) {
      return initialRooms;
    }
    const saved = localStorage.getItem(`hotel_rooms_${storeId || "default"}`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return cleanVacantFolioRooms(parsed);
        }
      } catch {}
    }
    return createInitialFallbackRooms();
  });

  useEffect(() => {
    if (storeId) {
      api
        .getHotelRooms(storeId)
        .then((res: any) => {
          if (res && res.success && Array.isArray(res.rooms) && res.rooms.length > 0) {
            const cleanedRooms = cleanVacantFolioRooms(res.rooms);
            setRooms(cleanedRooms);
            localStorage.setItem(`hotel_rooms_${storeId}`, JSON.stringify(cleanedRooms));
            onRoomsUpdated?.(cleanedRooms);
          }
        })
        .catch((e) => {
          console.warn("Could not fetch hotel rooms from API:", e);
        });
    }
  }, [storeId]);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    localStorage.setItem(`hotel_rooms_${storeId || "default"}`, JSON.stringify(rooms));
    try {
      window.dispatchEvent(new CustomEvent("hotel_rooms_updated", { detail: { storeId, rooms } }));
    } catch {}

    onRoomsUpdated?.(rooms);

    if (storeId) {
      api.updateHotelRooms(rooms, storeId).catch(() => {
        api.updateBranding({ hotel_rooms: rooms }, storeId).catch(() => {});
      });
    }
  }, [rooms, storeId]);

  const persistRoomsLocalAndEmit = (updatedRooms: HotelRoom[]) => {
    setRooms(updatedRooms);
    try {
      localStorage.setItem(`hotel_rooms_${storeId || "default"}`, JSON.stringify(updatedRooms));
      window.dispatchEvent(
        new CustomEvent("hotel_rooms_updated", { detail: { storeId, rooms: updatedRooms } })
      );
    } catch {}
  };

  const [activeViewMode, setActiveViewMode] = useState<
    "grid" | "calendar" | "guests" | "online_reservations"
  >("grid");

  const [selectedAgeCategoryModal, setSelectedAgeCategoryModal] = useState<{
    category: string;
    title: string;
    badge: string;
    guests: any[];
  } | null>(null);
  const [inspectGuestModal, setInspectGuestModal] = useState<any | null>(null);
  const [guestListSearch, setGuestListSearch] = useState<string>("");
  const [guestListCategoryFilter, setGuestListCategoryFilter] = useState<
    "all" | "adults" | "children_all" | "infants" | "toddlers" | "school_teens" | "occupied_only"
  >("all");
  const [roomDisplayMode, setRoomDisplayMode] = useState<"grid" | "list">(() => {
    try {
      const saved = localStorage.getItem(`hotelRoomDisplayMode_${storeId}`);
      if (saved === "grid" || saved === "list") return saved;
    } catch {}
    return "grid";
  });
  const [selectedCalendarRoomId, setSelectedCalendarRoomId] = useState<string | null>(null);
  const [completedCheckoutData, setCompletedCheckoutData] = useState<any | null>(null);

  const [showServisDisiInfo, setShowServisDisiInfo] = useState<boolean>(true);
  const [calendarStartDate, setCalendarStartDate] = useState<string>(
    () => new Date().toISOString().split("T")[0]
  );
  const [calendarDaysCount, setCalendarDaysCount] = useState<number>(60);
  const [analysisPeriod, setAnalysisPeriod] = useState<
    "next_7" | "next_14" | "next_30" | "next_60" | "custom"
  >("next_60");
  const [customAnalizStart, setCustomAnalizStart] = useState<string>(
    () => new Date().toISOString().split("T")[0]
  );
  const [customAnalizEnd, setCustomAnalizEnd] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 60);
    return d.toISOString().split("T")[0];
  });
  const [selectedReservationModal, setSelectedReservationModal] = useState<{
    room: HotelRoom;
    res: RoomReservation;
  } | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<RoomStatusFilter>("all");
  const [isPmsExpanded, setIsPmsExpanded] = useState(false);
  const [isServisDisiDetailsOpen, setIsServisDisiDetailsOpen] = useState(false);

  const [isAddRoomModalOpen, setIsAddRoomModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<HotelRoom | null>(null);
  const [checkInModalRoom, setCheckInModalRoom] = useState<HotelRoom | null>(null);
  const [checkOutModalRoom, setCheckOutModalRoom] = useState<HotelRoom | null>(null);
  const [addExpenseModalRoom, setAddExpenseModalRoom] = useState<HotelRoom | null>(null);
  const [checkoutPaymentMethod, setCheckoutPaymentMethod] = useState<string>("Kredi Kartı");
  const [selectedRoomDetailModal, setSelectedRoomDetailModal] = useState<HotelRoom | null>(null);

  const [roomForm, setRoomForm] = useState<RoomFormState>(() => createEmptyRoomForm(false));
  const [bedConfig, setBedConfig] = useState<BedConfigState>(DEFAULT_BED_CONFIG);
  const [guestForm, setGuestForm] = useState<GuestFormState>(() => createEmptyGuestForm(""));
  const [capacityWarning, setCapacityWarning] = useState<string | null>(null);
  const [isAgePolicyModalOpen, setIsAgePolicyModalOpen] = useState(false);
  const [manualExpense, setManualExpense] = useState({
    title: "",
    amount: 0,
    category: "Restoran Adisyon",
  });

  const [ageDiscountPolicy, setAgeDiscountPolicy] = useState<AgeDiscountPolicy>(() => {
    try {
      const saved = localStorage.getItem(`hotelAgePolicy_${storeId}`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return DEFAULT_AGE_POLICY;
  });

  const saveAgePolicy = (newPolicy: AgeDiscountPolicy) => {
    setAgeDiscountPolicy(newPolicy);
    try {
      localStorage.setItem(`hotelAgePolicy_${storeId}`, JSON.stringify(newPolicy));
    } catch {}
  };

  const [storeDateFormat] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(`hotelDateFormat_${storeId}`);
      if (saved) return saved;
    } catch {}
    return "DD/MM/YY";
  });

  const formatDisplayDate = (dateStr?: string, customFormat?: string) =>
    formatDisplayDateHelper(dateStr, storeDateFormat, customFormat);

  const calculateAgeDetails = (birthDateStr?: string, fallbackAge?: number) =>
    calculateAgeDetailsHelper(ageDiscountPolicy, birthDateStr, fallbackAge);

  const getAnalizDateRange = () =>
    getAnalizDateRangeHelper(analysisPeriod, customAnalizStart, customAnalizEnd);

  const onlineRes = useHotelOnlineReservations({
    storeId,
    isTr,
    rooms,
    persistRoomsLocalAndEmit,
    selectedReservationModal,
    setSelectedReservationModal,
  });

  const calculateAgeBreakdownStats = () =>
    calculateAgeBreakdownStatsHelper(
      rooms,
      onlineRes.onlineReservations,
      analysisPeriod,
      customAnalizStart,
      customAnalizEnd,
      ageDiscountPolicy
    );

  const computeRoomFolioDetails = (room: HotelRoom) =>
    computeRoomFolioDetailsHelper(room, ageDiscountPolicy, formatDisplayDate);

  const handlePrintKbsManifest = (targetRoomsList?: HotelRoom[]) =>
    printKbsManifestHtml(rooms, formatDisplayDate, targetRoomsList);

  const handlePrintFolio = (room: HotelRoom, pMethod?: string) => {
    if (!room.current_guest) return;
    const details = computeRoomFolioDetails(room);
    const payMethod = pMethod || checkoutPaymentMethod || "Kredi Kartı";
    printRoomFolioHtml(room, details, payMethod);
  };

  const roomActions = useHotelRoomActions({
    storeId,
    isTr,
    rooms,
    setRooms,
    persistRoomsLocalAndEmit,
    editingRoom,
    setEditingRoom,
    setIsAddRoomModalOpen,
    roomForm,
    setRoomForm,
    setBedConfig,
    checkInModalRoom,
    setCheckInModalRoom,
    setCheckOutModalRoom,
    addExpenseModalRoom,
    setAddExpenseModalRoom,
    selectedRoomDetailModal,
    setSelectedRoomDetailModal,
    guestForm,
    setGuestForm,
    setCapacityWarning,
    manualExpense,
    setManualExpense,
    checkoutPaymentMethod,
    setCompletedCheckoutData,
    calculateAgeDetails,
    formatDisplayDate,
    computeRoomFolioDetails,
    handlePrintFolio,
  });

  const handleSetRoomDisplayMode = (mode: "grid" | "list") => {
    setRoomDisplayMode(mode);
    try {
      localStorage.setItem(`hotelRoomDisplayMode_${storeId}`, mode);
    } catch {}
  };

  const handleOpenRoomCalendar = (roomId: string) => {
    setSelectedCalendarRoomId(roomId);
    setActiveViewMode("calendar");
  };

  const filteredRooms = rooms.filter((room) => {
    const term = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !term ||
      (room.room_number || "").toLowerCase().includes(term) ||
      (room.room_type || "").toLowerCase().includes(term) ||
      (room.current_guest?.first_name || "").toLowerCase().includes(term) ||
      (room.current_guest?.last_name || "").toLowerCase().includes(term) ||
      (room.current_guest?.identity_no || "").toLowerCase().includes(term);

    if (!matchesSearch) return false;

    const effStatus = getEffectiveRoomStatus(room);
    if (statusFilter === "all") return true;
    if (statusFilter === "checkout_today") return isTodayCheckOut(room);
    return effStatus === statusFilter;
  });

  const todayStr = new Date().toISOString().split("T")[0];
  const safeRooms = Array.isArray(rooms) ? rooms : [];
  const totalRooms = safeRooms.length;
  const occupiedRooms = safeRooms.filter(
    (r) => r && getEffectiveRoomStatus(r) === "occupied"
  ).length;
  const reservedRooms = safeRooms.filter(
    (r) =>
      r &&
      (Boolean(r.current_guest && r.current_guest.check_in_date > todayStr) ||
        (Array.isArray(r.reservations) &&
          r.reservations.some(
            (res) => (res as any).status !== "cancelled" && res.check_in_date > todayStr
          )))
  ).length;
  const todayCheckOuts = safeRooms.filter((r) => r && isTodayCheckOut(r)).length;
  const maintenanceRooms = safeRooms.filter(
    (r) => r && getEffectiveRoomStatus(r) === "maintenance"
  ).length;
  const staffRooms = safeRooms.filter((r) => r && getEffectiveRoomStatus(r) === "staff").length;
  const availableRooms = safeRooms.filter(
    (r) => r && getEffectiveRoomStatus(r) === "vacant"
  ).length;
  const occupancyRate = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

  return (
    <div className="space-y-6 max-w-full overflow-x-clip">
      <HotelPmsHeaderAndBanners
        isTr={isTr}
        isPmsExpanded={isPmsExpanded}
        setIsPmsExpanded={setIsPmsExpanded}
        activeViewMode={activeViewMode}
        setActiveViewMode={setActiveViewMode}
        pendingReservationsCount={onlineRes.pendingReservationsCount}
        capacityWarning={capacityWarning}
        setCapacityWarning={setCapacityWarning}
        onAddQuickBooking={roomActions.handleAddQuickBooking}
        onOpenAgePolicy={() => setIsAgePolicyModalOpen(true)}
        onExportExcel={() => exportHotelRoomsCsv(rooms)}
        onAddNewRoom={() => roomActions.openAddOrEditRoomModal(null)}
      />

      {activeViewMode === "calendar" && (
        <HotelCalendarTab
          calculateAgeBreakdownStats={calculateAgeBreakdownStats}
          getAnalizDateRange={getAnalizDateRange}
          isTr={isTr}
          analysisPeriod={analysisPeriod}
          setAnalysisPeriod={setAnalysisPeriod}
          customAnalizStart={customAnalizStart}
          setCustomAnalizStart={setCustomAnalizStart}
          customAnalizEnd={customAnalizEnd}
          setCustomAnalizEnd={setCustomAnalizEnd}
          setSelectedAgeCategoryModal={setSelectedAgeCategoryModal}
          calendarStartDate={calendarStartDate}
          setCalendarStartDate={setCalendarStartDate}
          calendarDaysCount={calendarDaysCount}
          setCalendarDaysCount={setCalendarDaysCount}
          rooms={rooms}
          setSelectedReservationModal={setSelectedReservationModal}
          setCheckInModalRoom={setCheckInModalRoom}
          setGuestForm={setGuestForm}
          getNextDayString={getNextDayString}
          selectedCalendarRoomId={selectedCalendarRoomId}
          setSelectedCalendarRoomId={setSelectedCalendarRoomId}
        />
      )}

      {activeViewMode === "grid" && (
        <HotelRoomsGridAndListTab
          isTr={isTr}
          todayStr={todayStr}
          filteredRooms={filteredRooms}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          roomDisplayMode={roomDisplayMode}
          handleSetRoomDisplayMode={handleSetRoomDisplayMode}
          showServisDisiInfo={showServisDisiInfo}
          setShowServisDisiInfo={setShowServisDisiInfo}
          isServisDisiDetailsOpen={isServisDisiDetailsOpen}
          setIsServisDisiDetailsOpen={setIsServisDisiDetailsOpen}
          stats={{
            totalRooms,
            occupiedRooms,
            reservedRooms,
            todayCheckOuts,
            availableRooms,
            maintenanceRooms,
            staffRooms,
            occupancyRate,
          }}
          getEffectiveRoomStatus={getEffectiveRoomStatus}
          isTodayCheckOut={isTodayCheckOut}
          formatDisplayDate={formatDisplayDate}
          onSelectRoomDetail={setSelectedRoomDetailModal}
          onOpenRoomCalendar={handleOpenRoomCalendar}
          onQuickStatusChange={roomActions.handleQuickStatusChange}
          onAddExpenseRoom={setAddExpenseModalRoom}
          onOpenCheckInDirect={setCheckInModalRoom}
          onOpenCheckInModal={roomActions.handleOpenCheckInModal}
          onCheckOutRoom={setCheckOutModalRoom}
          onEditRoom={roomActions.openAddOrEditRoomModal}
          onDeleteRoom={roomActions.handleDeleteRoom}
        />
      )}

      {activeViewMode === "guests" && (
        <HotelGuestsTab
          calculateAgeBreakdownStats={calculateAgeBreakdownStats}
          guestListCategoryFilter={guestListCategoryFilter}
          setGuestListCategoryFilter={setGuestListCategoryFilter}
          guestListSearch={guestListSearch}
          setGuestListSearch={setGuestListSearch}
          handlePrintKbsManifest={handlePrintKbsManifest}
          setIsAgePolicyModalOpen={setIsAgePolicyModalOpen}
          formatDisplayDate={formatDisplayDate}
          setInspectGuestModal={setInspectGuestModal}
          setCheckOutModalRoom={setCheckOutModalRoom}
        />
      )}

      {activeViewMode === "online_reservations" && (
        <HotelOnlineBookingsTab
          onlineReservations={onlineRes.onlineReservations}
          loadingReservations={onlineRes.loadingReservations}
          fetchOnlineReservations={onlineRes.fetchOnlineReservations}
          onlineReservationSearch={onlineRes.onlineReservationSearch}
          setOnlineReservationSearch={onlineRes.setOnlineReservationSearch}
          onlineReservationFilter={onlineRes.onlineReservationFilter}
          setOnlineReservationFilter={onlineRes.setOnlineReservationFilter}
          formatThousand={formatThousand}
          formatDisplayDate={formatDisplayDate}
          isTr={isTr}
          rooms={rooms}
          setSelectedOnlineResModal={onlineRes.setSelectedOnlineResModal}
          handleCheckInOnlineReservation={onlineRes.handleCheckInOnlineReservation}
          handleConfirmOnlineReservation={onlineRes.handleConfirmOnlineReservation}
          handleAcknowledgeOnlineReservation={onlineRes.handleAcknowledgeOnlineReservation}
          handleCancelOnlineReservation={onlineRes.handleCancelOnlineReservation}
          setActiveViewMode={setActiveViewMode}
          setSelectedRoomDetailModal={setSelectedRoomDetailModal}
        />
      )}

      <HotelModalsLayer
        isTr={isTr}
        rooms={rooms}
        formatDisplayDate={formatDisplayDate}
        calculateAgeDetails={calculateAgeDetails}
        computeRoomFolioDetails={computeRoomFolioDetails}
        handlePrintKbsManifest={handlePrintKbsManifest}
        handlePrintFolio={handlePrintFolio}
        selectedAgeCategoryModal={selectedAgeCategoryModal}
        setSelectedAgeCategoryModal={setSelectedAgeCategoryModal}
        inspectGuestModal={inspectGuestModal}
        setInspectGuestModal={setInspectGuestModal}
        selectedReservationModal={selectedReservationModal}
        setSelectedReservationModal={setSelectedReservationModal}
        handleSaveReservationRevision={onlineRes.handleSaveReservationRevision}
        selectedRoomDetailModal={selectedRoomDetailModal}
        setSelectedRoomDetailModal={setSelectedRoomDetailModal}
        openAddOrEditRoomModal={roomActions.openAddOrEditRoomModal}
        handleReviseRoomGuests={roomActions.handleReviseRoomGuests}
        isAddRoomModalOpen={isAddRoomModalOpen}
        setIsAddRoomModalOpen={setIsAddRoomModalOpen}
        editingRoom={editingRoom}
        roomForm={roomForm}
        setRoomForm={setRoomForm}
        bedConfig={bedConfig}
        setBedConfig={setBedConfig}
        handleSaveRoom={roomActions.handleSaveRoom}
        handleImageFileUpload={roomActions.handleImageFileUpload}
        checkInModalRoom={checkInModalRoom}
        setCheckInModalRoom={setCheckInModalRoom}
        handleOpenCheckInModal={roomActions.handleOpenCheckInModal}
        guestForm={guestForm}
        setGuestForm={setGuestForm}
        handleExecuteCheckIn={roomActions.handleExecuteCheckIn}
        handleAdminCheckInChange={roomActions.handleAdminCheckInChange}
        handleAddAdditionalGuestField={roomActions.handleAddAdditionalGuestField}
        handleRemoveAdditionalGuestField={roomActions.handleRemoveAdditionalGuestField}
        checkOutModalRoom={checkOutModalRoom}
        setCheckOutModalRoom={setCheckOutModalRoom}
        checkoutPaymentMethod={checkoutPaymentMethod}
        setCheckoutPaymentMethod={setCheckoutPaymentMethod}
        handleExecuteCheckOut={roomActions.handleExecuteCheckOut}
        handleRemoveExpenseFromFolio={roomActions.handleRemoveExpenseFromFolio}
        handleClearFolioExpenses={roomActions.handleClearFolioExpenses}
        addExpenseModalRoom={addExpenseModalRoom}
        setAddExpenseModalRoom={setAddExpenseModalRoom}
        manualExpense={manualExpense}
        setManualExpense={setManualExpense}
        handleAddExpenseToFolio={roomActions.handleAddExpenseToFolio}
        isAgePolicyModalOpen={isAgePolicyModalOpen}
        setIsAgePolicyModalOpen={setIsAgePolicyModalOpen}
        ageDiscountPolicy={ageDiscountPolicy}
        saveAgePolicy={saveAgePolicy}
        completedCheckoutData={completedCheckoutData}
        setCompletedCheckoutData={setCompletedCheckoutData}
        selectedOnlineResModal={onlineRes.selectedOnlineResModal}
        setSelectedOnlineResModal={onlineRes.setSelectedOnlineResModal}
        handleCheckInOnlineReservation={onlineRes.handleCheckInOnlineReservation}
        handleConfirmOnlineReservation={onlineRes.handleConfirmOnlineReservation}
        handleCancelOnlineReservation={onlineRes.handleCancelOnlineReservation}
        handleSaveOnlineReservationRevision={onlineRes.handleSaveOnlineReservationRevision}
        assignRoomModalRes={onlineRes.assignRoomModalRes}
        setAssignRoomModalRes={onlineRes.setAssignRoomModalRes}
        selectedTargetRoomId={onlineRes.selectedTargetRoomId}
        setSelectedTargetRoomId={onlineRes.setSelectedTargetRoomId}
      />
    </div>
  );
};
