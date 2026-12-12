import React from 'react';
import { Edit2, Trash2, Mail, Phone, Building2, Star, ChevronDown, ChevronUp, FileSignature } from 'lucide-react';
import { SavedConsultantContract } from '../../../components/ConsultantPartnershipModal';

interface TeamCrmAgentsTableProps {
  filteredAgents: any[];
  branches: any[];
  portfolioItems: any[];
  selectedAgentId: number | null;
  setSelectedAgentId: (id: number | null) => void;
  isRealEstate: boolean;
  isAutomotive: boolean;
  consultantContracts: Record<string, SavedConsultantContract>;
  setActiveContractAgent: (agent: any) => void;
  openEdit: (agent: any) => void;
  handleDelete: (id: number) => void;
  onEditProperty: (item: any) => void;
}

export const TeamCrmAgentsTable: React.FC<TeamCrmAgentsTableProps> = ({
  filteredAgents,
  branches,
  portfolioItems,
  selectedAgentId,
  setSelectedAgentId,
  isRealEstate,
  isAutomotive,
  consultantContracts,
  setActiveContractAgent,
  openEdit,
  handleDelete,
  onEditProperty,
}) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
      <div className="overflow-x-auto custom-scrollbar">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50/90 border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-500">
              <th className="py-2.5 px-3">Danışman / Personel</th>
              <th className="py-2.5 px-3">Şube</th>
              <th className="py-2.5 px-3">İletişim Bilgileri</th>
              <th className="py-2.5 px-3 text-center">Performans / İlanlar</th>
              <th className="py-2.5 px-3 text-right">Aksiyonlar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-bold text-slate-700">
            {filteredAgents.map((agent) => {
              const assignedItems = portfolioItems.filter((item: any) => item.responsible_consultant_id === agent.id);
              const isExpanded = selectedAgentId === agent.id;

              return (
                <React.Fragment key={agent.id}>
                  <tr className="hover:bg-indigo-50/30 transition-colors group">
                    {/* Personel Avatar & Role */}
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2.5">
                        {agent.image_url ? (
                          <img src={agent.image_url} alt={agent.name} className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0" />
                        ) : (
                          <div className="w-8 h-8 bg-indigo-600 text-white rounded-lg flex items-center justify-center font-black text-xs shrink-0 uppercase shadow-2xs">
                            {agent.name.substring(0, 2)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-extrabold text-slate-900 truncate leading-tight">{agent.name}</p>
                          <span className="inline-flex items-center gap-1 text-[9px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded border border-indigo-100 mt-0.5">
                            <Star className="w-2.5 h-2.5" />
                            <span>{agent.role || 'Broker / Yöneticisi'}</span>
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Şube */}
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-1.5 text-xs text-slate-700">
                        <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{branches.find(b => b.id === agent.branch_id)?.name || 'Merkez Ofis'}</span>
                      </div>
                    </td>

                    {/* İletişim Bilgileri */}
                    <td className="py-2.5 px-3">
                      <div className="space-y-0.5 text-[11px]">
                        <div className="flex items-center gap-1.5 text-slate-600">
                          <Mail className="w-3 h-3 text-indigo-500 shrink-0" />
                          <span className="truncate">{agent.email || '---'}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-600">
                          <Phone className="w-3 h-3 text-emerald-600 shrink-0" />
                          <span className="truncate">{agent.phone || '---'}</span>
                        </div>
                      </div>
                    </td>

                    {/* Performans & Aktif İlan Butonu */}
                    <td className="py-2.5 px-3 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-bold border border-slate-200">
                          Satış: {agent.performance?.deals || 0}
                        </span>
                        <button
                          onClick={() => setSelectedAgentId(isExpanded ? null : agent.id)}
                          className={`px-2 py-0.5 rounded text-[10px] font-black border transition-all cursor-pointer flex items-center gap-1 ${
                            isExpanded
                              ? 'bg-amber-500 text-white border-amber-600'
                              : 'bg-amber-50 text-amber-800 border-amber-200/80 hover:bg-amber-100'
                          }`}
                          title="Yetkili olduğu ilanları göster/gizle"
                        >
                          <span>İlanlar: {assignedItems.length}</span>
                          {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        </button>
                      </div>
                    </td>

                    {/* Aksiyon Butonları */}
                    <td className="py-2.5 px-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {isRealEstate && !isAutomotive && (() => {
                          const saved = consultantContracts[String(agent.id)];
                          const branchName = branches.find(b => b.id === agent.branch_id)?.name || 'Merkez Ofis';
                          return (
                            <button
                              type="button"
                              onClick={() => setActiveContractAgent({ ...agent, branch: branchName })}
                              className={`px-2 py-1 rounded-lg text-[10px] font-black transition-all cursor-pointer border flex items-center gap-1 ${
                                saved?.signed
                                  ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300'
                                  : saved
                                  ? 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
                                  : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200'
                              }`}
                              title="Emlak Danışman İş Ortaklığı Sözleşmesi"
                            >
                              <FileSignature className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {saved?.signed
                                  ? `Sözleşmeli (%${saved.officeSplitRate}/%${saved.consultantSplitRate})`
                                  : saved
                                  ? `Taslak (%${saved.officeSplitRate}/%${saved.consultantSplitRate})`
                                  : 'Sözleşme'}
                              </span>
                            </button>
                          );
                        })()}
                        <button
                          onClick={() => openEdit(agent)}
                          className="p-1.5 bg-slate-100 hover:bg-indigo-50 text-indigo-600 hover:text-indigo-700 rounded-lg transition-colors cursor-pointer border border-slate-200/60"
                          title="Düzenle"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(agent.id)}
                          className="p-1.5 bg-slate-100 hover:bg-rose-50 text-rose-500 hover:text-rose-600 rounded-lg transition-colors cursor-pointer border border-slate-200/60"
                          title="Sil"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>

                  {/* Expandable Portfolio Drawer */}
                  {isExpanded && (
                    <tr className="bg-slate-50/80 border-b border-slate-200/80">
                      <td colSpan={5} className="p-3">
                        <div className="space-y-2">
                          <p className="text-[10px] font-black uppercase text-slate-500 tracking-wider">
                            {agent.name} - Atanmış Portföy Listesi ({assignedItems.length})
                          </p>

                          {assignedItems.length === 0 ? (
                            <p className="text-xs text-slate-400 font-medium py-1">Henüz portföy atanmamış.</p>
                          ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                              {assignedItems.map((item: any) => (
                                <div
                                  key={item.id}
                                  onClick={() => onEditProperty(item)}
                                  className="flex items-center gap-2 p-2 bg-white rounded-xl border border-slate-200 hover:border-indigo-400 hover:shadow-2xs transition-all cursor-pointer group"
                                >
                                  {item.image_url ? (
                                    <img src={item.image_url} alt={item.title} className="w-8 h-8 rounded-md object-cover shrink-0" />
                                  ) : (
                                    <div className="w-8 h-8 rounded-md bg-indigo-50 flex items-center justify-center text-indigo-400 shrink-0">
                                      <Building2 className="w-4 h-4" />
                                    </div>
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <p className="text-xs font-bold text-slate-800 truncate group-hover:text-indigo-600">
                                      {isAutomotive ? `${item.plate} ${item.brand}` : item.title}
                                    </p>
                                    <p className="text-[10px] text-slate-400 font-bold truncate">
                                      {item.currency} {Math.round(Number(item.price) || 0).toLocaleString('tr-TR')} • {item.location || 'KKTC'}
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}

            {filteredAgents.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-xs text-slate-400 font-bold">
                  Kayıtlı danışman/personel bulunamadı.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
