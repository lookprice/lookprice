import { useState, useEffect, useCallback, useMemo } from "react";
import { api } from "../../../services/api";
import { HotelRoom, RoomReservation } from "./hotelTypes";

interface UseHotelOnlineReservationsParams {
  storeId?: number;
  isTr: boolean;
  rooms: HotelRoom[];
  persistRoomsLocalAndEmit: (updatedRooms: HotelRoom[]) => void;
  selectedReservationModal: { room: HotelRoom; res: RoomReservation } | null;
  setSelectedReservationModal: (val: { room: HotelRoom; res: RoomReservation } | null) => void;
}

export function useHotelOnlineReservations({
  storeId,
  isTr,
  rooms,
  persistRoomsLocalAndEmit,
  selectedReservationModal,
  setSelectedReservationModal,
}: UseHotelOnlineReservationsParams) {
  const [onlineReservations, setOnlineReservations] = useState<any[]>([]);
  const [loadingReservations, setLoadingReservations] = useState(false);
  const [onlineReservationFilter, setOnlineReservationFilter] = useState<
    "all" | "pending_action" | "confirmed" | "checked_in" | "cancelled"
  >("pending_action");
  const [onlineReservationSearch, setOnlineReservationSearch] = useState("");
  const [selectedOnlineResModal, setSelectedOnlineResModal] = useState<any | null>(null);
  const [assignRoomModalRes, setAssignRoomModalRes] = useState<any | null>(null);
  const [selectedTargetRoomId, setSelectedTargetRoomId] = useState<string>("");

  const fetchOnlineReservations = useCallback(async () => {
    if (!storeId) return;
    try {
      setLoadingReservations(true);
      const res = await api.getHotelReservations(storeId);
      setOnlineReservations(Array.isArray(res) ? res : []);
    } catch (err) {
      console.error("Error fetching online hotel reservations:", err);
    } finally {
      setLoadingReservations(false);
    }
  }, [storeId]);

  useEffect(() => {
    fetchOnlineReservations();
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      fetchOnlineReservations();
    }, 45000);

    const handleUpdate = () => {
      fetchOnlineReservations();
    };

    window.addEventListener("hotel_reservation_created", handleUpdate);
    window.addEventListener("hotel_reservations_updated", handleUpdate);
    return () => {
      clearInterval(interval);
      window.removeEventListener("hotel_reservation_created", handleUpdate);
      window.removeEventListener("hotel_reservations_updated", handleUpdate);
    };
  }, [fetchOnlineReservations]);

  const pendingReservationsCount = useMemo(() => {
    return (onlineReservations || []).filter((r) => r && r.status === "pending_action").length;
  }, [onlineReservations]);

  const handleCheckInOnlineReservation = async (res: any, chosenRoomId?: string) => {
    if (!res) return;

    const targetRoomId = chosenRoomId || res.room_id;
    let targetRoom = rooms.find(
      (r) => r.id === targetRoomId || (r.room_number && r.room_number === res.room_number)
    );

    if (!targetRoom && !chosenRoomId) {
      setAssignRoomModalRes(res);
      setSelectedTargetRoomId(rooms[0]?.id || "");
      return;
    }

    if (!targetRoom && chosenRoomId) {
      targetRoom = rooms.find((r) => r.id === chosenRoomId);
    }

    if (!targetRoom) {
      alert("Lütfen misafirin yerleştirileceği geçerli bir oda seçiniz.");
      return;
    }

    const checkInDate = res.check_in_date || new Date().toISOString().split("T")[0];
    const checkOutDate =
      res.check_out_date || new Date(Date.now() + 86400000).toISOString().split("T")[0];
    const totalAmount = Number(res.total_amount) || 0;
    const boardType = res.board_type || "BB";
    const boardName = res.board_name || "Oda Kahvaltı (BB)";
    const extraGuests = Array.isArray(res.details?.extraGuests) ? res.details.extraGuests : [];

    const updatedRooms = rooms.map((r) => {
      if (r.id === targetRoom!.id) {
        return {
          ...r,
          status: "occupied" as const,
          current_guest: {
            id: `guest-${Date.now()}`,
            identity_no: res.guest_identity_no || "11111111111",
            first_name: res.guest_first_name || res.guest_name || "Misafir",
            last_name: res.guest_last_name || "",
            birth_date: res.guest?.birth_date || undefined,
            age: 30,
            age_category: "adult" as const,
            discount_rate: 0,
            phone: res.guest_phone || "",
            check_in_date: checkInDate,
            check_out_date: checkOutDate,
            board_type: boardType,
            additional_guests: extraGuests,
          },
          folio: {
            id: `folio-${Date.now()}`,
            total_amount: totalAmount,
            items: [
              {
                id: `item-${Date.now()}`,
                title: `Web Konaklama (${res.nights || 1} Gece - ${boardName})`,
                amount: totalAmount,
                date: checkInDate,
                category: "Room Charge",
              },
            ],
          },
        };
      }
      return r;
    });

    persistRoomsLocalAndEmit(updatedRooms);

    try {
      await api.updateHotelReservationStatus(
        res.id,
        "checked_in",
        { room_id: targetRoom.id, room_number: targetRoom.room_number },
        storeId
      );
      setOnlineReservations((prev) =>
        prev.map((item) =>
          item.id === res.id
            ? {
                ...item,
                status: "checked_in",
                room_id: targetRoom!.id,
                room_number: targetRoom!.room_number,
              }
            : item
        )
      );
      window.dispatchEvent(new CustomEvent("hotel_reservations_updated", { detail: { storeId } }));
    } catch (err) {
      console.error("Failed to update reservation status in backend:", err);
    }

    setAssignRoomModalRes(null);
    setSelectedOnlineResModal(null);
    alert(
      isTr
        ? `Oda #${targetRoom.room_number} için misafir girişi başarıyla yapıldı. Bildirim pasife alındı.`
        : `Check-in completed for Room #${targetRoom.room_number}.`
    );
  };

  const handleConfirmOnlineReservation = async (res: any) => {
    if (!res) return;

    const targetRoom = rooms.find(
      (r) => r.id === res.room_id || (r.room_number && r.room_number === res.room_number)
    );
    if (targetRoom) {
      const updatedRooms = rooms.map((r) => {
        if (r.id === targetRoom.id) {
          const existing = Array.isArray(r.reservations) ? r.reservations : [];
          return {
            ...r,
            reservations: [
              ...existing,
              {
                id: `res-${res.id || Date.now()}`,
                identity_no: res.guest_identity_no || "11111111111",
                first_name: res.guest_first_name || res.guest_name || "Misafir",
                last_name: res.guest_last_name || "",
                phone: res.guest_phone || "",
                check_in_date: res.check_in_date,
                check_out_date: res.check_out_date,
                board_type: res.board_type || "BB",
                source: "Web Online",
                status: "confirmed",
              },
            ],
          };
        }
        return r;
      });
      persistRoomsLocalAndEmit(updatedRooms);
    }

    try {
      await api.updateHotelReservationStatus(res.id, "confirmed", {}, storeId);
      setOnlineReservations((prev) =>
        prev.map((item) => (item.id === res.id ? { ...item, status: "confirmed" } : item))
      );
      window.dispatchEvent(new CustomEvent("hotel_reservations_updated", { detail: { storeId } }));
    } catch (err) {
      console.error("Failed to confirm reservation:", err);
    }

    setSelectedOnlineResModal(null);
    alert(
      isTr
        ? "Rezervasyon onaylandı ve bildirim pasif duruma alındı."
        : "Reservation confirmed and alert dismissed."
    );
  };

  const handleAcknowledgeOnlineReservation = async (res: any) => {
    if (!res) return;
    try {
      await api.updateHotelReservationStatus(res.id, "confirmed", {}, storeId);
      setOnlineReservations((prev) =>
        prev.map((item) => (item.id === res.id ? { ...item, status: "confirmed" } : item))
      );
      window.dispatchEvent(new CustomEvent("hotel_reservations_updated", { detail: { storeId } }));
    } catch (err) {
      console.error("Failed to acknowledge reservation:", err);
    }
    setSelectedOnlineResModal(null);
    alert(isTr ? "İşlem yapıldı olarak kaydedildi, uyarı pasife alındı." : "Marked as processed.");
  };

  const handleCancelOnlineReservation = async (res: any) => {
    if (!res) return;
    if (
      !window.confirm(
        isTr
          ? "Bu rezervasyonu iptal etmek istediğinize emin misiniz? Uyarı pasif duruma alınacaktır."
          : "Cancel this reservation?"
      )
    ) {
      return;
    }
    try {
      await api.updateHotelReservationStatus(res.id, "cancelled", {}, storeId);
      setOnlineReservations((prev) =>
        prev.map((item) => (item.id === res.id ? { ...item, status: "cancelled" } : item))
      );
      window.dispatchEvent(new CustomEvent("hotel_reservations_updated", { detail: { storeId } }));
    } catch (err) {
      console.error("Failed to cancel reservation:", err);
    }
    setSelectedOnlineResModal(null);
    alert(isTr ? "Rezervasyon iptal edildi, uyarı pasif duruma alındı." : "Reservation cancelled.");
  };

  const handleSaveReservationRevision = async (roomId: string, updatedRes: RoomReservation) => {
    const updatedRooms = rooms.map((r) => {
      if (
        r.id === roomId ||
        (selectedReservationModal && r.room_number === selectedReservationModal.room.room_number)
      ) {
        const reservations = Array.isArray(r.reservations) ? r.reservations : [];
        const nextReservations = reservations.map((res) =>
          res.id === updatedRes.id ? { ...res, ...updatedRes } : res
        );

        let currentGuest = r.current_guest;
        if (r.status === "occupied" && currentGuest) {
          if (
            currentGuest.id === updatedRes.id ||
            currentGuest.identity_no === updatedRes.identity_no
          ) {
            currentGuest = {
              ...currentGuest,
              first_name: updatedRes.first_name,
              last_name: updatedRes.last_name,
              identity_no: updatedRes.identity_no,
              phone: updatedRes.phone || currentGuest.phone,
              email: (updatedRes as any).email || currentGuest.email,
              check_in_date: updatedRes.check_in_date || currentGuest.check_in_date,
              check_out_date: updatedRes.check_out_date || currentGuest.check_out_date,
              board_type: updatedRes.board_type || currentGuest.board_type,
              notes: updatedRes.notes || currentGuest.notes,
            };
          }
        }

        return { ...r, reservations: nextReservations, current_guest: currentGuest };
      }
      return r;
    });

    persistRoomsLocalAndEmit(updatedRooms);

    const matchedOnline = onlineReservations.find(
      (item) =>
        item.id === updatedRes.id ||
        `res-${item.id}` === updatedRes.id ||
        item.guest_identity_no === updatedRes.identity_no
    );
    if (matchedOnline) {
      try {
        const patch = {
          guest_first_name: updatedRes.first_name,
          guest_last_name: updatedRes.last_name,
          guest_identity_no: updatedRes.identity_no,
          guest_phone: updatedRes.phone,
          guest_email: (updatedRes as any).email,
          check_in_date: updatedRes.check_in_date,
          check_out_date: updatedRes.check_out_date,
          board_type: updatedRes.board_type,
          special_requests: updatedRes.notes,
        };
        await api.updateHotelReservationStatus(
          matchedOnline.id,
          matchedOnline.status,
          patch,
          storeId
        );
        setOnlineReservations((prev) =>
          prev.map((item) => (item.id === matchedOnline.id ? { ...item, ...patch } : item))
        );
        window.dispatchEvent(new CustomEvent("hotel_reservations_updated", { detail: { storeId } }));
      } catch (err) {
        console.error("Failed to update matched online reservation:", err);
      }
    }

    if (selectedReservationModal) {
      setSelectedReservationModal({ ...selectedReservationModal, res: updatedRes });
    }

    alert(
      isTr
        ? "Rezervasyon ve misafir bilgileri başarıyla güncellendi."
        : "Reservation updated successfully."
    );
  };

  const handleSaveOnlineReservationRevision = async (resId: number | string, updatedData: any) => {
    try {
      const targetRes = onlineReservations.find((r) => r.id === resId);
      const currentStatus = targetRes?.status || "pending_action";
      await api.updateHotelReservationStatus(resId, currentStatus, updatedData, storeId);

      setOnlineReservations((prev) =>
        prev.map((item) => (item.id === resId ? { ...item, ...updatedData } : item))
      );
      window.dispatchEvent(new CustomEvent("hotel_reservations_updated", { detail: { storeId } }));

      const updatedRooms = rooms.map((r) => {
        const reservations = Array.isArray(r.reservations) ? r.reservations : [];
        let hasMatch = false;
        const nextReservations = reservations.map((res) => {
          if (
            res.id === resId ||
            res.id === `res-${resId}` ||
            (targetRes && res.identity_no === targetRes.guest_identity_no)
          ) {
            hasMatch = true;
            return {
              ...res,
              first_name: updatedData.guest_first_name || res.first_name,
              last_name: updatedData.guest_last_name || res.last_name,
              identity_no: updatedData.guest_identity_no || res.identity_no,
              phone: updatedData.guest_phone || res.phone,
              email: updatedData.guest_email || (res as any).email,
              check_in_date: updatedData.check_in_date || res.check_in_date,
              check_out_date: updatedData.check_out_date || res.check_out_date,
              board_type: updatedData.board_name || res.board_type,
            };
          }
          return res;
        });
        return hasMatch ? { ...r, reservations: nextReservations } : r;
      });

      persistRoomsLocalAndEmit(updatedRooms);

      if (selectedOnlineResModal && selectedOnlineResModal.id === resId) {
        setSelectedOnlineResModal({ ...selectedOnlineResModal, ...updatedData });
      }

      alert(
        isTr
          ? "Web rezervasyon bilgileri başarıyla güncellendi."
          : "Online booking updated successfully."
      );
    } catch (err: any) {
      console.error("Failed to update online reservation:", err);
      alert(
        err.message ||
          (isTr ? "Rezervasyon güncellenirken hata oluştu." : "Failed to update reservation.")
      );
    }
  };

  return {
    onlineReservations,
    loadingReservations,
    onlineReservationFilter,
    setOnlineReservationFilter,
    onlineReservationSearch,
    setOnlineReservationSearch,
    selectedOnlineResModal,
    setSelectedOnlineResModal,
    assignRoomModalRes,
    setAssignRoomModalRes,
    selectedTargetRoomId,
    setSelectedTargetRoomId,
    fetchOnlineReservations,
    pendingReservationsCount,
    handleCheckInOnlineReservation,
    handleConfirmOnlineReservation,
    handleAcknowledgeOnlineReservation,
    handleCancelOnlineReservation,
    handleSaveReservationRevision,
    handleSaveOnlineReservationRevision,
  };
}
