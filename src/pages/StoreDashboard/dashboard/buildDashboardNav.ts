import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  Car,
  CreditCard,
  Cross,
  Database,
  Facebook,
  FileCheck,
  FileDown,
  FileText,
  FolderTree,
  Globe,
  HelpCircle,
  History,
  Home,
  Package,
  Radar,
  Scan,
  Settings as SettingsIcon,
  ShoppingBag,
  Sparkles,
  Store,
  Truck,
  UserCheck,
  Users,
  Wallet,
  Warehouse,
  Wrench,
} from "lucide-react";
import { canViewModule } from "../../../utils/modulePermissions";

export type DashboardStaffRole = 'manager' | 'cashier' | 'waiter';

export interface UrgentNotificationSummary {
  totalUrgentNotifications: number;
  hasCriticalNotifications: boolean;
}

export function computeUrgentNotifications(params: {
  notifications: any;
  isPortfolio: boolean;
  webOwnerLeadsCount: number;
}): UrgentNotificationSummary {
  const { notifications, isPortfolio, webOwnerLeadsCount } = params;

  const totalUrgentNotifications =
    Number(notifications?.sales_invoices || 0) +
    Number(notifications?.web_sales || 0) +
    (Number(notifications?.sales_invoices_not_sent || 0) > 0 ? 1 : 0) +
    (Number(notifications?.critical_stock || 0) > 0 ? 1 : 0) +
    Number(notifications?.reconciliations_disputed || 0) +
    Number(notifications?.reconciliations_confirmed || 0) +
    Number(notifications?.quotations_action || 0) +
    Number(notifications?.quotations_rejected || 0) +
    Number(notifications?.operator_tasks_urgent || 0) +
    (isPortfolio ? (Number(notifications?.fleet || 0) > 0 ? 1 : 0) + Number(webOwnerLeadsCount || 0) : 0);

  const hasCriticalNotifications =
    Number(notifications?.sales_invoices || 0) > 0 ||
    Number(notifications?.web_sales || 0) > 0 ||
    Number(notifications?.reconciliations_disputed || 0) > 0 ||
    Number(notifications?.operator_tasks_urgent || 0) > 0 ||
    Number(webOwnerLeadsCount || 0) > 0;

  return { totalUrgentNotifications, hasCriticalNotifications };
}

export interface BuildDashboardNavParams {
  lang: string;
  t: any;
  branding: any;
  notifications: any;
  isCorporateWebsite: boolean;
  isDeveloperProject: boolean;
  isPortfolio: boolean;
  isRealEstate: boolean;
  isAutomotive: boolean;
  isCafeRestaurant: boolean;
  isHotelModuleActive: boolean;
  isShopLp: boolean;
  isBranchStore: boolean;
  activeStaffRole: DashboardStaffRole | string;
  webOwnerLeadsCount: number;
  totalUrgentNotifications: number;
  hasCriticalNotifications: boolean;
  user?: any;
  ignoreUserPermissions?: boolean;
}

export interface SectorNavCatalogCategory {
  key: string;
  title: string;
  items: { id: string; label: string; icon: any }[];
}

export function buildDashboardNavItems(params: BuildDashboardNavParams): any[] {
  const {
    lang,
    t,
    branding,
    notifications,
    isCorporateWebsite,
    isDeveloperProject,
    isPortfolio,
    isRealEstate,
    isAutomotive,
    isCafeRestaurant,
    isHotelModuleActive,
    isShopLp,
    isBranchStore,
    activeStaffRole,
    webOwnerLeadsCount,
    totalUrgentNotifications,
    hasCriticalNotifications,
    user,
    ignoreUserPermissions = false,
  } = params;

  const txt = (tr: string, en: string, el: string) => {
    if (lang === 'tr') return tr;
    if (lang === 'el') return el;
    return en;
  };

  const rawNavItems: any[] = isCorporateWebsite ? [
    {
      type: 'category',
      key: "website_cms",
      title: txt('Web Sitesi Yönetimi', 'Website Management', 'Διαχείριση Ιστοσελίδας'),
      items: [
        { id: "corporate-website", label: txt('Web Tasarım & İçerik Stüdyosu', 'Website Design & Content Studio', 'Στούντιο Σχεδιασμού Ιστοσελίδας'), icon: Globe },
        { id: "blog", label: txt('Blog & Duyurular', 'Blog & Announcements', 'Blog & Ανακοινώσεις'), icon: BookOpen },
        { id: "faq", label: txt('S.S.S. (Sıkça Sorulanlar)', 'FAQ Management', 'Συχνές Ερωτήσεις'), icon: HelpCircle },
        { id: "seo", label: txt('SEO & Sayfa Başlıkları', 'SEO & Page Titles', 'Σελίδες SEO'), icon: Globe },
      ],
    },
    {
      type: 'category',
      key: "finance_operations",
      title: txt('Finans & Kasa', 'Finance & Cash', 'Οικονομικά & Ταμείο'),
      items: [
        { id: "portfolio_finances", label: txt('Gelir & Gider / Kasa', 'Finances & Cash Flow', 'Έσοδα & Έξοδα / Ταμείο'), icon: Wallet },
        { id: "hr_personnel", label: txt('Personel & İK', 'HR & Personnel', 'Προσωπικό & HR'), icon: Users },
      ],
    },
    {
      type: 'category',
      key: "integrations",
      title: txt('Google, Meta & İstatistik', 'Google, Meta & Analytics', 'Google, Meta & Στατιστικά'),
      items: [
        { id: "meta", label: txt('Meta & Instagram Tanımları', 'Meta & Instagram Setup', 'Ρυθμίσεις Meta & Instagram'), icon: Facebook },
        { id: "analytics", label: txt('Ziyaretçi İstatistikleri', 'Visitor Analytics', 'Στατιστικά Επισκεπτών'), icon: BarChart3 },
      ],
    },
    { type: 'item', id: "settings", label: txt('Domain & Site Ayarları', 'Domain & Site Settings', 'Ρυθμίσεις Domain & Ιστοσελίδας'), icon: SettingsIcon },
  ] : isDeveloperProject ? [
    {
      type: 'category',
      key: "project_hub",
      title: txt('Portföy', 'Portfolio', 'Χαρτοφυλάκιο'),
      items: [
        { id: "dev_showcase", label: txt('Projeler', 'Projects', 'Έργα'), icon: Building2 },
        { id: "dev_inventory", label: txt('Üniteler & Fiyat', 'Units & Pricing', 'Μονάδες & Τιμές'), icon: Home },
        { id: "dev_compare", label: txt('Karşılaştır', 'Compare', 'Σύγκριση'), icon: ArrowLeftRight },
        { id: "dev_events", label: txt('Lansmanlar', 'Events', 'Εκδηλώσεις'), icon: Sparkles },
      ],
    },
    {
      type: 'category',
      key: "b2b_agency_network",
      title: txt('Emlakçı & Portal', 'Agency Network', 'Δίκτυο Μεσιτών'),
      items: [
        { id: "dev_vip_leads", label: txt('VIP Yatırımcı & Web CRM', 'VIP Investor & Web CRM', 'VIP Επενδυτές & Web CRM'), icon: UserCheck, badge: Number(notifications?.developer_vip_leads || 0) > 0 ? Number(notifications.developer_vip_leads) : undefined },
        { id: "dev_leads", label: txt('Acenteler & Sözleşme', 'Agencies & Contracts', 'Γραφεία & Συμβόλαια'), icon: FileCheck },
        { id: "dev_portal", label: txt('B2B Portalı', 'B2B Portal', 'Πύλη B2B'), icon: Globe },
      ],
    },
    {
      type: 'category',
      key: "corporate_ops",
      title: txt('Yönetim', 'Management', 'Διαχείριση'),
      items: [
        { id: "dev_agencies", label: txt('Ekip & Yetki', 'Team', 'Ομάδα'), icon: Users },
        { id: "hr_personnel", label: txt('Personel', 'HR', 'Προσωπικό'), icon: Users },
        { id: "portfolio_finances", label: txt('Finans & Kasa', 'Finance', 'Ταμείο'), icon: Wallet },
        { id: "fleet", label: txt('Filo & Ekipman', 'Fleet & Equipment', 'Στόλος & Εξοπλισμός'), icon: Car, badge: notifications.fleet },
        { id: "dev_web", label: txt('Web & Renk Stüdyosu', 'Web & Color Studio', 'Στούντιο Web'), icon: Globe },
        { id: "audit-logs", label: t.auditLogs, icon: History },
      ],
    },
    { type: 'item', id: "settings", label: txt('Ayarlar', 'Settings', 'Ρυθμίσεις'), icon: SettingsIcon },
  ] : isPortfolio ? [
    {
      type: 'category',
      key: "real_estate",
      title: txt('Portföy & İlan', 'Portfolios & Listings', 'Χαρτοφυλάκιο & Αγγελίες'),
      items: [
        ...(isRealEstate ? [
          { id: "real_estate", label: txt('Gayrimenkul Portföyü', 'Real Estate Portfolio', 'Χαρτοφυλάκιο Ακινήτων'), icon: Home },
          { id: "real_estate_valuation", label: txt('Değerleme Raporu', 'Valuation Reports', 'Εκθέσεις Εκτίμησης'), icon: FileCheck },
        ] : []),
        ...(isAutomotive ? [{ id: "fleet", label: txt('Oto Galeri / Araçlar', 'Automotive / Vehicles', 'Αντιπροσωπεία / Οχήματα'), icon: Car, badge: notifications.fleet }] : []),
      ],
    },
    {
      type: 'category',
      key: "finance_operations",
      title: txt('Finans & Operasyon', 'Finance & Operations', 'Οικονομικά & Λειτουργίες'),
      items: [
        ...(!isPortfolio ? [{ id: "purchase_invoices", label: t.purchase_invoices, icon: FileDown, badge: notifications.purchase_invoices }] : []),
        ...(!isPortfolio ? [{ id: "sales_invoices", label: t.sales_invoices, icon: FileText, badge: notifications.sales_invoices, badgeType: 'error' }] : []),
        ...(!isPortfolio ? [{ id: "e_waybills", label: txt('e-İrsaliyeler', 'e-Waybills', 'Ηλεκτρονικά Δελτία Αποστολής'), icon: Truck }] : []),
        {
          id: "companies",
          label: t.companies,
          icon: Store,
          badge: Number(notifications?.reconciliations_total || 0) > 0 ? Number(notifications?.reconciliations_total) : undefined,
          badgeType: Number(notifications?.reconciliations_disputed || 0) > 0 ? 'error' : 'normal',
        },
        { id: "portfolio_finances", label: txt('Gelir & Gider / Kasa', 'Finances & Cash Flow', 'Έσοδα & Έξοδα / Ταμείο'), icon: Wallet },
      ],
    },
    {
      type: 'category',
      key: "team",
      title: txt('Personel & Şube', 'Staff & Branches', 'Προσωπικό & Υποκαταστήματα'),
      items: [
        { id: "hr_personnel", label: txt('Personel & İK', 'HR & Personnel', 'Προσωπικό & HR'), icon: Users },
        { id: "team-crm", label: txt('Personel & Şube Yönetimi', 'Staff & Branch CRM', 'Διαχείριση Προσωπικού & Υποκαταστημάτων'), icon: Users },
        {
          id: "real_estate_crm",
          label: isAutomotive
            ? txt('Araç Sahibi & Müşteri CRM', 'Vehicle Owner & Buyer CRM', 'CRM Ιδιοκτητών & Αγοραστών Οχημάτων')
            : txt('Mülk Sahibi & Yatırımcı CRM', 'Property Owner & Investor CRM', 'CRM Ιδιοκτητών & Επενδυτών'),
          icon: Users,
          badge: webOwnerLeadsCount > 0 ? webOwnerLeadsCount : undefined,
          badgeType: 'error',
        },
        ...(isRealEstate ? [{ id: "authority_transfer", label: txt('Yetki Devri (Tapu)', 'Authority Transfer', 'Μεταβίβαση Εξουσιοδότησης'), icon: Briefcase }] : []),
      ],
    },
    {
      type: 'category',
      key: "integrations",
      title: txt('Kanallar & Entegrasyonlar', 'Channels & Integrations', 'Κανάλια & Ενσωματώσεις'),
      items: [
        { id: "meta", label: "Meta Entegrasyonu", icon: Facebook },
      ],
    },
    {
      type: 'category',
      key: "dashboard",
      title: txt('İstatistik & Rapor', 'Analytics & Logs', 'Στατιστικά & Αναφορές'),
      items: [
        { id: "analytics", label: t.analytics, icon: BarChart3 },
        { id: "radar_alerts", label: txt(isAutomotive ? 'Motorlu Taşıtlar & Haber Radarı' : 'İmar & Haber Radarı', 'Radar & Alerts', 'Ραντάρ & Ειδοποιήσεις'), icon: Radar },
        {
          id: "notifications",
          label: txt('Bildirimler', 'Notifications', 'Ειδοποιήσεις'),
          icon: Bell,
          badge: totalUrgentNotifications > 0 ? totalUrgentNotifications : undefined,
          badgeType: hasCriticalNotifications ? 'error' : 'normal',
        },
        { id: "blog", label: txt('Blog', 'Blog', 'Blog'), icon: BookOpen },
        { id: "seo", label: txt('SEO Sayfaları', 'SEO Pages', 'Σελίδες SEO'), icon: Globe },
        { id: "website-generator", label: txt('Web Sitesi & Footer Yönetimi', 'Website & Footer Management', 'Διαχείριση Ιστοσελίδας & Footer'), icon: Globe },
        { id: "audit-logs", label: t.auditLogs, icon: History },
      ],
    },
    { type: 'item', id: "settings", label: t.settings, icon: SettingsIcon },
  ] : [
    {
      type: 'category',
      key: "operations",
      title: txt('Operasyonlar', 'Operations', 'Λειτουργίες'),
      items: [
        { id: "products", label: t.products, icon: Package },
        { id: "categories", label: txt('Kategoriler', 'Categories', 'Κατηγορίες'), icon: FolderTree },
        ...(isHotelModuleActive ? [{
          id: "hotel-rooms",
          label: txt('Otel & Oda Yönetimi', 'Hotel & Room Management', 'Διαχείριση Δωματίων'),
          icon: Building2,
          badge: Number(notifications?.hotel_reservations || 0),
          badgeType: 'warning',
        }] : []),
        { id: "purchase_invoices", label: t.purchase_invoices, icon: FileDown, badge: notifications.purchase_invoices },
        ...(!isCafeRestaurant ? [{ id: "service", label: t.service, icon: Wrench, badge: notifications.service }] : []),
        ...(!isCafeRestaurant ? [{ id: "fleet", label: txt('Filo Yönetimi', 'Fleet Management', 'Διαχείριση Στόλου'), icon: Car, badge: notifications.fleet }] : []),
        { id: "procurements", label: t.procurements, icon: Truck },
        { id: "stock_transfer", label: t.stock_transfer, icon: ArrowLeftRight, badge: notifications.transfers },
        ...(isShopLp && !isCafeRestaurant && !isPortfolio ? [{ id: "warehouse", label: txt('Depo & Raf Yönetimi', 'Warehouse & Bins', 'Αποθήκη & Ράφια'), icon: Warehouse }] : []),
        ...(isShopLp && !isCafeRestaurant && !isPortfolio && Boolean(branding?.pharmacy_pool_enabled || branding?.pharmacy_license_enabled) ? [{ id: "pharmacy_pool", label: txt('Eczacılar Deposu', 'Pharmacy Directory', 'Κατάλογος Φαρμακείων'), icon: Cross }] : []),
      ],
    },
    {
      type: 'category',
      key: "sales",
      title: txt('Finans', 'Finance', 'Οικονομικά'),
      items: [
        ...(!isCafeRestaurant ? [{
          id: "quotations",
          label: t.quotations,
          icon: FileCheck,
          badge: Number(notifications?.quotations_action || 0) > 0 ? Number(notifications?.quotations_action) : undefined,
          badgeType: Number(notifications?.quotations_rejected || 0) > 0 ? 'warning' : 'normal',
        }] : []),
        { id: "sales_invoices", label: t.sales_invoices, icon: FileText, badge: notifications.sales_invoices, badgeType: 'error' },
        ...(!isCafeRestaurant ? [{ id: "e_waybills", label: txt('e-İrsaliyeler', 'e-Waybills', 'Ηλεκτρονικά Δελτία Αποστολής'), icon: Truck }] : []),
        {
          id: "companies",
          label: t.companies,
          icon: Store,
          badge: Number(notifications?.reconciliations_total || 0) > 0 ? Number(notifications?.reconciliations_total) : undefined,
          badgeType: Number(notifications?.reconciliations_disputed || 0) > 0 ? 'error' : 'normal',
        },
        { id: "portfolio_finances", label: txt('Gelir & Gider / Kasa', 'Finances & Cash Flow', 'Έσοδα & Έξοδα / Ταμείο'), icon: Wallet },
        { id: "hr_personnel", label: txt('Personel & İK', 'HR & Personnel', 'Προσωπικό & HR'), icon: Users },
        ...(!(branding?.branch_type === 'WAREHOUSE' && branding?.has_pos === false) ? [{ id: "pos", label: t.pos, icon: CreditCard, badge: notifications.sales }] : []),
        ...(!(branding?.branch_type === 'WAREHOUSE' && branding?.has_pos === false) ? [{ id: "fast-pos", label: t.fastPos, icon: Scan }] : []),
      ],
    },
    {
      type: 'category',
      key: "integrations",
      title: txt('Kanallar & Entegrasyonlar', 'Channels & Integrations', 'Κανάλια & Ενσωματώσεις'),
      items: [
        { id: "meta", label: "Meta Entegrasyonu", icon: Facebook },
        ...(!isCafeRestaurant ? [{ id: "google-merchant", label: "Google Merchant", icon: ShoppingBag }] : []),
      ],
    },
    {
      type: 'category',
      key: "dashboard",
      title: txt('İstatistik & Blog', 'Analytics & Blog', 'Στατιστικά & Blog'),
      items: [
        { id: "analytics", label: t.analytics, icon: BarChart3 },
        {
          id: "notifications",
          label: txt('Bildirimler', 'Notifications', 'Ειδοποιήσεις'),
          icon: Bell,
          badge: totalUrgentNotifications > 0 ? totalUrgentNotifications : undefined,
          badgeType: hasCriticalNotifications ? 'error' : 'normal',
        },
        { id: "blog", label: txt('Blog', 'Blog', 'Blog'), icon: BookOpen },
        ...(!isCafeRestaurant ? [{ id: "faq", label: txt('S.S.S', 'FAQ', 'Συχνές Ερωτήσεις'), icon: HelpCircle }] : []),
        { id: "audit-logs", label: t.auditLogs, icon: History },
      ],
    },
    { type: 'item', id: "settings", label: t.settings, icon: SettingsIcon },
  ];

  const branchFilteredItems = isBranchStore
    ? rawNavItems
        .map(category => {
          if (category.type === 'category') {
            return {
              ...category,
              items: category.items.filter((item: any) =>
                !['corporate-website', 'website-generator', 'blog', 'faq', 'seo', 'meta', 'google-merchant', 'team-crm'].includes(item.id)
              ),
            };
          }
          return category;
        })
        .filter(category => category.type === 'item' || (category.type === 'category' && category.items.length > 0))
    : rawNavItems;

  const applyUserPermissionFilter = (items: any[]): any[] => {
    if (ignoreUserPermissions || !user) return items;
    return items
      .map((entry: any) => {
        if (entry.type === 'category') {
          const allowedChildren = (entry.items || []).filter((child: any) =>
            canViewModule(user, child.id)
          );
          if (allowedChildren.length === 0) return null;
          return { ...entry, items: allowedChildren };
        }
        return canViewModule(user, entry.id) ? entry : null;
      })
      .filter(Boolean);
  };

  if (!ignoreUserPermissions && activeStaffRole === 'warehouse_staff' && isShopLp && !isCafeRestaurant && !isPortfolio) {
    return applyUserPermissionFilter([
      { type: 'item', id: "warehouse", label: txt('Depo & Raf Yönetimi', 'Warehouse & Bins', 'Αποθήκη & Ράφια'), icon: Warehouse },
      { type: 'item', id: "stock_transfer", label: t.stock_transfer, icon: ArrowLeftRight },
    ]);
  }

  if (!isCafeRestaurant) return applyUserPermissionFilter(branchFilteredItems);

  // Cafe/Restaurant menu: Only show required items
  const restaurantItems = branchFilteredItems
    .map(category => {
      if (category.type === 'category') {
        return {
          ...category,
          items: category.items.filter((item: any) =>
            !['service', 'fleet', 'quotations', 'e_waybills', 'google-merchant'].includes(item.id)
          ),
        };
      }
      return category;
    })
    .filter(category => category.type === 'item' || (category.type === 'category' && category.items.length > 0));

  if (!ignoreUserPermissions && activeStaffRole === 'waiter') {
    return applyUserPermissionFilter([
      { type: 'item', id: "fast-pos", label: txt('Hızlı POS / Masalar', 'Fast POS / Tables', 'Γρήγορο POS / Τραπέζια'), icon: Scan },
    ]);
  }

  if (!ignoreUserPermissions && activeStaffRole === 'cashier') {
    return applyUserPermissionFilter([
      { type: 'item', id: "fast-pos", label: txt('Hızlı POS / Masalar', 'Fast POS / Tables', 'Γρήγορο POS / Τραπέζια'), icon: Scan },
      { type: 'item', id: "products", label: txt('Ürün & Fiyat Listesi', 'Products & Price List', 'Προϊόντα & Τιμοκατάλογος'), icon: Package },
      { id: "purchase_invoices", type: 'item', label: t.purchase_invoices, icon: FileDown },
      { id: "procurements", type: 'item', label: t.procurements, icon: Truck },
      { id: "stock_transfer", type: 'item', label: t.stock_transfer, icon: ArrowLeftRight },
      { id: "sales_invoices", type: 'item', label: txt('Satış Faturaları', 'Sales Invoices', 'Τιμολόγια Πώλησης'), icon: FileText },
      { id: "companies", type: 'item', label: t.companies, icon: Store },
      { id: "portfolio_finances", type: 'item', label: txt('Gelir & Gider / Kasa', 'Finances & Cash Flow', 'Έσοδα & Έξοδα / Ταμείο'), icon: Wallet },
      { id: "pos", type: 'item', label: t.pos, icon: CreditCard },
    ]);
  }

  return applyUserPermissionFilter(restaurantItems);
}

export function buildSectorNavCatalog(
  params: Omit<BuildDashboardNavParams, 'user' | 'ignoreUserPermissions' | 'activeStaffRole'>
): SectorNavCatalogCategory[] {
  const fullNav = buildDashboardNavItems({
    ...params,
    activeStaffRole: 'manager',
    ignoreUserPermissions: true,
  });

  const categories: SectorNavCatalogCategory[] = [];
  const standaloneItems: { id: string; label: string; icon: any }[] = [];

  for (const entry of fullNav) {
    if (entry.type === 'category' && Array.isArray(entry.items) && entry.items.length > 0) {
      categories.push({
        key: entry.key,
        title: entry.title,
        items: entry.items.map((it: any) => ({
          id: it.id,
          label: it.label,
          icon: it.icon,
        })),
      });
    } else if (entry.type === 'item' && entry.id) {
      standaloneItems.push({
        id: entry.id,
        label: entry.label,
        icon: entry.icon,
      });
    }
  }

  if (standaloneItems.length > 0) {
    categories.push({
      key: 'system_settings',
      title: params.lang === 'tr' ? 'Ayarlar & Sistem' : 'Settings & System',
      items: standaloneItems,
    });
  }

  return categories;
}

export function computePermittedTabIds(navItems: any[], user?: any): Set<string> {
  const ids = new Set<string>();
  navItems.forEach((item: any) => {
    if (item.type === 'category') {
      item.items?.forEach((child: any) => {
        if (child?.id) ids.add(child.id);
      });
    } else if (item.id) {
      ids.add(item.id);
    }
  });
  if (!user || canViewModule(user, 'settings')) {
    ids.add('settings');
    ids.add('settings_yedekleme');
  }
  return ids;
}

export function resolveFallbackTab(params: {
  permittedTabIds: Set<string>;
  isCorporateWebsite: boolean;
  isDeveloperProject: boolean;
  isPortfolio: boolean;
  isAutomotive: boolean;
  isRealEstate: boolean;
  isCafeRestaurant: boolean;
}): string | null {
  const {
    permittedTabIds,
    isCorporateWebsite,
    isDeveloperProject,
    isPortfolio,
    isAutomotive,
    isRealEstate,
    isCafeRestaurant,
  } = params;

  if (isCorporateWebsite && permittedTabIds.has('corporate-website')) {
    return 'corporate-website';
  }
  if (isDeveloperProject && permittedTabIds.has('dev_showcase')) {
    return 'dev_showcase';
  }
  if (isPortfolio) {
    if (isAutomotive && !isRealEstate && permittedTabIds.has('fleet')) {
      return 'fleet';
    }
    if (permittedTabIds.has('real_estate')) {
      return 'real_estate';
    }
  }
  if (isCafeRestaurant && permittedTabIds.has('fast-pos')) {
    return 'fast-pos';
  }
  return Array.from(permittedTabIds)[0] || null;
}
