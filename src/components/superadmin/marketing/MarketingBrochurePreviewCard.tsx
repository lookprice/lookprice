import React from 'react';
import type { SectorMarketingConfig } from './marketingTypes';

interface MarketingBrochurePreviewCardProps {
  sectorConfig: SectorMarketingConfig;
  businessName: string;
  customWebDemoUrl: string;
  customSectorDemoUrl: string;
  includeCredentials: boolean;
  baseOrigin: string;
  demoLoginEmail: string;
  demoLoginPass: string;
}

export const MarketingBrochurePreviewCard: React.FC<MarketingBrochurePreviewCardProps> = ({
  sectorConfig,
  businessName,
  customWebDemoUrl,
  customSectorDemoUrl,
  includeCredentials,
  baseOrigin,
  demoLoginEmail,
  demoLoginPass
}) => {
  return (
    <div className="lg:col-span-4 space-y-4">
      <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-lg text-white">
        {/* Top Blue Accent Bar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-blue-600 via-sky-400 to-blue-700" />

        <div className="p-4 space-y-4">
          {/* Brochure Header */}
          <div className="flex items-center justify-between border-b border-slate-800/90 pb-3">
            <div>
              <div className="text-sm font-extrabold tracking-tight text-white">
                LOOKPRICE<span className="text-sky-400">.NET</span>
              </div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {sectorConfig.productBrand}
              </div>
            </div>
            {businessName.trim() && (
              <div className="px-2.5 py-1 rounded bg-slate-900 border border-slate-800 text-[10px] font-semibold text-slate-300">
                {businessName.trim()}
              </div>
            )}
          </div>

          {/* Stage 1: Kurumsal Web Siteniz Hazır */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
              {sectorConfig.heroKicker}
            </div>
            <h4 className="text-sm font-extrabold text-white leading-snug">{sectorConfig.heroHeadline}</h4>
            <p className="text-[11px] text-slate-400 leading-relaxed">{sectorConfig.heroSubheadline}</p>
          </div>

          {/* Stage 2: Nasıl Kişiselleştirirsiniz? */}
          <div className="bg-slate-900/90 border border-blue-500/30 rounded-lg p-3 space-y-2.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
              Web Sitenizi Kendi Panelinizden Nasıl Kişiselleştirirsiniz?
            </div>
            <div className="space-y-2">
              {sectorConfig.customizationSteps.map((step) => (
                <div key={step.stepNumber} className="border-l-2 border-blue-600 pl-2.5 py-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-extrabold text-sky-400">{step.stepNumber}</span>
                    <span className="text-xs font-bold text-white">{step.title}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug mt-0.5">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Stage 3: Büyük Resim & Vurucu Sistem Özellikleri */}
          <div className="space-y-2">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                Büyük Resim: Web Sitenizin Arkasındaki Bulut Gücü
              </div>
              <p className="text-[11px] font-medium text-slate-300 leading-snug mt-0.5">
                {sectorConfig.sweetenerLead}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {sectorConfig.valuePillars.map((pillar) => (
                <div
                  key={pillar.code}
                  className="bg-slate-900 border border-slate-800 border-l-2 border-l-blue-600 rounded-lg p-2.5"
                >
                  <div className="flex items-baseline gap-2">
                    <span className="text-[10px] font-extrabold text-sky-400">{pillar.code}</span>
                    <span className="text-xs font-bold text-white">{pillar.title}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug mt-1">{pillar.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Brochure Footer */}
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
              Canlı Vitrin & Yönetim Paneli Bağlantıları
            </div>
            <div className="text-[11px] text-slate-200 font-medium truncate">
              Kurumsal Web: <span className="text-white font-semibold">{customWebDemoUrl}</span>
            </div>
            <div className="text-[11px] text-slate-200 font-medium truncate">
              {sectorConfig.shortLabel}: <span className="text-white font-semibold">{customSectorDemoUrl}</span>
            </div>
            {includeCredentials && (
              <div className="text-[10px] text-sky-300 pt-1 border-t border-slate-800">
                Panel Test Girişi ({baseOrigin}/login): {demoLoginEmail} / Şifre: {demoLoginPass}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
