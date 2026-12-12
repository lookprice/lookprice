import React from 'react';
import { Trash2 } from 'lucide-react';
import { SECTOR_CONFIGS } from './marketingSectorConfigs';
import type { SavedProspectCampaign } from './marketingTypes';

interface MarketingSavedCampaignsTableProps {
  campaigns: SavedProspectCampaign[];
  onLoad: (item: SavedProspectCampaign) => void;
  onDelete: (id: string) => void;
  onUpdateStatus: (id: string, status: SavedProspectCampaign['status']) => void;
}

export const MarketingSavedCampaignsTable: React.FC<MarketingSavedCampaignsTableProps> = ({
  campaigns,
  onLoad,
  onDelete,
  onUpdateStatus
}) => {
  if (campaigns.length === 0) return null;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
            Kaydedilen Potansiyel Müşteri & Tanıtım Listesi ({campaigns.length})
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Hazırladığınız kurumsal teklifleri tek tıkla geri yükleyebilir veya iletişim durumunu güncelleyebilirsiniz.
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <th className="py-2 px-2.5">Firma / Şube</th>
              <th className="py-2 px-2.5">Sektör</th>
              <th className="py-2 px-2.5">Yetkili & İletişim</th>
              <th className="py-2 px-2.5">Durum</th>
              <th className="py-2 px-2.5 text-right">İşlem</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {campaigns.map((item) => {
              const cfg = SECTOR_CONFIGS[item.sector] || SECTOR_CONFIGS.shoplp;
              return (
                <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  <td className="py-2 px-2.5">
                    <div className="font-bold text-slate-900 dark:text-white">{item.businessName}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {item.branchCount} Şube • {item.city || 'Belirtilmedi'}
                    </div>
                  </td>
                  <td className="py-2 px-2.5">
                    <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-[11px] font-semibold">
                      {cfg.shortLabel}
                    </span>
                  </td>
                  <td className="py-2 px-2.5">
                    <div className="text-slate-800 dark:text-slate-200 font-medium">{item.contactPerson || '-'}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {item.phone || item.instagramHandle || item.email || 'İletişim girilmedi'}
                    </div>
                  </td>
                  <td className="py-2 px-2.5">
                    <select
                      value={item.status}
                      onChange={(e) =>
                        onUpdateStatus(item.id, e.target.value as SavedProspectCampaign['status'])
                      }
                      className="text-[11px] font-semibold px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                    >
                      <option value="draft">Taslak Hazır</option>
                      <option value="sent_whatsapp">WhatsApp Gönderildi</option>
                      <option value="sent_instagram">Instagram DM Gönderildi</option>
                      <option value="sent_email">E-Posta Gönderildi</option>
                      <option value="replied">Dönüş Alındı / Görüşülüyor</option>
                      <option value="converted">Müşteri Kazanıldı</option>
                    </select>
                  </td>
                  <td className="py-2 px-2.5 text-right space-x-1.5">
                    <button
                      type="button"
                      onClick={() => onLoad(item)}
                      className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-semibold cursor-pointer"
                    >
                      Yükle
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      className="p-1 rounded text-slate-400 hover:text-red-500 cursor-pointer"
                      title="Sil"
                    >
                      <Trash2 className="w-3.5 h-3.5 inline" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
