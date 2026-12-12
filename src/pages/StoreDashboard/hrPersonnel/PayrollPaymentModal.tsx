import React, { useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { getAuthHeaders } from "./hrModalAuth";

export function PayrollPaymentModal({
  storeId,
  employees,
  accounts,
  period,
  prefill,
  onClose,
  onSaved,
}: {
  storeId: number;
  employees: any[];
  accounts: any[];
  period: string;
  prefill?: {
    employee_id?: number;
    item_type?: string;
    amount?: number;
    currency?: string;
    pending_ledger_id?: number;
    title?: string;
  } | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    employee_id: prefill?.employee_id
      ? String(prefill.employee_id)
      : employees[0]?.id
        ? String(employees[0].id)
        : "",
    item_type: prefill?.item_type || "salary",
    amount: prefill?.amount ? String(prefill.amount) : "",
    currency: prefill?.currency || "TRY",
    period_month: period,
    payment_date: new Date().toISOString().slice(0, 10),
    payment_method: "bank_transfer",
    account_id: "",
    account_name: "",
    reference_no: "",
    description: "",
    sync_to_finance: true,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const selectedAcc = accounts.find((a) => String(a.id) === String(form.account_id));
      const accName = selectedAcc
        ? selectedAcc.account_name
        : form.payment_method === "cash"
          ? `${form.currency} Nakit Kasa`
          : "";

      if (prefill?.pending_ledger_id) {
        const res = await fetch(
          `/api/store/hr/payroll/ledger/${prefill.pending_ledger_id}/status?storeId=${storeId}`,
          {
            method: "PUT",
            headers: getAuthHeaders({ "Content-Type": "application/json" }),
            body: JSON.stringify({
              status: "paid",
              payment_method: form.payment_method,
              account_id: form.account_id ? Number(form.account_id) : null,
              account_name: accName,
              sync_to_finance: form.sync_to_finance,
            }),
          }
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Onaylanamadı.");
        toast.success("Avans talebi onaylandı ve finans giderine işlendi.");
      } else {
        const res = await fetch(`/api/store/hr/payroll/ledger?storeId=${storeId}`, {
          method: "POST",
          headers: getAuthHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({
            ...form,
            account_id: form.account_id ? Number(form.account_id) : null,
            account_name: accName,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Ödeme kaydedilemedi.");
        toast.success(
          data.synced_to_finance
            ? "Ödeme kaydedildi ve Gelir & Gider / Kasa'ya otomatik işlendi."
            : "Bordro hareketi kaydedildi."
        );
      }
      onSaved();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {prefill?.pending_ledger_id ? "Avans Talebini Onayla & Öde" : "Maaş / Avans / SGK Ödemesi"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3 text-xs">
          <div className="flex flex-wrap gap-2.5">
            <div className="flex-1 min-w-[180px]">
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                Personel *
              </label>
              <select
                required
                disabled={Boolean(prefill?.pending_ledger_id)}
                value={form.employee_id}
                onChange={(e) => {
                  const emp = employees.find((x) => String(x.id) === e.target.value);
                  setForm((p) => ({
                    ...p,
                    employee_id: e.target.value,
                    currency: emp?.salary_currency || p.currency,
                  }));
                }}
                className="w-full h-9 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.full_name} ({emp.role_title})
                  </option>
                ))}
              </select>
            </div>
            <div className="w-36">
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                Ödeme Türü
              </label>
              <select
                disabled={Boolean(prefill?.pending_ledger_id)}
                value={form.item_type}
                onChange={(e) => setForm((p) => ({ ...p, item_type: e.target.value }))}
                className="w-full h-9 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              >
                <option value="salary">Maaş</option>
                <option value="advance">Avans</option>
                <option value="bonus">Prim / İkramiye</option>
                <option value="sgk">SGK & Vergi</option>
                <option value="meal_transport">Yol & Yemek</option>
                <option value="overtime">Fazla Mesai</option>
                <option value="deduction">Kesinti (Gidere yazılmaz)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <div className="w-44">
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                Tutar *
              </label>
              <div className="flex">
                <input
                  type="number"
                  min="0.01"
                  step="any"
                  required
                  disabled={Boolean(prefill?.pending_ledger_id)}
                  value={form.amount}
                  onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
                  className="flex-1 min-w-0 h-9 px-2.5 bg-slate-50 dark:bg-slate-800 border border-r-0 border-slate-200 dark:border-slate-700 rounded-l-lg text-slate-900 dark:text-slate-100 tabular-nums font-semibold"
                />
                <select
                  disabled={Boolean(prefill?.pending_ledger_id)}
                  value={form.currency}
                  onChange={(e) => setForm((p) => ({ ...p, currency: e.target.value }))}
                  className="w-16 h-9 px-1 bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-r-lg text-slate-900 dark:text-slate-100 font-medium"
                >
                  <option value="TRY">TRY</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                </select>
              </div>
            </div>
            <div className="w-36">
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                Ödeme Tarihi
              </label>
              <input
                type="date"
                value={form.payment_date}
                onChange={(e) => setForm((p) => ({ ...p, payment_date: e.target.value }))}
                className="w-full h-9 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 tabular-nums"
              />
            </div>
            <div className="w-36">
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                Ödeme Yöntemi
              </label>
              <select
                value={form.payment_method}
                onChange={(e) =>
                  setForm((p) => ({ ...p, payment_method: e.target.value, account_id: "" }))
                }
                className="w-full h-9 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              >
                <option value="bank_transfer">Banka Havale / EFT</option>
                <option value="cash">Nakit Kasa</option>
                <option value="credit_card">Kredi Kartı</option>
              </select>
            </div>
          </div>

          {accounts.length > 0 && form.item_type !== "deduction" && (
            <div>
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                Kasa / Banka Hesabı
              </label>
              <select
                value={form.account_id}
                onChange={(e) => setForm((p) => ({ ...p, account_id: e.target.value }))}
                className="w-full h-9 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              >
                <option value="">
                  — Varsayılan {form.payment_method === "cash" ? `${form.currency} Nakit Kasa` : "Banka Hesabı"} —
                </option>
                {accounts
                  .filter((a) =>
                    form.payment_method === "cash"
                      ? a.account_type === "cash"
                      : form.payment_method === "credit_card"
                        ? a.account_type === "credit_card"
                        : a.account_type === "bank"
                  )
                  .map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.account_name} ({acc.currency})
                    </option>
                  ))}
              </select>
            </div>
          )}

          <div>
            <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
              Açıklama
            </label>
            <input
              type="text"
              placeholder="Dekont no veya kısa not..."
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full h-9 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            />
          </div>

          {form.item_type !== "deduction" && (
            <label className="flex items-center gap-2 py-1.5 px-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.sync_to_finance}
                onChange={(e) => setForm((p) => ({ ...p, sync_to_finance: e.target.checked }))}
                className="rounded border-slate-300"
              />
              <span className="text-slate-800 dark:text-slate-200 font-medium">
                Gelir & Gider / Kasa modülüne otomatik gider olarak işle
              </span>
            </label>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium cursor-pointer"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white font-medium cursor-pointer"
            >
              {saving ? "İşleniyor..." : "Ödemeyi Kaydet"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
