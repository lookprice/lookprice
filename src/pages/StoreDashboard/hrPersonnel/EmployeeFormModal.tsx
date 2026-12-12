import React, { useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { getAuthHeaders } from "./hrModalAuth";

export function EmployeeFormModal({
  storeId,
  branches,
  users,
  employee,
  onClose,
  onSaved,
}: {
  storeId: number;
  branches: any[];
  users: any[];
  employee?: any | null;
  onClose: () => void;
  onSaved: (generatedPin?: string, empName?: string, empPhone?: string) => void;
}) {
  const isEdit = Boolean(employee?.id);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    full_name: employee?.full_name || "",
    phone: employee?.phone || "",
    pin: "",
    tc_no: employee?.tc_no || "",
    email: employee?.email || "",
    branch_id: employee?.branch_id ? String(employee.branch_id) : String(storeId),
    user_id: employee?.user_id ? String(employee.user_id) : "",
    role_title: employee?.role_title || "Personel",
    department: employee?.department || "Genel",
    employment_type: employee?.employment_type || "full_time",
    start_date: employee?.start_date
      ? String(employee.start_date).slice(0, 10)
      : new Date().toISOString().slice(0, 10),
    status: employee?.status || "active",
    shift_start: employee?.shift_start || "09:00",
    shift_end: employee?.shift_end || "18:00",
    late_tolerance_min: String(employee?.late_tolerance_min ?? 15),
    base_salary: employee?.base_salary ? String(employee.base_salary) : "",
    salary_currency: employee?.salary_currency || "TRY",
    meal_allowance: employee?.meal_allowance ? String(employee.meal_allowance) : "",
    transport_allowance: employee?.transport_allowance ? String(employee.transport_allowance) : "",
    annual_leave_override:
      employee?.annual_leave_override !== null && employee?.annual_leave_override !== undefined
        ? String(employee.annual_leave_override)
        : "",
    iban: employee?.iban || "",
    blood_type: employee?.blood_type || "",
    emergency_contact_name: employee?.emergency_contact_name || "",
    emergency_contact_phone: employee?.emergency_contact_phone || "",
    notes: employee?.notes || "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.full_name.trim() || !form.phone.trim()) {
      toast.error("Ad Soyad ve telefon zorunludur.");
      return;
    }
    setSaving(true);
    try {
      const url = isEdit
        ? `/api/store/hr/employees/${employee.id}?storeId=${storeId}`
        : `/api/store/hr/employees?storeId=${storeId}`;
      const res = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Kayıt başarısız.");
      toast.success(isEdit ? "Personel kartı güncellendi." : "Personel eklendi.");
      onSaved(data.generated_pin, data.employee?.full_name, data.employee?.phone);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {isEdit ? "Personel Kartını Düzenle" : "Yeni Personel Ekle"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-4 space-y-3 text-xs">
          {/* Row 1: Identity & PIN (Bounded widths) */}
          <div className="flex flex-wrap gap-2.5">
            <div className="flex-1 min-w-[180px]">
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                Ad Soyad *
              </label>
              <input
                type="text"
                required
                value={form.full_name}
                onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
                placeholder="Örn: Mehmet Demir"
                className="w-full h-9 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="w-40">
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                Telefon *
              </label>
              <input
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="05XX XXX XX XX"
                className="w-full h-9 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 tabular-nums"
              />
            </div>
            <div className="w-28">
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                {isEdit ? "Yeni PIN" : "4 Haneli PIN"}
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={form.pin}
                onChange={(e) =>
                  setForm((p) => ({ ...p, pin: e.target.value.replace(/\D/g, "").slice(0, 6) }))
                }
                placeholder={isEdit ? "Değişmez" : "Otomatik"}
                className="w-full h-9 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 tabular-nums"
              />
            </div>
          </div>

          {/* Row 2: Branch/Warehouse, Role, Department, Status */}
          <div className="flex flex-wrap gap-2.5">
            <div className="flex-1 min-w-[160px]">
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                Mağaza / Şube / Depo
              </label>
              <select
                value={form.branch_id}
                onChange={(e) => setForm((p) => ({ ...p, branch_id: e.target.value }))}
                className="w-full h-9 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              >
                {branches.map((b) => (
                  <option key={b.branch_id || b.id} value={b.branch_id || b.id}>
                    {b.label || b.name} ({b.branch_type === "WAREHOUSE" ? "Depo" : "Mağaza"})
                  </option>
                ))}
              </select>
            </div>
            <div className="w-40">
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                Görev / Unvan
              </label>
              <input
                type="text"
                value={form.role_title}
                onChange={(e) => setForm((p) => ({ ...p, role_title: e.target.value }))}
                placeholder="Kasiyer, Depocu..."
                className="w-full h-9 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="w-32">
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                Departman
              </label>
              <input
                type="text"
                value={form.department}
                onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
                placeholder="Satış, Depo..."
                className="w-full h-9 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="w-28">
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                Durum
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                className="w-full h-9 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              >
                <option value="active">Aktif</option>
                <option value="inactive">İşten Ayrıldı</option>
              </select>
            </div>
          </div>

          {/* Row 3: Shift & Start Date */}
          <div className="flex flex-wrap gap-2.5">
            <div className="w-36">
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                İşe Giriş Tarihi
              </label>
              <input
                type="date"
                value={form.start_date}
                onChange={(e) => setForm((p) => ({ ...p, start_date: e.target.value }))}
                className="w-full h-9 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 tabular-nums"
              />
            </div>
            <div className="w-28">
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                Vardiya Giriş
              </label>
              <input
                type="time"
                value={form.shift_start}
                onChange={(e) => setForm((p) => ({ ...p, shift_start: e.target.value }))}
                className="w-full h-9 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 tabular-nums"
              />
            </div>
            <div className="w-28">
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                Vardiya Çıkış
              </label>
              <input
                type="time"
                value={form.shift_end}
                onChange={(e) => setForm((p) => ({ ...p, shift_end: e.target.value }))}
                className="w-full h-9 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 tabular-nums"
              />
            </div>
            <div className="w-24">
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                Tolerans (dk)
              </label>
              <input
                type="number"
                min="0"
                max="120"
                value={form.late_tolerance_min}
                onChange={(e) => setForm((p) => ({ ...p, late_tolerance_min: e.target.value }))}
                className="w-full h-9 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 tabular-nums"
              />
            </div>
            <div className="w-24">
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                Yıllık İzin (gün)
              </label>
              <input
                type="number"
                min="0"
                max="60"
                placeholder="Oto"
                value={form.annual_leave_override}
                onChange={(e) => setForm((p) => ({ ...p, annual_leave_override: e.target.value }))}
                className="w-full h-9 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 tabular-nums"
              />
            </div>
          </div>

          {/* Row 4: Salary + Currency (Integrated group), Meal, Transport */}
          <div className="flex flex-wrap gap-2.5 pt-1 border-t border-slate-100 dark:border-slate-800">
            <div className="w-48">
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                Aylık Net Maaş
              </label>
              <div className="flex">
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={form.base_salary}
                  onChange={(e) => setForm((p) => ({ ...p, base_salary: e.target.value }))}
                  placeholder="0"
                  className="flex-1 min-w-0 h-9 px-2.5 bg-slate-50 dark:bg-slate-800 border border-r-0 border-slate-200 dark:border-slate-700 rounded-l-lg text-slate-900 dark:text-slate-100 tabular-nums"
                />
                <select
                  value={form.salary_currency}
                  onChange={(e) => setForm((p) => ({ ...p, salary_currency: e.target.value }))}
                  className="w-18 h-9 px-1.5 bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-r-lg text-slate-900 dark:text-slate-100 font-medium"
                >
                  <option value="TRY">TRY</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                </select>
              </div>
            </div>
            <div className="w-28">
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                Yemek Desteği
              </label>
              <input
                type="number"
                min="0"
                value={form.meal_allowance}
                onChange={(e) => setForm((p) => ({ ...p, meal_allowance: e.target.value }))}
                placeholder="0"
                className="w-full h-9 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 tabular-nums"
              />
            </div>
            <div className="w-28">
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                Yol Desteği
              </label>
              <input
                type="number"
                min="0"
                value={form.transport_allowance}
                onChange={(e) => setForm((p) => ({ ...p, transport_allowance: e.target.value }))}
                placeholder="0"
                className="w-full h-9 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 tabular-nums"
              />
            </div>
            <div className="flex-1 min-w-[180px]">
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                IBAN
              </label>
              <input
                type="text"
                value={form.iban}
                onChange={(e) => setForm((p) => ({ ...p, iban: e.target.value }))}
                placeholder="TR00 0000 ..."
                className="w-full h-9 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 font-mono text-[11px]"
              />
            </div>
          </div>

          {/* Row 5: Legal & Emergency */}
          <div className="flex flex-wrap gap-2.5 pt-1 border-t border-slate-100 dark:border-slate-800">
            <div className="w-36">
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                TCKN / Pasaport
              </label>
              <input
                type="text"
                value={form.tc_no}
                onChange={(e) => setForm((p) => ({ ...p, tc_no: e.target.value }))}
                className="w-full h-9 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 tabular-nums"
              />
            </div>
            <div className="w-24">
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                Kan Grubu
              </label>
              <input
                type="text"
                value={form.blood_type}
                onChange={(e) => setForm((p) => ({ ...p, blood_type: e.target.value }))}
                placeholder="A Rh+"
                className="w-full h-9 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="flex-1 min-w-[140px]">
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                Acil Durum Kişisi
              </label>
              <input
                type="text"
                value={form.emergency_contact_name}
                onChange={(e) => setForm((p) => ({ ...p, emergency_contact_name: e.target.value }))}
                className="w-full h-9 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="w-36">
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                Acil Telefon
              </label>
              <input
                type="tel"
                value={form.emergency_contact_phone}
                onChange={(e) => setForm((p) => ({ ...p, emergency_contact_phone: e.target.value }))}
                className="w-full h-9 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 tabular-nums"
              />
            </div>
          </div>

          {/* Optional ERP User Link */}
          {users.length > 0 && (
            <div className="flex flex-wrap gap-2.5 items-end">
              <div className="flex-1 min-w-[200px]">
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                  Panel Kullanıcısı Eşleştir (İsteğe Bağlı)
                </label>
                <select
                  value={form.user_id}
                  onChange={(e) => setForm((p) => ({ ...p, user_id: e.target.value }))}
                  className="w-full h-9 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                >
                  <option value="">— Panel hesabı yok (Sadece mobil self-servis) —</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.full_name || u.name || u.username || u.email} ({u.role})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium cursor-pointer"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white font-medium hover:opacity-90 disabled:opacity-60 cursor-pointer"
            >
              {saving ? "Kaydediliyor..." : isEdit ? "Değişiklikleri Kaydet" : "Personeli Kaydet"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
