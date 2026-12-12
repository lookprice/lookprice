import { HotelRoom } from "../HotelRoomManagement";
import {
  BookingChildGuest,
  BoardOptionKey,
  calculateGuestAgeInfo
} from "./cafeTypes";
import { normalizeImageUrl } from "../../../utils/imageUtils";

export const DEFAULT_MOCK_HOTEL_ROOMS: HotelRoom[] = [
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
      all_inclusive: 4800
    },
    non_refundable_discount: 15,
    amenities: ["WiFi", "Deniz Manzarası", "Balkon", "Klima", "LCD TV", "Minibar", "Fön Makinesi"],
    cover_image: "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1000&q=80",
    description: "Akdeniz manzaralı, geniş özel balkonlu ve modern iç tasarıma sahip deluxe deniz manzaralı oda."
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
      all_inclusive: 7500
    },
    non_refundable_discount: 10,
    amenities: ["WiFi", "Jakuzi", "Deniz Manzarası", "Balkon", "Klima", "Smart TV", "Minibar", "Emanet Kasası"],
    cover_image: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1000&q=80",
    description: "Özel jakuzili, kesintisiz panorama deniz manzaralı, geniş oturma gruplu lüks king süit."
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
      all_inclusive: 9000
    },
    non_refundable_discount: 15,
    amenities: ["WiFi", "Dublex Çift Kat", "Balkon", "Çift Banyo", "Klima", "TV", "Minibar"],
    cover_image: "https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1000&q=80",
    description: "Geniş aileler için ideal, çift katlı, çift banyolu ve ferah dubleks aile süiti."
  }
];

export const getDefaultInstagramPosts = (isTr: boolean, instagramProfileUrl: string) => [
  {
    id: "ig-1",
    image_url: "https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=800&q=80",
    caption: isTr ? "Huzurlu bir sabaha uyanmanın en güzel yolu ✨" : "Waking up to serene mornings ✨",
    likes: 384,
    post_url: instagramProfileUrl
  },
  {
    id: "ig-2",
    image_url: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80",
    caption: isTr ? "Akşam yemeği için şefimizin özel imza lezzetleri hazır 🍽️" : "Signature dishes crafted with passion 🍽️",
    likes: 512,
    post_url: instagramProfileUrl
  },
  {
    id: "ig-3",
    image_url: "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=800&q=80",
    caption: isTr ? "Gün batımında teras barımızda serinletici kokteyller 🍸" : "Sunset sips on our panoramic terrace 🍸",
    likes: 429,
    post_url: instagramProfileUrl
  },
  {
    id: "ig-4",
    image_url: "https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=800&q=80",
    caption: isTr ? "Konforlu süitlerimizde kusursuz bir dinlenme deneyimi 🛏️" : "Unwind in pure luxury and comfort 🛏️",
    likes: 673,
    post_url: instagramProfileUrl
  },
  {
    id: "ig-5",
    image_url: "https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=800&q=80",
    caption: isTr ? "Masmavi havuzumuz ve Akdeniz güneşinin tadı ☀️🏊‍♂️" : "Sun-drenched days by the pool ☀️🏊‍♂️",
    likes: 891,
    post_url: instagramProfileUrl
  },
  {
    id: "ig-6",
    image_url: "https://images.unsplash.com/photo-1509722747041-616f39b57569?auto=format&fit=crop&w=800&q=80",
    caption: isTr ? "Taze kavrulmuş kahve aromasıyla güne harika bir başlangıç ☕" : "Freshly brewed artisan coffee ☕",
    likes: 310,
    post_url: instagramProfileUrl
  }
];

export const getRoomImages = (room: HotelRoom): string[] => {
  let imgs: string[] = [];
  if (room.images) {
    if (Array.isArray(room.images)) {
      imgs = room.images;
    } else if (typeof room.images === 'string') {
      try {
        const parsed = JSON.parse(room.images);
        if (Array.isArray(parsed)) imgs = parsed;
      } catch {
        imgs = [room.images];
      }
    }
  }
  if (imgs.length === 0 && room.cover_image) {
    imgs = [room.cover_image];
  }
  if (imgs.length === 0) {
    imgs = ["https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1000&q=80"];
  }
  return imgs.filter(Boolean).map((u) => normalizeImageUrl(u) || u);
};

export const getNextDayString = (dateStr: string, fallbackToday: string): string => {
  if (!dateStr) return fallbackToday;
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    d.setDate(d.getDate() + 1);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }
  return fallbackToday;
};

export const calculateNights = (checkIn: string, checkOut: string): number => {
  const d1 = new Date(checkIn);
  const d2 = new Date(checkOut);
  const diffTime = d2.getTime() - d1.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays > 0 ? diffDays : 1;
};

export const isRoomAvailableForDates = (room: HotelRoom, checkIn: string, checkOut: string): boolean => {
  if (room.status === 'maintenance') return false;

  if (Array.isArray(room.closed_dates) && room.closed_dates.length > 0) {
    const isClosed = room.closed_dates.some(cd => cd.start_date < checkOut && cd.end_date > checkIn);
    if (isClosed) return false;
  }

  if (Array.isArray(room.reservations) && room.reservations.length > 0) {
    const hasConflict = room.reservations.some(r => r.check_in_date < checkOut && r.check_out_date > checkIn);
    if (hasConflict) return false;
  }

  if (room.status === 'occupied' && room.current_guest) {
    const cgIn = room.current_guest.check_in_date;
    const cgOut = room.current_guest.check_out_date;
    if (cgIn && cgOut && cgIn < checkOut && cgOut > checkIn) {
      return false;
    }
  }

  return true;
};

export const getNightRateForDate = (room: HotelRoom, dateStr: string, board: BoardOptionKey) => {
  if (Array.isArray(room.special_prices) && room.special_prices.length > 0) {
    const match = room.special_prices.find(sp => sp.start_date <= dateStr && sp.end_date >= dateStr);
    if (match) {
      const spBoard = match.board_prices;
      if (spBoard) {
        switch (board) {
          case 'RO': if (spBoard.room_only) return { price: spBoard.room_only, isSpecial: true, title: match.title }; break;
          case 'BB': if (spBoard.bed_breakfast) return { price: spBoard.bed_breakfast, isSpecial: true, title: match.title }; break;
          case 'HB': if (spBoard.half_board) return { price: spBoard.half_board, isSpecial: true, title: match.title }; break;
          case 'FB': if (spBoard.full_board) return { price: spBoard.full_board, isSpecial: true, title: match.title }; break;
          case 'AI': if (spBoard.all_inclusive) return { price: spBoard.all_inclusive, isSpecial: true, title: match.title }; break;
          case 'UAI': if (spBoard.ultra_all_inclusive) return { price: spBoard.ultra_all_inclusive, isSpecial: true, title: match.title }; break;
        }
      } else if (match.price_per_night && board === 'BB') {
        return { price: match.price_per_night, isSpecial: true, title: match.title };
      }
    }
  }

  const bp = room.board_prices;
  const base = room.price_per_night || 2500;
  if (!bp) {
    switch (board) {
      case 'RO': return { price: room.price_room_only || 0, isSpecial: false };
      case 'BB': return { price: base, isSpecial: false };
      case 'HB': return { price: room.price_half_board || 0, isSpecial: false };
      case 'FB': return { price: room.price_full_board || 0, isSpecial: false };
      case 'AI': return { price: room.price_all_inclusive || 0, isSpecial: false };
      case 'UAI': return { price: room.price_ultra_all_inclusive || 0, isSpecial: false };
      default: return { price: base, isSpecial: false };
    }
  }
  switch (board) {
    case 'RO': return { price: bp.room_only || room.price_room_only || 0, isSpecial: false };
    case 'BB': return { price: bp.bed_breakfast || base, isSpecial: false };
    case 'HB': return { price: bp.half_board || room.price_half_board || 0, isSpecial: false };
    case 'FB': return { price: bp.full_board || room.price_full_board || 0, isSpecial: false };
    case 'AI': return { price: bp.all_inclusive || room.price_all_inclusive || 0, isSpecial: false };
    case 'UAI': return { price: bp.ultra_all_inclusive || room.price_ultra_all_inclusive || 0, isSpecial: false };
    default: return { price: base, isSpecial: false };
  }
};

export const getRoomBoardList = (room: HotelRoom, dateStr: string) => {
  const specialRule = Array.isArray(room.special_prices)
    ? room.special_prices.find(sp => sp.start_date <= dateStr && sp.end_date >= dateStr)
    : null;

  const list: Array<{
    key: BoardOptionKey;
    label: string;
    price: number;
    isSpecial: boolean;
    specialTitle?: string;
  }> = [];

  const checkBoard = (key: BoardOptionKey, label: string, stdVal?: number) => {
    const spVal = specialRule?.board_prices
      ? (specialRule.board_prices as any)[
          key === 'RO' ? 'room_only' :
          key === 'BB' ? 'bed_breakfast' :
          key === 'HB' ? 'half_board' :
          key === 'FB' ? 'full_board' :
          key === 'AI' ? 'all_inclusive' : 'ultra_all_inclusive'
        ]
      : undefined;

    const isConfigured = (spVal !== undefined && Number(spVal) > 0) || (stdVal !== undefined && Number(stdVal) > 0);
    const rateInfo = getNightRateForDate(room, dateStr, key);

    if (isConfigured && rateInfo.price > 0) {
      list.push({
        key,
        label,
        price: rateInfo.price,
        isSpecial: rateInfo.isSpecial,
        specialTitle: rateInfo.title
      });
    }
  };

  const bp = room.board_prices;
  checkBoard('RO', 'Sadece Oda (RO)', bp?.room_only || room.price_room_only);
  checkBoard('BB', 'Oda & Kahvaltı (BB)', bp?.bed_breakfast || room.price_per_night || 2500);
  checkBoard('HB', 'Yarım Pansiyon (HB)', bp?.half_board || room.price_half_board);
  checkBoard('FB', 'Tam Pansiyon (FB)', bp?.full_board || room.price_full_board);
  checkBoard('AI', 'Her Şey Dahil (AI)', bp?.all_inclusive || room.price_all_inclusive);
  checkBoard('UAI', 'Ultra Her Şey Dahil (UAI)', bp?.ultra_all_inclusive || room.price_ultra_all_inclusive);

  if (list.length === 0) {
    const baseRate = getNightRateForDate(room, dateStr, 'BB');
    list.push({
      key: 'BB',
      label: 'Oda & Kahvaltı (BB)',
      price: baseRate.price || 2500,
      isSpecial: baseRate.isSpecial,
      specialTitle: baseRate.title
    });
  }

  return list;
};

export const computeDetailedBookingBreakdown = (params: {
  room: HotelRoom;
  searchCheckIn: string;
  searchCheckOut: string;
  selectedBoardOption: BoardOptionKey;
  searchAdults: number;
  searchChildrenList: BookingChildGuest[];
  dynamicAgePolicy: any;
  isNonRefundableRate: boolean;
}) => {
  const {
    room,
    searchCheckIn,
    searchCheckOut,
    selectedBoardOption,
    searchAdults,
    searchChildrenList,
    dynamicAgePolicy,
    isNonRefundableRate
  } = params;

  const nights = calculateNights(searchCheckIn, searchCheckOut);
  const isPerPerson = room.pricing_type !== 'per_room';

  const nightBreakdowns: Array<{ date: string; rate: number; isSpecial: boolean; title?: string }> = [];
  const checkInDateObj = new Date(searchCheckIn);

  for (let i = 0; i < nights; i++) {
    const currentNightDate = new Date(checkInDateObj);
    currentNightDate.setDate(checkInDateObj.getDate() + i);
    const dateStr = currentNightDate.toISOString().split('T')[0];
    const rateInfo = getNightRateForDate(room, dateStr, selectedBoardOption);
    nightBreakdowns.push({
      date: dateStr,
      rate: rateInfo.price,
      isSpecial: rateInfo.isSpecial,
      title: rateInfo.title
    });
  }

  const totalNightlyRateSum = nightBreakdowns.reduce((acc, nb) => acc + nb.rate, 0);
  const averageNightlyPrice = Math.round(totalNightlyRateSum / nights);
  const hasSpecialPriceApplied = nightBreakdowns.some(nb => nb.isSpecial);
  const appliedSpecialTitles = Array.from(new Set(nightBreakdowns.filter(nb => nb.isSpecial && nb.title).map(nb => nb.title!)));

  const adultsGrossAmount = isPerPerson ? searchAdults * totalNightlyRateSum : totalNightlyRateSum;

  const childrenDetails = searchChildrenList.map((ch, idx) => {
    const ageInfo = calculateGuestAgeInfo(ch.birth_date, dynamicAgePolicy);
    let gross = 0;
    let discountAmount = 0;
    let net = 0;

    if (isPerPerson) {
      gross = totalNightlyRateSum;
      discountAmount = Math.round(gross * (ageInfo.discountRate / 100));
      net = gross - discountAmount;
    }

    return {
      id: ch.id,
      index: idx + 1,
      birthDate: ch.birth_date,
      age: ageInfo.age,
      label: ageInfo.labelTr,
      discountRate: ageInfo.discountRate,
      discountText: ageInfo.discountText,
      grossAmount: gross,
      discountAmount,
      netAmount: net
    };
  });

  const totalChildrenGross = childrenDetails.reduce((acc, c) => acc + c.grossAmount, 0);
  const totalChildrenDiscount = childrenDetails.reduce((acc, c) => acc + c.discountAmount, 0);
  const totalChildrenNet = childrenDetails.reduce((acc, c) => acc + c.netAmount, 0);

  const subtotalAfterChildDiscounts = adultsGrossAmount + totalChildrenNet;

  let flexDiscountAmount = 0;
  if (isNonRefundableRate && room.non_refundable_discount) {
    flexDiscountAmount = Math.round(subtotalAfterChildDiscounts * (room.non_refundable_discount / 100));
  }

  const finalPayableTotal = Math.max(0, subtotalAfterChildDiscounts - flexDiscountAmount);

  return {
    isPerPerson,
    nights,
    baseNightlyPrice: averageNightlyPrice,
    totalNightlyRateSum,
    hasSpecialPriceApplied,
    appliedSpecialTitles,
    nightBreakdowns,
    adultsCount: searchAdults,
    adultsGrossAmount,
    childrenDetails,
    totalChildrenGross,
    totalChildrenDiscount,
    totalChildrenNet,
    subtotalAfterChildDiscounts,
    flexDiscountAmount,
    finalPayableTotal
  };
};

export const parseBannerList = (raw: any): Array<{ id?: string; image_url: string; title?: string; subtitle?: string }> => {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.map((item, idx) => {
      if (typeof item === 'string' && item.trim()) {
        return { id: `b-${idx}`, image_url: item.trim() };
      }
      if (typeof item === 'object' && item && item.image_url) {
        return { id: item.id || `b-${idx}`, image_url: String(item.image_url).trim(), title: item.title, subtitle: item.subtitle };
      }
      return null;
    }).filter(Boolean) as any;
  }
  return [];
};

export const computeIsStoreOpen = (
  workingHours: any,
  weekdayHours: string,
  isSatClosed: boolean,
  isSunClosed: boolean
): boolean => {
  try {
    const now = new Date();
    const day = now.getDay();
    if (day === 0 && isSunClosed) return false;
    if (day === 6 && isSatClosed) return false;

    let range = weekdayHours;
    if (day === 6) range = workingHours.saturday || "09:00 - 23:30";
    else if (day === 0) range = workingHours.sunday || "09:00 - 22:30";

    const parts = range.split("-").map((s: string) => s.trim());
    if (parts.length !== 2) return true;
    const [startH, startM] = parts[0].split(":").map(Number);
    const [endH, endM] = parts[1].split(":").map(Number);
    if (isNaN(startH) || isNaN(endH)) return true;

    const currentMins = now.getHours() * 60 + now.getMinutes();
    const startMins = startH * 60 + (startM || 0);
    let endMins = endH * 60 + (endM || 0);
    if (endMins < startMins) endMins += 24 * 60;

    return currentMins >= startMins && currentMins <= endMins;
  } catch {
    return true;
  }
};
