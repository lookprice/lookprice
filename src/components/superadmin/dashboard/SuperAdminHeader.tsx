import React from "react";
import {
  Plus,
  LogOut,
  Activity,
  Megaphone,
  Video,
  Server,
  ShieldCheck,
  UserCircle,
  Sparkles,
  Inbox,
  Handshake,
  Globe,
  Cross,
} from "lucide-react";
import { SuperAdminTabId } from "./useSuperAdminDashboard";

interface SuperAdminHeaderProps {
  activeTab: SuperAdminTabId;
  setActiveTab: (tab: SuperAdminTabId) => void;
  requestsBadgeCount: number;
  registerNewStoreLabel: string;
  onOpenAddStore: () => void;
  onLogout: () => void;
}

const NAV_TABS: {
  id: SuperAdminTabId;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
  iconClass: string;
}[] = [
  { id: "dashboard", label: "Kokpit", Icon: Activity, iconClass: "text-indigo-500" },
  { id: "requests", label: "Talepler", Icon: Inbox, iconClass: "text-amber-400" },
  { id: "marketing", label: "Pazarlama", Icon: Sparkles, iconClass: "text-amber-400" },
  { id: "references", label: "Referans & Partnerler", Icon: Handshake, iconClass: "text-cyan-400" },
  { id: "agency_pool", label: "Global Emlakçı Havuzu", Icon: Globe, iconClass: "text-emerald-400" },
  { id: "pharmacy_pool", label: "Eczacılar Havuzu", Icon: Cross, iconClass: "text-teal-400" },
  { id: "enrakipsiz", label: "Portal", Icon: Megaphone, iconClass: "text-amber-400" },
  { id: "videos", label: "Videolar", Icon: Video, iconClass: "text-emerald-400" },
  { id: "integrator", label: "Entegratör", Icon: Server, iconClass: "text-indigo-400" },
  { id: "audit", label: "Güvenlik", Icon: ShieldCheck, iconClass: "text-blue-400" },
  { id: "profile", label: "Profil", Icon: UserCircle, iconClass: "text-rose-400" },
];

export const SuperAdminHeader: React.FC<SuperAdminHeaderProps> = ({
  activeTab,
  setActiveTab,
  requestsBadgeCount,
  registerNewStoreLabel,
  onOpenAddStore,
  onLogout,
}) => {
  return (
    <header className="dashboard-top-header shrink-0 px-3 sm:px-5 pt-3 pb-1.5 bg-slate-100 border-b border-slate-200/50">
      <div className="max-w-[1440px] mx-auto">
        <div className="bg-slate-900 text-white rounded-2xl p-3 sm:p-4 border border-slate-800 shadow-lg relative overflow-hidden">
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-800/90">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-white p-1 border border-white/20 shadow-md flex items-center justify-center shrink-0 overflow-hidden">
                <img
                  src="/assets/aistudio/1784196421165-Photoroom__3__8e18c7da.png"
                  alt="LookPrice.net"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-base sm:text-lg font-black tracking-tight text-white">
                    LookPrice Kaptan Köşkü
                  </h1>
                  <span className="px-2 py-0.5 rounded-full bg-white/10 border border-white/10 text-[10px] font-extrabold text-amber-300 uppercase tracking-wider">
                    Executive Cockpit
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 font-medium">
                  Ticari müşteri hesapları, çok şubeli yapılar, abonelik muhasebesi ve sektörel vitrin yönetim merkezi
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end lg:self-auto">
              <button
                onClick={onOpenAddStore}
                className="bg-indigo-600 hover:bg-indigo-500 text-white px-3.5 py-2 rounded-xl font-extrabold transition-all shadow-sm flex items-center text-xs cursor-pointer"
              >
                <Plus className="mr-1.5 h-3.5 w-3.5" /> {registerNewStoreLabel}
              </button>
              <button
                onClick={onLogout}
                className="text-slate-300 hover:text-white px-3 py-2 rounded-xl font-bold hover:bg-white/10 transition-all flex items-center text-xs border border-white/10 cursor-pointer"
              >
                <LogOut className="mr-1.5 h-3.5 w-3.5 text-rose-400" /> Çıkış
              </button>
            </div>
          </div>

          <div className="relative z-10 pt-2 flex items-center gap-1 flex-nowrap overflow-x-auto whitespace-nowrap no-scrollbar">
            {NAV_TABS.map(({ id, label, Icon, iconClass }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  onClick={() => setActiveTab(id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold tracking-tight transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                    isActive
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-300 hover:text-white hover:bg-white/10"
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${iconClass}`} />
                  <span>{label}</span>
                  {id === "requests" && requestsBadgeCount > 0 && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                        isActive
                          ? "bg-slate-900 text-white"
                          : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                      }`}
                    >
                      {requestsBadgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </header>
  );
};
