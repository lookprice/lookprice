import { Home, MapPin, DollarSign, Sliders, ShieldCheck, UserCheck } from 'lucide-react';
import { LeadFunnelCriteria } from '../../../utils/realEstateMatchEngine';

export const WIZARD_STEPS = [
  { id: 1, short: '1. Niyet & Tip', title: 'İşlem Niyeti ve Kategori', icon: Home },
  { id: 2, short: '2. Lokasyon', title: 'Lokasyon ve Kapsama Alanı (KKTC)', icon: MapPin },
  { id: 3, short: '3. Bütçe & Ödeme', title: 'Finansal Çerçeve ve Ödeme', icon: DollarSign },
  { id: 4, short: '4. Metrikler', title: 'Fiziksel Metrikler', icon: Sliders },
  { id: 5, short: '5. Koçan & Donanım', title: 'KKTC Hukuki Durumu ve Donanım', icon: ShieldCheck },
  { id: 6, short: '6. Müşteri & Paydaş', title: 'Müşteri Profili ve Aciliyet', icon: UserCheck }
];

export const SUBTYPES_BY_MAIN: Record<'residence' | 'commercial' | 'land', string[]> = {
  residence: ['Daire', 'Villa', 'Müstakil Ev', 'Penthouse', 'Studio (1+0)', 'Residence', 'İkiz Villa', 'Bahçe Dubleks'],
  commercial: ['Dükkan / Mağaza', 'Ofis / Büro', 'Depo / Antrepo', 'Kompleks Bina / Plaza', 'Turistik Tesis / Otel', 'Restoran / Cafe'],
  land: ['İmarlı Arsa', 'Konut İmarlı Arsa', 'Ticari İmarlı Arsa', 'Turizm İmarlı Arsa', 'Tarla', 'Projelik Arazi', 'Zeytinlik']
};

export const POPULAR_SUBREGIONS: Record<string, string[]> = {
  Girne: ['Girne Merkez', 'Alsancak', 'Lapta', 'Çatalköy', 'Esentepe', 'Karaoğlanoğlu', 'Bellapais', 'Ozanköy', 'Zeytinlik', 'Doğanköy', 'Edremit', 'Karakum', 'Karşıyaka', 'Bahçeli'],
  Lefkoşa: ['Gönyeli', 'Yenikent', 'Küçük Kaymaklı', 'Ortaköy', 'Hamitköy', 'Köşklüçiftlik', 'Yenişehir', 'Metehan', 'Kızılbaş', 'Alayköy', 'Haspolat', 'Değirmenlik'],
  İskele: ['Long Beach', 'Boğaz', 'İskele Merkez', 'Ötüken', 'Bafra', 'Yeni Erenköy', 'Tatlısu', 'Mehmetçik', 'Dipkarpaz'],
  Gazimağusa: ['Mağusa Merkez', 'Yeni Boğaziçi', 'Tuzla', 'Sakarya', 'Salamis', 'Çanakkale', 'Gülseren', 'Karakol', 'Mutluyaka'],
  Güzelyurt: ['Güzelyurt Merkez', 'Kalkanlı', 'Aşağı Bostancı', 'Yukarı Bostancı', 'Akçay', 'Aydınköy', 'Yayla'],
  Lefke: ['Gaziveren', 'Gemikonağı', 'Lefke', 'Yeşilırmak', 'Yedidalga', 'Doğancı', 'Yeşilyurt']
};

export const MUST_HAVES_BY_MAIN: Record<'residence' | 'commercial' | 'land', { id: string; label: string }[]> = {
  residence: [
    { id: 'sea_view', label: 'Deniz Manzarası' },
    { id: 'pool', label: 'Özel / Ortak Havuz' },
    { id: 'parking', label: 'Otopark (Kapalı/Açık)' },
    { id: 'elevator', label: 'Asansör' },
    { id: 'pet_friendly', label: 'Evcil Hayvan İzni (Pet-friendly)' },
    { id: 'gated_community', label: 'Site İçi Güvenlik' },
    { id: 'roof_terrace', label: 'Çatı Terası / BBQ' },
    { id: 'garden', label: 'Müstakil Bahçe' }
  ],
  commercial: [
    { id: 'main_road', label: 'Ana Cadde Cephesi' },
    { id: 'chimney', label: 'Sanayi Bacası (Restoran Uygun)' },
    { id: 'industrial_elec', label: 'Sanayi Elektriği (Trifaze)' },
    { id: 'generator_water', label: 'Jeneratör & Su Deposu' },
    { id: 'parking', label: 'Müşteri Otoparkı' },
    { id: 'loading_bay', label: 'Sevkiyat / Tır Yanaşma' },
    { id: 'mezzanine_basement', label: 'Asma Kat / Bodrum' }
  ],
  land: [
    { id: 'cadastre_road', label: 'Resmi Kadastro Yolu' },
    { id: 'electricity_water', label: 'Elektrik & Su Altyapısı Hazır' },
    { id: 'main_road', label: 'Ana Yola Cepheli' },
    { id: 'sea_view', label: 'Deniz Manzaralı' },
    { id: 'flat_topography', label: 'Düz Zemin / İnşaata Hazır' },
    { id: 'jv_suitable', label: 'Kat Karşılığına Uygun' }
  ]
};

export const DEFAULT_CRITERIA: LeadFunnelCriteria = {
  intent: 'sale',
  mainType: 'residence',
  subTypes: [],
  cities: ['Girne'],
  subRegions: [],
  locationTolerance: 'nearby_10km',
  currency: 'GBP',
  minBudget: 0,
  maxBudget: 180000,
  paymentMethod: 'any',
  budgetTolerance: 10,
  trafoKdvPreference: 'any',
  roomCounts: [],
  minSqm: 50,
  maxSqm: 250,
  buildingAge: 'any',
  floorPreference: 'any',
  maxTotalFloors: 'any',
  commercialUsage: 'any',
  commercialLocationType: 'any',
  landZoning: [],
  landKaks: 'any',
  landGabari: 'any',
  kocanTypes: [],
  furnishedPreference: 'any',
  mustHaves: [],
  customerName: '',
  customerPhone: '',
  urgency: '1_3_months',
  clientLocationStatus: 'cyprus_resident',
  sourceType: 'internal_agent',
  internalAgentName: '',
  externalPartnerName: '',
  externalPartnerPhone: '',
  externalPartnerShare: 25
};

export const formatNum = (val: number | undefined | null): string => {
  if (!val || isNaN(val)) return '0';
  return new Intl.NumberFormat('tr-TR').format(Math.round(val));
};

export const toggleArrayItem = (arr: string[], item: string): string[] => {
  return arr.includes(item) ? arr.filter(x => x !== item) : [...arr, item];
};
