import React from "react";
import { api } from "../../../services/api";
import { HotelRoom, RoomReservation, parseBedAndCapacity } from "./hotelTypes";
import {
  RoomFormState,
  GuestFormState,
  BedConfigState,
  DEFAULT_BED_CONFIG,
  createEmptyRoomForm,
  createEmptyGuestForm,
  getNextDayString,
  isGuestActiveToday,
  getEffectiveRoomStatus,
} from "./hotelRoomHelpers";

interface UseHotelRoomActionsParams {
  storeId?: number;
  isTr: boolean;
  rooms: HotelRoom[];
  setRooms: React.Dispatch<React.SetStateAction<HotelRoom[]>>;
  persistRoomsLocalAndEmit: (updatedRooms: HotelRoom[]) => void;
  editingRoom: HotelRoom | null;
  setEditingRoom: React.Dispatch<React.SetStateAction<HotelRoom | null>>;
  setIsAddRoomModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  roomForm: RoomFormState;
  setRoomForm: React.Dispatch<React.SetStateAction<RoomFormState>>;
  setBedConfig: React.Dispatch<React.SetStateAction<BedConfigState>>;
  checkInModalRoom: HotelRoom | null;
  setCheckInModalRoom: React.Dispatch<React.SetStateAction<HotelRoom | null>>;
  setCheckOutModalRoom: React.Dispatch<React.SetStateAction<HotelRoom | null>>;
  addExpenseModalRoom: HotelRoom | null;
  setAddExpenseModalRoom: React.Dispatch<React.SetStateAction<HotelRoom | null>>;
  selectedRoomDetailModal: HotelRoom | null;
  setSelectedRoomDetailModal: React.Dispatch<React.SetStateAction<HotelRoom | null>>;
  guestForm: GuestFormState;
  setGuestForm: React.Dispatch<React.SetStateAction<GuestFormState>>;
  setCapacityWarning: React.Dispatch<React.SetStateAction<string | null>>;
  manualExpense: { title: string; amount: number; category: string };
  setManualExpense: React.Dispatch<
    React.SetStateAction<{ title: string; amount: number; category: string }>
  >;
  checkoutPaymentMethod: string;
  setCompletedCheckoutData: React.Dispatch<React.SetStateAction<any>>;
  calculateAgeDetails: (birthDateStr?: string, fallbackAge?: number) => any;
  formatDisplayDate: (dateStr?: string, customFormat?: string) => string;
  computeRoomFolioDetails: (room: HotelRoom) => any;
  handlePrintFolio: (room: HotelRoom, pMethod?: string) => void;
}

export function useHotelRoomActions({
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
}: UseHotelRoomActionsParams) {
  const handleAdminCheckInChange = (newCheckIn: string) => {
    const minCheckOut = getNextDayString(newCheckIn);
    setGuestForm((prev) => ({
      ...prev,
      check_in_date: newCheckIn,
      check_out_date: minCheckOut,
    }));
  };

  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      alert(isTr ? "Fotoğraf boyutu 8MB'dan küçük olmalıdır" : "File size must be under 8MB");
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        const newImg = reader.result as string;
        setRoomForm((prev) => {
          const currentList = Array.isArray(prev.images) ? prev.images : [];
          const updated = currentList.includes(newImg) ? currentList : [...currentList, newImg];
          return {
            ...prev,
            cover_image: prev.cover_image || newImg,
            images: updated,
          };
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleQuickStatusChange = (roomId: string, newStatus: HotelRoom["status"]) => {
    setRooms((prevRooms) =>
      prevRooms.map((r) =>
        r.id === roomId
          ? { ...r, status: newStatus, notes: newStatus === "vacant" ? "" : r.notes }
          : r
      )
    );
  };

  const handleDeleteRoom = (roomId: string) => {
    const target = rooms.find((r) => r.id === roomId);
    if (!target) return;
    if (
      window.confirm(
        isTr
          ? `Oda #${target.room_number} (${target.room_type}) kalıcı olarak silinecektir. Onaylıyor musunuz?`
          : `Delete room #${target.room_number}?`
      )
    ) {
      setRooms((prev) => prev.filter((r) => r.id !== roomId));
    }
  };

  const handleReviseRoomGuests = (
    roomId: string,
    updatedCurrentGuest: any,
    updatedAdditionalGuests: any[]
  ) => {
    const updatedRooms = rooms.map((r) =>
      r.id === roomId
        ? { ...r, current_guest: updatedCurrentGuest, additional_guests: updatedAdditionalGuests }
        : r
    );
    persistRoomsLocalAndEmit(updatedRooms);

    if (selectedRoomDetailModal && selectedRoomDetailModal.id === roomId) {
      setSelectedRoomDetailModal({
        ...selectedRoomDetailModal,
        current_guest: updatedCurrentGuest,
        additional_guests: updatedAdditionalGuests,
      });
    }

    alert(
      isTr
        ? "Oda misafir bilgileri başarıyla güncellendi."
        : "Room guest details updated successfully."
    );
  };

  const openAddOrEditRoomModal = (roomToEdit?: HotelRoom | null) => {
    if (roomToEdit) {
      setEditingRoom(roomToEdit);
      const parsedBed = parseBedAndCapacity(roomToEdit);
      setBedConfig({
        doubleBeds: parsedBed.doubleBeds,
        singleBeds: parsedBed.bunkCount > 0 ? 0 : parsedBed.singleBeds,
        bunkBeds: parsedBed.bunkCount,
        extraBeds: parsedBed.extraBeds,
        floorMattress: parsedBed.floorMattress,
        babyCribs: parsedBed.babyCribs,
        sofaBeds: parsedBed.sofaBeds,
      });
      setRoomForm({
        room_number: roomToEdit.room_number,
        room_type: roomToEdit.room_type,
        capacity: roomToEdit.capacity,
        max_adults: roomToEdit.max_adults,
        max_children: roomToEdit.max_children,
        bed_info: roomToEdit.bed_info || "",
        pricing_type: roomToEdit.pricing_type || "per_person",
        price_per_night: roomToEdit.price_per_night || 2500,
        price_room_only:
          roomToEdit.board_prices?.room_only ||
          Math.round((roomToEdit.price_per_night || 2500) * 0.88),
        price_half_board:
          roomToEdit.board_prices?.half_board ||
          Math.round((roomToEdit.price_per_night || 2500) * 1.28),
        price_full_board:
          roomToEdit.board_prices?.full_board ||
          Math.round((roomToEdit.price_per_night || 2500) * 1.56),
        price_all_inclusive:
          roomToEdit.board_prices?.all_inclusive ||
          Math.round((roomToEdit.price_per_night || 2500) * 1.92),
        price_ultra_all_inclusive: roomToEdit.board_prices?.ultra_all_inclusive || 0,
        non_refundable_discount: roomToEdit.non_refundable_discount || 10,
        amenitiesStr: (
          roomToEdit.amenities || ["WiFi", "Deniz Manzarası", "Balkon", "Klima", "LCD TV"]
        ).join(", "),
        cover_image: roomToEdit.cover_image || "",
        images: roomToEdit.images || (roomToEdit.cover_image ? [roomToEdit.cover_image] : []),
        special_prices: roomToEdit.special_prices || [],
        closed_dates: roomToEdit.closed_dates || [],
        description: roomToEdit.description || "",
        status: getEffectiveRoomStatus(roomToEdit),
        notes: roomToEdit.notes || "",
      });
    } else {
      setEditingRoom(null);
      setBedConfig(DEFAULT_BED_CONFIG);
      setRoomForm(createEmptyRoomForm(true));
    }
    setIsAddRoomModalOpen(true);
  };

  const handleSaveRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomForm.room_number.trim()) return;

    const boardPrices = {
      room_only: Number(roomForm.price_room_only) || 0,
      bed_breakfast: Number(roomForm.price_per_night) || 0,
      half_board: Number(roomForm.price_half_board) || 0,
      full_board: Number(roomForm.price_full_board) || 0,
      all_inclusive: Number(roomForm.price_all_inclusive) || 0,
      ultra_all_inclusive: Number(roomForm.price_ultra_all_inclusive) || 0,
    };

    const amenitiesList = (roomForm.amenitiesStr || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const roomImages =
      Array.isArray(roomForm.images) && roomForm.images.length > 0
        ? roomForm.images
        : roomForm.cover_image
          ? [roomForm.cover_image]
          : [];

    const roomPayload = {
      room_number: roomForm.room_number.trim(),
      room_type: roomForm.room_type,
      capacity: Number(roomForm.capacity) || 1,
      max_adults: roomForm.max_adults,
      max_children: roomForm.max_children,
      bed_info: roomForm.bed_info,
      price_per_night: Number(roomForm.price_per_night) || 0,
      board_prices: boardPrices,
      non_refundable_discount: Number(roomForm.non_refundable_discount) || 0,
      amenities: amenitiesList,
      cover_image: roomForm.cover_image || roomImages[0] || "",
      images: roomImages,
      special_prices: roomForm.special_prices || [],
      closed_dates: roomForm.closed_dates || [],
      description: roomForm.description,
      status: roomForm.status || "vacant",
      notes: roomForm.notes,
    };

    if (editingRoom) {
      setRooms(rooms.map((r) => (r.id === editingRoom.id ? { ...r, ...roomPayload } : r)));
      setEditingRoom(null);
    } else {
      const newRoom: HotelRoom = { id: `room-${Date.now()}`, ...roomPayload };
      setRooms([...rooms, newRoom]);
    }

    setIsAddRoomModalOpen(false);
    setRoomForm(createEmptyRoomForm(false));
  };

  const handleOpenCheckInModal = (room: HotelRoom) => {
    const todayIso = new Date().toISOString().split("T")[0];
    const activeRes: any =
      (room.reservations || []).find(
        (res: any) =>
          res.status !== "cancelled" && res.check_in_date <= todayIso && res.check_out_date > todayIso
      ) || (room.reservations || []).find((res: any) => res.status !== "cancelled");

    if (activeRes) {
      setGuestForm({
        identity_no: activeRes.identity_no || "",
        first_name: activeRes.first_name || "",
        last_name: activeRes.last_name || "",
        birth_date: activeRes.birth_date || "1990-01-01",
        phone: activeRes.phone || "",
        email: activeRes.email || "",
        gender: activeRes.gender || "Belirtilmedi",
        nationality: activeRes.nationality || "TC - Türkiye",
        board_type: activeRes.board_type || "BB",
        custom_nightly_rate: activeRes.custom_nightly_rate,
        advance_payment: activeRes.advance_payment || 0,
        payment_method: activeRes.payment_method || "credit_card",
        notes: activeRes.notes || "",
        check_in_date: activeRes.check_in_date || todayIso,
        check_out_date: activeRes.check_out_date || getNextDayString(todayIso),
        additionalGuests: (activeRes.guests || []).map((ag: any) => ({
          identity_no: ag.identity_no || "",
          first_name: ag.first_name || "",
          last_name: ag.last_name || "",
          birth_date: ag.birth_date || "1990-01-01",
          age: ag.age || 0,
          age_category: ag.age_category || "child",
          gender: ag.gender || "Kadın",
          nationality: ag.nationality || "TC - Türkiye",
        })),
      });
      setCheckInModalRoom({
        ...room,
        active_res_id: activeRes.id,
        reservation_code: (activeRes as any).reservation_code,
      } as any);
    } else {
      setGuestForm(createEmptyGuestForm(""));
      setCheckInModalRoom(room);
    }
  };

  const handleExecuteCheckIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkInModalRoom) return;

    const idNo = (guestForm.identity_no || "").trim();
    const fName = (guestForm.first_name || "").trim();
    const lName = (guestForm.last_name || "").trim();

    if (!idNo || !fName || !lName) {
      alert(
        isTr
          ? "⚠️ Zorunlu Alanlar Eksik!\n\nOda girişi ve rezervasyon kaydı için Misafir TC / Pasaport No, Adı ve Soyadı alanları zorunludur."
          : "⚠️ Required fields missing!\n\nGuest ID / Passport, First Name, and Last Name are required."
      );
      return;
    }

    const targetIn = guestForm.check_in_date;
    const targetOut = guestForm.check_out_date;

    const hasCurrentGuestConflict =
      checkInModalRoom.status === "occupied" &&
      checkInModalRoom.current_guest &&
      checkInModalRoom.current_guest.check_in_date < targetOut &&
      checkInModalRoom.current_guest.check_out_date > targetIn;

    const matchedReservation = Array.isArray(checkInModalRoom.reservations)
      ? checkInModalRoom.reservations.find(
          (r) => r.check_in_date < targetOut && r.check_out_date > targetIn
        )
      : null;

    if (hasCurrentGuestConflict || matchedReservation) {
      const conflictGuest = hasCurrentGuestConflict
        ? `${checkInModalRoom.current_guest?.first_name} ${checkInModalRoom.current_guest?.last_name}`
        : `${matchedReservation?.first_name} ${matchedReservation?.last_name}`;

      alert(
        isTr
          ? `⚠️ Bu Oda Seçilen Tarihlerde Doludur!\n\nOda #${checkInModalRoom.room_number}, ${targetIn} - ${targetOut} tarihleri arasında çakışan bir konaklama / rezervasyon barındırıyor.\n\nMevcut Kayıt: ${conflictGuest}\nLütfen farklı bir tarih aralığı veya boş bir oda seçiniz.`
          : `⚠️ Room Occupied for Selected Dates!\n\nRoom #${checkInModalRoom.room_number} is already booked between ${targetIn} - ${targetOut}.\n\nExisting Guest: ${conflictGuest}\nPlease select another room or date.`
      );
      return;
    }

    if (Array.isArray(guestForm.additionalGuests) && guestForm.additionalGuests.length > 0) {
      for (let i = 0; i < guestForm.additionalGuests.length; i++) {
        const ag = guestForm.additionalGuests[i];
        if (!ag.first_name?.trim() || !ag.last_name?.trim() || !ag.identity_no?.trim()) {
          alert(
            isTr
              ? `⚠️ ${i + 2}. Ek Misafir için TC / Pasaport No, Adı ve Soyadı alanları zorunludur.`
              : `⚠️ Additional guest #${i + 2} requires ID / Passport, First Name, and Last Name.`
          );
          return;
        }
      }
    }

    const totalGuestsCount = 1 + (guestForm.additionalGuests?.length || 0);
    if (totalGuestsCount > checkInModalRoom.capacity) {
      setCapacityWarning(
        isTr
          ? `⚠️ Kapasite Aşımı! Oda #${checkInModalRoom.room_number} maksimum ${checkInModalRoom.capacity} kişilik kapasiteye sahiptir. Toplam ${totalGuestsCount} kişi ekliyorsunuz!`
          : `⚠️ Over Capacity! Room #${checkInModalRoom.room_number} max capacity is ${checkInModalRoom.capacity}. You are registering ${totalGuestsCount} guests!`
      );
    }

    const mainGuestAgeDetails = calculateAgeDetails(guestForm.birth_date);

    const processedAdditionalGuests = (guestForm.additionalGuests || []).map((ag) => {
      const ageDetails = calculateAgeDetails(ag.birth_date, ag.age);
      return {
        ...ag,
        identity_no: (ag.identity_no || "").trim(),
        first_name: (ag.first_name || "").trim(),
        last_name: (ag.last_name || "").trim(),
        birth_date: ag.birth_date,
        age: ageDetails.age,
        age_category: ageDetails.category,
        discount_rate: ageDetails.discountRate,
        gender: ag.gender || "Kadın",
        nationality: ag.nationality || "TC - Türkiye",
      };
    });

    const newGuest = {
      id: `guest-${Date.now()}`,
      identity_no: idNo,
      first_name: fName,
      last_name: lName,
      birth_date: guestForm.birth_date,
      age: mainGuestAgeDetails.age,
      age_category: mainGuestAgeDetails.category,
      discount_rate: mainGuestAgeDetails.discountRate,
      phone: guestForm.phone || "",
      email: guestForm.email || "",
      gender: guestForm.gender || "Belirtilmedi",
      nationality: guestForm.nationality || "TC - Türkiye",
      check_in_date: guestForm.check_in_date,
      check_out_date: guestForm.check_out_date,
      board_type: (guestForm.board_type || "BB").toUpperCase(),
      custom_nightly_rate: guestForm.custom_nightly_rate,
      advance_payment: Number(guestForm.advance_payment) || 0,
      payment_method: guestForm.payment_method || "credit_card",
      notes: (guestForm.notes || "").trim(),
    };

    const todayIso = new Date().toISOString().split("T")[0];
    const isCheckInTodayOrPast = guestForm.check_in_date <= todayIso;
    const activeResId = (checkInModalRoom as any)?.active_res_id;

    if (isCheckInTodayOrPast) {
      setRooms(
        rooms.map((r) =>
          r.id === checkInModalRoom.id
            ? {
                ...r,
                status: "occupied",
                current_guest: {
                  ...newGuest,
                  custom_nightly_rate:
                    newGuest.custom_nightly_rate !== undefined
                      ? Number(newGuest.custom_nightly_rate)
                      : undefined,
                },
                additional_guests: processedAdditionalGuests,
                folio: { id: `folio-${Date.now()}`, total_amount: 0, items: [] },
                reservations: (r.reservations || []).filter((res) => {
                  if (activeResId && res.id === activeResId) return false;
                  return res.check_in_date !== newGuest.check_in_date;
                }),
              }
            : r
        )
      );
    } else {
      const newReservation: RoomReservation = {
        id: `res-${Date.now()}`,
        first_name: newGuest.first_name,
        last_name: newGuest.last_name,
        identity_no: newGuest.identity_no,
        phone: newGuest.phone,
        email: newGuest.email,
        check_in_date: newGuest.check_in_date,
        check_out_date: newGuest.check_out_date,
        board_type: newGuest.board_type as any,
        main_guest_age: newGuest.age,
        guests: processedAdditionalGuests.map((ag) => ({
          first_name: ag.first_name,
          last_name: ag.last_name,
          age: ag.age,
          birth_date: ag.birth_date,
        })),
        notes: newGuest.notes,
        created_at: new Date().toISOString(),
        custom_nightly_rate:
          newGuest.custom_nightly_rate !== undefined
            ? Number(newGuest.custom_nightly_rate)
            : undefined,
        advance_payment: Number(newGuest.advance_payment) || 0,
        payment_method: newGuest.payment_method || "credit_card",
      } as any;

      setRooms(
        rooms.map((r) =>
          r.id === checkInModalRoom.id
            ? {
                ...r,
                status: r.current_guest && isGuestActiveToday(r) ? "occupied" : "vacant",
                reservations: [...(r.reservations || []), newReservation],
              }
            : r
        )
      );

      alert(
        `📅 Gelecek tarihli (${formatDisplayDate(newGuest.check_in_date)}) rezervasyon başarıyla kaydedildi. Oda bugün boş (müsait) kalmaya devam edecektir.`
      );
    }

    if (Number(newGuest.advance_payment) > 0) {
      api
        .recordHotelPayment(
          {
            roomNumber: checkInModalRoom.room_number,
            boardType: newGuest.board_type,
            amount: Number(newGuest.advance_payment),
            paymentMethod: newGuest.payment_method,
            guestName: `${newGuest.first_name} ${newGuest.last_name}`,
            paymentType: "check_in_advance",
          },
          storeId
        )
        .catch((err) => {
          console.error("Failed to record check-in advance payment:", err);
        });
    }

    setCheckInModalRoom(null);
    setGuestForm(createEmptyGuestForm(""));
  };

  const handleAddAdditionalGuestField = () => {
    const existing = guestForm.additionalGuests || [];
    setGuestForm({
      ...guestForm,
      additionalGuests: [
        ...existing,
        {
          identity_no: "",
          first_name: "",
          last_name: "",
          birth_date: "",
          age: 0,
          age_category: "child",
          discount_rate: 0,
          gender: "Kadın",
          nationality: "TC - Türkiye",
        },
      ],
    });
  };

  const handleRemoveAdditionalGuestField = (index: number) => {
    const list = [...(guestForm.additionalGuests || [])];
    list.splice(index, 1);
    setGuestForm({ ...guestForm, additionalGuests: list });
  };

  const handleExecuteCheckOut = (room: HotelRoom) => {
    if (!room.current_guest) return;
    const details = computeRoomFolioDetails(room);
    const guestSnapshot = { ...room.current_guest };
    const roomSnapshot = { ...room };
    const pMethod = checkoutPaymentMethod || "Kredi Kartı";
    const timestampStr = new Date().toISOString();

    setRooms((prevRooms) =>
      prevRooms.map((r) =>
        r.id === room.id
          ? {
              ...r,
              status: "vacant",
              current_guest: undefined,
              additional_guests: undefined,
              folio: undefined,
              notes: "",
            }
          : r
      )
    );

    try {
      const savedHistoryStr = localStorage.getItem(`hotelCheckoutHistory_${storeId}`);
      const historyList = savedHistoryStr ? JSON.parse(savedHistoryStr) : [];
      historyList.unshift({
        id: `cout-${Date.now()}`,
        room_number: room.room_number,
        room_type: room.room_type,
        guest_name: `${guestSnapshot.first_name} ${guestSnapshot.last_name}`,
        identity_no: guestSnapshot.identity_no,
        phone: guestSnapshot.phone || "-",
        check_in_date: details.checkInDate,
        check_out_date: details.checkOutDate,
        nights: details.nights,
        total_persons: details.totalPersons,
        board_type: details.boardTypeLabel,
        net_room_rate: details.netRoomRate,
        restaurant_total: details.restaurantTotal,
        gross_total: details.grossTotal,
        advance_payment: details.advancePayment,
        net_collected: details.netPayableBalance,
        payment_method: pMethod,
        timestamp: timestampStr,
      });
      localStorage.setItem(`hotelCheckoutHistory_${storeId}`, JSON.stringify(historyList));
    } catch {}

    if (details.netPayableBalance > 0) {
      const mapPaymentMethodToSlug = (method: string) => {
        if (!method) return "credit_card";
        const m = method.toLowerCase();
        if (m.includes("nakit") || m.includes("cash")) return "cash";
        if (
          m.includes("havale") ||
          m.includes("transfer") ||
          m.includes("eft") ||
          m.includes("banka")
        )
          return "bank_transfer";
        return "credit_card";
      };

      api
        .recordHotelPayment(
          {
            roomNumber: room.room_number,
            boardType: details.boardTypeLabel,
            amount: details.netPayableBalance,
            paymentMethod: mapPaymentMethodToSlug(pMethod),
            guestName: `${guestSnapshot.first_name} ${guestSnapshot.last_name}`,
            paymentType: "check_out_settlement",
          },
          storeId
        )
        .catch((err) => {
          console.error("Failed to record check-out settlement payment:", err);
        });
    }

    setCompletedCheckoutData({
      room: roomSnapshot,
      guest: guestSnapshot,
      details,
      paymentMethod: pMethod,
      timestamp: timestampStr,
    });

    try {
      handlePrintFolio(roomSnapshot, pMethod);
    } catch (err) {
      console.warn(
        "Print window could not be opened automatically, using in-app statement modal",
        err
      );
    }

    setCheckOutModalRoom(null);
  };

  const handleAddExpenseToFolio = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addExpenseModalRoom || !manualExpense.title || manualExpense.amount <= 0) return;

    const todayIso = new Date().toISOString().split("T")[0];
    const newItem = {
      id: `exp-${Date.now()}`,
      title: manualExpense.title,
      amount: Number(manualExpense.amount),
      date: todayIso,
      category: manualExpense.category,
    };

    setRooms(
      rooms.map((r) => {
        if (r.id === addExpenseModalRoom.id) {
          const currentFolio = r.folio || {
            id: `folio-${Date.now()}`,
            total_amount: 0,
            items: [],
          };
          const updatedItems = [...currentFolio.items, newItem];
          const newTotal = updatedItems.reduce((acc, curr) => acc + curr.amount, 0);
          return {
            ...r,
            folio: { ...currentFolio, total_amount: newTotal, items: updatedItems },
          };
        }
        return r;
      })
    );

    setAddExpenseModalRoom(null);
    setManualExpense({ title: "", amount: 0, category: "Restoran Adisyon" });
  };

  const handleRemoveExpenseFromFolio = (roomId: string, itemId: string) => {
    setRooms(
      rooms.map((r) => {
        if (r.id === roomId && r.folio) {
          const updatedItems = r.folio.items.filter((item) => item.id !== itemId);
          const newTotal = updatedItems.reduce((acc, curr) => acc + curr.amount, 0);
          return { ...r, folio: { ...r.folio, total_amount: newTotal, items: updatedItems } };
        }
        return r;
      })
    );
  };

  const handleClearFolioExpenses = (roomId: string) => {
    setRooms(
      rooms.map((r) =>
        r.id === roomId
          ? { ...r, folio: { id: r.folio?.id || `folio-${Date.now()}`, total_amount: 0, items: [] } }
          : r
      )
    );
  };

  const handleAddQuickBooking = () => {
    const vacantRoom = rooms.find((r) => r.status === "vacant") || rooms[0];
    if (vacantRoom) {
      setCheckInModalRoom(vacantRoom);
      setGuestForm(createEmptyGuestForm("1990-01-01"));
    }
  };

  return {
    handleAdminCheckInChange,
    handleImageFileUpload,
    handleQuickStatusChange,
    handleDeleteRoom,
    handleReviseRoomGuests,
    openAddOrEditRoomModal,
    handleSaveRoom,
    handleOpenCheckInModal,
    handleExecuteCheckIn,
    handleAddAdditionalGuestField,
    handleRemoveAdditionalGuestField,
    handleExecuteCheckOut,
    handleAddExpenseToFolio,
    handleRemoveExpenseFromFolio,
    handleClearFolioExpenses,
    handleAddQuickBooking,
  };
}
