import React, { useMemo, useState } from 'react';
import {
  Users, UserPlus, ShieldCheck, CheckCircle2,
  XCircle, Edit3, Trash2, Eye, EyeOff, Sparkles, AlertCircle, RefreshCw,
  FileText, ShoppingBag, CreditCard, BarChart2, Settings, UserCheck, Phone, Mail,
  Check, Lock, Layers
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../services/api';
import type { SectorNavCatalogCategory } from '../pages/StoreDashboard/dashboard/buildDashboardNav';
import {
  ModuleAccessLevel,
  canManageTeamUsers,
  getModuleAccess,
  parseStoredPermissions,
  serializeModulePermissionsV2,
  summarizeUserModuleAccess,
} from '../utils/modulePermissions';

export interface StoreUser {
  id: number;
  username?: string;
  email: string;
  role: string;
  full_name?: string;
  name?: string;
  phone?: string;
  is_active?: boolean;
  permissions?: any;
  created_at?: string;
}

interface TeamAccessManagementProps {
  users: StoreUser[];
  currentUser?: any;
  storeId?: number;
  branding?: any;
  sectorCatalog?: SectorNavCatalogCategory[];
  maxUsers?: number;
  lang?: string;
  onRefreshUsers?: () => void;
}

const FALLBACK_CATALOG: SectorNavCatalogCategory[] = [
  {
    key: 'general',
    title: 'Genel Modüller',
    items: [
      { id: 'products', label: 'Ürün / İlan Yönetimi', icon: ShoppingBag },
      { id: 'purchase_invoices', label: 'Alış Faturaları', icon: FileText },
      { id: 'sales_invoices', label: 'Satış Faturaları', icon: FileText },
      { id: 'companies', label: 'Cari Hesaplar', icon: Users },
      { id: 'portfolio_finances', label: 'Gelir & Gider / Kasa', icon: CreditCard },
      { id: 'analytics', label: 'İstatistik & Raporlar', icon: BarChart2 },
      { id: 'settings', label: 'Mağaza & Web Ayarları', icon: Settings },
    ],
  },
];

export const TeamAccessManagement: React.FC<TeamAccessManagementProps> = ({
  users = [],
  currentUser,
  storeId,
  sectorCatalog,
  maxUsers = 15,
  lang = 'tr',
  onRefreshUsers,
}) => {
  const isTr = lang === 'tr';
  const catalog = useMemo<SectorNavCatalogCategory[]>(() => {
    if (Array.isArray(sectorCatalog) && sectorCatalog.length > 0) {
      return sectorCatalog;
    }
    return FALLBACK_CATALOG;
  }, [sectorCatalog]);

  const allModuleIds = useMemo(
    () => catalog.flatMap((cat) => cat.items.map((it) => it.id)),
    [catalog]
  );

  const canManageUsers = useMemo(() => canManageTeamUsers(currentUser), [currentUser]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<StoreUser | null>(null);

  // Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [isFullAdmin, setIsFullAdmin] = useState(false);
  const [moduleAccess, setModuleAccess] = useState<Record<string, ModuleAccessLevel>>({});

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleGeneratePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$';
    let pass = '';
    for (let i = 0; i < 10; i++) {
      pass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setPassword(pass);
    setShowPassword(true);
  };

  const buildMapWithLevel = (level: ModuleAccessLevel): Record<string, ModuleAccessLevel> => {
    const next: Record<string, ModuleAccessLevel> = {};
    if (level === 'none') return next;
    allModuleIds.forEach((id) => {
      next[id] = level;
    });
    return next;
  };

  const handleOpenAddModal = () => {
    setEditingUser(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setUsername('');
    setPassword('');
    setShowPassword(false);
    setIsActive(true);
    setIsFullAdmin(false);
    setModuleAccess({});
    setErrorMsg('');
    setSuccessMsg('');
    setModalOpen(true);
  };

  const handleOpenEditModal = (u: StoreUser) => {
    setEditingUser(u);
    setFullName(u.full_name || u.name || '');
    setEmail(u.email || '');
    setPhone(u.phone || '');
    setUsername(u.username || '');
    setPassword('');
    setShowPassword(false);
    setIsActive(u.is_active !== undefined ? u.is_active : true);

    const parsed = parseStoredPermissions(u.permissions, u.role);
    if (parsed.isFullAdmin) {
      setIsFullAdmin(true);
      setModuleAccess(buildMapWithLevel('both'));
    } else {
      setIsFullAdmin(false);
      const mapped: Record<string, ModuleAccessLevel> = {};
      allModuleIds.forEach((id) => {
        const lvl = getModuleAccess(u, id);
        if (lvl !== 'none') {
          mapped[id] = lvl;
        }
      });
      setModuleAccess(mapped);
    }

    setErrorMsg('');
    setSuccessMsg('');
    setModalOpen(true);
  };

  const handleSelectAdminMode = (fullAdmin: boolean) => {
    setIsFullAdmin(fullAdmin);
    if (fullAdmin) {
      setModuleAccess(buildMapWithLevel('both'));
    }
  };

  const updateModuleAccessWithAction = (
    moduleId: string,
    clicked: 'view' | 'manage' | 'both'
  ) => {
    let baseMap = moduleAccess;
    if (isFullAdmin) {
      setIsFullAdmin(false);
      baseMap = buildMapWithLevel('both');
    }

    const current: ModuleAccessLevel = baseMap[moduleId] || 'none';
    let nextLevel: ModuleAccessLevel = current;

    if (clicked === 'view') {
      if (current === 'none') nextLevel = 'view';
      else if (current === 'view') nextLevel = 'none';
      else if (current === 'manage') nextLevel = 'both';
      else if (current === 'both') nextLevel = 'manage';
    } else if (clicked === 'manage') {
      if (current === 'none') nextLevel = 'manage';
      else if (current === 'manage') nextLevel = 'none';
      else if (current === 'view') nextLevel = 'both';
      else if (current === 'both') nextLevel = 'view';
    } else if (clicked === 'both') {
      nextLevel = current === 'both' ? 'none' : 'both';
    }

    const updated = { ...baseMap };
    if (nextLevel === 'none') {
      delete updated[moduleId];
    } else {
      updated[moduleId] = nextLevel;
    }
    setModuleAccess(updated);
  };

  const handleSetAllModules = (level: ModuleAccessLevel) => {
    setIsFullAdmin(false);
    setModuleAccess(buildMapWithLevel(level));
  };

  const handleSetCategoryModules = (cat: SectorNavCatalogCategory, level: ModuleAccessLevel) => {
    let baseMap = moduleAccess;
    if (isFullAdmin) {
      setIsFullAdmin(false);
      baseMap = buildMapWithLevel('both');
    }
    const updated = { ...baseMap };
    cat.items.forEach((it) => {
      if (level === 'none') delete updated[it.id];
      else updated[it.id] = level;
    });
    setModuleAccess(updated);
  };

  const handleToggleActive = async (u: StoreUser) => {
    try {
      const newStatus = !(u.is_active !== undefined ? u.is_active : true);
      await api.toggleUserStatus(u.id, newStatus, storeId);
      toast.success(newStatus ? 'Kullanıcı hesabı aktif edildi.' : 'Kullanıcı hesabı pasife alındı.');
      if (onRefreshUsers) onRefreshUsers();
    } catch (err: any) {
      toast.error('Durum güncellenemedi: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleDeleteUser = async (u: StoreUser) => {
    if (!window.confirm(`${u.full_name || u.email} kullanıcısını mağazadan silmek istediğinize emin misiniz?`)) {
      return;
    }
    try {
      await api.deleteUser(u.id, storeId);
      toast.success('Kullanıcı silindi.');
      if (onRefreshUsers) onRefreshUsers();
    } catch (err: any) {
      toast.error('Kullanıcı silinemedi: ' + (err.response?.data?.error || err.message));
    }
  };

  const modalPermissionSummary = useMemo(() => {
    if (isFullAdmin) {
      return {
        isFullAdmin: true,
        viewCount: 0,
        manageCount: 0,
        bothCount: allModuleIds.length,
        totalAllowed: allModuleIds.length,
      };
    }
    let viewCount = 0;
    let manageCount = 0;
    let bothCount = 0;
    allModuleIds.forEach((id) => {
      const lvl = moduleAccess[id] || 'none';
      if (lvl === 'view') viewCount++;
      else if (lvl === 'manage') manageCount++;
      else if (lvl === 'both') bothCount++;
    });
    return {
      isFullAdmin: false,
      viewCount,
      manageCount,
      bothCount,
      totalAllowed: viewCount + manageCount + bothCount,
    };
  }, [isFullAdmin, moduleAccess, allModuleIds]);

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setErrorMsg('Lütfen geçerli bir e-posta adresi giriniz.');
      return;
    }
    if (!editingUser && (!password || password.trim().length < 6)) {
      setErrorMsg('Yeni kullanıcı için en az 6 karakterli giriş şifresi belirlemeniz gerekmektedir.');
      return;
    }
    if (!isFullAdmin && modalPermissionSummary.totalAllowed === 0) {
      setErrorMsg('Lütfen kullanıcıya en az bir modül yetkisi (İnceleyebilir, Yönetebilir veya Her 2si de) seçiniz veya Tam Yetkili Yönetici yapınız.');
      return;
    }

    setSaving(true);
    setErrorMsg('');

    const permissionsPayload = serializeModulePermissionsV2(isFullAdmin, isFullAdmin ? {} : moduleAccess);

    let derivedRole = 'custom';
    if (editingUser?.role === 'superadmin') {
      derivedRole = 'superadmin';
    } else if (isFullAdmin) {
      derivedRole = 'storeadmin';
    } else if (modalPermissionSummary.viewCount > 0 && modalPermissionSummary.manageCount === 0 && modalPermissionSummary.bothCount === 0) {
      derivedRole = 'viewer';
    }

    const payload = {
      full_name: fullName.trim() || email.split('@')[0],
      email: email.trim(),
      phone: phone.trim(),
      username: username.trim() || email.split('@')[0],
      password: password.trim() || undefined,
      role: derivedRole,
      is_active: isActive,
      permissions: permissionsPayload,
      storeId,
    };

    try {
      if (editingUser) {
        await api.updateUser(editingUser.id, payload, storeId);
        setSuccessMsg('Kullanıcı bilgileri ve sol menü yetkileri başarıyla güncellendi!');
        if (currentUser && Number(currentUser.id) === Number(editingUser.id)) {
          try {
            const meRes = await api.getMe();
            if (meRes?.user) {
              localStorage.setItem('user', JSON.stringify(meRes.user));
              window.dispatchEvent(new Event('lookprice-auth-changed'));
            }
          } catch {}
        }
      } else {
        await api.addUser(payload, storeId);
        setSuccessMsg('Yeni kullanıcı hesabı oluşturuldu ve modül yetkileri atandı!');
      }

      setTimeout(() => {
        setModalOpen(false);
        if (onRefreshUsers) onRefreshUsers();
      }, 650);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error || err.message || 'Kullanıcı kaydedilemedi.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3 sm:p-4 space-y-3 text-slate-900 dark:text-slate-100 shadow-2xs">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-900/50 rounded-lg flex items-center justify-center text-indigo-600 shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-xs sm:text-sm font-black tracking-tight text-slate-900 dark:text-white uppercase">
              {isTr ? 'KULLANICI VE SOL MENÜ YETKİ YÖNETİMİ' : 'USER & MODULE ACCESS MANAGEMENT'}
            </h2>
            <p className="text-[11px] text-slate-500 font-medium">
              {isTr
                ? 'Her kullanıcı için sol menü modüllerini İnceleyebilir, Yönetebilir veya Her 2si de şeklinde kolayca seçin.'
                : 'Assign View, Manage, or Both permissions per module for each team member.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <div className="px-2.5 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-[10px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-slate-500" />
            <span>
              Kota: <strong className="text-slate-900 dark:text-white font-black">{users.length}</strong> / {maxUsers}
            </span>
          </div>
          {canManageUsers && (
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-extrabold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Yeni Kullanıcı Ekle</span>
            </button>
          )}
        </div>
      </div>

      {/* Users List */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-slate-500" /> Kayıtlı Mağaza Kullanıcıları ({users.length})
          </span>
        </div>

        {users.length === 0 ? (
          <div className="p-6 text-center bg-slate-50/80 border border-slate-200 rounded-xl space-y-2">
            <Users className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-xs text-slate-500 font-medium">Henüz kullanıcı bulunmuyor.</p>
            {canManageUsers && (
              <button
                type="button"
                onClick={handleOpenAddModal}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-extrabold transition-all cursor-pointer shadow-2xs"
              >
                + İlk Kullanıcıyı Ekle
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {users.map((u) => {
              const active = u.is_active !== undefined ? u.is_active : true;
              const isSelfOrSuper =
                Number(u.id) === Number(currentUser?.id) ||
                u.email === currentUser?.email ||
                u.role === 'superadmin';
              const summary = summarizeUserModuleAccess(u, allModuleIds);

              return (
                <div
                  key={u.id}
                  className={`p-3 rounded-xl border transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-3 ${
                    active
                      ? 'bg-slate-50/70 border-slate-200 hover:border-slate-300 hover:bg-white'
                      : 'bg-rose-50/40 border-rose-200/80 opacity-75'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 bg-indigo-50 border border-indigo-200/90 rounded-lg flex items-center justify-center text-indigo-700 font-extrabold text-xs uppercase shrink-0 shadow-2xs">
                      {(u.full_name || u.name || u.email || 'U')[0]}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-black text-slate-900 truncate">
                          {u.full_name || u.name || u.email.split('@')[0]}
                        </span>
                        {summary.isFullAdmin ? (
                          <span className="px-2 py-0.5 bg-slate-900 text-amber-300 border border-slate-800 text-[10px] font-extrabold rounded-md">
                            Tam Yetkili Yönetici (Tüm Modüller)
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold rounded-md">
                            Özel Modül Yetkisi ({summary.totalAllowed} Modül)
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 flex-wrap text-[10.5px] text-slate-500 font-medium">
                        <span className="flex items-center gap-1 truncate">
                          <Mail className="w-3 h-3 text-slate-400 shrink-0" /> {u.email}
                        </span>
                        {u.phone && (
                          <span className="flex items-center gap-1">
                            <Phone className="w-3 h-3 text-slate-400 shrink-0" /> {u.phone}
                          </span>
                        )}
                      </div>

                      {!summary.isFullAdmin && (
                        <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                          {summary.bothCount > 0 && (
                            <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded text-[9.5px] font-bold">
                              {summary.bothCount} Her 2si de
                            </span>
                          )}
                          {summary.manageOnlyCount > 0 && (
                            <span className="px-1.5 py-0.5 bg-amber-50 text-amber-800 border border-amber-200 rounded text-[9.5px] font-bold">
                              {summary.manageOnlyCount} Yönetebilir
                            </span>
                          )}
                          {summary.viewOnlyCount > 0 && (
                            <span className="px-1.5 py-0.5 bg-sky-50 text-sky-700 border border-sky-200 rounded text-[9.5px] font-bold">
                              {summary.viewOnlyCount} İnceleyebilir
                            </span>
                          )}
                          {summary.totalAllowed === 0 && (
                            <span className="px-1.5 py-0.5 bg-rose-50 text-rose-700 border border-rose-200 rounded text-[9.5px] font-bold">
                              Modül Yetkisi Tanımlanmamış
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {canManageUsers && (
                    <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(u)}
                        disabled={u.role === 'superadmin'}
                        className={`px-2 py-1 rounded-md text-[10px] font-black uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer disabled:opacity-50 ${
                          active
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                            : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                        }`}
                      >
                        {active ? (
                          <>
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> AÇIK
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3 h-3 text-rose-600" /> KAPALI
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(u)}
                        disabled={u.role === 'superadmin' && currentUser?.role !== 'superadmin'}
                        className="px-2.5 py-1 bg-white hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 hover:border-indigo-300 rounded-md text-[10.5px] font-bold transition-all flex items-center gap-1 cursor-pointer shadow-2xs disabled:opacity-50"
                      >
                        <Edit3 className="w-3 h-3" /> Yetki & Düzenle
                      </button>

                      {!isSelfOrSuper && (
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(u)}
                          className="p-1.5 bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-slate-200 rounded-md transition-all cursor-pointer"
                          title="Kullanıcıyı Sil"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Simple & Clear User Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-2 sm:p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-3xl max-h-[92vh] flex flex-col text-slate-900 shadow-2xl overflow-hidden">
            {/* Dark Contrast Header */}
            <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between shrink-0 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 bg-slate-800 border border-slate-700 rounded-lg flex items-center justify-center text-amber-300">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-black uppercase tracking-tight text-white">
                    {editingUser ? 'Kullanıcı Bilgileri & Sol Menü Yetkileri' : 'Yeni Kullanıcı Oluştur & Yetkilendir'}
                  </h3>
                  <p className="text-[10.5px] text-slate-300">
                    Her modül için İnceleyebilir, Yönetebilir veya Her 2si de kutucuklarını işaretleyin.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <XCircle className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="flex flex-col min-h-0 flex-1">
              <div className="overflow-y-auto p-4 space-y-4 flex-1">
                {errorMsg && (
                  <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-[11px] font-bold text-rose-700 flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0" /> {errorMsg}
                  </div>
                )}

                {successMsg && (
                  <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-[11px] font-bold text-emerald-700 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" /> {successMsg}
                  </div>
                )}

                {/* 1. Basic User Info */}
                <div className="p-3 bg-slate-50/80 border border-slate-200 rounded-xl space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] font-black uppercase tracking-wider text-slate-700">
                      1. Kullanıcı Giriş Bilgileri
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsActive(!isActive)}
                      className={`px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer ${
                        isActive
                          ? 'bg-emerald-600 text-white'
                          : 'bg-rose-100 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {isActive ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                      {isActive ? 'HESAP AKTİF' : 'HESAP PASİF'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    <div>
                      <label className="block text-[9.5px] font-black text-slate-500 uppercase tracking-wider mb-1">
                        Ad Soyad *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ahmet Yılmaz"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full bg-white border border-slate-200 focus:border-indigo-500 rounded-lg py-1.5 px-2.5 text-xs font-bold text-slate-900 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[9.5px] font-black text-slate-500 uppercase tracking-wider mb-1">
                        Telefon
                      </label>
                      <input
                        type="tel"
                        placeholder="+90 533 123 4567"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full bg-white border border-slate-200 focus:border-indigo-500 rounded-lg py-1.5 px-2.5 text-xs font-bold text-slate-900 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[9.5px] font-black text-slate-500 uppercase tracking-wider mb-1">
                        E-Posta *
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="ahmet@magaza.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-white border border-slate-200 focus:border-indigo-500 rounded-lg py-1.5 px-2.5 text-xs font-bold text-slate-900 outline-none"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[9.5px] font-black text-slate-500 uppercase tracking-wider">
                          {editingUser ? 'Yeni Şifre' : 'Şifre *'}
                        </label>
                        <button
                          type="button"
                          onClick={handleGeneratePassword}
                          className="text-[9.5px] font-black text-amber-600 hover:text-amber-700 flex items-center gap-0.5 cursor-pointer"
                        >
                          <Sparkles className="w-2.5 h-2.5" /> Üret
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          placeholder={editingUser ? 'Değişmeyecekse boş' : 'En az 6 hane'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full bg-white border border-slate-200 focus:border-indigo-500 rounded-lg py-1.5 pl-2.5 pr-7 text-xs font-bold text-slate-900 outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-2 top-2 text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. Simple Two-Choice Access Mode */}
                <div className="space-y-2">
                  <span className="block text-[10.5px] font-black uppercase tracking-wider text-slate-700">
                    2. Genel Yetki Seçimi
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleSelectAdminMode(false)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                        !isFullAdmin
                          ? 'bg-indigo-50/90 border-indigo-500 ring-1 ring-indigo-500'
                          : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                          !isFullAdmin
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : 'bg-white border-slate-300 text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <div className="text-xs font-black text-slate-900">
                          Modül Bazlı Yetkilendirme (Aşağıdan Seç)
                        </div>
                        <p className="text-[10.5px] text-slate-600 mt-0.5">
                          Sadece işaretlediğiniz sol menü modüllerini görür ve seçilen yetkiye göre işlem yapar.
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectAdminMode(true)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                        isFullAdmin
                          ? 'bg-slate-900 text-white border-slate-900 ring-1 ring-slate-900'
                          : 'bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-900'
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                          isFullAdmin
                            ? 'bg-amber-400 border-amber-400 text-slate-950'
                            : 'bg-white border-slate-300 text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <div className={`text-xs font-black ${isFullAdmin ? 'text-white' : 'text-slate-900'}`}>
                          Tam Yetkili Yönetici (Admin)
                        </div>
                        <p className={`text-[10.5px] mt-0.5 ${isFullAdmin ? 'text-slate-300' : 'text-slate-600'}`}>
                          Tüm sol menü modüllerini hem inceler hem yönetir; yeni kullanıcı açıp silebilir.
                        </p>
                      </div>
                    </button>
                  </div>
                </div>

                {/* 3. Sector Left-Menu Permission Checkboxes Matrix */}
                <div className="space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="text-[10.5px] font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-indigo-600" />
                        3. Sol Menü Modül Yetkileri ({allModuleIds.length} Modül)
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleSetAllModules('view')}
                        className="px-2 py-1 bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 rounded-md text-[10px] font-bold cursor-pointer transition-colors"
                      >
                        Tümünü İncele
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetAllModules('manage')}
                        className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-md text-[10px] font-bold cursor-pointer transition-colors"
                      >
                        Tümünü Yönet
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetAllModules('both')}
                        className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-md text-[10px] font-bold cursor-pointer transition-colors"
                      >
                        Tümüne Her 2si de
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetAllModules('none')}
                        className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-md text-[10px] font-bold cursor-pointer transition-colors"
                      >
                        Temizle
                      </button>
                    </div>
                  </div>

                  <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-200">
                    {catalog.map((cat) => (
                      <div key={cat.key} className="bg-white">
                        {/* Category Header */}
                        <div className="bg-slate-100/90 px-3 py-1.5 flex items-center justify-between gap-2 border-b border-slate-200/80">
                          <span className="text-[10px] font-black uppercase tracking-wider text-slate-700">
                            {cat.title}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleSetCategoryModules(cat, 'both')}
                              className="text-[9.5px] font-bold text-indigo-700 hover:text-indigo-900 hover:underline cursor-pointer"
                            >
                              Gruba Tam Yetki Ver
                            </button>
                            <span className="text-slate-300">|</span>
                            <button
                              type="button"
                              onClick={() => handleSetCategoryModules(cat, 'none')}
                              className="text-[9.5px] font-bold text-slate-500 hover:text-rose-600 hover:underline cursor-pointer"
                            >
                              Grubu Kaldır
                            </button>
                          </div>
                        </div>

                        {/* Module Rows */}
                        <div className="divide-y divide-slate-100">
                          {cat.items.map((item) => {
                            const IconComp = item.icon || Layers;
                            const level: ModuleAccessLevel = isFullAdmin
                              ? 'both'
                              : moduleAccess[item.id] || 'none';
                            const canView = level === 'view' || level === 'both';
                            const canManage = level === 'manage' || level === 'both';
                            const isBoth = level === 'both';

                            return (
                              <div
                                key={item.id}
                                className={`px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors ${
                                  level !== 'none' ? 'bg-white' : 'bg-slate-50/40'
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <div
                                    className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${
                                      isBoth
                                        ? 'bg-emerald-100 text-emerald-700'
                                        : canManage
                                        ? 'bg-amber-100 text-amber-700'
                                        : canView
                                        ? 'bg-sky-100 text-sky-700'
                                        : 'bg-slate-100 text-slate-400'
                                    }`}
                                  >
                                    <IconComp className="w-3.5 h-3.5" />
                                  </div>
                                  <span
                                    className={`text-xs font-bold truncate ${
                                      level !== 'none' ? 'text-slate-900' : 'text-slate-500'
                                    }`}
                                  >
                                    {item.label}
                                  </span>
                                  {level === 'none' && (
                                    <span className="text-[9.5px] font-semibold text-slate-400 hidden md:inline">
                                      (Menüde Gizli)
                                    </span>
                                  )}
                                </div>

                                {/* Tri-State Checkboxes: İnceleyebilir / Yönetebilir / Her 2si de */}
                                <div className="grid grid-cols-3 gap-1.5 shrink-0 sm:w-[360px]">
                                  <button
                                    type="button"
                                    onClick={() => updateModuleAccessWithAction(item.id, 'view')}
                                    className={`px-2 py-1.5 rounded-lg border text-[10.5px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                                      canView
                                        ? 'bg-sky-50 border-sky-400 text-sky-900 shadow-2xs'
                                        : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'
                                    }`}
                                  >
                                    <span
                                      className={`w-3.5 h-3.5 rounded flex items-center justify-center border shrink-0 ${
                                        canView
                                          ? 'bg-sky-600 border-sky-600 text-white'
                                          : 'bg-white border-slate-300 text-transparent'
                                      }`}
                                    >
                                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                                    </span>
                                    <span className="truncate">İnceleyebilir</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => updateModuleAccessWithAction(item.id, 'manage')}
                                    className={`px-2 py-1.5 rounded-lg border text-[10.5px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                                      canManage
                                        ? 'bg-amber-50 border-amber-400 text-amber-900 shadow-2xs'
                                        : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'
                                    }`}
                                  >
                                    <span
                                      className={`w-3.5 h-3.5 rounded flex items-center justify-center border shrink-0 ${
                                        canManage
                                          ? 'bg-amber-600 border-amber-600 text-white'
                                          : 'bg-white border-slate-300 text-transparent'
                                      }`}
                                    >
                                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                                    </span>
                                    <span className="truncate">Yönetebilir</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => updateModuleAccessWithAction(item.id, 'both')}
                                    className={`px-2 py-1.5 rounded-lg border text-[10.5px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                                      isBoth
                                        ? 'bg-emerald-50 border-emerald-500 text-emerald-900 shadow-2xs'
                                        : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'
                                    }`}
                                  >
                                    <span
                                      className={`w-3.5 h-3.5 rounded flex items-center justify-center border shrink-0 ${
                                        isBoth
                                          ? 'bg-emerald-600 border-emerald-600 text-white'
                                          : 'bg-white border-slate-300 text-transparent'
                                      }`}
                                    >
                                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                                    </span>
                                    <span className="truncate">Her 2si de</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Sticky Modal Footer */}
              <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shrink-0">
                <div className="text-[11px] font-bold text-slate-600 flex items-center gap-1.5">
                  {modalPermissionSummary.isFullAdmin ? (
                    <>
                      <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Tam Yetkili Yönetici — Tüm sol menü modülleri açık (Her 2si de)</span>
                    </>
                  ) : modalPermissionSummary.totalAllowed === 0 ? (
                    <>
                      <Lock className="w-4 h-4 text-rose-500 shrink-0" />
                      <span className="text-rose-600">Henüz modül yetkisi seçilmedi</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />
                      <span>
                        Seçili: <strong className="text-slate-900">{modalPermissionSummary.totalAllowed} Modül</strong>
                        {' '}({modalPermissionSummary.bothCount} Her 2si de, {modalPermissionSummary.manageCount} Yönetebilir, {modalPermissionSummary.viewCount} İnceleyebilir)
                      </span>
                    </>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg text-[11px] font-extrabold uppercase transition-all cursor-pointer"
                  >
                    İptal
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-sm disabled:opacity-60"
                  >
                    {saving ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Kaydediliyor...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" /> {editingUser ? 'Değişiklikleri Kaydet' : 'Kullanıcıyı Oluştur'}
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeamAccessManagement;
