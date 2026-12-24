export interface User {
  id: number;
  username: string;
  email: string;
  role: 'superadmin' | 'storeadmin' | 'admin' | 'editor' | 'viewer' | 'customer' | 'manager' | 'consultant' | 'staff' | 'custom' | string;
  store_id?: number;
  store_slug?: string;
  name?: string;
  full_name?: string;
  phone?: string;
  address?: string;
  permissions?: any;
  password_needs_update?: boolean;
}

export interface ProductVariantItem {
  ingredient_id: number;
  ingredient_name: string;
  amount: number;
  ingredient_unit: string;
}

export type VariantBehaviorType = 'standard' | 'price_only' | 'addon_option';

export interface VariantAttributeValue {
  label: string;
  value: string;
  color_code?: string;
  image_url?: string;
}

export interface VariantAttributeDef {
  id: string;
  name: string;
  display_type?: 'swatch' | 'button' | 'dropdown';
  values: string[];
}

export interface ProductVariant {
  id: string;
  name: string;
  price?: number | string;
  cost_price?: number;
  barcode?: string;
  sku?: string;
  stock_quantity?: number | string;
  min_stock_level?: number | string;
  weight_kg?: number | string;
  color_name?: string;
  color_code?: string;
  size?: string;
  image_url?: string;
  attributes?: Record<string, string>; // Dynamic EAV: { "Renk": "Kırmızı", "Beden": "M", "Hafıza": "256GB", ... }
  variant_type?: VariantBehaviorType;
  item_group_id?: string; // Parent SKU or Group ID for Google Merchant & ERP feeds
  is_active?: boolean;
  recipe_items?: ProductVariantItem[];
}

export interface Product {
  id: number | string;
  store_id: number;
  barcode: string;
  name: string;
  description: string;
  price: number;
  old_price?: number;
  currency: string;
  cost_price: number;
  cost_currency: string;
  stock_quantity: number;
  min_stock_level: number;
  unit: string;
  volume_ml?: number;
  recipe_items?: any[];
  allergens?: string[];
  calories?: number;
  prep_time_min?: number;
  portion_size?: string;
  tax_rate: number;
  image_url: string;
  images?: string[] | string;
  category: string;
  sub_category?: string;
  category_2?: string;
  sub_category_2?: string;
  subtype?: string;
  has_variants?: boolean;
  variants?: ProductVariant[];
  brand?: string;
  author?: string;
  color?: string;
  warranty_months?: string | number;
  warranty_type?: string;
  origin_country?: string;
  material?: string;
  labels?: string[];
  _purchaseInvoiceItemId?: number | string;
  _purchaseInvoiceId?: number | string;
  sector_data?: any;
  is_active?: boolean;
  is_web_sale?: boolean;
  is_digital_menu?: boolean;
  is_bestseller?: boolean;
  is_sellable?: boolean;
  hepsiburada_url?: string;
  hepsiburada_sku?: string;
  is_hepsiburada_active?: boolean;
  amazon_asin?: string;
  amazon_sku?: string;
  amazon_url?: string;
  is_amazon_active?: boolean;
  marketplace_data?: any;
  product_type?: 'product' | 'service';
  type?: 'product' | 'vehicle' | 'real_estate';
  db_id?: number;
  branch_name?: string;
  branch_slug?: string;
  status?: string;
  available_branches?: { id: number; store_id: number; branch_name: string; branch_slug: string }[];
  price_2?: number;
  price_2_currency?: string;
  shipping_profile_id?: string;
  reference_no?: string;
  location?: string;
  address?: string;
  is_trade_in_available?: boolean;
  market_story?: string;
  technical_description?: string;
  tags?: string[];
  created_at: string;
  updated_at: string;
}

export interface FAQEntry {
  question: string;
  answer: string;
}

export interface BlogPost {
  id: string;
  title: string;
  excerpt: string;
  summary?: string;
  content: string;
  image_url?: string;
  date: string;
}

export interface LegalPage {
  title: string;
  content: string;
}

export interface StoreLocation {
  name: string;
  address: string;
  lat?: number;
  lng?: number;
  active: boolean;
}

export interface Store {
  id: number;
  name: string;
  slug: string;
  logo_url: string;
  primary_color: string;
  secondary_color: string;
  latitude?: number;
  longitude?: number;
  address: string;
  phone: string;
  email: string;
  store_type?: 'product' | 'real_estate' | 'motor_vehicle' | 'cafe_restaurant' | 'corporate_website';
  hotel_module_enabled?: boolean;
  bookstore_module_enabled?: boolean;
  pharmacy_pool_enabled?: boolean;
  pharmacy_license_enabled?: boolean;
  sub_sector?: 'car' | 'motorcycle' | 'marine' | 'construction' | 'agricultural' | 'other';
  sector?: string;
  emails?: string[];
  phones?: string[];
  custom_domain?: string;
  plan: 'free' | 'basic' | 'pro' | 'enterprise';
  hero_title?: string;
  hero_subtitle?: string;
  hero_image_url?: string;
  instagram_url?: string;
  facebook_url?: string;
  twitter_url?: string;
  youtube_url?: string;
  linkedin_url?: string;
  whatsapp_number?: string;
  brand_label?: string;
  category_label?: string;
  product_label?: string;
  stock_label?: string;
  show_barcode_in_list?: boolean;
  about_text?: string;
  description?: string;
  faq?: FAQEntry[];
  blog_posts?: BlogPost[];
  legal_pages?: {
    kvkk?: LegalPage;
    privacy?: LegalPage;
    sales_agreement?: LegalPage;
    pre_info?: LegalPage;
  };
  page_layout?: any[];
  page_layout_full?: any;
  branding?: any;
  theme_config?: any;
  page_layout_settings?: {
    show_announcement?: boolean;
    show_stories?: boolean;
    show_campaigns?: boolean;
    show_testimonials?: boolean;
    show_newsletter?: boolean;
    enable_live_activity?: boolean;
    announcement_text?: string;
    theme?: 'modern' | 'minimal' | 'bold';
    theme_variety?: 'modern' | 'minimal' | 'bold' | 'luxury';
    sector?: string;
    table_count?: number;
    netflix_config?: any;
  };
  menu_links?: any[];
  footer_links?: any[];
  shipping_profiles?: any[];
  default_currency?: string;
  currency?: string;
  locations?: StoreLocation[];
  branches?: { id: number; name: string; slug: string; address: string; phone: string }[];
  consultants?: { id: number; branch_id: number; name: string; email: string; phone: string; role: string; image_url?: string }[];
  reservation_enabled?: boolean;
  financing_settings?: any;
  // Payment configuration
  payment_settings?: {
    iyzico_enabled: boolean;
    paypal_enabled: boolean;
    payoneer_enabled: boolean;
    cod_enabled?: boolean;
    bank_transfer_enabled?: boolean;
    credit_card_enabled?: boolean;
    bank_details?: string;
    hotel_pay_at_hotel_enabled?: boolean;
    hotel_bank_transfer_enabled?: boolean;
    hotel_credit_card_enabled?: boolean;
    hotel_bank_details?: string;
    iyzico_api_key?: string;
    iyzico_secret_key?: string;
    iyzico_sandbox?: boolean;
    paypal_client_id?: string;
    payoneer_email?: string;
  };
  einvoice_settings?: EInvoiceSettings;
  meta_settings?: any;
  created_at: string;
}

export interface EInvoiceSettings {
  is_active: boolean;
  provider: 'mysoft' | 'diyalogo' | 'none';
  client_id?: string;           // MySoft OAuth 2.0 Client ID (Erişim Anahtarı)
  client_secret?: string;       // MySoft OAuth 2.0 Client Secret (Gizli Anahtar)
  ewaybill_test_client_id?: string;
  ewaybill_test_client_secret?: string;
  username?: string;            // Legacy User ID / Tax URN prefix (deprecated Dec 1, 2026)
  password?: string;            // Legacy Password (deprecated Dec 1, 2026)
  api_token?: string;           // E-Fatura Token / API Key
  tenant_id?: string;           // VKN / Tenant
  connector_guid?: string;      // Mysoft Connector GUID
  sender_alias?: string;        // GB
  receiver_alias?: string;      // PK
  earchive_username?: string;   // E-Archive user id
  einvoice_prefix?: string;     // GAP
  earchive_prefix?: string;     // GEA
  earchive_xslt_name?: string;  // MySoft E-Archive XSLT template name
  einvoice_xslt_name?: string;  // MySoft E-Invoice XSLT template name
  xslt_set_code?: string;       // MySoft template set code (Şablon Seti)
  vkn?: string;                 // Firma VKN / TCKN
  tax_office?: string;          // Vergi Dairesi
}

export interface SEOPage {
  id: string; // Supabase/UUID
  store_id: number;
  category_id: string;
  features_hash: string; // Identifies the specific filter combination
  slug: string;
  h1: string;
  title: string;
  description: string;
  descriptions?: any[]; // JSON array
  faq?: any[]; // JSON array of {q: string, a: string}
  keywords?: string;
  breadcrumb?: string;
  status: 'active' | 'hidden' | 'deleted';
  is_manual: boolean;
  created_at: string;
  updated_at: string;
}

export interface Quotation {
  id: number;
  customer_name: string;
  customer_title?: string;
  total_amount: number;
  currency: string;
  exchange_rate?: number;
  status: 'pending' | 'approved' | 'sold' | 'cancelled';
  notes?: string;
  expiry_date?: string;
  created_at: string;
  items: QuotationItem[];
  company_id?: number;
  tax_number?: string;
  tax_office?: string;
  payment_method?: string;
  due_date?: string;
  is_tax_inclusive?: boolean;
}

export interface Company {
  id: number;
  store_id?: number;
  title: string;
  tax_office?: string;
  tax_number?: string;
  address?: string;
  delivery_address?: string;
  phone?: string;
  email?: string;
  contact_person?: string;
  representative?: string;
  is_expense?: boolean;
  expense_category?: string;
  expense_center?: string;
  due_days?: number;
  late_interest_rate?: number;
  currency?: string;
  notes?: string;
  created_at?: string;
}

export interface QuotationItem {
  id?: number;
  product_id: number;
  product_name: string;
  barcode?: string;
  quantity: number;
  unit_price: number;
  tax_rate?: number;
  total_price?: number;
}

export interface Sale {
  id: number;
  quotation_id?: number;
  customer_name: string;
  total_amount: number;
  currency: string;
  payment_method: 'cash' | 'card' | 'bank' | 'term';
  due_date?: string;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'completed' | 'cancelled' | 'returned';
  cancellation_reason?: string;
  cancel_reason?: string;
  notes?: string;
  tracking_number?: string;
  shipping_carrier?: string;
  exchange_rate?: number;
  return_request_status?: 'none' | 'requested' | 'approved' | 'rejected' | 'completed';
  created_at: string;
  items?: any[];
}

export interface OwnerInfo {
  fullName: string;
  phone: string;
  email?: string;
  idNumber?: string;
}

export interface RealEstateContact {
  id: string; // UUID
  store_id: number;
  name: string;
  phone: string;
  email?: string;
  id_number?: string; // TCKN/VKN
  address?: string;
  type: 'owner' | 'investor' | 'other'; // Mülk Sahibi vs Müşteri/Yatırımcı
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface RealEstateProperty {
  id: number;
  reference_no?: string;
  store_id: number;
  title: string;
  description?: string;
  price: number;
  currency: string;
  location?: string;
  address?: string;
  type: 'residence' | 'commercial' | 'land';
  subtype?: string; // New: E.g., 'Daire', 'Villa', 'Malikane', 'Dükkan', 'Ofis', 'Tarla', etc.
  listing_intent: 'sale' | 'rent'; // Added for clear separation
  deposit?: number; // Added for rental
  billing_period?: 'monthly' | '3-monthly' | '6-monthly' | 'yearly'; // Added for rental
  room_count?: string;
  square_meters?: number;
  sqm_gross?: number;
  block_plot?: string; // Ada/Parsel
  ada?: string;
  parsel?: string;
  pafta?: string;
  mahalle?: string;
  facade?: string; // Cephe
  building_age?: string;
  floor?: string;
  total_floors?: string;
  heating?: string;
  furnished?: boolean;
  in_gated_community?: boolean; // Site içi mi
  dues?: number; // Aidat tutarı
  dues_currency?: string; // Aidat para birimi
  country?: 'TR' | 'KKTC'; // Pilot Bölge / Ülke
  kktc_region?: 'Girne' | 'Lefkoşa' | 'Gazimağusa' | 'İskele' | 'Güzelyurt' | 'Lefke'; // KKTC Bölgesi
  kktc_sub_region?: string; // New: Alt bölge
  kktc_title_type?: 'Türk Koçanı' | 'Eşdeğer Koçan' | 'Tahsis Koçan' | 'Diğer'; // KKTC Koçan Tipi
  
  // New Extras fields
  trafo_bedeli?: boolean; 
  kdv_status?: 'paid' | 'to_be_paid';
  cati_terasi?: boolean;
  is_trade_in_available?: boolean;

  // Commercial Specific Fields (Ticari Mülk Değişkenleri)
  commercial_devir_status?: 'empty' | 'devren' | 'tenant';
  monthly_rent_income?: number;
  frontage_width?: number; // Vitrin / Cephe Genişliği (m)
  ceiling_height?: number; // Vitrin / Tavan Yüksekliği (m)
  is_main_road_frontage?: boolean; // Anayola Sıfır / Cadde Üzeri Stratejik Konum
  water_tank_capacity?: number; // Su Deposu Kapasitesi (Ton)
  generator_capacity_kva?: number; // Jeneratör Gücü (kVA)
  entrance_count?: string; // Giriş / Kapı Sayısı (örn: 2 Giriş, Sevkiyat Kapısı)
  toilet_count?: string;
  has_kitchen?: boolean;
  has_bathroom?: boolean;
  has_parking?: boolean;
  parking_capacity?: string;
  has_balcony?: boolean;
  has_chimney?: boolean; // Endüstriyel Baca / Havalandırma
  has_industrial_electricity?: boolean; // Sanayi Elektriği (Trifaze)
  has_generator?: boolean; // Jeneratör
  has_elevator?: boolean; // Yük / Müşteri Asansörü
  has_basement?: boolean; // Bodrum kat / depo var mı
  basement_sqm?: number;
  ground_floor_sqm?: number;
  has_mezzanine?: boolean; // Asma Kat / Sende Kat var mı
  mezzanine_sqm?: number;
  has_outdoor_terrace?: boolean;
  outdoor_sqm?: number;
  hotel_rooms?: number;
  hotel_beds?: number;
  hotel_stars?: string;
  has_tourism_license?: boolean;
  images?: string[];
  is_on_enrakipsiz?: boolean;
  is_on_website?: boolean;
  auto_post_instagram?: boolean;
  virtual_tour_url?: string;
  ai_tour_enabled?: boolean;
  seller_type?: 'professional' | 'individual';
  owner_info?: OwnerInfo;
  is_verified?: boolean;
  verification_status?: 'none' | 'pending' | 'verified' | 'rejected';
  status: 'active' | 'rented' | 'sold' | 'optioned'; // Satılık, Kiralık, Opsiyonlu (Kapora Alındı), Satıldı
  branch_id?: number | string;
  branch_name?: string;
  authorized_branch_id?: number;
  responsible_agent?: string;
  responsible_consultant_id?: number;
  consultant_phone?: string;
  consultant_email?: string;
  sharing_scope?: 'shared_pool' | 'branch_private' | 'private';
  reserved_by_branch?: string;
  reservation_notes?: string;
  reservation_expiry?: string;
  external_crm_id?: string;
  external_crm_name?: string;
  sync_status?: 'pending' | 'success' | 'error';
  last_sync_at?: string;
  documents?: {
    id: string;
    name: string;
    category: 'title_deed' | 'dask' | 'contract' | 'auth_doc';
    file_url: string;
    upload_date: string;
    size?: string;
    details?: any;
  }[];
  fixture_photos?: FixturePhotoItem[];
  fixture_approval_status?: 'pending' | 'approved' | 'rejected';
  fixture_approval_note?: string;
  fixture_approval_date?: string;
  fixture_approved_by?: string;
  created_at: string;
  updated_at: string;
}

export interface FixturePhotoItem {
  id: string;
  url: string;
  name: string;
  condition?: string;
  timestamp_str: string;
  captured_at: string;
  notes?: string;
  room?: string;
}

export interface Driver {
  id: number;
  store_id: number;
  name: string;
  national_id?: string;
  license_number: string;
  license_class: string;
  blood_type: string;
  phone: string;
  email: string;
  address: string;
  status: 'active' | 'inactive';
  created_at: string;
  documents?: { id: number; type: string; url: string; expiry_date?: string }[];
  expiring_docs?: number;
}

export interface Vehicle {
  id: number;
  store_id: number;
  plate: string;
  type: 'company' | 'personal';
  brand: string;
  model: string;
  year: number;
  chassis_number: string;
  engine_number: string;
  current_mileage: number;
  status: 'active' | 'in_service' | 'broken' | 'sold' | 'for_sale';
  selling_price?: number;
  currency?: string;
  package_name?: string;
  transmission?: 'manual' | 'automatic' | 'dual_clutch' | 'semi_automatic';
  fuel_type?: 'gasoline' | 'diesel' | 'lpg' | 'hybrid' | 'electric';
  color?: string;
  body_type?: string;
  paint_report?: string | Record<string, 'original' | 'painted' | 'replaced'>;
  tramer_amount?: number;
  tramer_currency?: string;
  buying_price?: number;
  buying_currency?: string;
  expenses?: string | { id: string; name: string; amount: number; currency: string; date: string }[];
  target_profit_margin?: number;
  description?: string;
  market_story?: string;
  technical_description?: string;
  is_trade_in_available?: boolean;
  images?: string[];
  is_on_enrakipsiz?: boolean;
  is_on_website?: boolean;
  category?: 'otomobil' | 'hafif_ticari' | 'suv' | 'pickup';
  auto_post_instagram?: boolean;
  virtual_tour_url?: string;
  ai_tour_enabled?: boolean;
  seller_type?: 'professional' | 'individual';
  is_verified?: boolean;
  verification_status?: 'none' | 'pending' | 'verified' | 'rejected';
  branch_id?: number | string;
  branch_name?: string;
  responsible_agent?: string;
  sharing_scope?: 'shared_pool' | 'branch_private' | 'private';
  reserved_by_branch?: string;
  reservation_notes?: string;
  reservation_expiry?: string;
  created_at: string;
  updated_at: string;
  expiring_docs?: number;
  maintenance_due?: number;
}

export interface VehicleDocument {
  id: number;
  vehicle_id: number;
  type: string;
  document_url: string;
  expiry_date: string;
  notes: string;
  created_at: string;
  is_recurring: boolean;
  recurrence_period?: string;
}

export interface VehicleMaintenance {
  id: number;
  vehicle_id: number;
  type: string;
  date: string;
  mileage: number;
  cost: number;
  currency: string;
  provider_name: string;
  description: string;
  status: 'planned' | 'completed' | 'cancelled';
  next_maintenance_date: string;
  next_maintenance_mileage: number;
  invoice_url: string | null;
}

export interface VehicleAssignment {
  id: number;
  vehicle_id: number;
  user_id: number;
  driver_id?: number;
  user_email: string;
  start_date: string;
  end_date: string | null;
  start_mileage: number;
  end_mileage: number | null;
  status: 'active' | 'returned';
  notes?: string | null;
}

export interface VehicleIncident {
  id: number;
  vehicle_id: number;
  type: 'accident' | 'breakdown' | 'theft' | 'other';
  date: string;
  description: string;
  location?: string;
  is_owner_fault?: boolean;
  cost: number;
  currency?: string;
  status: 'open' | 'closed';
  report_url: string | null;
  created_at: string;
}

export interface VehicleMileage {
  id: number;
  vehicle_id: number;
  date: string;
  mileage: number;
  location?: string;
  notes: string;
  created_at: string;
}
