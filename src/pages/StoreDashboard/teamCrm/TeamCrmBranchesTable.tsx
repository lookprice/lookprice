import React from 'react';
import { Edit2, Trash2, Phone, MapPin, Building2 } from 'lucide-react';

interface TeamCrmBranchesTableProps {
  branches: any[];
  agents: any[];
  onEditBranch: (branch: any) => void;
  onDeleteBranch: (id: number) => void;
}

export const TeamCrmBranchesTable: React.FC<TeamCrmBranchesTableProps> = ({
  branches,
  agents,
  onEditBranch,
  onDeleteBranch,
}) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
      <div className="overflow-x-auto custom-scrollbar">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50/90 border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-500">
              <th className="py-2.5 px-3">Şube Adı</th>
              <th className="py-2.5 px-3">Kod / Slug</th>
              <th className="py-2.5 px-3">İletişim & Adres</th>
              <th className="py-2.5 px-3 text-center">Personel Sayısı</th>
              <th className="py-2.5 px-3 text-right">Aksiyonlar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-bold text-slate-700">
            {branches.map((branch) => {
              const staffCount = agents.filter(a => a.branch_id === branch.id).length;
              return (
                <tr key={branch.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-2.5 px-3 font-extrabold text-slate-900">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-indigo-600 shrink-0" />
                      <span>{branch.name}</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-700 border border-slate-200 rounded text-[10px] font-mono">
                      {branch.slug?.toUpperCase() || 'ANA-SUBE'}
                    </span>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="space-y-0.5 text-[11px] text-slate-600">
                      <div className="flex items-center gap-1">
                        <Phone className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span>{branch.phone || '---'}</span>
                      </div>
                      <div className="flex items-center gap-1 text-slate-500">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate max-w-xs">{branch.address || '---'}</span>
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded text-[10px] font-bold">
                      {staffCount} Personel
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => onEditBranch(branch)}
                        className="p-1.5 bg-slate-100 hover:bg-indigo-50 text-indigo-600 hover:text-indigo-700 rounded-lg transition-colors cursor-pointer border border-slate-200/60"
                        title="Düzenle"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onDeleteBranch(branch.id)}
                        className="p-1.5 bg-slate-100 hover:bg-rose-50 text-rose-500 hover:text-rose-600 rounded-lg transition-colors cursor-pointer border border-slate-200/60"
                        title="Sil"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}

            {branches.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-xs text-slate-400 font-bold">
                  Kayıtlı şube bulunamadı.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
