import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { STATE_COLOR_CLASSES, WorkflowStateItem } from "./outlookHubTypes";

interface OutlookWorkflowSectionProps {
  isTr: boolean;
  states: WorkflowStateItem[];
  stateMap: Map<string, WorkflowStateItem>;
  newStateLabelTr: string;
  setNewStateLabelTr: React.Dispatch<React.SetStateAction<string>>;
  newStateColor: string;
  setNewStateColor: React.Dispatch<React.SetStateAction<string>>;
  newStateDefaultPct: number;
  setNewStateDefaultPct: React.Dispatch<React.SetStateAction<number>>;
  newStateTerminal: boolean;
  setNewStateTerminal: React.Dispatch<React.SetStateAction<boolean>>;
  onCreateCustomState: (e: React.FormEvent) => void;
  onDeleteCustomState: (stateKey: string) => void;
}

export const OutlookWorkflowSection: React.FC<OutlookWorkflowSectionProps> = ({
  isTr,
  states,
  stateMap,
  newStateLabelTr,
  setNewStateLabelTr,
  newStateColor,
  setNewStateColor,
  newStateDefaultPct,
  setNewStateDefaultPct,
  newStateTerminal,
  setNewStateTerminal,
  onCreateCustomState,
  onDeleteCustomState,
}) => (
  <div className="flex-1 min-h-0 overflow-y-auto p-4 bg-slate-50 space-y-4">
    <div className="bg-white border border-slate-300 rounded-xl p-3.5 space-y-3">
      <div>
        <h3 className="text-sm font-black text-slate-950">
          {isTr
            ? "Esnek Görev Durum Makinesi (State-Machine İş Akışı Motoru)"
            : "Flexible Task State-Machine Workflow Engine"}
        </h3>
        <p className="text-xs text-slate-600 mt-0.5">
          {isTr
            ? "Görev durumları sabit (hardcoded) değildir. Mağazanızın iş akışına özel yeni durumlar tanımlayabilir, varsayılan tamamlanma yüzdelerini ve geçiş kurallarını yönetebilirsiniz."
            : "Define custom task workflow states, default completion percentages, and transition rules."}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {states.map((st) => {
          const theme = STATE_COLOR_CLASSES[st.color || "slate"] || STATE_COLOR_CLASSES.slate;
          return (
            <div
              key={st.state_key}
              className={`p-3 rounded-xl border-2 flex flex-col justify-between gap-2 ${theme.bg} ${theme.border} ${theme.text}`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${theme.dot}`} />
                  <span className="text-xs font-black">{isTr ? st.label_tr : st.label_en}</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="px-1.5 py-0.5 bg-white/80 rounded text-[10px] font-mono font-black">
                    %{st.default_completion}
                  </span>
                  {!st.is_system && (
                    <button
                      type="button"
                      onClick={() => onDeleteCustomState(st.state_key)}
                      className="p-1 text-rose-700 hover:bg-rose-200 rounded cursor-pointer"
                      title="Durumu Sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="text-[10px] font-bold opacity-85">
                {Array.isArray(st.allowed_transitions) && st.allowed_transitions.length > 0 ? (
                  <span>
                    {isTr ? "Geçiş İzinleri: " : "Transitions: "}
                    {st.allowed_transitions
                      .map((k) => stateMap.get(k)?.label_tr || k)
                      .join(" → ")}
                  </span>
                ) : (
                  <span>{isTr ? "Tüm durumlara serbest geçiş" : "Unrestricted transitions"}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <form
        onSubmit={onCreateCustomState}
        className="pt-3 border-t border-slate-200 flex flex-wrap items-end gap-2"
      >
        <div className="flex-1 min-w-[180px]">
          <label className="block text-[10px] font-black text-slate-700 uppercase mb-1">
            {isTr ? "Yeni Durum Adı" : "New State Name"}
          </label>
          <input
            type="text"
            value={newStateLabelTr}
            onChange={(e) => setNewStateLabelTr(e.target.value)}
            placeholder={
              isTr ? "Örn: Müşteri Onayında / Kontrol Ediliyor" : "e.g. Under Review"
            }
            className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-950 outline-none focus:border-slate-900"
          />
        </div>

        <div className="w-28">
          <label className="block text-[10px] font-black text-slate-700 uppercase mb-1">
            {isTr ? "Renk" : "Color"}
          </label>
          <select
            value={newStateColor}
            onChange={(e) => setNewStateColor(e.target.value)}
            className="w-full px-2 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-950"
          >
            <option value="indigo">İndigo</option>
            <option value="blue">Mavi</option>
            <option value="amber">Kehribar</option>
            <option value="purple">Mor</option>
            <option value="emerald">Zümrüt</option>
            <option value="rose">Kırmızı</option>
            <option value="slate">Gri</option>
          </select>
        </div>

        <div className="w-24">
          <label className="block text-[10px] font-black text-slate-700 uppercase mb-1">
            {isTr ? "Varsayılan %" : "Default %"}
          </label>
          <input
            type="number"
            min={0}
            max={100}
            step={5}
            value={newStateDefaultPct}
            onChange={(e) => setNewStateDefaultPct(Number(e.target.value))}
            className="w-full px-2 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono font-black text-slate-950"
          />
        </div>

        <label className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-100 rounded-lg border border-slate-300 text-xs font-bold text-slate-900 cursor-pointer">
          <input
            type="checkbox"
            checked={newStateTerminal}
            onChange={(e) => setNewStateTerminal(e.target.checked)}
            className="w-3.5 h-3.5"
          />
          <span>{isTr ? "Bitiş Durumu (%100)" : "Terminal State"}</span>
        </label>

        <button
          type="submit"
          className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-black flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 text-amber-400" />
          <span>{isTr ? "Durumu Ekle" : "Add State"}</span>
        </button>
      </form>
    </div>
  </div>
);
