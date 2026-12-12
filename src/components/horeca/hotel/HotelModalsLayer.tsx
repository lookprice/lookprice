import React from "react";
import { HotelCheckInModal } from "./HotelCheckInModal";
import { HotelRoomEditModal } from "./HotelRoomEditModal";
import { HotelFolioModal } from "./HotelFolioModal";
import { HotelAddExpenseModal } from "./HotelAddExpenseModal";
import { HotelAgePolicyModal } from "./HotelAgePolicyModal";
import { HotelCheckoutReceiptModal } from "./HotelCheckoutReceiptModal";
import { HotelOnlineBookingDetailModal } from "./HotelOnlineBookingDetailModal";
import { HotelAssignRoomModal } from "./HotelAssignRoomModal";
import { HotelAgeCategoryDrilldownModal } from "./HotelAgeCategoryDrilldownModal";
import { HotelInspectGuestModal } from "./HotelInspectGuestModal";
import { HotelReservationDetailModal } from "./HotelReservationDetailModal";
import { HotelRoomDetailModal } from "./HotelRoomDetailModal";
import { HotelRoom, RoomReservation, parseBedAndCapacity } from "./hotelTypes";
import {
  RoomFormState,
  GuestFormState,
  BedConfigState,
  AgeDiscountPolicy,
  getNextDayString,
  formatThousand,
  parseThousand,
} from "./hotelRoomHelpers";

interface HotelModalsLayerProps {
  isTr: boolean;
  rooms: HotelRoom[];
  formatDisplayDate: (dateStr?: string, customFormat?: string) => string;
  calculateAgeDetails: (birthDateStr?: string, fallbackAge?: number) => any;
  computeRoomFolioDetails: (room: HotelRoom) => any;
  handlePrintKbsManifest: (targetRoomsList?: HotelRoom[]) => void;
  handlePrintFolio: (room: HotelRoom, pMethod?: string) => void;

  selectedAgeCategoryModal: {
    category: string;
    title: string;
    badge: string;
    guests: any[];
  } | null;
  setSelectedAgeCategoryModal: (v: any) => void;

  inspectGuestModal: any | null;
  setInspectGuestModal: (v: any) => void;

  selectedReservationModal: { room: HotelRoom; res: RoomReservation } | null;
  setSelectedReservationModal: (v: { room: HotelRoom; res: RoomReservation } | null) => void;
  handleSaveReservationRevision: (roomId: string, updatedRes: RoomReservation) => void;

  selectedRoomDetailModal: HotelRoom | null;
  setSelectedRoomDetailModal: (v: HotelRoom | null) => void;
  openAddOrEditRoomModal: (roomToEdit?: HotelRoom | null) => void;
  handleReviseRoomGuests: (
    roomId: string,
    updatedCurrentGuest: any,
    updatedAdditionalGuests: any[]
  ) => void;

  isAddRoomModalOpen: boolean;
  setIsAddRoomModalOpen: (v: boolean) => void;
  editingRoom: HotelRoom | null;
  roomForm: RoomFormState;
  setRoomForm: React.Dispatch<React.SetStateAction<RoomFormState>>;
  bedConfig: BedConfigState;
  setBedConfig: React.Dispatch<React.SetStateAction<BedConfigState>>;
  handleSaveRoom: (e: React.FormEvent) => void;
  handleImageFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;

  checkInModalRoom: HotelRoom | null;
  setCheckInModalRoom: React.Dispatch<React.SetStateAction<HotelRoom | null>>;
  handleOpenCheckInModal: (room: HotelRoom) => void;
  guestForm: GuestFormState;
  setGuestForm: React.Dispatch<React.SetStateAction<GuestFormState>>;
  handleExecuteCheckIn: (e: React.FormEvent) => void;
  handleAdminCheckInChange: (newCheckIn: string) => void;
  handleAddAdditionalGuestField: () => void;
  handleRemoveAdditionalGuestField: (index: number) => void;

  checkOutModalRoom: HotelRoom | null;
  setCheckOutModalRoom: React.Dispatch<React.SetStateAction<HotelRoom | null>>;
  checkoutPaymentMethod: string;
  setCheckoutPaymentMethod: (v: string) => void;
  handleExecuteCheckOut: (room: HotelRoom) => void;
  handleRemoveExpenseFromFolio: (roomId: string, itemId: string) => void;
  handleClearFolioExpenses: (roomId: string) => void;

  addExpenseModalRoom: HotelRoom | null;
  setAddExpenseModalRoom: React.Dispatch<React.SetStateAction<HotelRoom | null>>;
  manualExpense: { title: string; amount: number; category: string };
  setManualExpense: React.Dispatch<
    React.SetStateAction<{ title: string; amount: number; category: string }>
  >;
  handleAddExpenseToFolio: (e: React.FormEvent) => void;

  isAgePolicyModalOpen: boolean;
  setIsAgePolicyModalOpen: (v: boolean) => void;
  ageDiscountPolicy: AgeDiscountPolicy;
  saveAgePolicy: (newPolicy: AgeDiscountPolicy) => void;

  completedCheckoutData: any | null;
  setCompletedCheckoutData: (v: any) => void;

  selectedOnlineResModal: any | null;
  setSelectedOnlineResModal: (v: any) => void;
  handleCheckInOnlineReservation: (res: any, chosenRoomId?: string) => void;
  handleConfirmOnlineReservation: (res: any) => void;
  handleCancelOnlineReservation: (res: any) => void;
  handleSaveOnlineReservationRevision: (resId: number | string, updatedData: any) => void;

  assignRoomModalRes: any | null;
  setAssignRoomModalRes: (v: any) => void;
  selectedTargetRoomId: string;
  setSelectedTargetRoomId: (v: string) => void;
}

export const HotelModalsLayer: React.FC<HotelModalsLayerProps> = ({
  isTr,
  rooms,
  formatDisplayDate,
  calculateAgeDetails,
  computeRoomFolioDetails,
  handlePrintKbsManifest,
  handlePrintFolio,
  selectedAgeCategoryModal,
  setSelectedAgeCategoryModal,
  inspectGuestModal,
  setInspectGuestModal,
  selectedReservationModal,
  setSelectedReservationModal,
  handleSaveReservationRevision,
  selectedRoomDetailModal,
  setSelectedRoomDetailModal,
  openAddOrEditRoomModal,
  handleReviseRoomGuests,
  isAddRoomModalOpen,
  setIsAddRoomModalOpen,
  editingRoom,
  roomForm,
  setRoomForm,
  bedConfig,
  setBedConfig,
  handleSaveRoom,
  handleImageFileUpload,
  checkInModalRoom,
  setCheckInModalRoom,
  handleOpenCheckInModal,
  guestForm,
  setGuestForm,
  handleExecuteCheckIn,
  handleAdminCheckInChange,
  handleAddAdditionalGuestField,
  handleRemoveAdditionalGuestField,
  checkOutModalRoom,
  setCheckOutModalRoom,
  checkoutPaymentMethod,
  setCheckoutPaymentMethod,
  handleExecuteCheckOut,
  handleRemoveExpenseFromFolio,
  handleClearFolioExpenses,
  addExpenseModalRoom,
  setAddExpenseModalRoom,
  manualExpense,
  setManualExpense,
  handleAddExpenseToFolio,
  isAgePolicyModalOpen,
  setIsAgePolicyModalOpen,
  ageDiscountPolicy,
  saveAgePolicy,
  completedCheckoutData,
  setCompletedCheckoutData,
  selectedOnlineResModal,
  setSelectedOnlineResModal,
  handleCheckInOnlineReservation,
  handleConfirmOnlineReservation,
  handleCancelOnlineReservation,
  handleSaveOnlineReservationRevision,
  assignRoomModalRes,
  setAssignRoomModalRes,
  selectedTargetRoomId,
  setSelectedTargetRoomId,
}) => {
  return (
    <>
      {selectedAgeCategoryModal && (
        <HotelAgeCategoryDrilldownModal
          selectedAgeCategoryModal={selectedAgeCategoryModal}
          onClose={() => setSelectedAgeCategoryModal(null)}
          formatDisplayDate={formatDisplayDate}
          setInspectGuestModal={setInspectGuestModal}
        />
      )}

      {inspectGuestModal && (
        <HotelInspectGuestModal
          inspectGuestModal={inspectGuestModal}
          onClose={() => setInspectGuestModal(null)}
          formatDisplayDate={formatDisplayDate}
          setAddExpenseModalRoom={setAddExpenseModalRoom}
          setCheckOutModalRoom={setCheckOutModalRoom}
          setSelectedAgeCategoryModal={setSelectedAgeCategoryModal}
        />
      )}

      {selectedReservationModal && (
        <HotelReservationDetailModal
          selectedReservationModal={selectedReservationModal}
          onClose={() => setSelectedReservationModal(null)}
          formatDisplayDate={formatDisplayDate}
          calculateAgeDetails={calculateAgeDetails}
          onSaveReservation={handleSaveReservationRevision}
          setCheckInModalRoom={setCheckInModalRoom}
          setGuestForm={setGuestForm}
        />
      )}

      {selectedRoomDetailModal && (
        <HotelRoomDetailModal
          selectedRoomDetailModal={selectedRoomDetailModal}
          onClose={() => setSelectedRoomDetailModal(null)}
          formatDisplayDate={formatDisplayDate}
          parseBedAndCapacity={parseBedAndCapacity}
          handlePrintKbsManifest={handlePrintKbsManifest}
          setCheckInModalRoom={handleOpenCheckInModal}
          setCheckOutModalRoom={setCheckOutModalRoom}
          openAddOrEditRoomModal={openAddOrEditRoomModal}
          onReviseRoomGuests={handleReviseRoomGuests}
          onEditReservation={(room, res) => setSelectedReservationModal({ room, res })}
          setAddExpenseModalRoom={setAddExpenseModalRoom}
        />
      )}

      <HotelRoomEditModal
        isOpen={isAddRoomModalOpen}
        onClose={() => setIsAddRoomModalOpen(false)}
        editingRoom={editingRoom}
        roomForm={roomForm}
        setRoomForm={setRoomForm}
        bedConfig={bedConfig}
        setBedConfig={setBedConfig}
        handleSubmitRoom={handleSaveRoom}
        handleImageFileUpload={handleImageFileUpload}
        formatThousand={formatThousand}
        parseThousand={parseThousand}
        isTr={isTr}
      />

      {checkInModalRoom && (
        <HotelCheckInModal
          checkInModalRoom={checkInModalRoom}
          setCheckInModalRoom={setCheckInModalRoom}
          rooms={rooms}
          guestForm={guestForm}
          setGuestForm={setGuestForm}
          handleExecuteCheckIn={handleExecuteCheckIn}
          handleAdminCheckInChange={handleAdminCheckInChange}
          calculateAgeDetails={calculateAgeDetails}
          getNextDayString={getNextDayString}
          handleAddAdditionalGuestField={handleAddAdditionalGuestField}
          handleRemoveAdditionalGuestField={handleRemoveAdditionalGuestField}
        />
      )}

      {checkOutModalRoom && (
        <HotelFolioModal
          checkOutModalRoom={checkOutModalRoom}
          onCloseCheckOutModal={() => setCheckOutModalRoom(null)}
          computeRoomFolioDetails={computeRoomFolioDetails}
          checkoutPaymentMethod={checkoutPaymentMethod}
          setCheckoutPaymentMethod={setCheckoutPaymentMethod}
          handlePrintFolio={handlePrintFolio}
          handleExecuteCheckOut={handleExecuteCheckOut}
          setAddExpenseModalRoom={setAddExpenseModalRoom}
          handleRemoveExpenseFromFolio={handleRemoveExpenseFromFolio}
          handleClearFolioExpenses={handleClearFolioExpenses}
        />
      )}

      {addExpenseModalRoom && (
        <HotelAddExpenseModal
          room={addExpenseModalRoom}
          onClose={() => setAddExpenseModalRoom(null)}
          manualExpense={manualExpense}
          setManualExpense={setManualExpense}
          handleAddExpenseToFolio={handleAddExpenseToFolio}
        />
      )}

      <HotelAgePolicyModal
        isOpen={isAgePolicyModalOpen}
        onClose={() => setIsAgePolicyModalOpen(false)}
        ageDiscountPolicy={ageDiscountPolicy}
        saveAgePolicy={saveAgePolicy}
      />

      {completedCheckoutData && (
        <HotelCheckoutReceiptModal
          completedCheckoutData={completedCheckoutData}
          onClose={() => setCompletedCheckoutData(null)}
          handlePrintFolio={handlePrintFolio}
        />
      )}

      {selectedOnlineResModal && (
        <HotelOnlineBookingDetailModal
          selectedOnlineResModal={selectedOnlineResModal}
          onClose={() => setSelectedOnlineResModal(null)}
          isTr={isTr}
          formatThousand={formatThousand}
          formatDisplayDate={formatDisplayDate}
          handleCheckInOnlineReservation={handleCheckInOnlineReservation}
          handleConfirmOnlineReservation={handleConfirmOnlineReservation}
          handleCancelOnlineReservation={handleCancelOnlineReservation}
          handleSaveOnlineReservationRevision={handleSaveOnlineReservationRevision}
        />
      )}

      {assignRoomModalRes && (
        <HotelAssignRoomModal
          assignRoomModalRes={assignRoomModalRes}
          onClose={() => setAssignRoomModalRes(null)}
          rooms={rooms}
          selectedTargetRoomId={selectedTargetRoomId}
          setSelectedTargetRoomId={setSelectedTargetRoomId}
          formatThousand={formatThousand}
          handleCheckInOnlineReservation={handleCheckInOnlineReservation}
        />
      )}
    </>
  );
};
