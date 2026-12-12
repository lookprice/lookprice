import React from "react";
import { AnimatePresence, motion } from "motion/react";
import { Send, ShieldCheck, Smartphone, Trash2, UserPlus, X } from "lucide-react";
import { StaffWaiter, generateWaiterWhatsappInviteUrl } from "../../../utils/staffHelpers";
import { DashboardStaffRole } from "./buildDashboardNav";

interface StaffRoleTerminalModalProps {
  lang: string;
  branding: any;
  publicUrl: string;
  showRoleModal: boolean;
  onClose: () => void;
  activeStaffRole: DashboardStaffRole;
  modalRole: DashboardStaffRole;
  setModalRole: (role: DashboardStaffRole) => void;
  modalSelectedWaiterId: string;
  setModalSelectedWaiterId: (id: string) => void;
  pinValue: string;
  setPinValue: (val: string) => void;
  pinError: boolean;
  setPinError: (err: boolean) => void;
  isEditingPins: boolean;
  setIsEditingPins: (editing: boolean) => void;
  staffConfigTab: 'pins' | 'waiters';
  setStaffConfigTab: (tab: 'pins' | 'waiters') => void;
  editableWaiters: StaffWaiter[];
  setEditableWaiters: React.Dispatch<React.SetStateAction<StaffWaiter[]>>;
  waiterList: StaffWaiter[];
  managerPin: string;
  setManagerPin: (pin: string) => void;
  cashierPin: string;
  setCashierPin: (pin: string) => void;
  onVerifyRolePin: (pin: string) => void;
  onSaveStaffConfig: () => Promise<void> | void;
}

export function StaffRoleTerminalModal({
  lang,
  branding,
  publicUrl,
  showRoleModal,
  onClose,
  activeStaffRole,
  modalRole,
  setModalRole,
  modalSelectedWaiterId,
  setModalSelectedWaiterId,
  pinValue,
  setPinValue,
  pinError,
  setPinError,
  isEditingPins,
  setIsEditingPins,
  staffConfigTab,
  setStaffConfigTab,
  editableWaiters,
  setEditableWaiters,
  waiterList,
  managerPin,
  setManagerPin,
  cashierPin,
  setCashierPin,
  onVerifyRolePin,
  onSaveStaffConfig,
}: StaffRoleTerminalModalProps) {
  const txt = (tr: string, en: string, el: string) => {
    if (lang === 'tr') return tr;
    if (lang === 'el') return el;
    return en;
  };

  return (
    <AnimatePresence>
      {showRoleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md">
          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: 15 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.94, opacity: 0, y: 15 }}
            className="bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl max-w-[360px] w-full overflow-hidden text-slate-100 max-h-[94vh] flex flex-col"
          >
            {/* Futuristic Terminal Header */}
            <div className="px-4 py-3 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                <div>
                  <div className="text-xs font-black uppercase tracking-wider text-slate-100 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
                    {txt('Terminal Oturumu & PIN', 'Terminal Session & PIN', 'Συνεδρία Τερματικού & PIN')}
                  </div>
                  <p className="text-[9.5px] font-bold text-slate-400 uppercase tracking-widest">
                    {txt('Yetkilendirilmiş Giriş', 'Authorized Access', 'Εξουσιοδοτημένη Είσοδος')}
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-all"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-3.5 sm:p-4 overflow-y-auto flex-1 space-y-3">
              {!isEditingPins ? (
                <>
                  {/* Role Selection Segmented Control */}
                  <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-950/70 rounded-xl border border-slate-800">
                    {(['manager', 'cashier', 'waiter'] as const).map((r) => {
                      const isSel = modalRole === r;
                      const label =
                        r === 'manager'
                          ? txt('Yönetici', 'Manager', 'Διευθυντής')
                          : r === 'cashier'
                          ? txt('Kasiyer', 'Cashier', 'Ταμίας')
                          : txt('Garson', 'Waiter', 'Σερβιτόρος');
                      const icon = r === 'manager' ? '👑' : r === 'cashier' ? '💳' : '🍽️';
                      return (
                        <button
                          key={r}
                          onClick={() => {
                            setModalRole(r);
                            setPinValue('');
                            setPinError(false);
                          }}
                          className={`py-2 px-1.5 rounded-lg font-black text-[11px] flex flex-col items-center gap-0.5 transition-all ${
                            isSel
                              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30 ring-1 ring-indigo-400/50'
                              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                          }`}
                        >
                          <span className="text-sm">{icon}</span>
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Waiter Roster Quick Selector (when in waiter mode) */}
                  {modalRole === 'waiter' && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        <span>{txt('Personel Seçimi', 'Select Staff', 'Επιλογή Προσωπικού')}</span>
                        <span className="text-indigo-400 font-mono text-[9px]">
                          {waiterList.filter(w => w.active).length} {txt('Aktif', 'Active', 'Ενεργό')}
                        </span>
                      </div>
                      <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
                        {waiterList.filter(w => w.active).map((w) => {
                          const isWSelected = modalSelectedWaiterId === w.id;
                          return (
                            <button
                              key={w.id}
                              onClick={() => {
                                setModalSelectedWaiterId(w.id);
                                setPinValue('');
                                setPinError(false);
                              }}
                              className={`px-2.5 py-1.5 rounded-lg border text-left shrink-0 transition-all text-xs font-bold ${
                                isWSelected
                                  ? 'bg-indigo-500/20 border-indigo-400 text-indigo-300 ring-1 ring-indigo-500/40'
                                  : 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:border-slate-600'
                              }`}
                            >
                              <div className="text-[11px] font-extrabold text-slate-200">{w.name}</div>
                              <div className="text-[9px] text-slate-400 font-normal">{w.section || 'Saha'}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* PIN Display Segmented Indicators */}
                  <div className="py-1 flex flex-col items-center justify-center space-y-1.5">
                    <div className="flex gap-2.5 justify-center">
                      {Array.from({ length: 4 }).map((_, idx) => {
                        const hasChar = pinValue.length > idx;
                        return (
                          <motion.div
                            key={idx}
                            animate={pinError ? { x: [0, -8, 8, -8, 8, 0] } : {}}
                            transition={{ duration: 0.35 }}
                            className={`w-4 h-4 rounded-md border-2 transition-all flex items-center justify-center ${
                              hasChar
                                ? 'bg-indigo-500 border-indigo-400 shadow-[0_0_10px_rgba(99,102,241,0.6)] scale-105'
                                : 'border-slate-700 bg-slate-950/60'
                            }`}
                          >
                            {hasChar && <div className="w-1.5 h-1.5 rounded-full bg-white shadow-xs" />}
                          </motion.div>
                        );
                      })}
                    </div>
                    {pinError && (
                      <p className="text-[10px] font-black text-rose-400 uppercase tracking-widest animate-pulse">
                        ⚠️ {txt('Hatalı PIN Kodu!', 'Invalid PIN!', 'Λανθασμένο PIN!')}
                      </p>
                    )}
                  </div>

                  {/* Compact Tactile Keypad */}
                  <div className="grid grid-cols-3 gap-1.5 max-w-[260px] mx-auto">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                      <button
                        key={num}
                        onClick={() => {
                          if (pinValue.length < 4) {
                            setPinError(false);
                            const newVal = pinValue + num;
                            setPinValue(newVal);
                            if (newVal.length === 4) {
                              onVerifyRolePin(newVal);
                            }
                          }
                        }}
                        className="h-10 bg-slate-800 hover:bg-slate-700 active:scale-95 text-base font-black text-slate-100 rounded-xl border border-slate-700/80 transition-all flex items-center justify-center shadow-xs"
                      >
                        {num}
                      </button>
                    ))}
                    <button
                      onClick={() => {
                        setPinValue('');
                        setPinError(false);
                      }}
                      className="h-10 bg-rose-950/60 hover:bg-rose-900/80 border border-rose-800/60 text-rose-300 rounded-xl text-[10px] font-black uppercase tracking-wider active:scale-95 transition-all flex items-center justify-center"
                    >
                      {txt('SİL', 'CLR', 'ΔΙΑΓ')}
                    </button>
                    <button
                      onClick={() => {
                        if (pinValue.length < 4) {
                          setPinError(false);
                          const newVal = pinValue + '0';
                          setPinValue(newVal);
                          if (newVal.length === 4) {
                            onVerifyRolePin(newVal);
                          }
                        }
                      }}
                      className="h-10 bg-slate-800 hover:bg-slate-700 active:scale-95 text-base font-black text-slate-100 rounded-xl border border-slate-700/80 transition-all flex items-center justify-center shadow-xs"
                    >
                      0
                    </button>
                    <button
                      onClick={() => onVerifyRolePin(pinValue)}
                      className="h-10 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-[10px] font-black uppercase tracking-wider active:scale-95 transition-all flex items-center justify-center shadow-md shadow-emerald-700/30"
                    >
                      {txt('GİRİŞ', 'ENTER', 'ΕΙΣ')}
                    </button>
                  </div>

                  {/* Manager Staff & PIN Config Link */}
                  {activeStaffRole === 'manager' && (
                    <div className="pt-2 border-t border-slate-800 text-center">
                      <button
                        onClick={() => {
                          setIsEditingPins(true);
                          setEditableWaiters(JSON.parse(JSON.stringify(waiterList)));
                        }}
                        className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300 uppercase tracking-widest inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Smartphone className="w-3 h-3" />
                        {txt('Kadro & WhatsApp Davet Portalı', 'Staff & WhatsApp Invite Hub', 'Προσωπικό & Πρόσκληση WhatsApp')}
                      </button>
                    </div>
                  )}
                </>
              ) : (
                /* Staff & PIN Management Sub-View */
                <div className="space-y-3">
                  <div className="flex items-center justify-between pb-1.5 border-b border-slate-800">
                    <div className="flex gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-[10px] font-bold">
                      <button
                        onClick={() => setStaffConfigTab('waiters')}
                        className={`px-2.5 py-1 rounded-md transition-all ${
                          staffConfigTab === 'waiters'
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        🍽️ {txt('Garson Kadrosu', 'Waiters', 'Σερβιτόροι')}
                      </button>
                      <button
                        onClick={() => setStaffConfigTab('pins')}
                        className={`px-2.5 py-1 rounded-md transition-all ${
                          staffConfigTab === 'pins'
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        🔑 {txt('Yönetici/Kasa PIN', 'Admin/Cashier PIN', 'PIN Διαχείρισης')}
                      </button>
                    </div>
                    <button
                      onClick={() => setIsEditingPins(false)}
                      className="text-[10px] text-slate-400 hover:text-white font-bold"
                    >
                      ✕ {txt('Kapat', 'Close', 'Κλείσιμο')}
                    </button>
                  </div>

                  {staffConfigTab === 'waiters' ? (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          {txt('Sezonluk & Etkinlik Kadrosu', 'Seasonal & Event Staff', 'Εποχικό Προσωπικό')}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const newId = `w_${Date.now()}`;
                            setEditableWaiters(prev => [
                              ...prev,
                              { id: newId, name: `Garson ${prev.length + 1}`, pin: `${1000 + prev.length + 1}`, section: 'Genel Saha', phone: '', active: true },
                            ]);
                          }}
                          className="text-[10px] font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 bg-emerald-950/60 border border-emerald-800/60 px-2 py-0.5 rounded-md"
                        >
                          <UserPlus className="w-3 h-3" />
                          {txt('+ Yeni Garson', '+ Add Waiter', '+ Νέος')}
                        </button>
                      </div>

                      {editableWaiters.map((w, idx) => (
                        <div key={w.id} className="p-2.5 bg-slate-950/70 rounded-xl border border-slate-800 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <input
                              type="text"
                              placeholder={txt('Garson Adı', 'Waiter Name', 'Όνομα')}
                              value={w.name}
                              onChange={(e) => {
                                const val = e.target.value;
                                setEditableWaiters(prev => prev.map((item, i) => i === idx ? { ...item, name: val } : item));
                              }}
                              className="bg-slate-900 border border-slate-700/80 rounded-lg px-2 py-1 text-xs font-bold text-slate-100 flex-1 outline-none focus:border-indigo-400"
                            />
                            <input
                              type="text"
                              maxLength={4}
                              placeholder="PIN"
                              value={w.pin}
                              onChange={(e) => {
                                const val = e.target.value.replace(/\D/g, '');
                                setEditableWaiters(prev => prev.map((item, i) => i === idx ? { ...item, pin: val } : item));
                              }}
                              className="w-14 bg-slate-900 border border-slate-700/80 rounded-lg px-2 py-1 text-xs font-mono text-center font-bold text-amber-400 outline-none focus:border-indigo-400"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                setEditableWaiters(prev => prev.filter((_, i) => i !== idx));
                              }}
                              className="p-1 text-rose-400 hover:text-rose-300 hover:bg-rose-950/50 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              placeholder={txt('Bölüm (Örn: Havuz / Şezlong)', 'Section (e.g. Pool)', 'Τομέας')}
                              value={w.section || ''}
                              onChange={(e) => {
                                const val = e.target.value;
                                setEditableWaiters(prev => prev.map((item, i) => i === idx ? { ...item, section: val } : item));
                              }}
                              className="bg-slate-900 border border-slate-700/80 rounded-lg px-2 py-1 text-[10.5px] text-slate-300 outline-none focus:border-indigo-400"
                            />
                            <input
                              type="tel"
                              placeholder="WhatsApp (905...)"
                              value={w.phone || ''}
                              onChange={(e) => {
                                const val = e.target.value;
                                setEditableWaiters(prev => prev.map((item, i) => i === idx ? { ...item, phone: val } : item));
                              }}
                              className="bg-slate-900 border border-slate-700/80 rounded-lg px-2 py-1 text-[10.5px] font-mono text-slate-300 outline-none focus:border-indigo-400"
                            />
                          </div>

                          <div className="flex items-center justify-between pt-1 border-t border-slate-800/80 text-[10px]">
                            <label className="flex items-center gap-1.5 text-slate-400 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={w.active}
                                onChange={(e) => {
                                  const val = e.target.checked;
                                  setEditableWaiters(prev => prev.map((item, i) => i === idx ? { ...item, active: val } : item));
                                }}
                                className="w-3.5 h-3.5 rounded text-indigo-600 bg-slate-900 border-slate-700"
                              />
                              <span>{w.active ? txt('Aktif', 'Active', 'Ενεργό') : txt('Pasif', 'Inactive', 'Ανενεργό')}</span>
                            </label>

                            <button
                              type="button"
                              onClick={() => {
                                const inviteUrl = generateWaiterWhatsappInviteUrl(
                                  w,
                                  branding?.store_name || branding?.name || 'Seçkin Mağaza',
                                  publicUrl
                                );
                                window.open(inviteUrl, '_blank');
                              }}
                              className="text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-1 bg-emerald-950/80 border border-emerald-700/60 px-2 py-0.5 rounded"
                            >
                              <Send className="w-2.5 h-2.5" />
                              <span>{txt('WhatsApp ile Gönder', 'Send WhatsApp', 'Αποστολή WhatsApp')}</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    /* Fixed Manager & Cashier PINs */
                    <div className="space-y-2.5">
                      <div className="p-2.5 bg-slate-950/70 rounded-xl border border-slate-800 space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                          👑 {txt('Yönetici PIN Kodu', 'Manager PIN', 'PIN Διευθυντή')}
                        </label>
                        <input
                          type="password"
                          maxLength={4}
                          value={managerPin}
                          onChange={(e) => setManagerPin(e.target.value.replace(/\D/g, ''))}
                          className="w-full px-3 py-1.5 bg-slate-900 rounded-lg border border-slate-700 text-slate-100 font-mono text-center tracking-[0.4em] text-sm font-bold outline-none focus:border-indigo-400"
                        />
                      </div>

                      <div className="p-2.5 bg-slate-950/70 rounded-xl border border-slate-800 space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                          💳 {txt('Kasiyer PIN Kodu', 'Cashier PIN', 'PIN Ταμία')}
                        </label>
                        <input
                          type="password"
                          maxLength={4}
                          value={cashierPin}
                          onChange={(e) => setCashierPin(e.target.value.replace(/\D/g, ''))}
                          className="w-full px-3 py-1.5 bg-slate-900 rounded-lg border border-slate-700 text-slate-100 font-mono text-center tracking-[0.4em] text-sm font-bold outline-none focus:border-indigo-400"
                        />
                      </div>
                    </div>
                  )}

                  <div className="pt-2 flex gap-2 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => setIsEditingPins(false)}
                      className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all"
                    >
                      {txt('İptal', 'Cancel', 'Ακύρωση')}
                    </button>
                    <button
                      type="button"
                      onClick={onSaveStaffConfig}
                      className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-700/40"
                    >
                      {txt('Kaydet', 'Save', 'Αποθήκευση')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
