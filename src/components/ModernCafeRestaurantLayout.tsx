import React, { useState, useEffect, useMemo } from "react";
import { CreditCard, Receipt, Banknote } from "lucide-react";
import { toast } from "sonner";
import { api } from "../services/api";
import { Store, Product } from "../types";
import { HotelRoom } from "./horeca/HotelRoomManagement";
import {
  BookingChildGuest,
  calculateGuestAgeInfo,
  BoardOptionKey
} from "./horeca/cafe/cafeTypes";
import {
  DEFAULT_MOCK_HOTEL_ROOMS,
  getDefaultInstagramPosts,
  getNextDayString,
  calculateNights,
  isRoomAvailableForDates,
  getNightRateForDate,
  getRoomBoardList,
  computeDetailedBookingBreakdown,
  parseBannerList,
  computeIsStoreOpen
} from "./horeca/cafe/cafeHotelPricing";
import { CafeHeaderNav } from "./horeca/cafe/CafeHeaderNav";
import { CafeHeroSection } from "./horeca/cafe/CafeHeroSection";
import { CafeHotelRoomsSection } from "./horeca/cafe/CafeHotelRoomsSection";
import { CafeMenuShowcaseSection } from "./horeca/cafe/CafeMenuShowcaseSection";
import { CafeRoomDetailModal } from "./horeca/cafe/CafeRoomDetailModal";
import { CafeRoomBookingModal } from "./horeca/cafe/CafeRoomBookingModal";
import { CafeBookingVoucherModal } from "./horeca/cafe/CafeBookingVoucherModal";
import { CafeInstagramFeed } from "./horeca/cafe/CafeInstagramFeed";
import { CafeFooterSection } from "./horeca/cafe/CafeFooterSection";
import { useVisitorCurrency } from "../services/currencyService";
import {
  isStoreCurrencyConverterEnabled,
  getLocalizedStoreText
} from "../utils/storefrontTranslation";
import { resolveDomainId } from "../utils/sectorCapability";

export { type BookingChildGuest, calculateGuestAgeInfo };

interface ModernCafeRestaurantLayoutProps {
  store: Store;
  products: Product[];
  onViewProduct: (product: Product) => void;
  lang: string;
  t: any;
}

export const ModernCafeRestaurantLayout: React.FC<ModernCafeRestaurantLayoutProps> = ({
  store,
  products,
  onViewProduct,
  lang,
}) => {
  const isTr = lang === "tr";
  const isHotelModuleActive = Boolean(
    store.hotel_module_enabled ||
    store.branding?.hotel_module_enabled ||
    resolveDomainId(store) === "HOTEL"
  );
  const converterEnabled = isStoreCurrencyConverterEnabled(store);
  const { formatConvertedPrice } = useVisitorCurrency(
    store?.default_currency || store?.currency || "TRY",
    (store as any)?.currency_rates || (store as any)?.branding?.currency_rates
  );

  // Mode state: 'menu' (Restoran & Menü) vs 'hotel' (Otel & Konaklama)
  const [activeMode, setActiveMode] = useState<'menu' | 'hotel'>('menu');
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  // Sync mode if URL contains #rooms or #menu
  useEffect(() => {
    if (typeof window !== "undefined") {
      if (window.location.hash === "#rooms" && isHotelModuleActive) {
        setActiveMode("hotel");
      } else if (window.location.hash === "#menu") {
        setActiveMode("menu");
      }
    }
  }, [isHotelModuleActive]);

  // Dynamic Hotel Rooms State synced from store branding or localStorage
  const [rooms, setRooms] = useState<HotelRoom[]>(() => {
    const directRooms = (store as any).hotel_rooms || store.branding?.hotel_rooms;
    if (directRooms && Array.isArray(directRooms) && directRooms.length > 0) {
      return directRooms;
    }
    try {
      const saved = localStorage.getItem(`hotel_rooms_${store.id}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return DEFAULT_MOCK_HOTEL_ROOMS;
  });

  // Sync rooms if store branding updates
  useEffect(() => {
    const directRooms = (store as any).hotel_rooms || store.branding?.hotel_rooms;
    if (directRooms && Array.isArray(directRooms) && directRooms.length > 0) {
      setRooms(directRooms);
    }
  }, [(store as any).hotel_rooms, store.branding?.hotel_rooms]);

  // Fetch authoritative hotel rooms from API on mount
  useEffect(() => {
    if (store?.id) {
      api.getPublicHotelRooms(store.id).then((res: any) => {
        if (res && res.success && Array.isArray(res.rooms) && res.rooms.length > 0) {
          setRooms(res.rooms);
        }
      }).catch(() => {});
    }
  }, [store?.id]);

  // Listen to window events to automatically sync room additions/edits made by the operator
  useEffect(() => {
    const handleSync = (e?: any) => {
      if (e?.detail?.rooms && Array.isArray(e.detail.rooms) && (e.detail.storeId === store.id || !e.detail.storeId)) {
        setRooms(e.detail.rooms);
        return;
      }
      try {
        const saved = localStorage.getItem(`hotel_rooms_${store.id}`);
        if (saved) setRooms(JSON.parse(saved));
      } catch {}
    };
    window.addEventListener("hotel_rooms_updated", handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      window.removeEventListener("hotel_rooms_updated", handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, [store.id]);

  // Hotel Search & Reservation Filter State
  const todayStr = new Date().toISOString().split("T")[0];
  const tomorrowStr = getNextDayString(todayStr, todayStr);

  const [searchCheckIn, setSearchCheckIn] = useState(todayStr);
  const [searchCheckOut, setSearchCheckOut] = useState(tomorrowStr);

  const handleCheckInChange = (newCheckIn: string) => {
    setSearchCheckIn(newCheckIn);
    setSearchCheckOut(getNextDayString(newCheckIn, todayStr));
  };

  const [searchAdults, setSearchAdults] = useState(2);
  const [searchChildrenList, setSearchChildrenList] = useState<BookingChildGuest[]>([]);
  const [searchBoardType, setSearchBoardType] = useState<string>("all");

  const handleAddChild = () => {
    const newChild: BookingChildGuest = {
      id: `child-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      birth_date: "2021-06-15"
    };
    setSearchChildrenList(prev => [...prev, newChild]);
  };

  const handleUpdateChildBirthDate = (id: string, newBirthDate: string) => {
    setSearchChildrenList(prev => prev.map(c => c.id === id ? { ...c, birth_date: newBirthDate } : c));
  };

  const handleRemoveChild = (id: string) => {
    setSearchChildrenList(prev => prev.filter(c => c.id !== id));
  };

  // Room Detail & Booking Modals State
  const [viewDetailRoom, setViewDetailRoom] = useState<HotelRoom | null>(null);
  const [selectedBookingRoom, setSelectedBookingRoom] = useState<HotelRoom | null>(null);
  const [selectedBoardOption, setSelectedBoardOption] = useState<BoardOptionKey>('BB');
  const [isNonRefundableRate, setIsNonRefundableRate] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'bank_transfer' | 'credit_card' | 'pay_at_hotel'>('pay_at_hotel');

  // Active Hotel Reservation Payment Methods configured in POS settings
  const hotelPaymentSettings = store.payment_settings || store.branding?.payment_settings || {};
  const isHotelPayAtHotelActive = hotelPaymentSettings.cod_enabled !== false && hotelPaymentSettings.hotel_pay_at_hotel_enabled !== false;
  const isHotelBankTransferActive = hotelPaymentSettings.bank_transfer_enabled !== false && hotelPaymentSettings.hotel_bank_transfer_enabled !== false;
  const isHotelCreditCardActive = (hotelPaymentSettings.credit_card_enabled !== false && hotelPaymentSettings.hotel_credit_card_enabled !== false) ||
    !!hotelPaymentSettings.iyzico_enabled || !!hotelPaymentSettings.paypal_enabled || !!hotelPaymentSettings.payoneer_enabled;
  const hotelBankDetailsText = hotelPaymentSettings.bank_details || hotelPaymentSettings.hotel_bank_details || "TR12 0006 2000 0000 0001 2345 67 (Ziraat Bankası - Otel İşletmesi)";

  const availableHotelPaymentMethods = useMemo(() => {
    const methods: { id: 'pay_at_hotel' | 'bank_transfer' | 'credit_card'; label: string; icon: React.ReactNode }[] = [];
    if (isHotelPayAtHotelActive) {
      methods.push({ id: 'pay_at_hotel', label: 'Otelde Öde', icon: <Banknote className="w-3.5 h-3.5" /> });
    }
    if (isHotelBankTransferActive) {
      methods.push({ id: 'bank_transfer', label: 'Banka / Havale', icon: <Receipt className="w-3.5 h-3.5" /> });
    }
    if (isHotelCreditCardActive) {
      methods.push({ id: 'credit_card', label: 'Kredi Kartı', icon: <CreditCard className="w-3.5 h-3.5" /> });
    }
    return methods;
  }, [isHotelPayAtHotelActive, isHotelBankTransferActive, isHotelCreditCardActive]);

  useEffect(() => {
    if (availableHotelPaymentMethods.length > 0) {
      const isCurrentValid = availableHotelPaymentMethods.some(m => m.id === selectedPaymentMethod);
      if (!isCurrentValid) {
        setSelectedPaymentMethod(availableHotelPaymentMethods[0].id);
      }
    }
  }, [availableHotelPaymentMethods, selectedPaymentMethod]);

  // Dynamic Hotel Age & Child Discount Policy
  const dynamicAgePolicy = useMemo(() => {
    try {
      if (store.branding?.hotel_age_policy) return store.branding.hotel_age_policy;
      const saved = localStorage.getItem(`hotelAgePolicy_${store.id}`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      enabled: true,
      apply_to_room: true,
      infant_0_2_rate: 100,
      toddler_3_6_rate: 50,
      child_7_12_rate: 30,
      senior_65_plus_rate: 15
    };
  }, [store.id, store.branding?.hotel_age_policy]);

  const [creditCardForm, setCreditCardForm] = useState({
    cardHolder: "",
    cardNumber: "",
    expiry: "",
    cvc: ""
  });

  const [bookingGuestForm, setBookingGuestForm] = useState({
    identity_no: "",
    first_name: "",
    last_name: "",
    phone: "",
    email: "",
    birth_date: "1992-06-15",
    special_requests: ""
  });

  const [completedReservationVoucher, setCompletedReservationVoucher] = useState<any | null>(null);

  // Operator category order & visibility
  const operatorCatMeta = useMemo(() => {
    const raw = store?.branding?.operator_categories || (store as any)?.operator_categories;
    const orderedCats: string[] = [];
    const hiddenCats = new Set<string>();
    const hiddenSubsByCat = new Map<string, Set<string>>();

    if (Array.isArray(raw)) {
      raw.forEach((item: any) => {
        if (typeof item === "string") {
          const clean = item.trim();
          if (clean) orderedCats.push(clean);
        } else if (item && typeof item === "object" && item.name) {
          const catName = String(item.name).trim();
          if (!catName) return;
          const catKey = catName.toLocaleLowerCase("tr-TR");
          if (item.is_visible === false) {
            hiddenCats.add(catKey);
          } else {
            orderedCats.push(catName);
          }
          const subMeta = item.sub_category_meta && typeof item.sub_category_meta === "object" ? item.sub_category_meta : {};
          const hiddenSubSet = new Set<string>();
          Object.entries(subMeta).forEach(([subName, meta]: [string, any]) => {
            if (meta && meta.is_visible === false) {
              hiddenSubSet.add(subName.trim().toLocaleLowerCase("tr-TR"));
            }
          });
          if (hiddenSubSet.size > 0) hiddenSubsByCat.set(catKey, hiddenSubSet);
        }
      });
    }
    return { orderedCats, hiddenCats, hiddenSubsByCat };
  }, [store]);

  const isCatPairVisible = React.useCallback((cat?: string, sub?: string) => {
    const cleanCat = (cat || "").trim();
    if (!cleanCat) return true;
    const catKey = cleanCat.toLocaleLowerCase("tr-TR");
    if (operatorCatMeta.hiddenCats.has(catKey)) return false;
    const cleanSub = (sub || "").trim();
    if (cleanSub) {
      const hiddenSubs = operatorCatMeta.hiddenSubsByCat.get(catKey);
      if (hiddenSubs && hiddenSubs.has(cleanSub.toLocaleLowerCase("tr-TR"))) return false;
    }
    return true;
  }, [operatorCatMeta]);

  const visibleMenuProducts = useMemo(() => {
    return products.filter((p) => {
      if (p.is_web_sale === false || p.is_sellable === false) return false;
      const hasPrimary = Boolean(p.category && p.category.trim());
      const hasSecondary = Boolean((p as any).category_2 && String((p as any).category_2).trim());
      if (!hasPrimary && !hasSecondary) return true;
      return (
        (hasPrimary && isCatPairVisible(p.category, p.sub_category)) ||
        (hasSecondary && isCatPairVisible((p as any).category_2, (p as any).sub_category_2))
      );
    });
  }, [products, isCatPairVisible]);

  const categories = useMemo(() => {
    const prodCatsMap = new Map<string, string>();
    visibleMenuProducts.forEach((p) => {
      if (p.category && p.category.trim() && isCatPairVisible(p.category, p.sub_category)) {
        const clean = p.category.trim();
        const k = clean.toLocaleLowerCase("tr-TR");
        if (!prodCatsMap.has(k)) prodCatsMap.set(k, clean);
      }
      if ((p as any).category_2 && String((p as any).category_2).trim() && isCatPairVisible((p as any).category_2, (p as any).sub_category_2)) {
        const clean = String((p as any).category_2).trim();
        const k = clean.toLocaleLowerCase("tr-TR");
        if (!prodCatsMap.has(k)) prodCatsMap.set(k, clean);
      }
    });

    const ordered: string[] = [];
    const added = new Set<string>();
    operatorCatMeta.orderedCats.forEach((opCat) => {
      const k = opCat.toLocaleLowerCase("tr-TR");
      const matched = prodCatsMap.get(k);
      if (matched && !added.has(k)) {
        added.add(k);
        ordered.push(matched);
      }
    });
    prodCatsMap.forEach((origName, k) => {
      if (!added.has(k)) {
        added.add(k);
        ordered.push(origName);
      }
    });
    return ordered;
  }, [visibleMenuProducts, operatorCatMeta, isCatPairVisible]);

  const filteredProducts = useMemo(() => {
    if (selectedCategory === "bestsellers") {
      const explicit = visibleMenuProducts.filter((p) => p.is_bestseller);
      return explicit.length > 0 ? explicit : visibleMenuProducts.slice(0, 6);
    }
    if (selectedCategory === "all") return visibleMenuProducts;
    const norm = (val?: string) => String(val || "").trim().toLocaleLowerCase("tr-TR");
    const selKey = norm(selectedCategory);
    return visibleMenuProducts.filter(
      (p) =>
        (norm(p.category) === selKey && isCatPairVisible(p.category, p.sub_category)) ||
        (norm((p as any).category_2) === selKey && isCatPairVisible((p as any).category_2, (p as any).sub_category_2))
    );
  }, [visibleMenuProducts, selectedCategory, isCatPairVisible]);

  const totalTables = store.page_layout_settings?.table_count || 12;

  // Instagram Showcase Configuration
  const instagramFeedEnabled = store.branding?.instagram_feed_enabled !== false;
  const rawIgHandle = store.branding?.instagram_username || store.instagram_url?.split("instagram.com/")?.[1]?.replace(/\/$/, "") || store.slug || "lookprice.horeca";
  const instagramHandle = rawIgHandle.startsWith("@") ? rawIgHandle : `@${rawIgHandle}`;
  const cleanInstagramHandle = instagramHandle.replace(/^@/, "");
  const instagramProfileUrl = store.instagram_url || `https://instagram.com/${cleanInstagramHandle}`;
  const instagramSubtitle = store.branding?.instagram_subtitle || (isTr ? "Otelimizden, mutfağımızdan ve özel anlarımızdan en taze kareler" : "Curated moments, culinary highlights, and stories from our paradise");

  const instagramPosts = useMemo(() => {
    if (store.branding?.instagram_posts && Array.isArray(store.branding.instagram_posts) && store.branding.instagram_posts.length > 0) {
      return store.branding.instagram_posts;
    }
    return getDefaultInstagramPosts(isTr, instagramProfileUrl);
  }, [store.branding?.instagram_posts, isTr, instagramProfileUrl]);

  const currentNights = calculateNights(searchCheckIn, searchCheckOut);

  const getSelectedBoardPrice = (room: HotelRoom, board: BoardOptionKey) =>
    getNightRateForDate(room, searchCheckIn, board).price;

  const computeDetailedBreakdown = (room: HotelRoom) =>
    computeDetailedBookingBreakdown({
      room,
      searchCheckIn,
      searchCheckOut,
      selectedBoardOption,
      searchAdults,
      searchChildrenList,
      dynamicAgePolicy,
      isNonRefundableRate
    });

  const computeTotalBookingPrice = (room: HotelRoom) =>
    computeDetailedBreakdown(room).finalPayableTotal;

  // Execute Reservation Submit & Trigger Payment Workflow
  const handleExecuteReservation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBookingRoom) return;

    const firstName = (bookingGuestForm.first_name || '').trim();
    const lastName = (bookingGuestForm.last_name || '').trim();
    const idNo = (bookingGuestForm.identity_no || '').trim();

    if (!firstName || !lastName || !idNo) {
      toast.error("Rezervasyon için Misafir Adı, Soyadı ve TC / Pasaport No alanları zorunludur. Lütfen bu alanları doldurunuz.");
      return;
    }

    const breakdown = computeDetailedBreakdown(selectedBookingRoom);
    const reservationCode = `REZ-${Date.now().toString().slice(-6)}`;

    const boardName = selectedBoardOption === 'RO' ? 'Sadece Oda (RO)' :
                      selectedBoardOption === 'BB' ? 'Oda + Kahvaltı (BB)' :
                      selectedBoardOption === 'HB' ? 'Yarım Pansiyon (HB)' :
                      selectedBoardOption === 'FB' ? 'Tam Pansiyon (FB)' : 'Her Şey Dahil (AI)';

    const paymentLabel = selectedPaymentMethod === 'bank_transfer' ? 'Banka Havalesi / EFT' :
                         selectedPaymentMethod === 'credit_card' ? 'Kredi Kartı (Sanal POS)' : 'Otelde Öde (Resepsiyonda Ödeme)';

    const rawWa = store.whatsapp_number || store.phone || "905488902309";
    const cleanWa = rawWa.replace(/[^0-9+]/g, "");

    const childWaSummary = breakdown.isPerPerson
      ? breakdown.childrenDetails.map(c => `• ${c.index}. Çocuk: T.Tarihi ${c.birthDate} (${c.label}) -> ${c.discountText}`).join('\n')
      : breakdown.childrenDetails.map(c => `• ${c.index}. Çocuk: T.Tarihi ${c.birthDate} (${c.label})`).join('\n');

    const waText = encodeURIComponent(
      `Merhaba ${store.name},\n\n` +
      `📌 ONLINE REZERVASYON TALEBİ (#${reservationCode})\n` +
      `🏨 Oda: #${selectedBookingRoom.room_number} (${selectedBookingRoom.room_type})\n` +
      `📅 Tarih: ${searchCheckIn} ➔ ${searchCheckOut} (${breakdown.nights} Gece)\n` +
      `🍽️ Pansiyon Tipi: ${boardName}\n` +
      `👥 Misafir: ${searchAdults} Yetişkin${breakdown.childrenDetails.length > 0 ? `, ${breakdown.childrenDetails.length} Çocuk` : ''}\n` +
      (childWaSummary ? `${childWaSummary}\n` : '') +
      `💰 TOPLAM TUTAR: ₺${breakdown.finalPayableTotal.toLocaleString('tr-TR')}\n` +
      `💳 Ödeme Yöntemi: ${paymentLabel}\n` +
      `👤 İletişim: ${bookingGuestForm.first_name} ${bookingGuestForm.last_name} (TC/Pasaport: ${bookingGuestForm.identity_no || '-'})\n` +
      `📞 Tel: ${bookingGuestForm.phone || '-'}\n` +
      (bookingGuestForm.special_requests ? `📝 Özel İstek: ${bookingGuestForm.special_requests}\n` : '') +
      `\nLütfen rezervasyonumu onaylayıp teyit iletiniz.`
    );

    const extraGuests = breakdown.childrenDetails.map(c => ({
      id: c.id,
      identity_no: "-",
      first_name: `${c.index}. Çocuk`,
      last_name: bookingGuestForm.last_name,
      birth_date: c.birthDate,
      age: c.age,
      age_category: c.age <= 2 ? 'infant' : 'child',
      discount_rate: c.discountRate,
      gender: 'Çocuk/Bebek'
    }));

    try {
      const updatedRooms = rooms.map(r => {
        if (r.id === selectedBookingRoom.id) {
          return {
            ...r,
            status: 'occupied' as const,
            current_guest: {
              id: `guest-${Date.now()}`,
              identity_no: bookingGuestForm.identity_no || '11111111111',
              first_name: bookingGuestForm.first_name,
              last_name: bookingGuestForm.last_name,
              birth_date: bookingGuestForm.birth_date,
              age: 30,
              age_category: 'adult' as const,
              discount_rate: 0,
              phone: bookingGuestForm.phone,
              check_in_date: searchCheckIn,
              check_out_date: searchCheckOut,
              additional_guests: extraGuests
            },
            folio: {
              id: `folio-${Date.now()}`,
              total_amount: breakdown.finalPayableTotal,
              items: [
                {
                  id: `item-${Date.now()}`,
                  title: `Konaklama (${breakdown.nights} Gece - ${boardName})`,
                  amount: breakdown.finalPayableTotal,
                  date: searchCheckIn,
                  category: "Room Charge"
                }
              ]
            }
          };
        }
        return r;
      });

      localStorage.setItem(`hotel_rooms_${store.id}`, JSON.stringify(updatedRooms));
      window.dispatchEvent(new CustomEvent('hotel_rooms_updated', { detail: { storeId: store.id, rooms: updatedRooms } }));

      window.dispatchEvent(new CustomEvent('hotel_reservation_created', {
        detail: {
          storeId: store.id,
          reservationCode,
          room: selectedBookingRoom,
          guest: bookingGuestForm,
          totalAmount: breakdown.finalPayableTotal
        }
      }));

      api.createPublicHotelReservation(store.id, {
        reservation_code: reservationCode,
        room_id: selectedBookingRoom.id,
        room_number: selectedBookingRoom.room_number,
        room_type: selectedBookingRoom.room_type,
        guest: bookingGuestForm,
        guest_name: `${bookingGuestForm.first_name} ${bookingGuestForm.last_name}`.trim(),
        guest_first_name: bookingGuestForm.first_name,
        guest_last_name: bookingGuestForm.last_name,
        guest_identity_no: bookingGuestForm.identity_no || '11111111111',
        guest_phone: bookingGuestForm.phone,
        guest_email: bookingGuestForm.email || '',
        check_in_date: searchCheckIn,
        check_out_date: searchCheckOut,
        nights: breakdown.nights,
        board_type: selectedBoardOption,
        board_name: boardName,
        adults_count: searchAdults,
        children_count: breakdown.childrenDetails.length,
        total_amount: breakdown.finalPayableTotal,
        payment_method: selectedPaymentMethod,
        payment_label: paymentLabel,
        special_requests: bookingGuestForm.special_requests || '',
        details: {
          breakdown,
          extraGuests,
          adults: searchAdults,
          selectedBoardOption,
          room: selectedBookingRoom
        }
      }).catch(err => {
        console.warn("Could not save hotel reservation to backend:", err);
      });
    } catch {}

    setCompletedReservationVoucher({
      code: reservationCode,
      room: selectedBookingRoom,
      guest: bookingGuestForm,
      checkIn: searchCheckIn,
      checkOut: searchCheckOut,
      nights: breakdown.nights,
      boardName,
      adultsCount: searchAdults,
      breakdown,
      paymentMethod: selectedPaymentMethod,
      paymentLabel,
      waUrl: `https://wa.me/${cleanWa}?text=${waText}`
    });

    setSelectedBookingRoom(null);
  };

  // Dynamic Personalization & Theme Resolution
  const activeTheme = (
    store.branding?.digital_menu_settings?.theme ||
    (store as any).digital_menu_settings?.theme ||
    store.branding?.theme ||
    (store as any).theme ||
    store.branding?.page_layout_settings?.digital_menu_settings?.theme ||
    (store as any).page_layout_settings?.digital_menu_settings?.theme ||
    "modern_light"
  );
  const customHeroTitle = (isTr ? (store.branding?.digital_menu_settings?.menu_title || (store as any).digital_menu_settings?.menu_title) : "") || getLocalizedStoreText(store, "hero_title", lang) || store.branding?.digital_menu_settings?.menu_title;
  const customHeroSubtitle = (isTr ? (store.branding?.digital_menu_settings?.menu_subtitle || (store as any).digital_menu_settings?.menu_subtitle) : "") || getLocalizedStoreText(store, "hero_subtitle", lang) || store.branding?.digital_menu_settings?.menu_subtitle;

  const configuredHotelBanners = useMemo(
    () => parseBannerList(store.branding?.hotel_banners || (store as any).hotel_banners),
    [store.branding?.hotel_banners, (store as any).hotel_banners]
  );

  const configuredRestaurantBanners = useMemo(() => {
    const list = parseBannerList(store.branding?.restaurant_banners || store.branding?.horeca_banners || (store as any).restaurant_banners);
    if (list.length === 0 && (store.branding?.digital_menu_settings?.cover_image || store.branding?.hero_image_url || store.hero_image_url)) {
      const single = store.branding?.digital_menu_settings?.cover_image || store.branding?.hero_image_url || store.hero_image_url;
      if (single && typeof single === 'string') {
        list.push({ id: 'default-hero', image_url: single });
      }
    }
    return list;
  }, [store.branding?.restaurant_banners, store.branding?.horeca_banners, store.branding?.digital_menu_settings?.cover_image, store.branding?.hero_image_url, store.hero_image_url, (store as any).restaurant_banners]);

  const [activeHeroBannerIndex, setActiveHeroBannerIndex] = useState(0);

  useEffect(() => {
    const activeBanners = activeMode === 'hotel' ? configuredHotelBanners : configuredRestaurantBanners;
    if (activeBanners.length <= 1) return;
    const timer = setInterval(() => {
      setActiveHeroBannerIndex((prev) => (prev + 1) % activeBanners.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [activeMode, configuredHotelBanners.length, configuredRestaurantBanners.length]);

  useEffect(() => {
    setActiveHeroBannerIndex(0);
  }, [activeMode]);

  const currentActiveBanners = activeMode === 'hotel' ? configuredHotelBanners : configuredRestaurantBanners;
  const currentHeroBanner = currentActiveBanners[activeHeroBannerIndex % (currentActiveBanners.length || 1)];
  const defaultHotelHeroImage = "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&q=80&w=1600";
  const defaultRestaurantHeroImage = "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&q=80&w=1600";
  const resolvedHeroImageUrl = currentHeroBanner?.image_url || (activeMode === 'hotel' ? defaultHotelHeroImage : defaultRestaurantHeroImage);

  // Working Hours Resolution
  const workingHours = store.branding?.working_hours || (store as any).working_hours || {};
  const weekdayHours = workingHours.weekdays || "08:30 - 23:00";
  const isSatClosed = Boolean(workingHours.is_saturday_closed);
  const satHours = isSatClosed ? (isTr ? "Kapalı" : "Closed") : (workingHours.saturday || "09:00 - 23:30");
  const isSunClosed = Boolean(workingHours.is_sunday_closed);
  const sunHours = isSunClosed ? (isTr ? "Kapalı" : "Closed") : (workingHours.sunday || "09:00 - 22:30");
  const hoursNote = workingHours.note || "";

  const isStoreCurrentlyOpen = useMemo(
    () => computeIsStoreOpen(workingHours, weekdayHours, isSatClosed, isSunClosed),
    [weekdayHours, isSatClosed, isSunClosed, workingHours]
  );

  const isDarkTheme = activeTheme === "dark_bistro";
  const isAmberTheme = activeTheme === "warm_amber";
  const isEmeraldTheme = activeTheme === "fresh_emerald";
  const isLightTheme = !isDarkTheme && !isAmberTheme && !isEmeraldTheme;

  return (
    <div className={`min-h-screen font-sans transition-colors duration-300 ${
      isDarkTheme ? "bg-slate-950 text-slate-100" :
      isAmberTheme ? "bg-stone-50 text-stone-900" :
      isEmeraldTheme ? "bg-emerald-50/20 text-slate-900" :
      "bg-slate-50 text-slate-900"
    }`}>
      {/* Dynamic Navigation Bar */}
      <CafeHeaderNav
        store={store}
        lang={lang}
        isTr={isTr}
        isDarkTheme={isDarkTheme}
        isAmberTheme={isAmberTheme}
        isEmeraldTheme={isEmeraldTheme}
        isLightTheme={isLightTheme}
        isStoreCurrentlyOpen={isStoreCurrentlyOpen}
        isHotelModuleActive={isHotelModuleActive}
        activeMode={activeMode}
        setActiveMode={setActiveMode}
      />

      {/* Atmospheric High-Vibrancy Hero Section */}
      <CafeHeroSection
        store={store}
        isTr={isTr}
        activeMode={activeMode}
        resolvedHeroImageUrl={resolvedHeroImageUrl}
        currentActiveBanners={currentActiveBanners}
        currentHeroBanner={currentHeroBanner}
        activeHeroBannerIndex={activeHeroBannerIndex}
        setActiveHeroBannerIndex={setActiveHeroBannerIndex}
        customHeroTitle={customHeroTitle}
        customHeroSubtitle={customHeroSubtitle}
        todayStr={todayStr}
        searchCheckIn={searchCheckIn}
        searchCheckOut={searchCheckOut}
        onCheckInChange={handleCheckInChange}
        setSearchCheckOut={setSearchCheckOut}
        searchAdults={searchAdults}
        setSearchAdults={setSearchAdults}
        searchBoardType={searchBoardType}
        setSearchBoardType={setSearchBoardType}
        searchChildrenList={searchChildrenList}
        onAddChild={handleAddChild}
        onUpdateChildBirthDate={handleUpdateChildBirthDate}
        onRemoveChild={handleRemoveChild}
        dynamicAgePolicy={dynamicAgePolicy}
        currentNights={currentNights}
      />

      {/* LOOKPRICE HOTEL ROOM SHOWCASE SECTION */}
      {isHotelModuleActive && activeMode === 'hotel' && (
        <CafeHotelRoomsSection
          store={store}
          rooms={rooms}
          isDarkTheme={isDarkTheme}
          searchCheckIn={searchCheckIn}
          searchCheckOut={searchCheckOut}
          searchBoardType={searchBoardType}
          onViewRoomDetail={(room) => setViewDetailRoom(room)}
          onStartBooking={(room, defaultBoard) => {
            setSelectedBookingRoom(room);
            setSelectedBoardOption(defaultBoard);
            setIsNonRefundableRate(false);
          }}
        />
      )}

      {/* Culinary Highlights / Menu Section */}
      {(!isHotelModuleActive || activeMode === 'menu') && (
        <CafeMenuShowcaseSection
          store={store}
          lang={lang}
          isTr={isTr}
          isLightTheme={isLightTheme}
          isAmberTheme={isAmberTheme}
          isEmeraldTheme={isEmeraldTheme}
          categories={categories}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          filteredProducts={filteredProducts}
          onViewProduct={onViewProduct}
          converterEnabled={converterEnabled}
          formatConvertedPrice={formatConvertedPrice}
        />
      )}

      {/* Story, Opening Hours & Footer Section */}
      <CafeFooterSection
        store={store}
        isTr={isTr}
        isLightTheme={isLightTheme}
        isAmberTheme={isAmberTheme}
        isEmeraldTheme={isEmeraldTheme}
        isHotelModuleActive={isHotelModuleActive}
        totalTables={totalTables}
        isStoreCurrentlyOpen={isStoreCurrentlyOpen}
        hoursNote={hoursNote}
        weekdayHours={weekdayHours}
        satHours={satHours}
        sunHours={sunHours}
        isSatClosed={isSatClosed}
        isSunClosed={isSunClosed}
        setActiveMode={setActiveMode}
      />

      {/* INSTAGRAM SHOWCASE */}
      <CafeInstagramFeed
        enabled={instagramFeedEnabled}
        store={store}
        instagramHandle={instagramHandle}
        instagramSubtitle={instagramSubtitle}
        instagramProfileUrl={instagramProfileUrl}
        instagramPosts={instagramPosts}
        isTr={isTr}
      />

      {/* Room Detail Modal */}
      <CafeRoomDetailModal
        room={viewDetailRoom}
        onClose={() => setViewDetailRoom(null)}
        searchCheckIn={searchCheckIn}
        searchCheckOut={searchCheckOut}
        getRoomBoardList={getRoomBoardList}
        isAvailable={viewDetailRoom ? isRoomAvailableForDates(viewDetailRoom, searchCheckIn, searchCheckOut) : true}
        onBookRoom={(room) => {
          setSelectedBookingRoom(room);
          setViewDetailRoom(null);
          const boardList = getRoomBoardList(room, searchCheckIn);
          const cheapest = boardList.reduce((min, b) => b.price < min.price ? b : min, boardList[0]);
          const defaultBoard = searchBoardType !== 'all' ? (searchBoardType as BoardOptionKey) : cheapest.key;
          setSelectedBoardOption(defaultBoard);
          setIsNonRefundableRate(false);
        }}
      />

      {/* Room Booking Modal */}
      <CafeRoomBookingModal
        room={selectedBookingRoom}
        onClose={() => setSelectedBookingRoom(null)}
        onExecuteReservation={handleExecuteReservation}
        currentNights={currentNights}
        searchCheckIn={searchCheckIn}
        searchCheckOut={searchCheckOut}
        searchAdults={searchAdults}
        searchChildrenList={searchChildrenList}
        selectedBoardOption={selectedBoardOption}
        setSelectedBoardOption={setSelectedBoardOption}
        getSelectedBoardPrice={getSelectedBoardPrice}
        isNonRefundableRate={isNonRefundableRate}
        setIsNonRefundableRate={setIsNonRefundableRate}
        computeDetailedBreakdown={computeDetailedBreakdown}
        bookingGuestForm={bookingGuestForm}
        setBookingGuestForm={setBookingGuestForm}
        availableHotelPaymentMethods={availableHotelPaymentMethods}
        selectedPaymentMethod={selectedPaymentMethod}
        setSelectedPaymentMethod={setSelectedPaymentMethod}
        creditCardForm={creditCardForm}
        setCreditCardForm={setCreditCardForm}
        isHotelCreditCardActive={isHotelCreditCardActive}
        isHotelBankTransferActive={isHotelBankTransferActive}
        hotelBankDetailsText={hotelBankDetailsText}
        computeTotalBookingPrice={computeTotalBookingPrice}
      />

      {/* Reservation Voucher Modal */}
      <CafeBookingVoucherModal
        voucher={completedReservationVoucher}
        onClose={() => setCompletedReservationVoucher(null)}
      />
    </div>
  );
};
