import React from "react";
import { X } from "lucide-react";
import { ASSET_CATEGORIES, LEAVE_LABELS } from "./hrUtils";

interface HrManualAttendanceModalProps {
  activeEmployees: any[];
  form: {
    employee_id: string;
    work_date: string;
    check_in_time: string;
    check_out_time: string;
    break_minutes: string;
    notes: string;
  };
  setForm: React.Dispatch<React.SetStateAction<HrManualAttendanceModalProps["form"]>>;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export const HrManualAttendanceModal: React.FC<HrManualAttendanceModalProps> = ({
  activeEmployees,
  form,
  setForm,
  onSubmit,
  onClose,
}) => (
  <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3">
    <form onSubmit={onSubmit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-md p-4 space-y-3 text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Manuel Puantaj Kaydı</h3>
        <button type="button" onClick={onClose} className="p-1 text-slate-500 cursor-pointer"><X className="w-4 h-4" /></button>
      </div>
      <div>
        <label className="text-[11px] text-slate-600 block mb-1">Personel *</label>
        <select required value={form.employee_id} onChange={(e) => setForm((p) => ({ ...p, employee_id: e.target.value }))} className="w-full h-9 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg">
          {activeEmployees.map((e) => <option key={e.id} value={e.id}>{e.full_name}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="text-[11px] text-slate-600 block mb-1">Tarih</label>
          <input type="date" required value={form.work_date} onChange={(e) => setForm((p) => ({ ...p, work_date: e.target.value }))} className="w-full h-9 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg tabular-nums" />
        </div>
        <div>
          <label className="text-[11px] text-slate-600 block mb-1">Giriş</label>
          <input type="time" required value={form.check_in_time} onChange={(e) => setForm((p) => ({ ...p, check_in_time: e.target.value }))} className="w-full h-9 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg tabular-nums" />
        </div>
        <div>
          <label className="text-[11px] text-slate-600 block mb-1">Çıkış</label>
          <input type="time" value={form.check_out_time} onChange={(e) => setForm((p) => ({ ...p, check_out_time: e.target.value }))} className="w-full h-9 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg tabular-nums" />
        </div>
      </div>
      <div>
        <label className="text-[11px] text-slate-600 block mb-1">Gerekçe / Not</label>
        <input type="text" value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} placeholder="Örn: Telefon şarjı bittiği için manuel işlendi" className="w-full h-9 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg" />
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onClose} className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer">İptal</button>
        <button type="submit" className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white font-medium cursor-pointer">Kaydet</button>
      </div>
    </form>
  </div>
);

interface HrQuickLeaveModalProps {
  activeEmployees: any[];
  form: {
    employee_id: string;
    leave_type: string;
    start_date: string;
    end_date: string;
    reason: string;
  };
  setForm: React.Dispatch<React.SetStateAction<HrQuickLeaveModalProps["form"]>>;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export const HrQuickLeaveModal: React.FC<HrQuickLeaveModalProps> = ({
  activeEmployees,
  form,
  setForm,
  onSubmit,
  onClose,
}) => (
  <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3">
    <form onSubmit={onSubmit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-md p-4 space-y-3 text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">İzin Kaydı Ekle</h3>
        <button type="button" onClick={onClose} className="p-1 text-slate-500 cursor-pointer"><X className="w-4 h-4" /></button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-[11px] text-slate-600 block mb-1">Personel *</label>
          <select required value={form.employee_id} onChange={(e) => setForm((p) => ({ ...p, employee_id: e.target.value }))} className="w-full h-9 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg">
            {activeEmployees.map((e) => <option key={e.id} value={e.id}>{e.full_name}</option>)}
          </select>
        </div>
        <div>
          <label className="text-[11px] text-slate-600 block mb-1">İzin Türü</label>
          <select value={form.leave_type} onChange={(e) => setForm((p) => ({ ...p, leave_type: e.target.value }))} className="w-full h-9 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg">
            {Object.entries(LEAVE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-[11px] text-slate-600 block mb-1">Başlangıç</label>
          <input type="date" required value={form.start_date} onChange={(e) => setForm((p) => ({ ...p, start_date: e.target.value }))} className="w-full h-9 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg tabular-nums" />
        </div>
        <div>
          <label className="text-[11px] text-slate-600 block mb-1">Bitiş</label>
          <input type="date" required value={form.end_date} onChange={(e) => setForm((p) => ({ ...p, end_date: e.target.value }))} className="w-full h-9 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg tabular-nums" />
        </div>
      </div>
      <div>
        <label className="text-[11px] text-slate-600 block mb-1">Açıklama</label>
        <input type="text" value={form.reason} onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))} className="w-full h-9 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg" />
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onClose} className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer">İptal</button>
        <button type="submit" className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white font-medium cursor-pointer">Kaydet</button>
      </div>
    </form>
  </div>
);

interface HrQuickAssetModalProps {
  activeEmployees: any[];
  form: {
    employee_id: string;
    asset_name: string;
    category: string;
    serial_no: string;
    assigned_date: string;
    condition_note: string;
  };
  setForm: React.Dispatch<React.SetStateAction<HrQuickAssetModalProps["form"]>>;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export const HrQuickAssetModal: React.FC<HrQuickAssetModalProps> = ({
  activeEmployees,
  form,
  setForm,
  onSubmit,
  onClose,
}) => (
  <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3">
    <form onSubmit={onSubmit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-md p-4 space-y-3 text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Zimmet Teslim Kaydı</h3>
        <button type="button" onClick={onClose} className="p-1 text-slate-500 cursor-pointer"><X className="w-4 h-4" /></button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-[11px] text-slate-600 block mb-1">Personel *</label>
          <select required value={form.employee_id} onChange={(e) => setForm((p) => ({ ...p, employee_id: e.target.value }))} className="w-full h-9 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg">
            {activeEmployees.map((e) => <option key={e.id} value={e.id}>{e.full_name}</option>)}
          </select>
        </div>
        <div>
          <label className="text-[11px] text-slate-600 block mb-1">Kategori</label>
          <select value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} className="w-full h-9 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg">
            {Object.entries(ASSET_CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-[11px] text-slate-600 block mb-1">Demirbaş Adı *</label>
          <input type="text" required placeholder="Örn: iPhone 14 / POS" value={form.asset_name} onChange={(e) => setForm((p) => ({ ...p, asset_name: e.target.value }))} className="w-full h-9 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg" />
        </div>
        <div>
          <label className="text-[11px] text-slate-600 block mb-1">Seri / Plaka No</label>
          <input type="text" value={form.serial_no} onChange={(e) => setForm((p) => ({ ...p, serial_no: e.target.value }))} className="w-full h-9 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-[11px] text-slate-600 block mb-1">Teslim Tarihi</label>
          <input type="date" value={form.assigned_date} onChange={(e) => setForm((p) => ({ ...p, assigned_date: e.target.value }))} className="w-full h-9 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg tabular-nums" />
        </div>
        <div>
          <label className="text-[11px] text-slate-600 block mb-1">Durum Notu</label>
          <input type="text" placeholder="Sıfır, kutulu vb." value={form.condition_note} onChange={(e) => setForm((p) => ({ ...p, condition_note: e.target.value }))} className="w-full h-9 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg" />
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onClose} className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer">İptal</button>
        <button type="submit" className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white font-medium cursor-pointer">Zimmetle</button>
      </div>
    </form>
  </div>
);
