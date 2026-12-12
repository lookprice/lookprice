import React from "react";

interface IntegratorConfigModalProps {
  editingConfig: any;
  setEditingConfig: (val: any) => void;
  onSave: (e: React.FormEvent) => void;
}

export const IntegratorConfigModal: React.FC<IntegratorConfigModalProps> = ({
  editingConfig,
  setEditingConfig,
  onSave,
}) => {
  if (!editingConfig) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={onSave}
        autoComplete="off"
        className="bg-white p-6 rounded-2xl w-full max-w-lg space-y-4 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-lg text-slate-900">
              Pazaryeri Konfigürasyonu Düzenle
            </h3>
            <p className="text-xs text-slate-500">
              Hepsiburada API erişim parametreleri
            </p>
          </div>
          <span className="text-xs font-mono font-bold bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-md uppercase">
            {editingConfig.marketplace || "hepsiburada"} (
            {editingConfig.env || "production"})
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Pazaryeri</label>
            <select
              className="w-full border border-slate-200 p-2.5 rounded-xl text-sm font-medium bg-slate-50"
              value={editingConfig.marketplace || "hepsiburada"}
              onChange={(e) =>
                setEditingConfig({
                  ...editingConfig,
                  marketplace: e.target.value,
                })
              }
            >
              <option value="hepsiburada">Hepsiburada</option>
              <option value="trendyol">Trendyol</option>
              <option value="n11">N11</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">
              Ortam (Environment)
            </label>
            <select
              className="w-full border border-slate-200 p-2.5 rounded-xl text-sm font-medium bg-slate-50"
              value={editingConfig.env || "production"}
              onChange={(e) =>
                setEditingConfig({ ...editingConfig, env: e.target.value })
              }
            >
              <option value="sit">Test / Sandbox (SIT)</option>
              <option value="production">Canlı (Production)</option>
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
            <span>Merchant ID (Mağaza ID / Username)</span>
            <span className="text-[10px] text-rose-500 font-bold">*Zorunlu</span>
          </label>
          <input
            name="integrator_merchant_id"
            autoComplete="off"
            data-lpignore="true"
            className="w-full border border-slate-200 p-2.5 rounded-xl text-sm font-mono focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            placeholder="Örn: 17305983-4803-4dd7-9479-..."
            value={editingConfig.client_id || ""}
            onChange={(e) =>
              setEditingConfig({ ...editingConfig, client_id: e.target.value })
            }
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
            <span>Password / Secret Key (API Şifresi)</span>
            <span className="text-[10px] text-rose-500 font-bold">*Zorunlu</span>
          </label>
          <input
            name="integrator_client_secret"
            autoComplete="new-password"
            data-lpignore="true"
            className="w-full border border-slate-200 p-2.5 rounded-xl text-sm font-mono focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            placeholder="Hepsiburada Password (Secretkey)"
            type="password"
            value={editingConfig.client_secret || ""}
            onChange={(e) =>
              setEditingConfig({
                ...editingConfig,
                client_secret: e.target.value,
              })
            }
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
            <span>Header: User-Agent (Developer Username)</span>
            <span className="text-[10px] text-indigo-600 font-bold">
              Örn: enrakipsiz_dev
            </span>
          </label>
          <input
            name="integrator_user_agent"
            autoComplete="off"
            data-lpignore="true"
            className="w-full border border-slate-200 p-2.5 rounded-xl text-sm font-mono focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            placeholder="enrakipsiz_dev"
            value={editingConfig.config?.user_agent || ""}
            onChange={(e) =>
              setEditingConfig({
                ...editingConfig,
                config: { ...editingConfig.config, user_agent: e.target.value },
              })
            }
          />
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setEditingConfig(null)}
            className="px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-all"
          >
            İptal
          </button>
          <button
            type="submit"
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold transition-all shadow-sm active:scale-95"
          >
            Kaydet
          </button>
        </div>
      </form>
    </div>
  );
};
