import { formatDateTR } from "../../../utils/formatUtils";
import { HotelRoom, RoomSpecialPrice, RoomClosedDate } from "./hotelTypes";

export interface RoomFormState {
  room_number: string;
  room_type: string;
  capacity: number;
  max_adults?: number;
  max_children?: number;
  bed_info: string;
  price_per_night: number;
  price_room_only?: number;
  price_half_board?: number;
  price_full_board?: number;
  price_all_inclusive?: number;
  price_ultra_all_inclusive?: number;
  board_prices?: any;
  non_refundable_discount?: number;
  amenitiesStr?: string;
  amenities?: string[];
  cover_image?: string;
  images?: string[];
  description?: string;
  status?: HotelRoom["status"];
  pricing_type?: "per_room" | "per_person";
  special_prices?: RoomSpecialPrice[];
  closed_dates?: RoomClosedDate[];
  notes?: string;
}

export interface GuestFormState {
  identity_no: string;
  first_name: string;
  last_name: string;
  birth_date: string;
  phone: string;
  email?: string;
  gender?: string;
  nationality?: string;
  board_type?: string;
  custom_nightly_rate?: number;
  advance_payment?: number;
  payment_method?: string;
  notes?: string;
  check_in_date: string;
  check_out_date: string;
  additionalGuests?: Array<{
    identity_no?: string;
    first_name: string;
    last_name: string;
    birth_date: string;
    age?: number;
    age_category?: "infant" | "child" | "adult" | "senior";
    discount_rate?: number;
    gender?: string;
    nationality?: string;
    phone?: string;
  }>;
}

export interface BedConfigState {
  doubleBeds: number;
  singleBeds: number;
  bunkBeds: number;
  extraBeds: number;
  floorMattress: number;
  babyCribs: number;
  sofaBeds: number;
}

export interface AgeDiscountPolicy {
  enabled: boolean;
  apply_to_room: boolean;
  apply_to_restaurant: boolean;
  infant_0_2_rate: number;
  toddler_3_6_rate: number;
  child_7_12_rate: number;
  senior_65_plus_rate: number;
}

export const DEFAULT_AGE_POLICY: AgeDiscountPolicy = {
  enabled: true,
  apply_to_room: true,
  apply_to_restaurant: true,
  infant_0_2_rate: 100,
  toddler_3_6_rate: 100,
  child_7_12_rate: 50,
  senior_65_plus_rate: 15,
};

export const DEFAULT_BED_CONFIG: BedConfigState = {
  doubleBeds: 1,
  singleBeds: 0,
  bunkBeds: 0,
  extraBeds: 0,
  floorMattress: 0,
  babyCribs: 0,
  sofaBeds: 0,
};

export const createEmptyRoomForm = (withDefaultsForNew = false): RoomFormState => ({
  room_number: "",
  room_type: "Standart Deniz Manzaralı",
  capacity: 2,
  ...(withDefaultsForNew ? { max_adults: 2, max_children: 0 } : {}),
  bed_info: withDefaultsForNew ? "1 Çift Kişilik Yatak" : "",
  pricing_type: "per_person",
  price_per_night: 2500,
  price_room_only: 2200,
  price_half_board: 3200,
  price_full_board: 3900,
  price_all_inclusive: 4800,
  price_ultra_all_inclusive: 0,
  non_refundable_discount: 10,
  amenitiesStr: "WiFi, Deniz Manzarası, Balkon, Klima, LCD TV, Minibar",
  cover_image: "",
  images: [],
  description: "",
  status: "vacant",
  notes: "",
});

export const getNextDayString = (dateStr: string): string => {
  if (!dateStr) return new Date().toISOString().split("T")[0];
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    d.setDate(d.getDate() + 1);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }
  return new Date().toISOString().split("T")[0];
};

export const createEmptyGuestForm = (birthDate = ""): GuestFormState => {
  const todayStr = new Date().toISOString().split("T")[0];
  return {
    identity_no: "",
    first_name: "",
    last_name: "",
    birth_date: birthDate,
    phone: "",
    email: "",
    gender: "Belirtilmedi",
    nationality: "TC - Türkiye",
    board_type: "BB",
    custom_nightly_rate: undefined,
    advance_payment: 0,
    payment_method: "credit_card",
    notes: "",
    check_in_date: todayStr,
    check_out_date: getNextDayString(todayStr),
    additionalGuests: [],
  };
};

export const cleanVacantFolioRooms = (list: any[]): HotelRoom[] =>
  list.map((r: any) => {
    const hasGuest = r.status === "occupied" && r.current_guest;
    if (!hasGuest && r.folio && r.folio.items && r.folio.items.length > 0) {
      return {
        ...r,
        folio: { id: r.folio.id || `folio-${Date.now()}`, total_amount: 0, items: [] },
      };
    }
    return r;
  });

export const createInitialFallbackRooms = (): HotelRoom[] => [
  {
    id: "room-101",
    room_number: "101",
    room_type: "Standart Deniz Manzaralı",
    capacity: 2,
    bed_info: "1 Çift Kişilik Yatak",
    status: "vacant",
    price_per_night: 2500,
    board_prices: {
      room_only: 2200,
      bed_breakfast: 2500,
      half_board: 3200,
      full_board: 3900,
      all_inclusive: 4800,
    },
    non_refundable_discount: 15,
    amenities: ["WiFi", "Deniz Manzarası", "Balkon", "Klima", "LCD TV", "Minibar", "Fön Makinesi"],
    cover_image: "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1000&q=80",
    description: "Akdeniz manzaralı, geniş özel balkonlu ve modern iç tasarıma sahip deluxe deniz manzaralı oda.",
  },
  {
    id: "room-102",
    room_number: "102",
    room_type: "Deluxe King Süit (Jakuzili)",
    capacity: 3,
    bed_info: "1 King Bed + 1 Tek Kişilik",
    status: "vacant",
    price_per_night: 4200,
    board_prices: {
      room_only: 3800,
      bed_breakfast: 4200,
      half_board: 5200,
      full_board: 6100,
      all_inclusive: 7500,
    },
    non_refundable_discount: 10,
    amenities: ["WiFi", "Jakuzi", "Deniz Manzarası", "Balkon", "Klima", "Smart TV", "Minibar", "Emanet Kasası"],
    cover_image: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1000&q=80",
    description: "Özel jakuzili, kesintisiz panorama deniz manzaralı, geniş oturma gruplu lüks king süit.",
  },
  {
    id: "room-103",
    room_number: "103",
    room_type: "Standart Bahçe Manzaralı",
    capacity: 2,
    bed_info: "2 Tek Kişilik Yatak",
    status: "maintenance",
    price_per_night: 2000,
    board_prices: {
      room_only: 1800,
      bed_breakfast: 2000,
      half_board: 2700,
    },
    amenities: ["WiFi", "Bahçe Manzarası", "Klima", "LCD TV"],
    cover_image: "https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1000&q=80",
    notes: "Klima bakımı ve tesisat onarımı yapılıyor",
  },
  {
    id: "room-104",
    room_number: "STAFF-1",
    room_type: "Personel Tahsisli Oda",
    capacity: 2,
    bed_info: "Ranza Yatak",
    status: "staff",
    notes: "Mutfak şefi ve gece müdürü konaklaması",
  },
  {
    id: "room-201",
    room_number: "201",
    room_type: "Family Duplex Süit",
    capacity: 4,
    bed_info: "2 Çift Kişilik Yatak",
    status: "vacant",
    price_per_night: 5000,
    board_prices: {
      room_only: 4500,
      bed_breakfast: 5000,
      half_board: 6300,
      full_board: 7500,
      all_inclusive: 9000,
    },
    non_refundable_discount: 15,
    amenities: ["WiFi", "Dublex Çift Kat", "Balkon", "Çift Banyo", "Klima", "TV", "Minibar"],
    cover_image: "https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1000&q=80",
    description: "Geniş aileler için ideal, çift katlı, çift banyolu ve ferah dubleks aile süiti.",
  },
];

// Formatting Helper for Thousands Separators (e.g. 2.500 ₺)
export const formatThousand = (val: number | string): string => {
  if (val === undefined || val === null || val === "") return "";
  const num = typeof val === "number" ? val : parseFloat(String(val).replace(/\./g, "").replace(",", "."));
  if (isNaN(num)) return "";
  return num.toLocaleString("tr-TR");
};

export const parseThousand = (val: string): number => {
  if (!val) return 0;
  const clean = val.replace(/\./g, "").replace(",", ".").replace(/[^0-9.]/g, "");
  const parsed = parseFloat(clean);
  return isNaN(parsed) ? 0 : parsed;
};

// Format date according to store preference (defaulting to strict TR dd/mm/yy)
export const formatDisplayDateHelper = (
  dateStr?: string,
  storeDateFormat = "DD/MM/YY",
  customFormat?: string
): string => {
  if (!dateStr) return "-";
  const fmt = customFormat || storeDateFormat || "DD/MM/YY";
  if (fmt === "DD/MM/YY" || fmt === "DD/MM/YYYY") {
    return formatDateTR(dateStr);
  }
  try {
    const cleanStr = dateStr.split("T")[0];
    const parts = cleanStr.split("-");
    if (parts.length === 3) {
      const y = parts[0].slice(-2);
      const m = parts[1];
      const d = parts[2];
      if (fmt === "DD.MM.YYYY") return `${d}/${m}/${y}`;
      if (fmt === "YYYY-MM-DD") return `${d}/${m}/${y}`;
      if (fmt === "DD MMM YYYY") {
        const monthNames = [
          "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
          "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
        ];
        const idx = parseInt(m, 10) - 1;
        const monthName = monthNames[idx] || m;
        return `${d} ${monthName} ${y}`;
      }
      return `${d}/${m}/${y}`;
    }
    return formatDateTR(dateStr);
  } catch (e) {
    return formatDateTR(dateStr);
  }
};

// Calculate age & discount category from birthdate YYYY-MM-DD or fallbackAge
export const calculateAgeDetailsHelper = (
  ageDiscountPolicy: AgeDiscountPolicy,
  birthDateStr?: string,
  fallbackAge?: number
) => {
  let age = fallbackAge ?? 30;
  if (birthDateStr) {
    const birth = new Date(birthDateStr);
    const today = new Date();
    let calculatedAge = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
      calculatedAge--;
    }
    if (!isNaN(calculatedAge) && calculatedAge >= 0) {
      age = calculatedAge;
    }
  }

  let category: "infant" | "child" | "adult" | "senior" = "adult";
  let bracket: "infant" | "toddler" | "child" | "adult" | "senior" = "adult";
  let discountRate = 0;
  let labelTr = "Yetişkin";
  let discountText = "Tam Ücret";

  if (!ageDiscountPolicy.enabled) {
    discountRate = 0;
    discountText = "Standart (İndirimsiz)";
    if (age <= 2) { category = "infant"; bracket = "infant"; labelTr = "Bebek (0-2)"; }
    else if (age <= 6) { category = "infant"; bracket = "toddler"; labelTr = "Küçük Çocuk (3-6)"; }
    else if (age <= 12) { category = "child"; bracket = "child"; labelTr = "Çocuk (7-12)"; }
    else if (age >= 65) { category = "senior"; bracket = "senior"; labelTr = "Kıdemli (65+)"; }
    else { category = "adult"; bracket = "adult"; labelTr = "Yetişkin"; }
  } else if (age <= 2) {
    category = "infant";
    bracket = "infant";
    discountRate = ageDiscountPolicy.infant_0_2_rate;
    labelTr = "Bebek (0-2)";
    discountText = discountRate > 0 ? `%${discountRate} İndirimli` : "Tam Ücret";
  } else if (age <= 6) {
    category = "infant";
    bracket = "toddler";
    discountRate = ageDiscountPolicy.toddler_3_6_rate;
    labelTr = "Küçük Çocuk (3-6)";
    discountText = discountRate > 0 ? `%${discountRate} İndirimli` : "Tam Ücret";
  } else if (age <= 12) {
    category = "child";
    bracket = "child";
    discountRate = ageDiscountPolicy.child_7_12_rate;
    labelTr = "Çocuk (7-12)";
    discountText = discountRate > 0 ? `%${discountRate} İndirimli` : "Tam Ücret";
  } else if (age >= 65) {
    category = "senior";
    bracket = "senior";
    discountRate = ageDiscountPolicy.senior_65_plus_rate;
    labelTr = "Kıdemli (65+)";
    discountText = discountRate > 0 ? `%${discountRate} İndirimli` : "Tam Ücret";
  } else {
    category = "adult";
    bracket = "adult";
    discountRate = 0;
    labelTr = "Yetişkin";
    discountText = "Standart";
  }

  return { age, category, bracket, discountRate, labelTr, discountText };
};

export const isGuestActiveToday = (room: HotelRoom): boolean => {
  if (room.status !== "occupied" || !room.current_guest) return false;
  const todayStr = new Date().toISOString().split("T")[0];
  const cin = room.current_guest.check_in_date;
  const cout = room.current_guest.check_out_date;
  if (!cin || !cout) return true;
  return cin <= todayStr && cout > todayStr;
};

// Determine real-time operational status for TODAY
export const getEffectiveRoomStatus = (
  room: HotelRoom
): "vacant" | "occupied" | "maintenance" | "staff" | "reserved" => {
  if (!room) return "vacant";
  if (room.status === "maintenance" || room.status === "disabled") return "maintenance";
  if (room.status === "staff") return "staff";

  if (isGuestActiveToday(room)) return "occupied";

  const todayStr = new Date().toISOString().split("T")[0];
  const hasTodayReservation =
    Array.isArray(room.reservations) &&
    room.reservations.some(
      (res) =>
        (res as any).status !== "cancelled" &&
        res.check_in_date <= todayStr &&
        res.check_out_date > todayStr
    );
  if (hasTodayReservation) return "reserved";

  return "vacant";
};

// Check if room has today's check-out
export const isTodayCheckOut = (room: HotelRoom): boolean => {
  if (!room || !room.current_guest?.check_out_date) return false;
  if (!isGuestActiveToday(room)) return false;
  const todayStr = new Date().toISOString().split("T")[0];
  return room.current_guest.check_out_date === todayStr;
};

export const getAnalizDateRangeHelper = (
  analysisPeriod: "next_7" | "next_14" | "next_30" | "next_60" | "custom",
  customAnalizStart: string,
  customAnalizEnd: string
) => {
  const today = new Date();
  const todayStr = today.toISOString().split("T")[0];

  if (analysisPeriod === "next_7") {
    const end = new Date(today);
    end.setDate(end.getDate() + 7);
    return { start: todayStr, end: end.toISOString().split("T")[0], days: 7, title: "Gelecek 7 Gün" };
  } else if (analysisPeriod === "next_14") {
    const end = new Date(today);
    end.setDate(end.getDate() + 14);
    return { start: todayStr, end: end.toISOString().split("T")[0], days: 14, title: "Gelecek 14 Gün (2 Hafta)" };
  } else if (analysisPeriod === "next_30") {
    const end = new Date(today);
    end.setDate(end.getDate() + 30);
    return { start: todayStr, end: end.toISOString().split("T")[0], days: 30, title: "Gelecek 30 Gün (1 Ay)" };
  } else if (analysisPeriod === "custom") {
    const s = new Date(customAnalizStart);
    const e = new Date(customAnalizEnd);
    const diffTime = Math.abs(e.getTime() - s.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1;
    return { start: customAnalizStart, end: customAnalizEnd, days: diffDays, title: "Özel Seçili Dönem" };
  } else {
    const end = new Date(today);
    end.setDate(end.getDate() + 60);
    return { start: todayStr, end: end.toISOString().split("T")[0], days: 60, title: "Gelecek 60 Gün (2 Ay)" };
  }
};

// Age group analytics calculator for selected period
export const calculateAgeBreakdownStatsHelper = (
  rooms: HotelRoom[],
  onlineReservations: any[],
  analysisPeriod: "next_7" | "next_14" | "next_30" | "next_60" | "custom",
  customAnalizStart: string,
  customAnalizEnd: string,
  ageDiscountPolicy: AgeDiscountPolicy
) => {
  const { start, end, days } = getAnalizDateRangeHelper(analysisPeriod, customAnalizStart, customAnalizEnd);
  const calculateAgeDetails = (birthDateStr?: string, fallbackAge?: number) =>
    calculateAgeDetailsHelper(ageDiscountPolicy, birthDateStr, fallbackAge);

  let totalAdults = 0;
  let totalInfants = 0;
  let totalToddlers = 0;
  let totalChildren = 0;
  let totalTeens = 0;
  let totalNightsBooked = 0;
  let estimatedRevenue = 0;
  const boardCounts: Record<string, number> = { RO: 0, BB: 0, HB: 0, FB: 0, AI: 0, UAI: 0 };

  const guestRecords: Array<{
    id: string;
    room_id: string;
    room_number: string;
    room_type: string;
    room_status: string;
    guest_type: "primary" | "additional" | "reservation";
    role_label: string;
    first_name: string;
    last_name: string;
    full_name: string;
    age: number;
    age_category: "infant" | "toddler" | "child" | "teen" | "adult" | "senior";
    age_category_label: string;
    birth_date?: string;
    discount_text: string;
    discount_rate: number;
    check_in_date: string;
    check_out_date: string;
    board_type: string;
    identity_no?: string;
    phone?: string;
    folio_amount: number;
    room: HotelRoom;
  }> = [];

  (Array.isArray(rooms) ? rooms : []).forEach((room) => {
    if (!room) return;
    const folioAmt = room.folio?.total_amount || 0;

    // In-House Active Staying Guests
    if (room.current_guest && (room.current_guest.first_name || room.status === "occupied")) {
      const cg = room.current_guest;
      const cgIn = cg.check_in_date || new Date().toISOString().split("T")[0];
      const cgOut = cg.check_out_date || new Date(Date.now() + 86400000).toISOString().split("T")[0];
      const isStayingNow = room.status === "occupied";
      const inDateWindow = (cgIn <= end && cgOut >= start) || (isStayingNow && cgIn <= end);

      if (inDateWindow) {
        const rawAge = typeof cg.age === "number" ? cg.age : Number(cg.age) || 30;
        const ageDet = calculateAgeDetails(cg.birth_date, rawAge);
        guestRecords.push({
          id: cg.id || `guest-${room.id || "r"}-primary`,
          room_id: room.id || "",
          room_number: room.room_number || "",
          room_type: room.room_type || "",
          room_status: room.status || "vacant",
          guest_type: "primary",
          role_label: "Asıl Misafir",
          first_name: cg.first_name || "Misafir",
          last_name: cg.last_name || `(Oda ${room.room_number || ""})`,
          full_name: `${cg.first_name || "Misafir"} ${cg.last_name || `(Oda ${room.room_number || ""})`}`.trim(),
          age: Number(ageDet.age) || 30,
          age_category: ageDet.bracket,
          age_category_label: ageDet.labelTr,
          birth_date: cg.birth_date,
          discount_text: ageDet.discountText,
          discount_rate: ageDet.discountRate,
          check_in_date: cgIn,
          check_out_date: cgOut,
          board_type: cg.board_type || "BB",
          identity_no: cg.identity_no || "-",
          phone: cg.phone || "-",
          folio_amount: folioAmt,
          room,
        });

        if (Array.isArray(room.additional_guests) && room.additional_guests.length > 0) {
          room.additional_guests.forEach((ag, idx) => {
            if (!ag) return;
            const agAgeNum =
              typeof ag.age === "number"
                ? ag.age
                : Number(ag.age) || (ag.age_category === "infant" ? 1 : 25);
            const agAgeDet = calculateAgeDetails(ag.birth_date, agAgeNum);
            guestRecords.push({
              id: `guest-${room.id || "r"}-ag-${idx}`,
              room_id: room.id || "",
              room_number: room.room_number || "",
              room_type: room.room_type || "",
              room_status: room.status || "vacant",
              guest_type: "additional",
              role_label:
                agAgeDet.age < 3
                  ? "Bebek (0-2)"
                  : agAgeDet.age <= 6
                  ? "Küçük Çocuk (3-6)"
                  : agAgeDet.age < 18
                  ? "Çocuk / Genç"
                  : "Ek Misafir",
              first_name: ag.first_name || "",
              last_name: ag.last_name || "",
              full_name: `${ag.first_name || ""} ${ag.last_name || ""}`.trim() || `Ek Misafir ${idx + 1}`,
              age: Number(agAgeDet.age) || 0,
              age_category: agAgeDet.bracket,
              age_category_label: agAgeDet.labelTr,
              birth_date: ag.birth_date,
              discount_text: agAgeDet.discountText,
              discount_rate: agAgeDet.discountRate,
              check_in_date: cgIn,
              check_out_date: cgOut,
              board_type: cg.board_type || "BB",
              identity_no: ag.identity_no || "-",
              phone: ag.phone || "-",
              folio_amount: 0,
              room,
            });
          });
        }
      }
    }

    // Upcoming / Future Reservations
    if (Array.isArray(room.reservations) && room.reservations.length > 0) {
      room.reservations.forEach((r) => {
        if (!r) return;
        const rIn = r.check_in_date || "";
        const rOut = r.check_out_date || "";

        if (rIn && rOut && rIn <= end && rOut >= start) {
          const rAgeDet = calculateAgeDetails(undefined, Number(r.main_guest_age) || 30);
          guestRecords.push({
            id: r.id || `res-${room.id || "r"}-${r.check_in_date || "date"}`,
            room_id: room.id || "",
            room_number: room.room_number || "",
            room_type: room.room_type || "",
            room_status: "reserved",
            guest_type: "reservation",
            role_label: "Gelecek Rezervasyon",
            first_name: r.first_name || "",
            last_name: r.last_name || "",
            full_name: `${r.first_name || ""} ${r.last_name || ""}`.trim() || "Rezervasyon Misafiri",
            age: Number(rAgeDet.age) || 30,
            age_category: rAgeDet.bracket,
            age_category_label: rAgeDet.labelTr,
            birth_date: undefined,
            discount_text: rAgeDet.discountText,
            discount_rate: rAgeDet.discountRate,
            check_in_date: rIn,
            check_out_date: rOut,
            board_type: r.board_type || "BB",
            identity_no: r.identity_no || "-",
            phone: r.phone || "-",
            folio_amount: 0,
            room,
          });

          if (Array.isArray(r.guests) && r.guests.length > 0) {
            r.guests.forEach((g, gIdx) => {
              if (!g) return;
              const gAgeDet = calculateAgeDetails(g.birth_date, Number(g.age) || 6);
              guestRecords.push({
                id: `res-guest-${room.id || "r"}-${r.id || "r"}-${gIdx}`,
                room_id: room.id || "",
                room_number: room.room_number || "",
                room_type: room.room_type || "",
                room_status: "reserved",
                guest_type: "reservation",
                role_label:
                  gAgeDet.age < 3
                    ? "Bebek (0-2)"
                    : gAgeDet.age <= 6
                    ? "Küçük Çocuk (3-6)"
                    : gAgeDet.age < 18
                    ? "Çocuk / Genç"
                    : "Ek Misafir",
                first_name: `Misafir ${gIdx + 1}`,
                last_name: `(${r.last_name || ""})`,
                full_name: `Misafir ${gIdx + 1} (${r.last_name || ""})`,
                age: Number(gAgeDet.age) || 0,
                age_category: gAgeDet.bracket,
                age_category_label: gAgeDet.labelTr,
                birth_date: g.birth_date,
                discount_text: gAgeDet.discountText,
                discount_rate: gAgeDet.discountRate,
                check_in_date: rIn,
                check_out_date: rOut,
                board_type: r.board_type || "BB",
                identity_no: "-",
                phone: r.phone || "-",
                folio_amount: 0,
                room,
              });
            });
          }
        }
      });
    }

    // Aggregate counts within selected date range
    const list: Array<{
      check_in: string;
      check_out: string;
      first_name: string;
      last_name: string;
      main_age?: number;
      board_type?: string;
      guests?: Array<{ age: number; birth_date?: string }>;
    }> = [];

    if (room.current_guest && room.current_guest.check_in_date && room.current_guest.check_out_date) {
      list.push({
        check_in: room.current_guest.check_in_date,
        check_out: room.current_guest.check_out_date,
        first_name: room.current_guest.first_name || "",
        last_name: room.current_guest.last_name || "",
        main_age: room.current_guest.age,
        board_type: room.current_guest.board_type || "BB",
        guests: Array.isArray(room.additional_guests)
          ? room.additional_guests.map((ag) => ({ age: ag.age, birth_date: ag.birth_date }))
          : [],
      });
    }

    if (Array.isArray(room.reservations) && room.reservations.length > 0) {
      room.reservations.forEach((r) => {
        if (!r) return;
        list.push({
          check_in: r.check_in_date || "",
          check_out: r.check_out_date || "",
          first_name: r.first_name || "",
          last_name: r.last_name || "",
          main_age: r.main_guest_age || 30,
          board_type: r.board_type || "BB",
          guests: Array.isArray(r.guests) ? r.guests : [],
        });
      });
    }

    list.forEach((res) => {
      if (res.check_in <= end && res.check_out >= start) {
        const sDate = new Date(res.check_in > start ? res.check_in : start);
        const eDate = new Date(res.check_out < end ? res.check_out : end);
        const nights = Math.max(1, Math.round((eDate.getTime() - sDate.getTime()) / (1000 * 3600 * 24)));
        totalNightsBooked += nights;

        const roomPrice = room.price_per_night || 2500;
        const personsCount = 1 + (res.guests?.length || 0);
        const isPerPerson = room.pricing_type !== "per_room";
        const applicablePrice = isPerPerson ? roomPrice * personsCount : roomPrice;

        estimatedRevenue += nights * applicablePrice;

        if (res.board_type && boardCounts[res.board_type] !== undefined) {
          boardCounts[res.board_type] += 1;
        }
      }
    });
  });

  // Also incorporate Online Reservations within the selected window if not already attached to rooms
  if (Array.isArray(onlineReservations) && onlineReservations.length > 0) {
    onlineReservations.forEach((ores: any) => {
      if (!ores || ores.status === "cancelled") return;
      const alreadyCounted = guestRecords.some(
        (gr) => gr.id === ores.id || (gr.phone && ores.phone && gr.phone === ores.phone)
      );
      if (alreadyCounted) return;

      const rIn = ores.check_in_date || "";
      const rOut = ores.check_out_date || "";
      if (rIn && rOut && rIn <= end && rOut >= start) {
        const mainAge = Number(ores.main_guest_age) || 32;
        const rAgeDet = calculateAgeDetails(ores.birth_date, mainAge);
        const matchedRoom =
          rooms.find((rm) => rm.id === ores.room_id || rm.room_number === ores.room_number) ||
          ({
            id: ores.room_id || "online-res",
            room_number: ores.room_number || "Tahsis Bekliyor",
            room_type: ores.room_type || "Online Rezervasyon",
            capacity: 2,
            status: "vacant",
          } as HotelRoom);

        guestRecords.push({
          id: ores.id || `online-res-${Math.random()}`,
          room_id: matchedRoom.id,
          room_number: matchedRoom.room_number,
          room_type: matchedRoom.room_type,
          room_status: ores.status === "checked_in" ? "occupied" : "reserved",
          guest_type: "reservation",
          role_label: "Online Rezervasyon",
          first_name: ores.first_name || ores.guest_name?.split(" ")[0] || "Misafir",
          last_name: ores.last_name || ores.guest_name?.split(" ").slice(1).join(" ") || "",
          full_name: `${ores.first_name || ""} ${ores.last_name || ""}`.trim() || ores.guest_name || "Online Misafir",
          age: Number(rAgeDet.age) || 30,
          age_category: rAgeDet.bracket,
          age_category_label: rAgeDet.labelTr,
          birth_date: ores.birth_date,
          discount_text: rAgeDet.discountText,
          discount_rate: rAgeDet.discountRate,
          check_in_date: rIn,
          check_out_date: rOut,
          board_type: ores.board_type || "BB",
          identity_no: ores.identity_no || "-",
          phone: ores.phone || "-",
          folio_amount: 0,
          room: matchedRoom,
        });

        if (ores.board_type && boardCounts[ores.board_type] !== undefined) {
          boardCounts[ores.board_type] += 1;
        }
      }
    });
  }

  const adultsList = guestRecords.filter((g) => Number(g.age) >= 18);
  const infantsList = guestRecords.filter((g) => Number(g.age) <= 2);
  const toddlersList = guestRecords.filter((g) => Number(g.age) >= 3 && Number(g.age) <= 6);
  const childrenList = guestRecords.filter((g) => Number(g.age) >= 7 && Number(g.age) <= 12);
  const teensList = guestRecords.filter((g) => Number(g.age) >= 13 && Number(g.age) <= 17);
  const schoolAgeList = guestRecords.filter((g) => Number(g.age) >= 7 && Number(g.age) <= 17);
  const childrenAllList = guestRecords.filter((g) => Number(g.age) < 18);

  totalAdults = adultsList.length;
  totalInfants = infantsList.length;
  totalToddlers = toddlersList.length;
  totalChildren = childrenList.length;
  totalTeens = teensList.length;
  const totalChildrenAll = childrenAllList.length;
  const totalGuests = guestRecords.length;

  const maxPossibleNights = Math.max(1, (Array.isArray(rooms) ? rooms.length : 1) * days);
  const occupancyPercentage = Math.min(100, Math.round((totalNightsBooked / maxPossibleNights) * 100));

  return {
    totalGuests,
    totalAdults,
    totalInfants,
    totalToddlers,
    totalChildren,
    totalTeens,
    schoolTeens: schoolAgeList.length,
    totalChildrenAll,
    occupancyPercentage,
    estimatedRevenue,
    boardCounts,
    guestRecords,
    adultsList,
    infantsList,
    toddlersList,
    childrenList,
    teensList,
    schoolAgeList,
    schoolTeensList: schoolAgeList,
    childrenAllList,
  };
};

// Comprehensive Room & Restaurant Folio Calculator
// Formula: oda fiyatı X kişi sayısı x konaklanacak gün sayısı - (yaş grubu indirimi hesapla) = toplam fiyat
export const computeRoomFolioDetailsHelper = (
  room: HotelRoom,
  ageDiscountPolicy: AgeDiscountPolicy,
  formatDisplayDate: (dateStr?: string, customFormat?: string) => string
) => {
  const calculateAgeDetails = (birthDateStr?: string, fallbackAge?: number) =>
    calculateAgeDetailsHelper(ageDiscountPolicy, birthDateStr, fallbackAge);

  const guest = room.current_guest;
  if (!guest) {
    return {
      nights: 1,
      totalPersons: 1,
      personList: [],
      checkInDate: "-",
      checkOutDate: "-",
      boardTypeLabel: "Sadece Oda (RO)",
      nightlyRate: room.price_per_night || 2500,
      totalRawRoomRate: room.price_per_night || 2500,
      roomDiscountAmount: 0,
      netRoomRate: room.price_per_night || 2500,
      restaurantItems: [],
      restaurantTotal: 0,
      advancePayment: 0,
      grossTotal: room.price_per_night || 2500,
      netPayableBalance: room.price_per_night || 2500,
      mainGuestAgeDetails: calculateAgeDetails("1990-01-01"),
    };
  }

  // 1. Calculate Nights
  const cin = guest.check_in_date ? new Date(guest.check_in_date) : new Date();
  const cout = guest.check_out_date ? new Date(guest.check_out_date) : new Date(cin.getTime() + 86400000);
  const timeDiff = cout.getTime() - cin.getTime();
  const nights = Math.max(1, Math.round(timeDiff / (1000 * 3600 * 24)));

  // 2. Board Type Nightly Rate
  let nightlyRate = room.price_per_night || 2500;
  let boardTypeLabel = "Oda Kahvaltı (BB)";
  const hasCustomNightlyRate =
    (guest as any).custom_nightly_rate !== undefined &&
    (guest as any).custom_nightly_rate !== null &&
    !isNaN(Number((guest as any).custom_nightly_rate));

  if (hasCustomNightlyRate) {
    nightlyRate = Number((guest as any).custom_nightly_rate);
    boardTypeLabel = `${guest.board_type || "BB"} (Özel / Revize Fiyat: ₺${nightlyRate.toLocaleString("tr-TR")})`;
  } else {
    const bt = (guest.board_type || "bed_breakfast").toLowerCase();
    if (bt.includes("room_only") || bt === "ro") {
      nightlyRate = room.board_prices?.room_only || room.price_room_only || Math.round(nightlyRate * 0.88);
      boardTypeLabel = "Sadece Oda (RO)";
    } else if (bt.includes("half_board") || bt === "hb") {
      nightlyRate = room.board_prices?.half_board || room.price_half_board || Math.round(nightlyRate * 1.28);
      boardTypeLabel = "Yarım Pansiyon (HB)";
    } else if (bt.includes("full_board") || bt === "fb") {
      nightlyRate = room.board_prices?.full_board || room.price_full_board || Math.round(nightlyRate * 1.56);
      boardTypeLabel = "Tam Pansiyon (FB)";
    } else if (bt.includes("all_inclusive") || bt === "ai") {
      nightlyRate = room.board_prices?.all_inclusive || room.price_all_inclusive || Math.round(nightlyRate * 1.92);
      boardTypeLabel = "Her Şey Dahil (AI)";
    } else if (bt.includes("ultra") || bt === "uai") {
      nightlyRate =
        room.board_prices?.ultra_all_inclusive || room.price_ultra_all_inclusive || Math.round(nightlyRate * 2.3);
      boardTypeLabel = "Ultra Her Şey Dahil (UAI)";
    }
  }

  // 3. Person count and individual breakdown
  const isPerPerson = room.pricing_type !== "per_room" && !hasCustomNightlyRate;
  const additionalGuests = Array.isArray(room.additional_guests) ? room.additional_guests : [];
  const totalPersons = 1 + additionalGuests.length;

  const mainGuestAgeDetails = calculateAgeDetails(guest.birth_date, guest.age);
  const mainGuestRaw = nightlyRate * nights;
  let mainGuestDiscount = 0;

  if (isPerPerson && ageDiscountPolicy.enabled && ageDiscountPolicy.apply_to_room && mainGuestAgeDetails.discountRate > 0) {
    mainGuestDiscount = Math.round(mainGuestRaw * (mainGuestAgeDetails.discountRate / 100));
  }
  const mainGuestNet = Math.max(0, mainGuestRaw - mainGuestDiscount);

  const personList = [
    {
      name: `${guest.first_name} ${guest.last_name}`,
      identityNo: guest.identity_no,
      isMain: true,
      age: mainGuestAgeDetails.age,
      category: mainGuestAgeDetails.labelTr,
      discountRate: isPerPerson ? mainGuestAgeDetails.discountRate : 0,
      rawRate: mainGuestRaw,
      discountAmount: mainGuestDiscount,
      netRate: mainGuestNet,
    },
  ];

  let totalAdditionalRaw = 0;
  let totalAdditionalDiscount = 0;

  additionalGuests.forEach((ag) => {
    const agAge = calculateAgeDetails(ag.birth_date, ag.age);
    const agRaw = isPerPerson ? nightlyRate * nights : 0;
    let agDiscount = 0;
    if (isPerPerson && ageDiscountPolicy.enabled && ageDiscountPolicy.apply_to_room && agAge.discountRate > 0) {
      agDiscount = Math.round(agRaw * (agAge.discountRate / 100));
    }
    const agNet = Math.max(0, agRaw - agDiscount);
    totalAdditionalRaw += agRaw;
    totalAdditionalDiscount += agDiscount;

    personList.push({
      name: `${ag.first_name} ${ag.last_name}`,
      identityNo: ag.identity_no || "-",
      isMain: false,
      age: agAge.age,
      category: agAge.labelTr,
      discountRate: isPerPerson ? agAge.discountRate : 0,
      rawRate: agRaw,
      discountAmount: agDiscount,
      netRate: agNet,
    });
  });

  const totalRawRoomRate = mainGuestRaw + totalAdditionalRaw;
  const roomDiscountAmount = mainGuestDiscount + totalAdditionalDiscount;
  const netRoomRate = Math.max(0, totalRawRoomRate - roomDiscountAmount);

  // 4. Restaurant & Cafe Items (from folio)
  const rawItems = room.folio?.items || [];
  const restaurantItems = rawItems.map((item) => ({
    ...item,
    rawAmount: item.amount,
    finalAmount: item.amount,
  }));

  const restaurantTotal = restaurantItems.reduce((acc, curr) => acc + curr.finalAmount, 0);

  // 5. Advance Payment / Kapora
  const advancePayment = guest.advance_payment || 0;

  // 6. Gross Total & Net Payable Balance
  const grossTotal = netRoomRate + restaurantTotal;
  const netPayableBalance = Math.max(0, grossTotal - advancePayment);

  return {
    nights,
    totalPersons,
    personList,
    checkInDate: formatDisplayDate(guest.check_in_date),
    checkOutDate: formatDisplayDate(guest.check_out_date),
    boardTypeLabel,
    nightlyRate,
    totalRawRoomRate,
    roomDiscountAmount,
    netRoomRate,
    restaurantItems,
    restaurantTotal,
    advancePayment,
    grossTotal,
    netPayableBalance,
    mainGuestAgeDetails,
  };
};
