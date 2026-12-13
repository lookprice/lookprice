import React from "react";
import {
  AlertTriangle,
  Building2,
  Car,
  FileCheck,
  FileText,
  Loader2,
  LogOut,
  ShieldCheck,
  ShoppingBag,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { User } from "../../../types";
import { ChangePasswordModal } from "../../../components/ChangePasswordModal";

export interface StoreAccessErrorState {
  type: 'mismatch' | 'not_found' | 'error';
  message: string;
  activeStoreSlug?: string | null;
}

interface StoreAccessErrorCardProps {
  storeAccessError: StoreAccessErrorState;
  user: User;
  slug?: string;
  isTr: boolean;
  onNavigate: (path: string) => void;
  onLogout: () => void;
}

export function StoreAccessErrorCard({
  storeAccessError,
  user,
  slug,
  isTr,
  onNavigate,
  onLogout,
}: StoreAccessErrorCardProps) {
  return (
    <div className="max-w-xl mx-auto my-12 bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8 text-slate-900">
      <div className="flex items-start gap-4">
        <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div className="space-y-2 flex-1">
          <h2 className="text-lg font-bold text-slate-900">
            {storeAccessError.type === 'mismatch'
              ? (isTr ? 'Oturum ve Mağaza Adresi Uyuşmazlığı' : 'Store Session Mismatch')
              : storeAccessError.type === 'not_found'
              ? (isTr ? 'Mağaza Bulunamadı' : 'Store Not Found')
              : (isTr ? 'Mağaza Paneli Açılamadı' : 'Unable to Open Store Panel')}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {storeAccessError.message}
          </p>
          {storeAccessError.type === 'mismatch' && (
            <div className="mt-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
              <div>
                <span className="font-semibold text-slate-900">{isTr ? 'Aktif Oturum:' : 'Active Session:'}</span>{' '}
                <span>{user?.email}</span>
                {storeAccessError.activeStoreSlug ? ` (${storeAccessError.activeStoreSlug})` : ''}
              </div>
              {slug && (
                <div>
                  <span className="font-semibold text-slate-900">{isTr ? 'Açılmak İstenen Panel:' : 'Requested Store:'}</span>{' '}
                  <span className="font-mono">/dashboard/{slug}</span>
                </div>
              )}
            </div>
          )}
          <div className="pt-4 flex flex-wrap items-center gap-2.5">
            {storeAccessError.activeStoreSlug ? (
              <button
                type="button"
                onClick={() => onNavigate(`/dashboard/${storeAccessError.activeStoreSlug}`)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                {isTr ? 'Aktif Mağaza Paneline Git' : 'Go to Active Store Panel'}
              </button>
            ) : user?.role === 'superadmin' ? (
              <button
                type="button"
                onClick={() => onNavigate('/admin')}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                {isTr ? 'Süper Admin Paneline Dön' : 'Back to Super Admin'}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                const targetRedirect = `${window.location.pathname}${window.location.search}`;
                onLogout();
                onNavigate(`/login?redirect=${encodeURIComponent(targetRedirect)}`);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>
                {isTr ? 'Çıkış Yap ve Yetkili Hesapla Giriş Yap' : 'Sign Out & Sign In Again'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function StoreHydrationLoader({ isTr }: { isTr: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center h-72 gap-3 text-slate-600">
      <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
        {isTr ? 'Mağaza paneli ve yetkiler doğrulanıyor...' : 'Verifying store panel and permissions...'}
      </p>
    </div>
  );
}

interface DashboardAlertBannersProps {
  user: User;
  t: any;
  isTr: boolean;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isCorporateWebsite: boolean;
  isHotelModuleActive: boolean;
  isAutomotive: boolean;
  notifications: any;
  webOwnerLeadsCount: number;
  showPasswordBanner: boolean;
  setShowPasswordBanner: (show: boolean) => void;
  showPasswordModal: boolean;
  setShowPasswordModal: (show: boolean) => void;
  dismissedWebSales: boolean;
  setDismissedWebSales: (dismissed: boolean) => void;
  dismissedHotelReservations: boolean;
  setDismissedHotelReservations: (dismissed: boolean) => void;
  dismissedReconDispute: boolean;
  setDismissedReconDispute: (dismissed: boolean) => void;
  dismissedQuotationAlert: boolean;
  setDismissedQuotationAlert: (dismissed: boolean) => void;
  dismissedOwnerLeads: boolean;
  setDismissedOwnerLeads: (dismissed: boolean) => void;
  onOpenReconDisputes: () => void;
  onOpenQuotationResponses: (statusFilter: string) => void;
  onOpenOwnerLeads: () => void;
  permittedTabIds?: Set<string>;
}

export function DashboardAlertBanners({
  user,
  t,
  isTr,
  activeTab,
  setActiveTab,
  isCorporateWebsite,
  isHotelModuleActive,
  isAutomotive,
  notifications,
  webOwnerLeadsCount,
  showPasswordBanner,
  setShowPasswordBanner,
  showPasswordModal,
  setShowPasswordModal,
  dismissedWebSales,
  setDismissedWebSales,
  dismissedHotelReservations,
  setDismissedHotelReservations,
  dismissedReconDispute,
  setDismissedReconDispute,
  dismissedQuotationAlert,
  setDismissedQuotationAlert,
  dismissedOwnerLeads,
  setDismissedOwnerLeads,
  onOpenReconDisputes,
  onOpenQuotationResponses,
  onOpenOwnerLeads,
  permittedTabIds,
}: DashboardAlertBannersProps) {
  const canOpen = (tabId: string) => !permittedTabIds || permittedTabIds.has(tabId);
  return (
    <>
      {user?.password_needs_update && (
        <div className="mb-4">
          {!showPasswordBanner ? (
            <button
              onClick={() => setShowPasswordBanner(true)}
              className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors shadow-xs"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" /> {isTr ? 'Şifre Güvenlik Uyarısı' : 'Password Security Alert'}
            </button>
          ) : (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 sm:p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs relative">
              <button
                onClick={() => setShowPasswordBanner(false)}
                className="absolute top-2.5 right-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="flex items-start gap-3 pr-6">
                <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 flex items-center justify-center font-semibold shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900 dark:text-slate-100 text-xs uppercase tracking-wider">{isTr ? 'Güvenlik Uyarısı' : 'Security Alert'}</h4>
                  <p className="text-slate-600 dark:text-slate-400 font-normal text-xs mt-0.5 leading-relaxed max-w-lg">
                    {isTr
                      ? 'Hesabınızın güvenliği için lütfen şifrenizi güncelleyiniz. (En az 12 karakter, büyük/küçük harf, rakam ve sembol).'
                      : 'Please update your password for your account security. (Min 12 characters, uppercase/lowercase, numbers and symbols).'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowPasswordModal(true)}
                className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 text-xs font-semibold rounded-lg transition-colors shrink-0 cursor-pointer shadow-xs"
              >
                {isTr ? 'Şifremi Değiştir' : 'Change Password'}
              </button>
            </div>
          )}
        </div>
      )}

      <ChangePasswordModal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        onSuccess={() => {
          const updatedUser = { ...user, password_needs_update: false };
          localStorage.setItem("user", JSON.stringify(updatedUser));
          toast.success("Şifreniz başarıyla güncellendi.");
          window.location.reload();
        }}
        translations={t}
      />

      {!isCorporateWebsite && !dismissedWebSales && activeTab !== "pos" && canOpen("pos") && notifications?.web_sales > 0 && (
        <div className="mb-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 sm:p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs animate-fadeIn relative pr-8 sm:pr-3.5">
          <button
            type="button"
            onClick={() => setDismissedWebSales(true)}
            className="absolute top-2.5 right-2.5 sm:static sm:order-last p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg transition-colors cursor-pointer"
            title={isTr ? "Bildirimi Gizle" : "Dismiss"}
          >
            <X className="w-4 h-4" />
          </button>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
                  {isTr ? `YENİ WEB SİPARİŞİ (${notifications.web_sales} Bekleyen)` : `NEW WEB ORDER (${notifications.web_sales})`}
                </span>
                <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-medium text-[10px] rounded-md uppercase tracking-wider">
                  {isTr ? 'İşlem Bekliyor' : 'Action Required'}
                </span>
              </div>
              <div className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 font-normal mt-0.5 leading-relaxed">
                {isTr
                  ? 'E-Ticaret siteniz üzerinden yeni siparişleriniz var. Sipariş durumlarını "Satışlar" sekmesinden yönetebilirsiniz.'
                  : 'You have new orders from your website. Please check the Sales tab to process them.'}
              </div>
            </div>
          </div>
          <button
            onClick={() => {
              setActiveTab("pos");
              setDismissedWebSales(true);
            }}
            className="w-full sm:w-auto px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 font-medium text-xs rounded-lg shadow-xs transition-all shrink-0 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>{isTr ? 'Siparişleri İncele' : 'View Orders'}</span>
            <span>→</span>
          </button>
        </div>
      )}

      {!dismissedHotelReservations && activeTab !== "hotel-rooms" && canOpen("hotel-rooms") && isHotelModuleActive && Number(notifications?.hotel_reservations || 0) > 0 && (
        <div className="mb-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 sm:p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs animate-fadeIn relative pr-8 sm:pr-3.5">
          <button
            type="button"
            onClick={() => setDismissedHotelReservations(true)}
            className="absolute top-2.5 right-2.5 sm:static sm:order-last p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg transition-colors cursor-pointer"
            title={isTr ? "Bildirimi Gizle" : "Dismiss"}
          >
            <X className="w-4 h-4" />
          </button>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
                  {isTr ? `YENİ OTEL REZERVASYONU (${notifications.hotel_reservations} Bekleyen)` : `NEW HOTEL RESERVATION (${notifications.hotel_reservations})`}
                </span>
                <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-medium text-[10px] rounded-md uppercase tracking-wider">
                  {isTr ? 'Onay Bekliyor' : 'Action Required'}
                </span>
              </div>
              <div className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 font-normal mt-0.5 leading-relaxed">
                {isTr
                  ? 'Web siteniz üzerinden yeni oda rezervasyonu alındı. Misafir kayıt, check-in veya oda ataması yapmak için rezervasyonları inceleyebilirsiniz.'
                  : 'A new online hotel reservation was completed. Please check room assignments or check-in to confirm.'}
              </div>
            </div>
          </div>
          <button
            onClick={() => {
              setActiveTab("hotel-rooms");
              setDismissedHotelReservations(true);
            }}
            className="w-full sm:w-auto px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 font-medium text-xs rounded-lg shadow-xs transition-all shrink-0 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>{isTr ? 'Rezervasyonları Yönet' : 'Manage Reservations'}</span>
            <span>→</span>
          </button>
        </div>
      )}

      {!isCorporateWebsite && !dismissedReconDispute && activeTab !== "companies" && canOpen("companies") && Number(notifications?.reconciliations_disputed || 0) > 0 && (
        <div className="mb-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 sm:p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs animate-fadeIn relative pr-8 sm:pr-3.5">
          <button
            type="button"
            onClick={() => setDismissedReconDispute(true)}
            className="absolute top-2.5 right-2.5 sm:static sm:order-last p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg transition-colors cursor-pointer"
            title={isTr ? "Bildirimi Gizle" : "Dismiss"}
          >
            <X className="w-4 h-4" />
          </button>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
                  {isTr ? `CARİ MUTABAKAT UYUŞMAZLIĞI (${notifications.reconciliations_disputed} İtiraz)` : `RECONCILIATION DISPUTE (${notifications.reconciliations_disputed} Disputed)`}
                </span>
                <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-medium text-[10px] rounded-md uppercase tracking-wider">
                  {isTr ? 'İnceleme Gerekli' : 'Review Required'}
                </span>
              </div>
              <div className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 font-normal mt-0.5 leading-relaxed">
                {isTr
                  ? 'Müşteriniz resmi dijital mutabakat mektubunuza itiraz bildirdi. Uyuşmazlık gerekçesini ve bakiye farkını inceleyebilirsiniz.'
                  : 'A company has reported a dispute on their reconciliation statement. Please review the dispute note.'}
              </div>
            </div>
          </div>
          <button
            onClick={() => {
              onOpenReconDisputes();
              setDismissedReconDispute(true);
            }}
            className="w-full sm:w-auto px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 font-medium text-xs rounded-lg shadow-xs transition-all shrink-0 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>{isTr ? 'Uyuşmazlıkları Aç' : 'Open Disputes'}</span>
            <span>→</span>
          </button>
        </div>
      )}

      {!isCorporateWebsite && !dismissedQuotationAlert && activeTab !== "quotations" && canOpen("quotations") && Number(notifications?.quotations_action || 0) > 0 && (
        <div className="mb-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 sm:p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs animate-fadeIn relative pr-8 sm:pr-3.5">
          <button
            type="button"
            onClick={() => setDismissedQuotationAlert(true)}
            className="absolute top-2.5 right-2.5 sm:static sm:order-last p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg transition-colors cursor-pointer"
            title={isTr ? "Bildirimi Gizle" : "Dismiss"}
          >
            <X className="w-4 h-4" />
          </button>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
              <FileCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
                  {isTr
                    ? `YENİ TEKLİF YANITI (${notifications.quotations_approved || 0} Onay / ${notifications.quotations_rejected || 0} Ret)`
                    : `NEW QUOTE RESPONSES (${notifications.quotations_approved || 0} Approved / ${notifications.quotations_rejected || 0} Rejected)`}
                </span>
                <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-medium text-[10px] rounded-md uppercase tracking-wider">
                  {isTr ? 'Müşteri Yanıtladı' : 'Customer Replied'}
                </span>
              </div>
              <div className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 font-normal mt-0.5 leading-relaxed">
                {isTr
                  ? 'Gönderdiğiniz tekliflere online müşteri yanıtı geldi. Onaylanan siparişleri ve ret gerekçelerini inceleyebilirsiniz.'
                  : 'Customers have responded to your sent proposals online. Check approved orders and rejection feedback.'}
              </div>
            </div>
          </div>
          <button
            onClick={() => {
              onOpenQuotationResponses(Number(notifications?.quotations_approved || 0) > 0 ? 'approved' : 'cancelled');
              setDismissedQuotationAlert(true);
            }}
            className="w-full sm:w-auto px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 font-medium text-xs rounded-lg shadow-xs transition-all shrink-0 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>{isTr ? 'Teklifleri İncele' : 'View Quotes'}</span>
            <span>→</span>
          </button>
        </div>
      )}

      {!isCorporateWebsite && !dismissedOwnerLeads && activeTab !== "real_estate_crm" && canOpen("real_estate_crm") && webOwnerLeadsCount > 0 && (
        <div className="mb-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 sm:p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs animate-fadeIn relative pr-8 sm:pr-3.5">
          <button
            type="button"
            onClick={() => setDismissedOwnerLeads(true)}
            className="absolute top-2.5 right-2.5 sm:static sm:order-last p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg transition-colors cursor-pointer"
            title={isTr ? "Bildirimi Gizle" : "Dismiss"}
          >
            <X className="w-4 h-4" />
          </button>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
              {isAutomotive ? <Car className="w-4 h-4 text-slate-700 dark:text-slate-300" /> : <Building2 className="w-4 h-4 text-slate-700 dark:text-slate-300" />}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
                  {isAutomotive
                    ? (isTr ? `Yeni Araç Değerleme / Konsinye (${webOwnerLeadsCount} Talep)` : `New Vehicle Leads (${webOwnerLeadsCount})`)
                    : (isTr ? `Yeni Mülk Sahibi Başvurusu (${webOwnerLeadsCount} Talep)` : `New Property Leads (${webOwnerLeadsCount})`)}
                </span>
                <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-medium text-[10px] rounded-md uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-900 dark:bg-slate-100" />
                  {isTr ? 'Aksiyon Bekliyor' : 'Action Required'}
                </span>
              </div>
              <div className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 font-normal mt-0.5 leading-relaxed">
                {isAutomotive
                  ? (isTr
                      ? 'Web siteniz üzerinden yeni konsinye araç satışı, takas değerleme ve alıcı portföy talepleri alındı.'
                      : 'New vehicle trade-in valuation & consignment listing requests received from website forms.')
                  : (isTr
                      ? 'Web sitenizdeki "Mülk Sahibi Başvuru Formu" üzerinden yeni mülk değerleme ve portföye ekleme talepleri alındı.'
                      : 'New property valuation & portfolio listing requests received from website owner application forms.')}
              </div>
            </div>
          </div>
          <button
            onClick={() => {
              onOpenOwnerLeads();
              setDismissedOwnerLeads(true);
            }}
            className="w-full sm:w-auto px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 font-medium text-xs rounded-lg shadow-xs transition-all shrink-0 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>{isAutomotive ? (isTr ? 'Araç Sahibi CRM Taleplerini Aç' : 'View Vehicle Leads') : (isTr ? 'Mülk Sahibi CRM Taleplerini Aç' : 'View Owner Leads')}</span>
            <span>→</span>
          </button>
        </div>
      )}
    </>
  );
}
